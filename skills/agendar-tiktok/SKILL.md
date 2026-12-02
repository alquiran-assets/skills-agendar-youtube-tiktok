---
name: agendar-tiktok
description: Usar quando o dono pedir para AGENDAR (programar data e hora) um ou vários vídeos/Shorts no TikTok Studio. Abre um Chrome separado já logado na conta do TikTok (porta de depuração), envia o mp4, escreve a descrição, troca a capa, escolhe Programar + dia + hora e só dá como agendado quando o TikTok Studio salva. Nunca clica em "Publicar agora".
---

# Agendar vídeo no TikTok Studio

Método validado em lote (dezenas de Shorts, vários por dia). **Repita este método; não invente abordagem nova.**

## Regras (valem sempre)
1. **Só agendar quando o dono mandar**, com dia e hora. **Nunca clicar em "Publicar agora".**
2. **Conferir a conta certa** antes (cada conta de TikTok tem o seu perfil e a sua porta). Nunca misturar contas.
3. **Nunca pedir senha no chat nem gravar senha em arquivo.** O dono faz o login na janela do Chrome de automação, uma vez.
4. **Só vale como agendado** quando a URL vira `/tiktokstudio/content` depois de clicar em Agendar. O script já espera isso. Antes de dizer "agendei", conferir a lista em Publicações.
5. O TikTok exige **15 minutos de antecedência** mínima para programar; o horário aparece no fuso da conta.
6. Descrição padrão: o dono define (ex.: `<título> #fy #foryou #fyp`, máx. 2 linhas, 3 hashtags). Perguntar uma vez e repetir.
7. Marcar "conteúdo gerado por IA" só se o dono mandar (o script não mexe nisso).
8. Um vídeo por vez; em lote, rodar em sequência e **parar no primeiro erro**. Não duplicar: conferir Publicações antes de refazer.
9. **Nunca apagar** nada do dono; se sobrar duplicado, avisar.

## Preparação (uma vez)
- Python 3.10+ e `pip install playwright` (não precisa baixar navegador do Playwright; ele usa o Chrome aberto).
- Abrir o Chrome de automação da conta (perfil próprio):
  ```powershell
  .\scripts\abrir-chrome.ps1 -Nome minha-conta-tiktok -Porta 9226
  ```
  Na primeira vez o dono **faz login no TikTok** nessa janela. O login fica salvo no perfil.
  Não use o navegador de teste do Claude para logar: o Google/TikTok bloqueia login por "software automatizado". Por isso a janela é um Chrome normal, aberto por este script.

## Agendar um vídeo
```powershell
$env:CDP_PORT = "9226"
python .\scripts\agendar_short.py --video "C:\shorts\short1.mp4" --descricao "Meu título #fy #foryou #fyp" --dia 25 --mes 12 --hora 8 --capa "C:\shorts\capa1.jpg"
```
- `--hora` é a hora cheia (0 a 23); os minutos ficam `:00`.
- `--capa` é opcional (imagem vertical 9:16).
- O script confere data e hora lidas da tela. Se diferentes do pedido, imprime `BADTIME` e **não agenda nada**.

## Em lote
Chamar o script uma vez por vídeo, em sequência, com os horários que o dono passou (ex.: das 08:00 às 20:00, de 2 em 2 horas). Parar no primeiro erro, avisar qual vídeo falhou e esperar o dono.

## Se `BADTIME` ou o clique errar o dia
O calendário é clicado por **coordenada** com a janela em 1400x1300, calibrada no layout em português de 2026. Se o TikTok mudou o layout ou o idioma:
1. Rodar com `--calibrar` (abre o calendário e salva um print sem agendar).
2. Olhar o print e ajustar `COLS_X`, `ROW0_Y`, `ROW_H`, `CAMPO_DATA`, `CAMPO_HORA`, `SETA_PROX_MES` no topo de `scripts/agendar_short.py`.
3. Se o idioma for outro, trocar os textos da seção `TEXTOS` (Programar, Agendar, Editar capa...).
Ajuste só o que quebrou.

## Depois de agendar
Avisar o dono em 1 ou 2 frases: quais ficaram agendados (dia/hora) e quais falharam.
