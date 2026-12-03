# Kit WonderAds · instalação no Windows, uma vez por computador.
# Instala o que falta (Git, Node.js LTS, Claude Code e, se quiser, o VS Code) e diz o passo seguinte.
# Não mexe em nada que já esteja instalado e não toca nos clientes.
#
# Como correr: botão direito neste ficheiro → "Executar com o PowerShell".
# Se o Windows recusar, abrir o PowerShell e escrever (uma linha):
#   powershell -ExecutionPolicy Bypass -File "<caminho para este ficheiro>"

$ErrorActionPreference = 'Stop'
function Passo($t) { Write-Host "`n== $t" -ForegroundColor Cyan }
function Ok($t) { Write-Host "   ok      $t" -ForegroundColor Green }
function Falta($t) { Write-Host "   falta   $t" -ForegroundColor Yellow }
function Tem($cmd) { return [bool](Get-Command $cmd -ErrorAction SilentlyContinue) }
function Recarregar-Path {
  $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
}

Write-Host "`nKit WonderAds · instalação no Windows" -ForegroundColor White
Write-Host "Vou ver o que falta neste computador e instalar só isso. Pode pedir autorização do Windows (é normal).`n"

$pasta = Split-Path -Parent $PSScriptRoot
if ($pasta -match 'OneDrive') {
  Write-Host "ATENÇÃO: a pasta do kit está no OneDrive ($pasta). Mover para C:\Users\$env:USERNAME antes de continuar." -ForegroundColor Red
  Read-Host 'Enter para sair'; exit 1
}

Passo 'Windows'
$so = (Get-CimInstance Win32_OperatingSystem)
Ok "$($so.Caption) ($($so.Version))"
if (-not (Tem 'winget')) {
  Falta 'winget (o instalador de programas do Windows)'
  Write-Host '   Abrir a Microsoft Store, procurar "App Installer", instalar e voltar a correr este ficheiro.'
  Read-Host 'Enter para sair'; exit 1
}

Passo 'Git'
if (Tem 'git') { Ok (git --version) } else {
  Falta 'Git: a instalar'
  winget install --id Git.Git -e --source winget
  Recarregar-Path
}

Passo 'Node.js (versão 22 ou mais recente)'
$precisaNode = $true
if (Tem 'node') {
  $v = (node -v).TrimStart('v'); $maior = [int]($v.Split('.')[0])
  if ($maior -ge 22) { Ok "v$v"; $precisaNode = $false } else { Falta "v$v é antiga: a instalar a LTS" }
} else { Falta 'Node.js: a instalar a versão LTS' }
if ($precisaNode) { winget install --id OpenJS.NodeJS.LTS -e --source winget; Recarregar-Path }

Passo 'Claude Code'
if (Tem 'claude') {
  $onde = (Get-Command claude).Source
  if ($onde -match 'npm') {
    Falta "Claude Code instalado pelo npm ($onde), que dá problemas no Windows: a trocar pelo instalador oficial"
    npm uninstall -g @anthropic-ai/claude-code
    Invoke-RestMethod https://claude.ai/install.ps1 | Invoke-Expression
  } else { Ok $onde }
} else {
  Falta 'Claude Code: a instalar (instalador oficial da Anthropic)'
  Invoke-RestMethod https://claude.ai/install.ps1 | Invoke-Expression
}
Recarregar-Path

Passo 'VS Code (opcional, recomendado)'
if (Tem 'code') { Ok 'instalado' } else {
  $r = Read-Host '   O VS Code não está instalado. Instalar agora? (s/n)'
  if ($r -match '^[sS]') { winget install --id Microsoft.VisualStudioCode -e --source winget; Recarregar-Path }
}

Passo 'Claude no Chrome (extensão)'
Write-Host '   Serve para o Claude ver sites no browser (plataformas sem API, pré-visualizações).'
Write-Host '   Instalar a partir da Chrome Web Store: procurar "Claude" (da Anthropic) e entrar com a mesma conta.'

Passo 'Versão antiga do kit'
$r = Read-Host '   Já tinha o kit noutra pasta (uma versão antiga, com clientes)? (s/n)'
if ($r -match '^[sS]') {
  $antiga = (Read-Host '   Arrastar a pasta antiga para esta janela (ou colar o caminho) e Enter').Trim('"', "'", ' ')
  if ($antiga -and (Tem 'node')) {
    Push-Location $pasta
    node scripts/migrar.mjs "$antiga"
    Pop-Location
  } else { Write-Host '   Saltado. Mais tarde, no Claude, pedir: "traz os clientes da pasta antiga".' }
}

Passo 'Verificação final'
if (Tem 'node') {
  Push-Location $pasta
  node scripts/verificar.mjs
  Pop-Location
}

Write-Host "`nPróximo passo:" -ForegroundColor White
Write-Host "  1. Fechar este PowerShell e o VS Code, se estiver aberto (todas as janelas)."
Write-Host "  2. Abrir o VS Code → File → Open Folder → $pasta"
Write-Host "  3. No terminal do VS Code (Terminal → New Terminal), escrever: claude"
Write-Host "  4. Na primeira vez, entrar com a conta da WonderAds. Depois escrever: /comecar`n"
Read-Host 'Enter para fechar'
