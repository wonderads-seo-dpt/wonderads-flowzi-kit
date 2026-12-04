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

# O instalador tem de ser o da pasta do kit já na pasta pessoal: não o das Transferências, nem uma cópia temporária do Mac.
if [[ "$PASTA" == "$HOME/Downloads"* || "$PASTA" == *"/Transferências"* ]]; then
  printf '\n\033[31mATENÇÃO: a pasta do kit está nas Transferências (%s).\033[0m\n' "$PASTA"
  printf '   No Finder, arrastar a pasta para a pasta pessoal (Ir → Pessoal) e correr outra vez, arrastando o instalador que está lá.\n'
  pausa 'Enter para sair'; exit 1
fi
if [[ "$PASTA" == *"/AppTranslocation/"* || "$PASTA" == /private/var/folders/* ]]; then
  printf '\n\033[31mATENÇÃO: o Mac abriu o instalador numa pasta temporária.\033[0m\n'
  printf '   Não usar o duplo clique: abrir o Terminal, escrever bash e um espaço, arrastar o ficheiro instalar-mac.command e Enter.\n'
  pausa 'Enter para sair'; exit 1
fi
if [[ "$PASTA" == *"Mobile Documents"* || "$PASTA" == *"iCloud"* ]]; then
  printf '\n\033[31mATENÇÃO: a pasta do kit está no iCloud (%s). Mover para a pasta pessoal (~) antes de continuar.\033[0m\n' "$PASTA"
  pausa 'Enter para sair'; exit 1
fi

# Com sudo, tudo ficava instalado na conta do sistema (root) e depois dava "Permission denied".
if [ "$(id -u)" -eq 0 ]; then
  printf '\n\033[31mATENÇÃO: não correr o instalador com sudo.\033[0m Fechar e correr outra vez sem sudo: quando for preciso, ele pede a password.\n'
  pausa 'Enter para sair'; exit 1
fi

# Escrever na pasta do kit: sem isto, os clientes e as cópias não se gravam.
if ! ( : > "$PASTA/.teste-escrita" ) 2>/dev/null; then
  printf '\n\033[31mATENÇÃO: não consigo escrever na pasta do kit (%s).\033[0m\n' "$PASTA"
  printf '   Mover a pasta para a pasta pessoal (no Finder, Ir → Pessoal) e correr outra vez.\n'
  printf '   Se já estiver lá e disser "Operation not permitted": Definições do Sistema → Privacidade e Segurança →\n'
  printf '   Ficheiros e pastas (ou Acesso total ao disco) → ligar o Terminal e o Visual Studio Code.\n'
  pausa 'Enter para sair'; exit 1
fi
rm -f "$PASTA/.teste-escrita"

# Instalar o Node.js e as ferramentas da Apple pede a password de um administrador do Mac.
if ! id -Gn | grep -qw admin; then
  printf '\n\033[33mAVISO:\033[0m esta conta do Mac não é de administrador. O Claude Code instala-se na mesma,\n'
  printf '   mas o Node.js e as ferramentas da Apple pedem a password de um administrador: se não a tiverem, pedir à informática.\n'
fi

# Pastas da conta que ficaram do root (alguém correu um instalador com sudo): o Claude não consegue escrever lá.
for d in "$HOME/.local" "$HOME/.local/bin" "$HOME/.claude"; do
  if [ -e "$d" ] && [ ! -w "$d" ]; then
    falta "sem permissão em $d (ficou de outra conta, provavelmente de um sudo)"
    printf '   Colar isto no Terminal, Enter, escrever a password do Mac (não aparece) e correr o instalador outra vez:\n'
    printf '     sudo chown -R "$USER" "%s"\n' "$d"
  fi
done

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
    brew install node || falta 'o Homebrew não instalou o Node.js: se disser "Permission denied", instalar pelo .pkg de https://nodejs.org'
  else
    printf '   Abrir https://nodejs.org, descarregar a versão LTS para Mac (.pkg) e instalar.\n'
    open 'https://nodejs.org/en/download' 2>/dev/null
    pausa '   Quando o Node.js estiver instalado, Enter para continuar'
  fi
fi

passo 'Claude Code'
# O claude pode estar instalado e o Terminal não o encontrar ("command not found"): a pasta dele não está no caminho.
# Depende de como foi instalado: instalador oficial (~/.local/bin), instalador antigo (~/.claude/local), Homebrew, npm.
garantir_caminho() {
  export PATH="$1:$PATH"
  for perfil in "$HOME/.zshrc" "$HOME/.bash_profile"; do
    if [ -e "$perfil" ] && [ ! -w "$perfil" ]; then
      falta "sem permissão para escrever em $perfil. Colar no Terminal: sudo chown \"\$USER\" \"$perfil\" e correr o instalador outra vez"
      continue
    fi
    if ! grep -qsF "$1" "$perfil"; then
      printf '\nexport PATH="%s:$PATH"\n' "$1" >> "$perfil"
      ok "acrescentado ao caminho em $perfil: $1"
    fi
  done
}
if ! tem claude; then
  for d in "$HOME/.local/bin" "$HOME/.claude/local" /opt/homebrew/bin /usr/local/bin "$HOME/.npm-global/bin"; do
    if [ -x "$d/claude" ]; then falta "Claude Code instalado em $d, mas o Terminal não o encontra"; garantir_caminho "$d"; break; fi
  done
fi
if tem claude; then ok "$(command -v claude)"; else
  falta 'a instalar (instalador oficial da Anthropic)'
  if ! (set -o pipefail; curl -fsSL https://claude.ai/install.sh | bash); then
    falta 'o Claude Code não instalou'
    printf '   - "Permission denied": ver as linhas «sem permissão» mais acima, resolver e correr o instalador outra vez.
'
    printf '   - Nunca usar sudo para instalar o Claude Code.
'
    printf '   - Sem internet ou numa rede da empresa: testar no hotspot do telemóvel.
'
  fi
fi
# O instalador oficial põe-no sempre em ~/.local/bin, que nem sempre entra no caminho.
if [ -x "$HOME/.local/bin/claude" ]; then garantir_caminho "$HOME/.local/bin"; fi
if tem claude; then ok "claude $(claude --version)"; else
  falta 'o comando claude ainda não é reconhecido: ver «Se o claude não for reconhecido» no fim'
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
printf '  4. Na primeira vez, entrar com a conta da WonderAds. Depois escrever: /comecar\n'
printf '\nSe o claude não for reconhecido ("command not found: claude"):\n'
printf '  a. Fechar o VS Code por completo (Cmd+Q) e voltar a abrir. Um terminal novo no mesmo VS Code não chega.\n'
printf '  b. Se continuar, colar isto no terminal e Enter (só vale nessa janela):\n'
printf '       export PATH="$HOME/.local/bin:$PATH"\n'
printf '     e voltar a correr este instalador, que deixa o caminho gravado para sempre.\n'
printf '  c. Se mesmo assim falhar, o Claude Code não chegou a instalar: curl -fsSL https://claude.ai/install.sh | bash\n\n'
pausa 'Enter para fechar'
