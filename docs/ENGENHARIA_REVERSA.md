# Engenharia reversa e estudo — Space Miner 2D

## Objetivo e fluxo

Mineração de asteroides, carga e combos em navegador. main.mjs fecha o ciclo visual em PixiJS. rules.mjs escolhe o asteroide mais próximo, indica direção e calcula alcance e mineração, e combo.mjs atualiza a sequência e a bonificação.

**Tecnologias identificadas** · JavaScript, Vite, Node.js, PixiJS.

**Revisão de referência** · v0.1.1.

## Mapa do código

| Caminho | Papel de leitura | Símbolos selecionados |
| --- | --- | --- |
| [bin/demo.js](../bin/demo.js) | Implementação | — |
| [src/combo.mjs](../src/combo.mjs) | Implementação | `comboExpired`, `advanceCombo`, `awardMiningCombo`, `formatCombo`, `nextComboBonus`, `comboHudLabel` |
| [src/main.mjs](../src/main.mjs) | Ponto de leitura para entrada ou composição | `refreshHud`, `createRock`, `mineNearest`, `requestRestart` |
| [src/mineracao.js](../src/mineracao.js) | Implementação | `positivo`, `nome`, `criarNave`, `criarAsteroide`, `cargaTotal`, `coletar`, `entregar` |
| [src/input.mjs](../src/input.mjs) | Entrada independente | `createInput` |
| [src/rules.mjs](../src/rules.mjs) | Implementação | `clamp`, `distance`, `nearestAsteroid`, `miningHint`, `inMiningRange`, `mineHit`, `canUpgrade` |
| [vite.config.mjs](../vite.config.mjs) | Implementação | — |
| [index.html](../index.html) | Marcação ou estilos da interface | — |
| [src/style.css](../src/style.css) | Marcação ou estilos da interface | — |

## Configuração e referências

Ambiente e dependências: [package.json](../package.json).

## Roteiro de estudo e desenvolvimento

1. Comece pelo fluxo descrito acima e localize seus pontos de entrada no mapa. Acompanhe uma entrada válida até a transformação ou a resposta.
2. Abra um teste relacionado ao fluxo e descreva qual regra ele protege. Compare o tratamento esperado para entradas válidas, inválidas e nos limites.
3. Ao adicionar uma regra, determine qual módulo controla o dado e cubra o caso nesse nível. Em seguida, confira o efeito no comando, na API ou na interface de entrada.

**Pergunta de entrevista**

Como testar o limite de tempo de um combo sem esperar em tempo real?

## Testes versionados

Arquivos para começar a leitura dos cenários de teste: [test/mineracao.test.js](../test/mineracao.test.js), [tests/combo.test.mjs](../tests/combo.test.mjs), [tests/rules.test.mjs](../tests/rules.test.mjs).

Os comandos e versões de runtime usados no CI ficam em [.github/workflows/ci.yml](../.github/workflows/ci.yml), [.github/workflows/mining-tests.yml](../.github/workflows/mining-tests.yml).

[Voltar ao README](../README.md).

O estado de pausa visual é independente da conclusão. O botão alternável ou P libera entradas ativas e impede movimento, mineração, melhoria e avanço dos temporizadores; retomar preserva o progresso e exige novo comando. O teste Chromium compara HUD durante pausa real em três tamanhos de viewport e verifica retomada e missão concluída.

O reinício de missão inacabada com coleta pausa antes da confirmação; cancelar preserva o HUD e os temporizadores até a retomada explícita. O teste Chromium verifica cancelamento por teclado e toque e confirmação por toque.

O indicador do asteroide usa a mesma regra de seleção da mineração. Em empate, preserva a primeira rocha da lista; o HUD mostra o alcance inclusivo e, fora dele, uma das oito direções relativas à tela. Testes de domínio e Chromium comprovam a leitura do indicador sem alterar a trajetória da nave, o minério ou o estado de pausa. O indicador não é uma região de anúncios ao vivo, evitando repetição contínua a cada quadro.
