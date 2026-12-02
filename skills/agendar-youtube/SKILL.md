---
name: agendar-youtube
description: Usar quando o dono pedir para AGENDAR (programar data e hora) um ou vários vídeos no YouTube Studio. Abre um Chrome separado já logado na conta do canal (porta de depuração), envia o mp4, preenche título, descrição, thumbnail e "não é para crianças", escolhe Programar + dia + hora e confere antes de concluir. Nunca publica na hora.
---

# Agendar vídeo no YouTube Studio

Método validado em lote (26 vídeos, um por dia às 06:00). **Repita este método; não invente abordagem nova.** Só mexa no que realmente quebrar.

## Regras (valem sempre)
1. **Só agendar quando o dono mandar**, com data e hora. Nunca publicar na hora, nunca mudar visibilidade de outro vídeo.
2. **Confirmar o canal certo** antes de enviar (o ID do canal vai em `YT_CHANNEL_ID`). Nunca misturar canais/contas.
3. **Nunca pedir senha no chat nem gravar senha em arquivo.** O login é feito pelo próprio dono, uma vez, na janela do Chrome de automação.
4. **Nunca apagar** rascunho, vídeo ou arquivo do dono. Se sobrar rascunho duplicado no Studio, só avisar.
5. Título com **no máximo 100 caracteres** (o Studio recusa mais). Se passar, parar e devolver ao dono; não cortar sozinho.
6. Não esperar a "verificação de direitos" do YouTube: esperar só o botão **Programar** liberar e clicar.
7. Um vídeo por vez (PC não pode ficar a 100%). Em lote, rodar em sequência e **parar no primeiro erro**.

## Preparação (uma vez)
- Node 22 ou mais novo (`node -v`) e Google Chrome instalado.
- Abrir o Chrome de automação (perfil próprio, separado do Chrome pessoal):
  ```powershell
  .\scripts\abrir-chrome.ps1 -Nome meu-canal -Porta 9222
  ```
  Na primeira vez abre uma janela no YouTube Studio: **o dono faz login na conta do canal**. O login fica salvo no perfil. Nas próximas vezes pode abrir escondido com `-SemJanela` (o `cdplib.mjs` já ajusta o user-agent que o Studio exige nesse modo).
- Descobrir o `YT_CHANNEL_ID` (começa com `UC`): Studio > Configurações > Canal > Configurações avançadas. Ou abrir o Studio e ler a URL `studio.youtube.com/channel/UC.....`.
- Fechar só o Chrome de automação quando acabar (processos `chrome.exe` cuja linha de comando tem `.chrome-agendador`). **Nunca fechar o Chrome pessoal do dono.**

## Arquivos de cada vídeo
Uma pasta por vídeo com: `video.mp4`, `thumb.png` (ou jpg) e `informacoes.txt` no formato de `exemplo/informacoes.txt`:
```
TITULO: <título, máx 100 caracteres>
<descrição, várias linhas, hashtags aqui se quiser>

TAGS:
tag um, tag dois
```
Por padrão as tags vão **dentro da descrição** (linha `Tags - ...`) e o campo Tags do Studio fica vazio. Para preencher o campo Tags também: `YT_USAR_TAGS=1`.

## Agendar um vídeo
```powershell
$env:YT_CHANNEL_ID = "UCxxxxxxxxxxxxxxxxxxxxxx"
node .\scripts\agendar-video.mjs "C:\videos\v1\video.mp4" "C:\videos\v1\thumb.png" "C:\videos\v1\informacoes.txt" 6 dez 06:00 "C:\videos\v1\print.png"
```
Argumentos: dia, mês abreviado **como o Studio escreve** (pt-BR: `jan fev mar abr mai jun jul ago set out nov dez`), hora `HH:MM`, caminho do print.

Variáveis opcionais: `CDP_PORT` (porta, padrão 9222), `YT_IA=sim` (marca "conteúdo alterado/sintético"; padrão **não** marca), `DRAFT="texto do título"` (reaproveita rascunho já enviado).

## O que o script faz (e por que)
- Emula tela 1400x900: janela pequena quebra o layout do Studio.
- Data: **clique real do mouse** no calendário (digitar a data falha).
- Hora: abre a lista e clica no item (digitar falha).
- Confere título, data e hora lidos da tela. Se diferente do pedido, **aborta** (código 2 ou 3) sem concluir e salva print.
- Marca: não é para crianças, sem promoção paga, IA conforme `YT_IA`.
- Termina clicando em Programar e salva `print.png`.

## Depois de agendar
- Conferir no Studio (Conteúdo > Programados) que apareceu com a data/hora certas.
- Avisar o dono em 1 ou 2 frases: quais ficaram agendados e quais falharam. Sem relatório longo.

## Se quebrar
O Studio muda de vez em quando. Tire print (`Page.captureScreenshot`), veja qual seletor mudou e ajuste **só aquele ponto** em `scripts/agendar-video.mjs`. Seletores usados: `ytcp-social-suggestions-textbox#title-textarea`, `#description-textarea`, `input[type=file]`, `[name="VIDEO_MADE_FOR_KIDS_NOT_MFK"]`, `#next-button`, `#second-container-expand-button`, `#datepicker-trigger`, `ytcp-scrollable-calendar .calendar-day`, `#time-of-day-container input`, `#done-button`.
