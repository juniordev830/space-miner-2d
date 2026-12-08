"use strict";
const {readSync} = require("node:fs");
const {criarNave,criarAsteroide,coletar,entregar,cargaTotal,snapshotInventario,restaurarInventario}=require("../src/mineracao");

function lerSnapshot() {
  const limite = 1024 * 1024;
  const bytes = Buffer.alloc(limite + 1);
  let usado = 0;
  while (usado <= limite) {
    const lidos = readSync(0, bytes, usado, bytes.length - usado, null);
    if (lidos === 0) break;
    usado += lidos;
  }
  if (usado > limite) throw new RangeError("A entrada excede 1 MiB.");
  try {
    const texto = new TextDecoder("utf-8", {fatal: true}).decode(bytes.subarray(0, usado));
    return JSON.parse(texto);
  } catch {
    throw new TypeError("Use um snapshot JSON codificado em UTF-8.");
  }
}

function main(args) {
  if (args.length === 1 && args[0] === "--restaurar-inventario") {
    const nave = restaurarInventario(lerSnapshot());
    console.log(JSON.stringify(snapshotInventario(nave)));
    return;
  }
  const exportar = args.length === 1 && args[0] === "--exportar-inventario";
  if (args.length && !exportar)
    throw new TypeError("Use --exportar-inventario ou --restaurar-inventario.");
  const nave=criarNave(5),asteroide=criarAsteroide({id:"DEMO-01",mineral:"ferro",quantidade:7});
  const extraido=coletar(nave,asteroide,3);
  const entregue=entregar(extraido.nave,{ferro:100});
  if (exportar) {
    const novaColeta = coletar(entregue.nave, extraido.asteroide, 1);
    console.log(JSON.stringify(snapshotInventario(novaColeta.nave)));
    return;
  }
  console.log("Carga:",cargaTotal(extraido.nave),"unidades");
  console.log("Asteroide restante:",extraido.asteroide.quantidade);
  console.log("Saldo fictício (créditos):",entregue.nave.saldo);
}

try {
  main(process.argv.slice(2));
} catch (erro) {
  console.error("Erro no inventário:", erro.message);
  process.exitCode = 2;
}
