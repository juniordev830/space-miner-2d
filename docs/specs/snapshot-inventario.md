# Snapshot de inventário do núcleo de terminal

- `node bin/demo.js --exportar-inventario` imprime JSON de demonstração
  com versão 1, capacidade, saldo fictício e pares [mineral, quantidade].
- `node bin/demo.js --restaurar-inventario < inventario.json` lê só stdin
  (até 1 MiB), valida e imprime o snapshot reconstruído. Não escreve em disco.
  Entrada incompleta/incompatível resulta em código 2 sem saída parcial.
- A restauração exige versão conhecida, capacidade válida, saldo inteiro
  seguro não negativo, nomes de mineral válidos e únicos, quantidades inteiras
  positivas e carga dentro da capacidade. Os nomes devem estar sem espaços
  nas pontas, como já são produzidos pelo inventário. O inventário resultante tem mapa sem
  protótipo e congelado, sem alias com a origem, e pode continuar sendo usado
  pelas ações existentes do domínio.
- A demonstração sem argumentos continua igual. O formato não inclui cena
  visual, posições, asteroides, combo ou outras partes do jogo.
