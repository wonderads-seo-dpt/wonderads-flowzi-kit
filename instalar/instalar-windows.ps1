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
# Erros de permissão: em vez de a janela fechar com uma mensagem em inglês, diz-se o que fazer.
function Explicar-Erro($msg) {
  if ($msg -match 'denied|negado|Unauthorized|not allowed|não é permitid|privilege|privilégio') {
    Write-Host '   É um erro de permissão. O que fazer, pela ordem:' -ForegroundColor Yellow
    Write-Host '   1. Fechar o VS Code e todas as janelas do Claude (um programa aberto não deixa ser substituído) e correr o instalador outra vez.'
    Write-Host '   2. Confirmar que a pasta do kit está em C:\Users\<nome>, e não no OneDrive, em Program Files ou num disco de rede.'
    Write-Host '   3. Se o antivírus avisou ou pôs algo em quarentena: Segurança do Windows → Protecção contra vírus e ameaças → Histórico de protecção → Permitir.'
    Write-Host '   4. Num computador da empresa, com regras da informática: pedir a quem gere os computadores, com esta mensagem.'
  } elseif ($msg -match 'being used|está a ser utilizado|em utilização') {
    Write-Host '   Um ficheiro está aberto noutro programa. Fechar o VS Code e todas as janelas do Claude e correr o instalador outra vez.' -ForegroundColor Yellow
  }
}
trap {
  Write-Host "`nERRO: $_" -ForegroundColor Red
  Explicar-Erro "$_"
  Write-Host '   Se não resolver, enviar uma fotografia desta janela à WonderAds.'
  Read-Host "`nEnter para fechar"; exit 1
}
# winget: um código diferente de 0 quer dizer que não instalou (autorização recusada, sem administrador, rede).
function Instalar-Winget($id, $nome) {
  winget install --id $id -e --source winget --accept-source-agreements --accept-package-agreements
  if ($LASTEXITCODE -ne 0 -and $LASTEXITCODE -ne -1978335189) {
    Falta "$nome não ficou instalado (código $LASTEXITCODE)"
    Write-Host "   - Se o Windows pediu autorização e disseram «Não», correr o instalador outra vez e dizer «Sim»."
    Write-Host "   - Se pediu uma password de administrador que não têm, o computador é gerido pela empresa: pedir à informática para instalar $nome."
  }
  Recarregar-Path
}
function Recarregar-Path {
  $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
}

Write-Host "`nKit WonderAds · instalação no Windows" -ForegroundColor White
Write-Host "Vou ver o que falta neste computador e instalar só isso. Pode pedir autorização do Windows (é normal).`n"

$pasta = Split-Path -Parent $PSScriptRoot
# O instalador tem de ser o da pasta do kit já extraída para C:\Users\<nome>: não o de dentro do zip, nem o das Transferências.
if ($PSScriptRoot -like "$env:TEMP*" -or $PSScriptRoot -match '\.zip') {
  Write-Host 'ATENÇÃO: este instalador está a correr de dentro do zip, sem estar extraído.' -ForegroundColor Red
  Write-Host '   Primeiro extrair o zip para C:\Users\<nome> (botão direito → Extrair tudo) e correr o instalador da pasta extraída.'
  Read-Host 'Enter para sair'; exit 1
}
if ($pasta -match '\\(Downloads|Transferências)(\\|$)') {
  Write-Host "ATENÇÃO: a pasta do kit está nas Transferências ($pasta)." -ForegroundColor Red
  Write-Host "   Mover a pasta para C:\Users\$env:USERNAME e correr o instalador que está lá, na pasta instalar."
  Read-Host 'Enter para sair'; exit 1
}
if ($pasta -match 'OneDrive') {
  Write-Host "ATENÇÃO: a pasta do kit está no OneDrive ($pasta). Mover para C:\Users\$env:USERNAME antes de continuar." -ForegroundColor Red
  Read-Host 'Enter para sair'; exit 1
}

# Escrever na pasta do kit: sem isto, os clientes e as cópias não se gravam.
try { $t = Join-Path $pasta '.teste-escrita'; Set-Content -Path $t -Value 'x' -ErrorAction Stop; Remove-Item $t -ErrorAction Stop }
catch {
  Write-Host "ATENÇÃO: não consigo escrever na pasta do kit ($pasta)." -ForegroundColor Red
  Write-Host '   Mover a pasta para C:\Users\<nome> (não Program Files, não um disco de rede) e correr outra vez.'
  Write-Host '   Se já estiver lá: o antivírus pode ter a «Protecção contra ransomware» (acesso controlado a pastas) ligada.'
  Write-Host '   Segurança do Windows → Protecção contra vírus e ameaças → Gerir a protecção contra ransomware → Permitir uma aplicação: PowerShell e Node.js.'
  Read-Host 'Enter para sair'; exit 1
}

# Como administrador com outra conta (por exemplo a da informática), o Claude ficava instalado na conta errada.
$admin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
$sessao = ((Get-CimInstance Win32_ComputerSystem).UserName -split '\\')[-1]
if ($admin -and $sessao -and ($sessao -ne $env:USERNAME)) {
  Write-Host "ATENÇÃO: o instalador está a correr como $env:USERNAME, mas quem está no computador é $sessao." -ForegroundColor Red
  Write-Host '   Assim o Claude ficava instalado na conta errada. Fechar e correr outra vez SEM «Executar como administrador».'
  Write-Host '   Quando o Windows pedir autorização a meio, aí sim, pode escrever-se a password do administrador.'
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
  Instalar-Winget 'Git.Git' 'o Git'
}

Passo 'Node.js (versão 22 ou mais recente)'
$precisaNode = $true
if (Tem 'node') {
  $v = (node -v).TrimStart('v'); $maior = [int]($v.Split('.')[0])
  if ($maior -ge 22) { Ok "v$v"; $precisaNode = $false } else { Falta "v$v é antiga: a instalar a LTS" }
} else { Falta 'Node.js: a instalar a versão LTS' }
if ($precisaNode) { Instalar-Winget 'OpenJS.NodeJS.LTS' 'o Node.js' }

Passo 'Claude Code'
# O claude pode estar instalado e o Windows não o encontrar ("não é reconhecido"): a pasta dele não está no caminho.
# Depende de como foi instalado: instalador oficial (.local\bin), winget (WinGet\Links), npm (AppData\Roaming\npm).
$pastasClaude = @("$env:USERPROFILE\.local\bin", "$env:LOCALAPPDATA\Microsoft\WinGet\Links", "$env:APPDATA\npm", "$env:USERPROFILE\.claude\local")
function Garantir-Caminho($dir) {
  $user = [Environment]::GetEnvironmentVariable('Path', 'User')
  $entradas = @($user -split ';' | ForEach-Object { $_.Trim().TrimEnd('\') })
  if ($entradas -notcontains $dir.TrimEnd('\')) {
    try {
      [Environment]::SetEnvironmentVariable('Path', (($user.TrimEnd(';'), $dir) -join ';').TrimStart(';'), 'User')
      Ok "acrescentado ao caminho do Windows: $dir"
    } catch {
      Falta "o Windows não deixou gravar o caminho ($dir): costuma ser uma regra da empresa"
      Write-Host "   Pedir à informática para acrescentar $dir à variável PATH do utilizador."
      Write-Host "   Até lá, em cada terminal novo: `$env:Path += `";$dir`""
    }
  }
  Recarregar-Path
}
function Instalar-Claude {
  try { Invoke-RestMethod https://claude.ai/install.ps1 | Invoke-Expression }
  catch {
    Falta "o Claude Code não instalou: $_"
    Explicar-Erro "$_"
    Write-Host '   Sem internet ou numa rede da empresa: testar no hotspot do telemóvel.'
  }
}
if (-not (Tem 'claude')) {
  $achada = $pastasClaude | Where-Object { (Test-Path "$_\claude.exe") -or (Test-Path "$_\claude.cmd") } | Select-Object -First 1
  if ($achada) { Falta "Claude Code instalado em $achada, mas o Windows não o encontra"; Garantir-Caminho $achada }
}
if (Tem 'claude') {
  $onde = (Get-Command claude).Source
  if ($onde -match 'npm') {
    Falta "Claude Code instalado pelo npm ($onde), que dá problemas no Windows: a trocar pelo instalador oficial"
    npm uninstall -g @anthropic-ai/claude-code
    Instalar-Claude
  } else { Ok $onde }
} else {
  Falta 'Claude Code: a instalar (instalador oficial da Anthropic)'
  Instalar-Claude
}
# O instalador oficial põe-no sempre em %USERPROFILE%\.local\bin, que nem sempre entra no caminho.
if (Test-Path "$env:USERPROFILE\.local\bin\claude.exe") { Garantir-Caminho "$env:USERPROFILE\.local\bin" }
Recarregar-Path
if (Tem 'claude') { Ok "claude $(claude --version)" } else {
  Falta 'o comando claude ainda não é reconhecido: ver «Se o claude não for reconhecido» no fim'
}

Passo 'VS Code (opcional, recomendado)'
if (Tem 'code') { Ok 'instalado' } else {
  $r = Read-Host '   O VS Code não está instalado. Instalar agora? (s/n)'
  if ($r -match '^[sS]') { Instalar-Winget 'Microsoft.VisualStudioCode' 'o VS Code' }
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
Write-Host "  4. Na primeira vez, entrar com a conta da WonderAds. Depois escrever: /comecar"
Write-Host "`nSe o claude não for reconhecido (`"O termo 'claude' não é reconhecido`"):" -ForegroundColor White
Write-Host "  a. Fechar o VS Code por completo (todas as janelas) e voltar a abrir. Um terminal novo no mesmo VS Code não chega."
Write-Host "  b. Se continuar, colar isto no terminal e Enter (só vale nessa janela):"
Write-Host "       `$env:Path += `";`$env:USERPROFILE\.local\bin`""
Write-Host "     e voltar a correr este instalador, que deixa o caminho gravado para sempre."
Write-Host "  c. Se mesmo assim falhar, o Claude Code não chegou a instalar: no PowerShell, irm https://claude.ai/install.ps1 | iex"
Write-Host "  Mais pormenores no LEIA-ME, em «Windows: quando o claude não funciona».`n"
Read-Host 'Enter para fechar'
