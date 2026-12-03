#!/bin/bash
# Kit WonderAds · instalação no Mac, uma vez por computador.
# Instala o que falta (ferramentas de linha de comandos com o Git, Node.js LTS, Claude Code e, se quiser, o VS Code)
# e diz o passo seguinte. Não mexe em nada que já esteja instalado e não toca nos clientes.
#
# Como correr: abrir o Terminal, escrever bash e um espaço, arrastar este ficheiro para a janela e carregar em Enter.
# (O duplo clique também serve, se o Mac o deixar: os zips feitos no Windows perdem a permissão de execução.)
# Ou no Terminal: bash "<caminho para este ficheiro>"

passo() { printf '\n\033[36m== %s\033[0m\n' "$1"; }
ok() { printf '   \033[32mok\033[0m      %s\n' "$1"; }
falta() { printf '   \033[33mfalta\033[0m   %s\n' "$1"; }
tem() { command -v "$1" >/dev/null 2>&1; }
pausa() { read -r -p "$1" _; }

PASTA="$(cd "$(dirname "$0")/.." && pwd)"
printf '\nKit WonderAds · instalação no Mac\nVou ver o que falta neste computador e instalar só isso. Pode pedir a password do Mac (é normal).\n'

if [[ "$PASTA" == *"Mobile Documents"* || "$PASTA" == *"iCloud"* ]]; then
  printf '\n\033[31mATENÇÃO: a pasta do kit está no iCloud (%s). Mover para a pasta pessoal (~) antes de continuar.\033[0m\n' "$PASTA"
  pausa 'Enter para sair'; exit 1
fi

passo 'macOS'
ok "$(sw_vers -productName) $(sw_vers -productVersion) ($(uname -m))"

passo 'Git (ferramentas de linha de comandos da Apple)'
if xcode-select -p >/dev/null 2>&1 && tem git; then ok "$(git --version)"; else
  falta 'a abrir o instalador da Apple: carregar em "Instalar" e esperar que acabe'
  xcode-select --install 2>/dev/null
  pausa '   Quando a instalação da Apple acabar, Enter para continuar'
fi

passo 'Node.js (versão 22 ou mais recente)'
precisa=1
if tem node; then
  maior=$(node -v | sed 's/^v//' | cut -d. -f1)
  if [ "$maior" -ge 22 ]; then ok "$(node -v)"; precisa=0; else falta "$(node -v) é antiga"; fi
else falta 'Node.js'; fi
if [ $precisa -eq 1 ]; then
  if tem brew; then
    brew install node
  else
    printf '   Abrir https://nodejs.org, descarregar a versão LTS para Mac (.pkg) e instalar.\n'
    open 'https://nodejs.org/en/download' 2>/dev/null
    pausa '   Quando o Node.js estiver instalado, Enter para continuar'
  fi
fi

passo 'Claude Code'
if tem claude; then ok "$(command -v claude)"; else
  falta 'a instalar (instalador oficial da Anthropic)'
  curl -fsSL https://claude.ai/install.sh | bash
  export PATH="$HOME/.local/bin:$PATH"
fi

passo 'VS Code (opcional, recomendado)'
if [ -d '/Applications/Visual Studio Code.app' ] || tem code; then ok 'instalado'; else
  read -r -p '   O VS Code não está instalado. Abrir a página de download? (s/n) ' r
  if [[ "$r" =~ ^[sS] ]]; then open 'https://code.visualstudio.com/download'; fi
fi

passo 'Claude no Chrome (extensão)'
printf '   Serve para o Claude ver sites no browser (plataformas sem API, pré-visualizações).\n'
printf '   Instalar a partir da Chrome Web Store: procurar "Claude" (da Anthropic) e entrar com a mesma conta.\n'

passo 'Versão antiga do kit'
read -r -p '   Já tinha o kit noutra pasta (uma versão antiga, com clientes)? (s/n) ' r
if [[ "$r" =~ ^[sS] ]]; then
  read -r -p '   Arrastar a pasta antiga para esta janela (ou colar o caminho) e Enter: ' antiga
  antiga="${antiga%\"}"; antiga="${antiga#\"}"; antiga="${antiga%'}"; antiga="${antiga#'}"; antiga="${antiga% }"
  if [ -n "$antiga" ] && tem node; then (cd "$PASTA" && node scripts/migrar.mjs "$antiga"); else printf '   Saltado. Mais tarde, no Claude, pedir: "traz os clientes da pasta antiga".\n'; fi
fi

passo 'Verificação final'
if tem node; then (cd "$PASTA" && node scripts/verificar.mjs); fi

printf '\nPróximo passo:\n'
printf '  1. Fechar este Terminal e o VS Code, se estiver aberto.\n'
printf '  2. Abrir o VS Code → File → Open Folder → %s\n' "$PASTA"
printf '  3. No terminal do VS Code (Terminal → New Terminal), escrever: claude\n'
printf '  4. Na primeira vez, entrar com a conta da WonderAds. Depois escrever: /comecar\n\n'
pausa 'Enter para fechar'
