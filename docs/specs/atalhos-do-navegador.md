# Atalhos de teclado do navegador

Uma combinação com Ctrl, Alt ou Meta (Cmd) não deve ser tratada como
comando do jogo. Por exemplo, Ctrl+U não gasta minério nem melhora o laser.

- Não cancelar eventos com esses modificadores nem registrar suas teclas
  como entrada do jogo. Limpar as entradas ativas ao pressionar modificadores
  evita que uma direção anterior continue durante um atalho. Eventos já
  cancelados também não iniciam comandos.
- Sem esses modificadores, manter WASD/setas, Espaço, U e R. Shift não
  desabilita as letras maiúsculas.
- Soltar teclas, perder o foco ou ocultar a página liberam controles.
- Espaço e Enter em um botão focado preservam a ativação nativa do botão.
- Espaço em campo de jogo efetua uma tentativa imediata, mesmo se liberado
  entre dois quadros. A missão concluída bloqueia movimento, mineração
  e upgrades até reiniciar.
