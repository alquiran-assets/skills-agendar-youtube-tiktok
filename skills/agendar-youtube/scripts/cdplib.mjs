// Biblioteca minima para controlar o Chrome pela porta de depuracao (CDP).
// Precisa do Node 22 ou mais novo (fetch e WebSocket nativos). Sem dependencias.
// Porta: variavel CDP_PORT (padrao 9222).
import fs from 'fs';

const PORT = process.env.CDP_PORT || '9222';

export async function attach() {
  const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
  const pages = list.filter(x => x.type === 'page');
  if (!pages.length) throw new Error(`Nenhuma aba encontrada na porta ${PORT}. Abra o Chrome com o script abrir-chrome.ps1 primeiro.`);
  const t = pages[pages.length - 1];
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  let id = 0; const pend = {};
  ws.onmessage = e => {
    const d = JSON.parse(e.data);
    if (d.id && pend[d.id]) pend[d.id](d);
    // aceita qualquer aviso/confirmacao do navegador (ex.: "sair da pagina?")
    if (d.method === 'Page.javascriptDialogOpening') {
      ws.send(JSON.stringify({ id: ++id, method: 'Page.handleJavaScriptDialog', params: { accept: true } }));
    }
  };
  await new Promise(r => ws.onopen = r);
  const send = (m, p = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: m, params: p })); });
  const ev = async expr => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    return r.result?.result?.value ?? r.result?.exceptionDetails?.text;
  };
  const shot = async f => {
    try {
      const s = await Promise.race([send('Page.captureScreenshot', { format: 'png' }), new Promise(r => setTimeout(() => r(null), 8000))]);
      if (s && s.result) fs.writeFileSync(f, Buffer.from(s.result.data, 'base64'));
    } catch (e) { /* print e opcional */ }
  };
  send('Page.enable');
  // Chrome sem janela (headless) e recusado pelo Studio; este user-agent normal resolve.
  send('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36' });
  // evita puxar a aba para a frente da tela do usuario
  send('Emulation.setFocusEmulationEnabled', { enabled: true });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  return { send, ev, shot, sleep, close: () => ws.close() };
}
