// Agenda UM video no YouTube Studio, pelo Chrome ja logado (porta de depuracao).
//
// Uso:
//   node agendar-video.mjs <video.mp4> <thumb.png|jpg> <informacoes.txt> <dia> <mes-abrev> <HH:MM> <print.png>
//
// Exemplo:
//   $env:YT_CHANNEL_ID="UCxxxxxxxxxxxxxxxxxxxxxx"
//   node agendar-video.mjs "C:\videos\v1\video.mp4" "C:\videos\v1\thumb.png" "C:\videos\v1\informacoes.txt" 6 dez 06:00 "C:\videos\v1\print.png"
//
// <mes-abrev> = como o Studio escreve o mes na lingua dele (pt-BR: jan fev mar abr mai jun jul ago set out nov dez).
// <HH:MM>     = hora no formato que o Studio mostra (pt-BR 24h: 06:00, 14:30).
//
// Variaveis de ambiente:
//   YT_CHANNEL_ID  (obrigatoria) ID do canal, comeca com UC. Esta em studio.youtube.com > Configuracoes > Canal > Configuracoes avancadas.
//   CDP_PORT       porta do Chrome (padrao 9222)
//   YT_USAR_TAGS   "1" para tambem preencher o campo Tags do Studio (padrao: nao preenche; as tags ficam so na descricao)
//   YT_IA          "sim" marca "conteudo alterado/sintetico" (padrao: nao marca)
//   DRAFT          texto do titulo de um rascunho ja enviado (reaproveita o rascunho em vez de subir de novo)
//
// Formato do informacoes.txt (veja exemplo/informacoes.txt):
//   linha 1: "TITULO: ..."   (maximo 100 caracteres)
//   linhas seguintes ate "TAGS:": descricao
//   depois de "TAGS:": tags separadas por virgula
//
// O script NAO publica na hora: ele sempre usa "Programar" com data e hora. Se a data/hora nao
// ficar exatamente como pedido, ele aborta antes de concluir.
import fs from 'fs';
import { attach } from './cdplib.mjs';

const [,, mp4, thumb, infoFile, day, mon, timeStr, shot = 'print.png'] = process.argv;
if (!mp4 || !thumb || !infoFile || !day || !mon || !timeStr) {
  console.log('Uso: node agendar-video.mjs <video.mp4> <thumb> <informacoes.txt> <dia> <mes-abrev> <HH:MM> <print.png>');
  process.exit(1);
}
const CHANNEL = process.env.YT_CHANNEL_ID;
if (!CHANNEL) { console.log('Defina YT_CHANNEL_ID (ID do canal, comeca com UC).'); process.exit(1); }
for (const f of [mp4, thumb, infoFile]) if (!fs.existsSync(f)) { console.log('Arquivo nao existe:', f); process.exit(1); }

// ---- le o informacoes.txt ----
const raw = fs.readFileSync(infoFile, 'utf8').replace(/\r/g, '');
const mTitle = raw.match(/^TITULO:\s*(.+)$/mi);
if (!mTitle) { console.log('informacoes.txt sem linha "TITULO: ..."'); process.exit(1); }
const title = mTitle[1].trim();
if (title.length > 100) { console.log(`ABORTA: titulo com ${title.length} caracteres (maximo 100). Encurte no txt.`); process.exit(1); }
const afterTitle = raw.slice(raw.indexOf(mTitle[0]) + mTitle[0].length);
const [descRaw, tagsRaw = ''] = afterTitle.split(/^TAGS:\s*$/mi);
const tags = tagsRaw.trim().replace(/\n/g, ' ');
// por padrao as tags vao dentro da descricao, numa linha "Tags - ..."
const desc = (descRaw.trim() + (tags && process.env.YT_USAR_TAGS !== '1' ? `\n\nTags - ${tags}` : '')).trim();

const c = await attach();
// janela pequena quebra o layout do Studio: emula tela grande
await c.send('Emulation.setDeviceMetricsOverride', { width: 1400, height: 900, deviceScaleFactor: 1, mobile: false });

const key = async (k, code, vk, mod = 0) => {
  await c.send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code, windowsVirtualKeyCode: vk, modifiers: mod });
  await c.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk, modifiers: mod });
};
async function realClick(sel) {
  const p = await c.ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;const r=e.getBoundingClientRect();return JSON.stringify({x:r.x+r.width/2,y:r.y+r.height/2})})()`);
  if (!p) return false;
  const { x, y } = JSON.parse(p);
  for (const t of ['mouseMoved', 'mousePressed', 'mouseReleased']) await c.send('Input.dispatchMouseEvent', { type: t, x, y, button: 'left', clickCount: 1 });
  return true;
}
async function setText(sel, text) {
  await realClick(sel); await c.sleep(300);
  await c.ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});e.focus();document.execCommand('selectAll');document.execCommand('delete');})()`);
  await c.send('Input.insertText', { text });
}
async function fileInput(selector, file) {
  await c.send('DOM.enable');
  const doc = await c.send('DOM.getDocument', { depth: -1, pierce: true });
  const q = await c.send('DOM.querySelector', { nodeId: doc.result.root.nodeId, selector });
  await c.send('DOM.setFileInputFiles', { nodeId: q.result.nodeId, files: [file] });
}

// 1) envia o video (ou abre o rascunho)
await c.send('Page.enable');
if (process.env.DRAFT) {
  await c.send('Page.navigate', { url: `https://studio.youtube.com/channel/${CHANNEL}/videos/upload?filter=%5B%5D&sort=%7B%22columnType%22%3A%22date%22%2C%22sortOrder%22%3A%22DESCENDING%22%7D` });
  await c.sleep(10000);
  console.log('abrir rascunho', await c.ev(`(()=>{const r=[...document.querySelectorAll('ytcp-video-row')].find(r=>r.innerText.includes(${JSON.stringify(process.env.DRAFT)}));if(!r)return 'sem linha';const b=[...r.querySelectorAll('ytcp-button, button')].find(b=>/rascunho|draft/i.test(b.innerText));if(!b)return 'sem botao';b.click();return 'ok'})()`));
} else {
  await c.send('Page.navigate', { url: `https://studio.youtube.com/channel/${CHANNEL}/videos/upload?d=ud` });
  await c.sleep(8000);
  await fileInput('input[type=file]', mp4);
  await c.sleep(14000);
}
for (let i = 0; i < 30; i++) {
  const ok = await c.ev(`!!document.querySelector('ytcp-social-suggestions-textbox#title-textarea #textbox') && !!document.querySelector('[name="REMIX_SOURCE_OPTION_OPT_IN"]')`);
  if (ok) break; await c.sleep(2000);
}

// 2) detalhes: titulo, descricao, thumb, "nao e para criancas"
for (let t = 0; t < 6; t++) {
  await setText('ytcp-social-suggestions-textbox#title-textarea #textbox', title);
  await c.sleep(2500);
  const cur = await c.ev(`document.querySelector('ytcp-social-suggestions-textbox#title-textarea #textbox').innerText.trim()`);
  if (cur === title) break;
}
await setText('ytcp-social-suggestions-textbox#description-textarea #textbox', desc);
await c.sleep(500);
await fileInput('input[type=file][accept*="image"]', thumb);
await c.sleep(3500);
const ia = process.env.YT_IA === 'sim' ? 'VIDEO_HAS_ALTERED_CONTENT_YES' : 'VIDEO_HAS_ALTERED_CONTENT_NO';
await c.ev(`for(const n of ['VIDEO_MADE_FOR_KIDS_NOT_MFK','VIDEO_PAID_PRODUCT_PLACEMENT_NO','${ia}']){const r=document.querySelector('[name="'+n+'"]'); if(r){r.scrollIntoView({block:'center'}); r.click();}}`);
await c.sleep(600);
if (process.env.YT_USAR_TAGS === '1' && tags) {
  await c.ev(`document.querySelector('#tags-container input').scrollIntoView()`);
  await c.ev(`document.querySelector('#tags-container input').focus()`);
  await c.send('Input.insertText', { text: tags });
  await key('Enter', 'Enter', 13);
  await c.sleep(1500);
}
// o titulo as vezes volta ao nome do arquivo: confere de novo
for (let t = 0; t < 6; t++) {
  const cur2 = await c.ev(`document.querySelector('ytcp-social-suggestions-textbox#title-textarea #textbox').innerText.trim()`);
  if (cur2 === title) break;
  await setText('ytcp-social-suggestions-textbox#title-textarea #textbox', title); await c.sleep(3000);
}
const chk = await c.ev(`JSON.stringify({title:document.querySelector('ytcp-social-suggestions-textbox#title-textarea #textbox').innerText.trim(), marcados:[...document.querySelectorAll('tp-yt-paper-radio-button')].filter(r=>r.getAttribute('aria-checked')==='true').map(r=>r.getAttribute('name'))})`);
console.log('detalhes', chk);
let tituloAtual = ''; try { tituloAtual = JSON.parse(chk).title; } catch (e) {}
if (tituloAtual !== title) { console.log('ABORTA: titulo nao aplicado'); await c.shot(shot); process.exit(3); }

// 3) avanca ate Visibilidade e escolhe Programar
for (let i = 0; i < 3; i++) { await c.ev(`document.querySelector('#next-button').click()`); await c.sleep(2500); }
await c.ev(`document.querySelector('#second-container-expand-button').click()`); await c.sleep(1500);
// data: clique REAL do mouse no calendario (digitar a data falha)
await realClick('#datepicker-trigger'); await c.sleep(3000);
const rectJs = `(()=>{const e=[...document.querySelectorAll('ytcp-scrollable-calendar .calendar-day')].find(e=>e.textContent.trim()===${JSON.stringify(String(day))}&&!e.classList.contains('disabled'));if(!e)return null;e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return JSON.stringify({x:r.x+r.width/2,y:r.y+r.height/2})})()`;
let pp = await c.ev(rectJs); console.log('dia no calendario', pp);
for (let k = 0; k < 4 && !pp; k++) { await realClick('#datepicker-trigger'); await c.sleep(3000); pp = await c.ev(rectJs); console.log('tentando de novo', pp); }
if (pp) { const { x, y } = JSON.parse(pp); for (const t of ['mouseMoved', 'mousePressed', 'mouseReleased']) await c.send('Input.dispatchMouseEvent', { type: t, x, y, button: 'left', clickCount: 1 }); }
await c.sleep(1500);
// hora: abre a lista e clica no item
await c.ev(`(()=>{const i=document.querySelector('#time-of-day-container input'); i.click(); i.focus();})()`);
await c.sleep(1200);
const okHora = await c.ev(`(()=>{const e=[...document.querySelectorAll('*')].filter(x=>x.children.length===0&&x.textContent.trim()===${JSON.stringify(timeStr)}&&x.tagName!=='INPUT');if(!e.length)return 'nenhum';const it=e[0].closest('tp-yt-paper-item')||e[0];it.scrollIntoView({block:'center'});it.click();return 'ok'})()`);
await c.sleep(800);
const st = await c.ev(`JSON.stringify({date:document.querySelector('#datepicker-trigger')?.innerText.replace(/\\s+/g,' ').trim(), time:document.querySelector('#time-of-day-container input')?.value})`);
console.log('agenda', okHora, st);
const sj = JSON.parse(st);
if (!sj.date || !sj.date.startsWith(`${day} de ${mon}.`) || sj.time !== timeStr) {
  console.log('ABORTA: data/hora diferente do pedido, nada foi concluido'); await c.shot(shot); process.exit(2);
}
// nao precisa esperar a verificacao de direitos do YouTube: so o botao Programar liberar
for (let i = 0; i < 60; i++) {
  const dis = await c.ev(`(()=>{const b=document.querySelector('#done-button');return !b||b.hasAttribute('disabled')||b.getAttribute('aria-disabled')==='true'})()`);
  if (!dis) break; await c.sleep(5000);
}
await c.shot(shot.replace(/\.png$/, '-antes.png'));
await c.ev(`[...document.querySelectorAll('button,ytcp-button')].find(b=>b.innerText.trim()==='Ok')?.click()`);
await c.ev(`document.querySelector('#done-button').click()`);
await c.sleep(6000);
console.log(await c.ev(`(document.querySelector('ytcp-video-share-dialog, ytcp-uploads-still-processing-dialog, tp-yt-paper-dialog')||document.body).innerText.replace(/\\s+/g,' ').slice(0,250)`));
await c.shot(shot);
process.exit(0);
