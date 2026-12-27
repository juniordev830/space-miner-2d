# Space Miner 2D

**Navegação** · [Protótipo visual em PixiJS](#protótipo-visual-em-pixijs) · [Núcleo de mineração no terminal](#núcleo-de-mineração-no-terminal) · [Código e estudo](docs/ENGENHARIA_REVERSA.md)

## Protótipo visual em PixiJS

**Status:** versão local 0.1.1 de jogo arcade no navegador, com gráficos feitos em **PixiJS 8** e empacotamento pelo Vite.

### Funcionalidades atuais
- Nave pilotável com WASD/setas, asteroides gerados na área de jogo. Ao redimensionar a janela, a nave e as rochas continuam no campo visível, sem perder a mineração já feita.
- Mineração de curta distância (Espaço), coleta de minério e regeneração de asteroides.
- Melhoria de potência do laser (U), gastando cinco minérios.
- Objetivo de coletar 25 minérios no total, opção para reiniciar (R) e pausa/continuação (P).
- HUD separado do campo, controles por teclado, mouse e toque, e testes unitários das regras sem dependência do navegador.
- Indicador textual do asteroide mais próximo: informa se já está ao alcance ou a direção na tela para se aproximar (oito direções).

Use os botões direcionais, Minerar, Melhorar, Pausa e Reiniciar na tela. É possível manter um botão direcional e Minerar pressionados por ponteiros diferentes; soltar/cancelar um ponteiro não cancela outro. Ao perder foco ou ocultar a página, a missão pausa automaticamente e os comandos ativos são liberados. O retorno à janela não retoma a missão nem consome o tempo do combo; é necessário continuar explicitamente. A missão concluída congela movimento, extração e melhorias até o reinício. Combine teclas com Ctrl, Alt ou Cmd sem acionar os comandos do jogo. Por exemplo, Ctrl+U não gasta minério. O indicador de proximidade usa a mesma seleção de asteroide e o mesmo limite inclusivo de alcance da mineração. Ao jogar por teclado ou toque, ele se atualiza sem consumir minério, sem mover a nave automaticamente e sem anúncios contínuos na região de status. A pausa congela movimento, mineração, melhorias, cooldown e cronômetro do combo, mantendo todo o progresso; o HUD reflete eventual redimensionamento do campo. O botão tem estado acessível de alternância e os outros controles de jogo ficam desabilitados até retomar. Durante a pausa, o botão exibe **Retomar**, inclusive após perda de foco ou cancelamento do reinício; pressione P ou ative esse botão com toque, mouse, Espaço ou Enter quando estiver em foco. O nome acessível estável inclui ambas as ações e o estado pressionado informa a pausa. Ao retomar, pressione novamente os comandos de movimento/mineração; entradas anteriores são liberadas. Reiniciar continua disponível durante a pausa. Antes da conclusão, se já houve coleta, R ou Reiniciar solicita confirmação; o jogo pausa e cancelar mantém minério, combo e melhorias até retomar explicitamente. Antes da primeira coleta ou após concluir a missão, o reinício é imediato.

### Executar
Requer **Node.js 20.19+**:

```bash
npm ci
npm run dev
```

Abra o endereço exibido pelo Vite (geralmente `http://localhost:5173`).

### Testes e build
```bash
npm test
npm run build
```

O CI também exercita o pacote estático extraído em Chromium (telas de 320,
390 e 1280 px), com entrada de toque simulada via protocolo do navegador
e teclado, incluindo mineração, melhorias, pausa/continuação por teclado e toque, perda de foco simulada com combo preservado, direção do asteroide após afastar a nave, vitória e confirmação/cancelamento do reinício. Não substitui
validação em hardware físico.

### Organização
- `src/main.mjs`: cena PixiJS, entrada do usuário e loop principal.
- `src/rules.mjs`: seleção do asteroide mais próximo, indicação de direção e regras independentes do renderizador.
- `src/style.css`: HUD visual.
- `tests/rules.test.mjs`: testes com o Node Test Runner.
- `.github/workflows/ci.yml`: instalação pelo lockfile, auditoria, testes e build via GitHub Actions.

**Limitações:** demonstração local, sem salvamento da partida visual ou áudio. Visual autoral composto por formas geométricas. O projeto ainda não foi testado em todos os navegadores/dispositivos físicos. Não é o jogo de exploração de setores e estações planejado no segundo núcleo.


### Combos de mineração (novo)

Quebrar asteroides em sequência dentro de **8 segundos** mantém o multiplicador de combo. A sequência fica limitada a cinco asteroides: os dois primeiros não dão bônus, o terceiro e o quarto concedem **+1 minério**, e o quinto ou seguintes concedem **+2 minérios** por asteroide. O bônus entra no inventário e no progresso do objetivo. Quando o cronômetro acaba, o combo volta ao início.

O indicador no HUD apresenta o multiplicador atual e o tempo restante; não existe necessidade de usar outro botão. Esse módulo está separado em `src/combo.mjs`, com testes `tests/combo.test.mjs` sobre limites, expiração e entradas inválidas. O combo é reiniciado ao recarregar a partida, assim como o restante do progresso.

### Prévia de bônus de mineração

A barra de combo agora informa também quanto minério extra será recebido ao quebrar o **próximo** asteroide antes de acabar o tempo. O valor é calculado pelas regras determinísticas de recompensa, respeitando o limite máximo do multiplicador e sem modificar o estado da partida; a prévia só considera o bônus, não o minério base de cada rocha.

## Mapa de arquitetura

```mermaid
flowchart TD
    subgraph WEB["Jogo no navegador · PixiJS"]
        html("Controles Pausa/Retomar e HUD<br/>index.html")
        scene("Cena, estado da pausa e confirmação de reinício<br/>src/main.mjs")
        css("Layout e controles<br/>src/style.css")
        input("Teclado e ponteiros<br/>src/input.mjs")
        html -->|"encaminha comandos"| input
        input -->|"estado independente"| scene
        html -->|"carrega a cena e recebe o estado"| scene
        scene -->|"importa estilos"| css
    end
    subgraph RULES["Regras do jogo web · JavaScript"]
        mining("Movimento e mineração<br/>src/rules.mjs")
        combos("Combo e bônus<br/>src/combo.mjs")
    end
    subgraph CLI["Demonstração independente · Node.js"]
        demo("Exemplo no terminal<br/>bin/demo.js")
        engine("Mineração e inventário<br/>src/mineracao.js")
        demo -->|"executa a simulação"| engine
    end
    scene -->|"seleciona asteroide, verifica alcance e mostra direção"| mining
    scene -->|"calcula recompensas e atualiza a prévia"| combos
    class html,scene,css ui
    class mining,combos model
    class demo,engine sim

    classDef ui fill:#DDEBFA,stroke:#45648B,color:#14283C
    classDef model fill:#DCF0E4,stroke:#426C54,color:#173529
    classDef sim fill:#F3E9D7,stroke:#796342,color:#382913
```

Código: [Cena PixiJS](src/main.mjs) · [regras web](src/rules.mjs) · [combos](src/combo.mjs) · [demonstração Node.js](bin/demo.js) · [modelo do terminal](src/mineracao.js).

O núcleo do terminal não é chamado pelo jogo no navegador.

## Núcleo de mineração no terminal

Jogo espacial 2D **planejado**, com exploração de setores, coleta de minérios e evolução de naves.

O núcleo de mineração em JavaScript inclui uma demonstração no terminal e testes das regras.

### Vertical slice sugerida

Uma nave explora um mapa compacto de asteroides. O jogador aproxima-se de um asteroide, extrai recursos até esgotá-lo e retorna à estação para converter minério em melhorias simples.

### Modelo inicial

- `Nave`: posição, combustível ou energia e capacidade de carga.
- `Asteroide`: posição, quantidade de minério e estado de exaustão.
- `Inventario`: tipo de minério e quantidade acumulada.
- `Estacao`: ponto de entrega, recarga e troca de upgrades.

### Critérios de aceitação

1. A nave se move com controle previsível e limites de mundo.
2. Um asteroide com cinco unidades permite cinco coletas válidas, não seis.
3. A carga nunca ultrapassa a capacidade configurada.
4. Uma entrega remove recursos do inventário e credita saldo equivalente.
5. Um upgrade demonstrativo modifica um atributo e pode ser testado.

### Ordem de implementação

- [ ] Escolher engine 2D e versionar dependências.
- [x] Escrever testes das regras de mineração e inventário.
- [ ] Construir mapa e nave em assets temporários.
- [ ] Adicionar HUD de carga/energia e loop de extração.
- [ ] Documentar comandos de execução e controles após rodar localmente.

Não anunciar modos online, geração procedural ou lançamento mobile antes de haver protótipos próprios para essas plataformas.

### Núcleo demonstrativo implementado

O arquivo `src/mineracao.js` contém regras de extração, capacidade de carga, estoque de asteroides e entrega na estação com saldo em créditos **fictícios**. As ações preservam as entradas originais, impedem coleta além da capacidade e rejeitam preços inválidos. A demonstração funciona em terminal, sem interface gráfica.

Requer Node.js 20+, sem pacotes de terceiros:

```bash
npm test
npm run demo
```

O workflow `.github/workflows/mining-tests.yml` executa os testes no PR. Movimento da nave, mapa, colisões, sprites, estações visuais e upgrades permanecem no planejamento.

### Exportar e restaurar o inventário da demonstração

Salve um exemplo com minério e créditos fictícios, depois carregue o arquivo pela
entrada padrão para validar e exibir o inventário reconstruído:

```sh
node bin/demo.js --exportar-inventario > inventario-exemplo.json
node bin/demo.js --restaurar-inventario < inventario-exemplo.json
```

O snapshot JSON contém apenas capacidade, carga e saldo do núcleo de terminal.
A restauração lê até 1 MiB e não escreve arquivos. Isso não salva a partida
visual, nem asteroides, posições ou combos.

## Pacote estático local, licença e retorno

```sh
npm ci
npm test
npm run build
python3 tools/package_release.py space-miner-2d-0.1.1.zip
python3 -m zipfile -t space-miner-2d-0.1.1.zip
```

O ZIP contém `web/`, o texto MIT autoral, avisos originais das dependências
de execução resolvidas no lockfile, avisos Vite/Rollup e inventário de versões,
mais SHA256SUMS. Não inclui node_modules, credenciais ou áudio. O destino deve
ser novo; o pacote não sobrescreve um arquivo existente. Extraia em uma pasta
privada e sirva `web/` por HTTP local (por exemplo, Python
`python3 -m http.server --bind 127.0.0.1 --directory web 8080`). O build usa
caminhos relativos, inclusive quando hospedado em subdiretório.
Conserve o ZIP anterior e seu SHA-256 para voltar à versão anterior; não há
migração de save visual. O ZIP é preparado localmente, sem publicação.
As formas geométricas do cenário são desenhadas pelo código. Respeite os
avisos MIT, ISC e BSD de terceiros, além da licença MIT do projeto.

## Código e roteiro de estudo

Como testar o limite de tempo de um combo sem esperar em tempo real? O [guia de engenharia reversa](docs/ENGENHARIA_REVERSA.md) reúne o mapa dos módulos e uma pergunta técnica baseada no projeto.

Mantido por [João Junior](https://github.com/juniordev830).
