"""Produce a private reproducible static package from a clean local build."""
import hashlib
import io
import json
import re
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LICENSES = {"MIT", "ISC", "BSD-3-Clause"}
def build(destination):
    lock = json.loads((ROOT / "package-lock.json").read_text())["packages"]
    files = {"LICENSE": (ROOT / "LICENSE").read_bytes()}
    inventory = []
    for relative, record in sorted(lock.items()):
        if not relative or (record.get("dev") and relative not in ("node_modules/vite", "node_modules/rollup")):
            continue
        pkg = ROOT / relative
        manifest = json.loads((pkg / "package.json").read_text())
        if manifest["version"] != record["version"] or manifest["license"] not in LICENSES:
            raise ValueError(f"Review the exact new dependency: {relative}")
        names = [f for f in pkg.iterdir() if f.is_file() and re.fullmatch(r"(LICENSE|NOTICE|COPYING)(\.[\w-]+)?", f.name, re.I)]
        if not names:
            raise ValueError(f"No license notice for {relative}")
        for notice in names:
            files[f"notices/{relative.removeprefix('node_modules/')}/{notice.name}"] = notice.read_bytes()
        inventory.append({"name": manifest["name"], "version": record["version"], "license": manifest["license"]})
    files["notices/runtime.json"] = (json.dumps(inventory, indent=2, ensure_ascii=False) + "\n").encode()
    files["README.md"] = (ROOT / "README.md").read_bytes()
    for path in (ROOT / "dist").rglob("*"):
        if path.is_file():
            name = path.relative_to(ROOT / "dist").as_posix()
            if not re.fullmatch(r"index\.html|assets/[\w-]+\.(js|css)", name) or path.is_symlink():
                raise ValueError(f"Unexpected file in build: {name}")
            files["web/" + name] = path.read_bytes()
    if "web/index.html" not in files:
        raise ValueError("Run npm run build first")
    files["SHA256SUMS"] = "".join(f"{hashlib.sha256(value).hexdigest()}  {name}\n" for name, value in sorted(files.items())).encode()
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", compression=zipfile.ZIP_STORED) as archive:
        for name, content in sorted(files.items()):
            entry = zipfile.ZipInfo(name, (1980, 1, 1, 0, 0, 0))
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            archive.writestr(entry, content)
    with destination.open("xb") as output:
        output.write(buffer.getbuffer())

if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Use: python3 tools/package_release.py OUTPUT.zip")
    build(Path(sys.argv[1]))
