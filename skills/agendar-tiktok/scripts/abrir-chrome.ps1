# Abre um Chrome SEPARADO do seu Chrome pessoal, com porta de depuracao, para o Claude controlar o TikTok Studio.
# Voce faz login UMA vez nessa janela e o login fica salvo na pasta do perfil (nada de senha em arquivo).
# Use um perfil/porta por conta de TikTok.
#
# Uso:
#   .\abrir-chrome.ps1 -Nome minha-conta-tiktok -Porta 9226
#   .\abrir-chrome.ps1 -Nome minha-conta-tiktok -Porta 9226 -SemJanela   # depois do login feito; roda escondido
param(
  [Parameter(Mandatory=$true)][string]$Nome,
  [int]$Porta = 9226,
  [string]$Url = "https://www.tiktok.com/tiktokstudio/upload",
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
