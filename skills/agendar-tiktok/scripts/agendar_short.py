"""Agenda UM video (Short) no TikTok Studio, pelo Chrome ja logado (porta de depuracao).

Uso:
  python agendar_short.py --video "C:/videos/short1.mp4" --descricao "Meu titulo #fy #foryou #fyp" \
      --dia 25 --mes 12 --hora 8 [--capa "C:/videos/capa.jpg"] [--ano 2026] [--print print.png]

Instalacao (uma vez):
  pip install playwright        (nao precisa baixar navegador: usa o Chrome que ja esta aberto)

Variaveis de ambiente:
  CDP_PORT   porta do Chrome da conta de TikTok (padrao 9226)

IMPORTANTE (leia):
  * A tela do TikTok Studio e em portugues (botoes "Programar", "Agendar", "Editar capa"...).
    Se o seu TikTok estiver em outro idioma, troque os textos na secao TEXTOS abaixo.
  * O calendario e clicado por COORDENADA com a janela em 1400x1300 (o script ja ajusta o tamanho).
    Se a mensagem final for "BADTIME", o TikTok mudou o layout: rode com --calibrar, olhe o print do
    calendario aberto e ajuste COLS_X, ROW0_Y, ROW_H e SETA_PROX_MES abaixo.
  * So conta como AGENDADO quando a URL vira /tiktokstudio/content depois do clique em Agendar.
  * Nunca clica em "Publicar agora".
"""
import argparse, datetime, io, os, re, sys

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace", line_buffering=True)
from playwright.sync_api import sync_playwright

# ---------------- TEXTOS (idioma do TikTok Studio) ----------------
T_ENVIADO = "Enviado"            # aparece quando o upload termina
T_ENTENDI = "Entendi"            # aviso que as vezes aparece
T_EDITAR_CAPA = "Editar capa"
T_CARREGAR_CAPA = "Carregar capa"
T_SALVAR = "Salvar"
T_PROGRAMAR = "Programar"
T_AGENDAR = "Agendar"

# ---------------- COORDENADAS DO CALENDARIO (viewport 1400x1300) ----------------
COLS_X = [334, 384, 433, 483, 533, 583, 632]   # x de domingo a sabado
ROW0_Y, ROW_H = 835, 36                        # y da 1a linha de dias e altura de cada linha
CAMPO_DATA = (580, 1030)                       # clique que abre o calendario
CAMPO_HORA = (380, 1030)                       # clique que abre a lista de horas
CLIQUE_FORA = (900, 1100)                      # clique em area vazia (fecha listas)
SETA_PROX_MES = (643, 739)                     # seta "proximo mes" do calendario

ap = argparse.ArgumentParser()
ap.add_argument("--video", required=True)
ap.add_argument("--descricao", required=True, help="texto + hashtags do TikTok")
ap.add_argument("--dia", type=int, required=True)
ap.add_argument("--mes", type=int, required=True)
ap.add_argument("--hora", type=int, required=True, help="hora cheia, 0 a 23 (os minutos ficam :00)")
ap.add_argument("--ano", type=int, default=datetime.date.today().year)
ap.add_argument("--capa", default=None, help="imagem de capa (opcional)")
ap.add_argument("--print", dest="print_", default="tiktok-print.png")
ap.add_argument("--calibrar", action="store_true", help="so abre o calendario e tira print, nao agenda")
a = ap.parse_args()

assert os.path.isfile(a.video), f"Video nao existe: {a.video}"
if a.capa: assert os.path.isfile(a.capa), f"Capa nao existe: {a.capa}"

# posicao do dia no calendario (semana comeca no domingo)
primeiro = datetime.date(a.ano, a.mes, 1)
off = primeiro.isoweekday() % 7
idx = off + a.dia - 1
DAYX = COLS_X[idx % 7]
DAYY = ROW0_Y + ROW_H * (idx // 7)
hoje = datetime.date.today()
meses_a_frente = (a.ano - hoje.year) * 12 + (a.mes - hoje.month)

with sync_playwright() as p:
    b = p.chromium.connect_over_cdp(f"http://127.0.0.1:{os.environ.get('CDP_PORT', '9226')}")
    pg = None
    for c in b.contexts:
        for x in c.pages:
            if "tiktok" in x.url:
                pg = x
    if pg is None:
        pg = b.contexts[0].new_page()
    pg.set_viewport_size({"width": 1400, "height": 1300})
    pg.goto("https://www.tiktok.com/tiktokstudio/upload")
    pg.wait_for_timeout(5000)
    if "login" in pg.url:
        sys.exit("Sem login no TikTok. Abra o Chrome com abrir-chrome.ps1, faca login e rode de novo.")

    pg.set_input_files("input[type=file]", a.video)
    pg.wait_for_selector(f"text={T_ENVIADO}", timeout=180000)
    pg.wait_for_timeout(3000)
    try:
        pg.get_by_text(T_ENTENDI).click(timeout=2000)
    except Exception:
        pass

    # descricao
    ed = pg.locator("div[contenteditable=true]").first
    ed.click(); pg.keyboard.press("Control+A"); pg.keyboard.press("Delete")
    pg.keyboard.type(a.descricao, delay=20)
    pg.wait_for_timeout(1000)
    pg.keyboard.press("Escape")

    # capa (opcional)
    if a.capa:
        pg.get_by_text(T_EDITAR_CAPA).first.click(); pg.wait_for_timeout(3000)
        with pg.expect_file_chooser(timeout=8000) as fc:
            pg.get_by_text(T_CARREGAR_CAPA).click()
        fc.value.set_files(a.capa); pg.wait_for_timeout(4000)
        pg.get_by_role("button", name=T_SALVAR, exact=True).click(); pg.wait_for_timeout(3000)

    # programar: data
    pg.get_by_text(T_PROGRAMAR, exact=True).first.click(); pg.wait_for_timeout(1500)
    pg.mouse.click(*CLIQUE_FORA); pg.wait_for_timeout(500)
    pg.mouse.click(*CAMPO_DATA); pg.wait_for_timeout(1000)
    for _ in range(max(0, meses_a_frente)):
        pg.mouse.click(*SETA_PROX_MES); pg.wait_for_timeout(800)
    if a.calibrar:
        pg.screenshot(path=a.print_)
        print("Print do calendario salvo em", a.print_, "| clique calculado do dia:", (DAYX, DAYY))
        sys.exit(0)
    pg.mouse.click(DAYX, DAYY); pg.wait_for_timeout(800)

    def achar_input(rx):
        for e in pg.locator("input").all():
            v = e.get_attribute("value") or ""
            try:
                v = e.input_value()
            except Exception:
                pass
            if re.fullmatch(rx, v):
                return e

    hora_txt = f"{a.hora:02d}:00"
    # programar: hora (a lista rola; clica no item da hora e depois no "00" dos minutos)
    for _ in range(3):
        pg.mouse.click(*CLIQUE_FORA); pg.wait_for_timeout(500)
        pg.mouse.click(*CAMPO_HORA); pg.wait_for_timeout(1000)
        listas = pg.locator(".tiktok-timepicker-option-list")
        listas.nth(0).locator(".tiktok-timepicker-option-item", has_text=f"{a.hora:02d}").first.click(); pg.wait_for_timeout(700)
        listas.nth(1).locator(".tiktok-timepicker-option-item", has_text="00").first.click(); pg.wait_for_timeout(700)
        if achar_input(r"\d\d:\d\d").input_value() == hora_txt:
            break
    pg.mouse.click(*CLIQUE_FORA); pg.wait_for_timeout(500)

    data_lida = achar_input(r"\d{4}-\d\d-\d\d").input_value()
    hora_lida = achar_input(r"\d\d:\d\d").input_value()
    ok = hora_lida == hora_txt and data_lida == f"{a.ano}-{a.mes:02d}-{a.dia:02d}"
    print("CONFERE" if ok else "BADTIME", "| data:", data_lida, "| hora:", hora_lida)

    pg.set_viewport_size({"width": 1400, "height": 2200}); pg.wait_for_timeout(1000)
    pg.screenshot(path=a.print_)
    print("descricao no campo:", ed.inner_text())
    pg.set_viewport_size({"width": 1400, "height": 1300}); pg.wait_for_timeout(1000)
    if not ok:
        sys.exit("Data/hora diferente do pedido. NADA foi agendado. Veja o print e rode --calibrar.")

    pg.get_by_role("button", name=T_AGENDAR, exact=True).click()
    pg.wait_for_url("**/tiktokstudio/content**", timeout=120000)
    pg.wait_for_timeout(2000)
    print("AGENDADO", a.dia, a.mes, hora_txt, "|", pg.url)
