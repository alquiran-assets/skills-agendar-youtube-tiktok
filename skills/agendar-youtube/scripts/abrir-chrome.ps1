# Abre um Chrome SEPARADO do seu Chrome pessoal, com porta de depuracao, para o Claude controlar.
# Cada conta/canal tem a sua pasta de perfil e a sua porta. Voce faz login UMA vez nessa janela
# e o login fica salvo na pasta do perfil (nada de senha em arquivo).
#
# Uso:
#   .\abrir-chrome.ps1 -Nome meu-canal -Porta 9222
#   .\abrir-chrome.ps1 -Nome meu-canal -Porta 9222 -SemJanela   # depois do login feito; roda escondido
#
# Primeira vez: a janela abre no YouTube Studio. Faca login na conta do canal e feche so a aba do login.
param(
  [Parameter(Mandatory=$true)][string]$Nome,
  [int]$Porta = 9222,
  [string]$Url = "https://studio.youtube.com/",
  [switch]$SemJanela
)
$chrome = @(
  "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
  "$env:LocalAppData\Google\Chrome\Application\chrome.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $chrome) { Write-Host "Chrome nao encontrado. Instale o Google Chrome."; exit 1 }

$perfil = Join-Path $env:USERPROFILE ".chrome-agendador\$Nome"
New-Item -ItemType Directory -Force -Path $perfil | Out-Null

$args = @("--remote-debugging-port=$Porta", "--user-data-dir=`"$perfil`"", "--no-first-run")
if ($SemJanela) { $args += "--headless=new"; $args += "about:blank" } else { $args += "--new-window"; $args += $Url }

if ($SemJanela) { Start-Process -FilePath $chrome -ArgumentList $args -WindowStyle Hidden }
else            { Start-Process -FilePath $chrome -ArgumentList $args }
Write-Host "Chrome '$Nome' aberto na porta $Porta. Perfil: $perfil"
