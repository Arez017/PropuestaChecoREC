"""Pruebas de punta a punta de Checo REC (navegador real con Playwright).

Uso:
    pip install playwright
    playwright install chromium
    python tests/e2e.py

Variables opcionales:
    CHECO_URL    dirección a probar (por defecto, index.html de esta carpeta)
    CHROME_PATH  ruta de un Chrome ya instalado (por defecto usa el de Playwright)
"""
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
URL = os.environ.get("CHECO_URL") or ROOT.joinpath("index.html").as_uri()
CHROME = os.environ.get("CHROME_PATH") or None
results, errors = [], []


def ok(name, cond, extra=""):
    results.append((name, bool(cond), str(extra)))


def state(page):
    return page.evaluate("JSON.parse(localStorage.getItem('checorec.v1'))")


def video(page, title):
    return next(v for v in state(page)["videos"] if v["title"] == title)


def drag(page, src, dst):
    """Arrastra con el mouse llevando antes el origen a la vista."""
    src.scroll_into_view_if_needed()
    a = src.bounding_box()
    b = dst.bounding_box()
    page.mouse.move(a["x"] + a["width"] / 2, a["y"] + min(a["height"] / 2, 30))
    page.mouse.down()
    page.mouse.move(a["x"] + a["width"] / 2 + 8, a["y"] + 38, steps=3)
    page.mouse.move(b["x"] + b["width"] / 2, b["y"] + min(b["height"] / 2, 60), steps=14)
    page.mouse.up()
    page.wait_for_timeout(300)


def no_hscroll(page):
    return page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1")


def run(p):
    br = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox"])
    ctx = br.new_context(viewport={"width": 1280, "height": 900}, accept_downloads=True)
    page = ctx.new_page()
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(URL)
    page.wait_for_timeout(500)

    # --- Hoy y alertas (datos de ejemplo)
    ok("hoy: saludo con el nombre", "Checo" in page.inner_text("h1"))
    ok("hoy: banner de datos de ejemplo", page.locator(".banner").count() == 1)
    side = page.inner_text(".stack-col:nth-child(2)")
    ok("alerta: choque de horario", "Choque de horario" in side)
    ok("alerta: grabación sin marcar", "sin marcar como grabado" in side)

    # --- Calendario mes: arrastrar un chip y deshacer
    page.goto(URL + "#calendario")
    page.wait_for_timeout(300)
    title = "Promo 2x1 de los jueves"
    before = video(page, title)["date"]
    dates = page.eval_on_selector_all(".day", "els => els.map(e => e.dataset.date)")
    i = dates.index(before)
    target = dates[i + 1] if i + 1 < len(dates) else dates[i - 1]
    drag(page, page.locator(".chip", has_text="Promo 2").first, page.locator(f'.day[data-date="{target}"]'))
    ok("calendario: arrastrar chip cambia la fecha", video(page, title)["date"] == target, f"{before} -> {video(page, title)['date']}")
    ok("calendario: aviso con Deshacer", "Deshacer" in page.inner_text("#toast"))
    page.click("#toast .btn")
    page.wait_for_timeout(200)
    ok("calendario: Deshacer restaura", video(page, title)["date"] == before)
    page.locator(".chip", has_text="Promo 2").first.click()
    page.wait_for_timeout(200)
    ok("calendario: clic en chip abre el formulario", page.locator("#dlg[open] #f-video").count() == 1)
    page.click("#dlg [data-action=close]")

    # --- Semana: de la bandeja a un día
    page.click("[data-action=cal-mode][data-mode=semana]")
    page.wait_for_timeout(250)
    card = page.locator(".tray .wcard").first
    name = card.locator("b").inner_text()
    col = page.locator(".wcol").nth(4)
    drag(page, card, col)
    ok("semana: bandeja -> día asigna fecha", video(page, name)["date"] == col.get_attribute("data-drop").split(":")[1], name)

    # --- Contratos y cobros
    page.goto(URL + "#contratos")
    page.wait_for_timeout(300)
    ok("contratos: 4 de ejemplo", page.locator(".ccard").count() == 4)
    paid0 = sum(c["paid"] for c in state(page)["contracts"])
    page.locator(".ccard [data-action=pay]").first.click()
    page.fill("#f-pay input[name=amt]", "100")
    page.click("#f-pay button[type=submit]")
    page.wait_for_timeout(250)
    ok("cobros: registrar 100 suma 100", sum(c["paid"] for c in state(page)["contracts"]) - paid0 == 100)

    # --- Tablero de videos
    page.goto(URL + "#videos")
    page.wait_for_timeout(300)
    drag(page, page.locator(".kcard", has_text="Calentamiento exprés").first, page.locator('.kcol[data-drop="stage:publicado"] header'))
    ok("videos: arrastrar a Publicado", video(page, "Calentamiento exprés")["stage"] == "publicado")
    page.locator(".kcard", has_text="Cierre de campaña").first.locator(".adv").click()
    page.wait_for_timeout(200)
    ok("videos: botón Pasar a la siguiente etapa", video(page, "Cierre de campaña")["stage"] == "grabar")

    # --- Empezar de cero, crear contrato y detectar choque
    page.goto(URL + "#hoy")
    page.wait_for_timeout(200)
    page.click("[data-action=clear-demo]")
    page.wait_for_timeout(250)
    ok("demo: se borran los ejemplos", len(state(page)["contracts"]) == 0)
    ok("demo: aparece el tutorial", page.locator(".onboard").count() == 1)
    page.click(".onboard [data-action=new-contract]")
    page.fill("input[name=client]", "Tienda Andina")
    page.fill("input[name=total]", "4")
    page.fill("input[name=amount]", "2800")
    page.click("#f-contract button[type=submit]")
    page.wait_for_timeout(300)
    s = state(page)
    ok("contrato nuevo crea sus 4 videos", len(s["contracts"]) == 1 and len(s["videos"]) == 4, f'{len(s["contracts"])}/{len(s["videos"])}')
    for nombre, ini, fin in (("Choque A", "10:00", "12:00"), ("Choque B", "11:00", "13:00")):
        page.click("aside [data-action=new-video]")
        page.fill("#f-video input[name=title]", nombre)
        page.fill("#f-video input[name=date]", "2030-01-15")
        page.fill("#f-video input[name=start]", ini)
        page.fill("#f-video input[name=end]", fin)
        page.wait_for_timeout(100)
        if nombre == "Choque B":
            ok("formulario avisa el choque", "Choca con" in page.inner_text("#v-hint"), page.inner_text("#v-hint"))
        page.click("#f-video button[type=submit]")
        page.wait_for_timeout(250)
    ok("al guardar avisa el choque", "choca" in page.inner_text("#toast").lower())

    # --- Ajustes y respaldo
    page.goto(URL + "#ajustes")
    page.wait_for_timeout(300)
    page.click(".sw-btn >> nth=1")
    ok("ajustes: cambiar color de acento", state(page)["settings"]["accent"] == "#2F6BEB")
    with page.expect_download() as d:
        page.click("[data-action=backup-download]")
    ok("respaldo: se descarga un .json", d.value.suggested_filename.endswith(".json"), d.value.suggested_filename)
    page.click("[data-action=backup-copy]")
    page.wait_for_timeout(150)
    backup = page.input_value("#backup")
    page.click("[data-action=wipe]")
    page.wait_for_timeout(200)
    ok("ajustes: borrar todo", len(state(page)["contracts"]) == 0)
    page.fill("#backup", backup)
    page.click("[data-action=backup-import]")
    page.wait_for_timeout(250)
    ok("respaldo: importar restaura", len(state(page)["contracts"]) == 1 and len(state(page)["videos"]) == 6)
    page.fill("#backup", "esto no es json")
    page.click("[data-action=backup-import]")
    page.wait_for_timeout(150)
    ok("respaldo: texto inválido avisa", "no es un respaldo" in page.inner_text("#toast"))

    # --- App instalable
    ok("pwa: manifest enlazado", page.locator('link[rel=manifest]').count() == 1)
    for f in ("icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/apple-touch-icon.png", "sw.js", "manifest.webmanifest"):
        ok(f"pwa: existe {f}", ROOT.joinpath(f).exists())

    # --- Celular
    m = br.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True)
    mp = m.new_page()
    mp.on("pageerror", lambda e: errors.append("movil: " + str(e)))
    mp.goto(URL)
    mp.wait_for_timeout(500)
    ok("celular: barra inferior visible", mp.locator(".tabs").is_visible())
    for r in ("hoy", "calendario", "contratos", "videos", "ajustes"):
        mp.goto(URL + "#" + r)
        mp.wait_for_timeout(250)
        ok(f"celular: sin scroll horizontal en {r}", no_hscroll(mp))

    mp.goto(URL + "#calendario")
    mp.wait_for_timeout(250)
    mp.click("[data-action=cal-mode][data-mode=semana]")
    mp.wait_for_timeout(250)
    info = mp.evaluate("""(() => {
      const cols = [...document.querySelectorAll('.wcol')];
      const ci = cols.findIndex(c => c.querySelector('.wcard'));
      const card = cols[ci].querySelector('.wcard');
      card.scrollIntoView({block: 'start'}); window.scrollBy(0, -120);
      return {ci, title: card.querySelector('b').textContent, from: cols[ci].dataset.drop.split(':')[1]};
    })()""")
    mp.wait_for_timeout(200)
    src = mp.locator(".wcol").nth(info["ci"]).locator(".wcard").first.bounding_box()
    dst = mp.locator(".wcol").nth(info["ci"] + 1).bounding_box()
    cdp = mp.context.new_cdp_session(mp)
    sx, sy = src["x"] + 40, src["y"] + 20
    dx, dy = dst["x"] + 60, min(dst["y"] + 40, 800)
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": sx, "y": sy}]})
    mp.wait_for_timeout(420)
    for k in range(1, 11):
        cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": sx + (dx - sx) * k / 10, "y": sy + (dy - sy) * k / 10}]})
        mp.wait_for_timeout(20)
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    mp.wait_for_timeout(350)
    ok("celular: mantener presionado y arrastrar cambia el día", video(mp, info["title"])["date"] != info["from"], info["title"])
    y0 = mp.evaluate("scrollY")
    cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": 200, "y": 600}]})
    for k in range(1, 8):
        cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": 200, "y": 600 - k * 40}]})
        mp.wait_for_timeout(16)
    cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    mp.wait_for_timeout(200)
    ok("celular: deslizar el dedo hace scroll y no arrastra", mp.locator(".ghost").count() == 0 and mp.evaluate("scrollY") > y0)
    br.close()


with sync_playwright() as pw:
    run(pw)

fallas = [r for r in results if not r[1]]
for name, cond, extra in results:
    print(("OK    " if cond else "FALLA ") + name + (f"  [{extra}]" if extra else ""))
print(f"\n{len(results) - len(fallas)}/{len(results)} pruebas pasaron")
print("Errores de JavaScript:", errors if errors else "ninguno")
sys.exit(1 if fallas or errors else 0)
