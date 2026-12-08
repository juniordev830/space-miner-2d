"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {spawnSync} = require("node:child_process");
const path = require("node:path");
const {criarNave, criarAsteroide, coletar, entregar, restaurarInventario, snapshotInventario} = require("../src/mineracao");

const demo = path.join(__dirname, "../bin/demo.js");
const executar = (opcao, input) => spawnSync(process.execPath, [demo, opcao], {
  input, encoding: "utf-8", timeout: 5000,
});

test("exporta e restaura snapshot da demonstração pelo terminal", () => {
  const exportado = executar("--exportar-inventario");
  assert.equal(exportado.status, 0, exportado.stderr);
  assert.deepEqual(JSON.parse(exportado.stdout),
    {versao: 1, capacidade: 5, saldo: 300, carga: [["ferro", 1]]});
  const restaurado = executar("--restaurar-inventario", exportado.stdout);
  assert.equal(restaurado.status, 0, restaurado.stderr);
  assert.deepEqual(JSON.parse(restaurado.stdout), JSON.parse(exportado.stdout));
});

test("reconstrói inventário congelado e permite continuar a coleta e a entrega", () => {
  const asteroide = criarAsteroide({id: "C-01", mineral: "ferro", quantidade: 3});
  const ativo = coletar(criarNave(4), asteroide, 2).nave;
  const guardado = JSON.parse(JSON.stringify(snapshotInventario(ativo)));
  const restaurado = restaurarInventario(guardado);
  assert.deepEqual(restaurado, ativo);
  assert.equal(Object.getPrototypeOf(restaurado.carga), null);
  assert.ok(Object.isFrozen(restaurado) && Object.isFrozen(restaurado.carga));
  guardado.carga[0][1] = 4;
  assert.equal(restaurado.carga.ferro, 2);
  assert.throws(() => coletar(restaurado, asteroide, 3), /Capacidade/);
  const nova = coletar(restaurado, asteroide, 1).nave;
  assert.equal(entregar(nova, {ferro: 100}).nave.saldo, 300);
});

test("recusa versões e inventários inconsistentes sem emitir relatório", () => {
  const valido = {versao: 1, capacidade: 5, saldo: 0, carga: [["ferro", 2]]};
  for (const entrada of [
    "{", "null", JSON.stringify({...valido, versao: 9}), JSON.stringify({...valido, capacidade: undefined}),
    JSON.stringify({...valido, saldo: -1}), JSON.stringify({...valido, carga: [["ferro", 6]]}),
    JSON.stringify({...valido, carga: [["ferro", 2], ["ferro", 2]]}),
    JSON.stringify({...valido, carga: [["ferro", 3], ["cobre", 3]]}),
    JSON.stringify({...valido, carga: [["ferro", 0]]}), JSON.stringify({...valido, carga: [["", 2]]}),
    " ".repeat(1024 * 1024 + 1),
  ]) {
    const result = executar("--restaurar-inventario", entrada);
    assert.equal(result.status, 2, result.stderr);
    assert.equal(result.stdout, "");
    assert.match(result.stderr, /inventário/);
  }
});

test("aceita snapshot com exatamente 1 MiB contando os bytes da entrada", () => {
  const dados = {versao: 1, capacidade: 4, saldo: 0, carga: [["níquel", 4]]};
  const json = JSON.stringify(dados);
  const entrada = json + " ".repeat(1024 * 1024 - Buffer.byteLength(json));
  const resultado = executar("--restaurar-inventario", entrada);
  assert.equal(resultado.status, 0, resultado.stderr);
  assert.deepEqual(JSON.parse(resultado.stdout), dados);
  const excessivo = executar("--restaurar-inventario", entrada + " ");
  assert.equal(excessivo.status, 2);
  assert.equal(excessivo.stdout, "");
});
