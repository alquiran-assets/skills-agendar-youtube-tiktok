# Instala as skills no Claude Code (pasta do usuario) e o playwright do Python.
$ErrorActionPreference = "Stop"
$origem  = Join-Path $PSScriptRoot "skills"
$destino = Join-Path $env:USERPROFILE ".claude\skills"
New-Item -ItemType Directory -Force -Path $destino | Out-Null
foreach ($s in Get-ChildItem $origem -Directory) {
  $alvo = Join-Path $destino $s.Name
  if (Test-Path $alvo) { Write-Host "Ja existe, atualizando por cima: $alvo" }
  Copy-Item -Path $s.FullName -Destination $destino -Recurse -Force
  Write-Host "Instalada: $($s.Name)"
}
try { python -m pip install --quiet playwright; Write-Host "playwright instalado" } catch { Write-Host "Instale o Python e rode: pip install playwright" }
try { $v = (node -v); Write-Host "Node $v" } catch { Write-Host "Instale o Node.js 22 ou mais novo" }
Write-Host "Pronto. Reinicie o Claude Code."
