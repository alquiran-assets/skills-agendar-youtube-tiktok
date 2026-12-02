# Skills do Claude Code: agendar vídeos no YouTube e no TikTok

Duas skills prontas para o Claude Code agendar (programar data e hora) vídeos no **YouTube Studio** e no **TikTok Studio**, usando o seu próprio login.

Como funciona: o script abre um **Chrome separado** do seu Chrome pessoal (com um perfil só para isso). Você faz login **uma vez** na conta do canal / do TikTok. A partir daí o Claude controla esse Chrome e agenda os vídeos sozinho. Nenhuma senha vai em arquivo nem no chat.

## Instalar (3 passos)

1. Instale: [Claude Code](https://claude.com/claude-code), [Node.js 22+](https://nodejs.org), [Python 3.10+](https://www.python.org) e o Google Chrome.
2. Baixe este repositório e rode no PowerShell, dentro da pasta:
   ```powershell
   .\instalar.ps1
   ```
   Isso copia as skills para `%USERPROFILE%\.claude\skills\` e instala o `playwright` do Python.
3. Reinicie o Claude Code. Pronto: peça "agenda esse vídeo no YouTube para dia 6 às 06:00" ou "agenda esses Shorts no TikTok".

## Primeiro uso: login (uma vez por conta)

- **YouTube:** `.\skills\agendar-youtube\scripts\abrir-chrome.ps1 -Nome meu-canal -Porta 9222` → faça login na conta do canal na janela que abrir.
- **TikTok:** `.\skills\agendar-tiktok\scripts\abrir-chrome.ps1 -Nome minha-conta-tiktok -Porta 9226` → faça login no TikTok na janela que abrir.

O login fica salvo em `%USERPROFILE%\.chrome-agendador\<nome>`. Para outra conta, use outro `-Nome` e outra `-Porta`.

## O que o Claude precisa de você

- **YouTube:** o ID do canal (começa com `UC`; Studio > Configurações > Canal > Configurações avançadas) e, por vídeo, uma pasta com `video.mp4`, `thumb.png` e `informacoes.txt` (modelo em `skills/agendar-youtube/exemplo/`).
- **TikTok:** o vídeo, a descrição (texto + hashtags), dia e hora, e a capa (opcional).

## Cuidados

- Só agenda quando você mandar. **Nunca publica na hora.**
- O Studio e o TikTok mudam a tela de vez em quando. Se um script falhar, as skills explicam como o Claude acha e conserta só o ponto que quebrou.
- As telas esperadas estão em **português do Brasil**. Em outro idioma, ajuste os textos (está explicado em cada `SKILL.md`).
- Respeite as regras de cada plataforma (limite de uploads, 15 min de antecedência no TikTok etc.).

## Estrutura

```
skills/
  agendar-youtube/   SKILL.md + scripts (cdplib.mjs, agendar-video.mjs, abrir-chrome.ps1) + exemplo/
  agendar-tiktok/    SKILL.md + scripts (agendar_short.py, abrir-chrome.ps1) + exemplo/
instalar.ps1
```
