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


def draw(page, key):
    """Dibuja una firma con el mouse en el espacio de firma indicado."""
    cv = page.locator(f"canvas[data-pad={key}]")
    cv.scroll_into_view_if_needed()
    bx = cv.bounding_box()
    page.mouse.move(bx["x"] + 30, bx["y"] + 100)
    page.mouse.down()
    page.mouse.move(bx["x"] + 120, bx["y"] + 35, steps=8)
    page.mouse.move(bx["x"] + 220, bx["y"] + 110, steps=8)
    page.mouse.move(bx["x"] + 300, bx["y"] + 50, steps=8)
    page.mouse.up()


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
    ok("gastos: 10 de ejemplo en los datos", len(state(page)["expenses"]) == 10)
    ok("alerta: choque de horario", "Choque de horario" in side)
    ok("alerta: grabación sin marcar", "sin marcar como grabado" in side)
    ok("alerta: pago atrasado con interés (Moda Sol firmado)", "Moda Sol tiene un pago atrasado de Bs 250" in side and "interés Bs 1,17" in side, side[:160].replace("\n", " "))
    ok("alerta: pago atrasado sin interés si no está firmado (Dental)", "Dental Sonrisa tiene un pago atrasado de Bs 1.000" in side and "interés Bs 2,67" not in side)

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
    cafe = page.locator(".ccard", has_text="Café Mirador").first.inner_text()
    ok("contratos: muestra gastos y ganancia real (Bs 225 y Bs 975)", "Bs 225" in cafe and "Bs 975" in cafe, cafe.replace("\n", " ")[-90:])
    paid0 = sum(c["paid"] for c in state(page)["contracts"])
    page.locator(".ccard [data-action=pay]").first.click()
    page.fill("#f-pay input[name=amt]", "100")
    page.click("#f-pay button[type=submit]")
    page.wait_for_timeout(250)
    ok("cobros: registrar 100 suma 100", sum(c["paid"] for c in state(page)["contracts"]) - paid0 == 100)
    rc = page.inner_text("#dlg .receipt") if page.locator("#dlg .receipt").count() else ""
    ok("recibo: se abre solo con número, monto y monto en letras", "REC-0005" in rc and "Bs 100" in rc and "Son: Cien 00/100 bolivianos" in rc, rc.replace("\n", " ")[:120])
    ok("recibo: saldo pendiente correcto (2400 - 1300)", "Bs 1.100" in rc)
    page.click("#dlg [data-action=msg-receipt]")
    mt = page.input_value("#msg-text")
    ok("whatsapp: el mensaje del recibo trae número y saldo", "REC-0005" in mt and "Saldo pendiente: Bs 1.100" in mt, mt[:80])
    page.evaluate("window.__op = []; window.open = (u) => { window.__op.push(u); return null; }; 0")
    page.click("#dlg [data-action=wa-open]")
    from urllib.parse import unquote
    u = page.evaluate("window.__op[0]")
    ok("whatsapp: abre wa.me con el texto codificado", u.startswith("https://wa.me/") and "REC-0005" in unquote(u), u[:60])
    page.click("#dlg [data-action=close]")
    page.wait_for_timeout(150)

    # --- v3: cobros atrasados, interés, contrato y firma
    ok("contratos: aviso de pagos atrasados", "Bs 1.250 en pagos atrasados" in page.inner_text("#view"))
    page.locator(".ccard", has_text="Café Mirador").locator("[data-action=hub]").click()
    page.wait_for_timeout(250)
    page.click("#dlg [data-action=pay]")
    page.fill("#f-pay input[name=amt]", "99999")
    page.click("#f-pay button[type=submit]")
    ok("cobros: no deja cobrar más de lo que falta", "supera lo que falta" in page.inner_text("#toast") and page.locator("#f-pay").count() == 1)
    page.click("#dlg [data-action=close]")
    page.locator(".ccard", has_text="Moda Sol").locator("[data-action=hub]").click()
    page.wait_for_timeout(250)
    hub = page.inner_text("#dlg")
    ok("mora firmada: Bs 250 vencidos, interés Bs 1,17, total Bs 251,17", "Pago atrasado: Bs 250" in hub and "Bs 1,17" in hub and "Bs 251,17" in hub, hub.replace("\n", " ")[120:330])
    ok("mora firmada: calendario muestra anticipo atrasado y saldo pendiente", "Atrasado" in hub and "Pendiente" in hub and "12 días de atraso" in hub)
    page.click("#dlg [data-action=msg-collect]")
    mt = page.input_value("#msg-text")
    ok("mensaje de cobro (firmado) incluye interés y total", "pago vencido de Bs 250" in mt and "interés por mora (2% mensual) es de Bs 1,17" in mt and "Bs 251,17" in mt, mt[:60])
    page.click("#dlg [data-action=hub]")
    page.wait_for_timeout(200)
    page.click("#dlg [data-action=hub-tab][data-id=contrato]")
    ok("contrato firmado de ejemplo: muestra el código de integridad", "Contrato firmado" in page.inner_text("#dlg") and "Código de integridad" in page.inner_text("#dlg"))
    page.click("#dlg [data-action=view-contract]")
    doc = page.inner_text("#dlg .paper")
    ok("contrato: trae cláusulas de anticipo, mora, entrega y revisiones", all(k in doc for k in ("ANTICIPO Y AGENDA", "MORA E INTERESES", "2% mensual", "al pagar el 100%", "2 rondas de cambios", "Mil quinientos 00/100 bolivianos")), doc[:80])
    ok("contrato firmado: lleva firma de ambos y SHA-256", page.locator("#dlg .paper .sigimg img").count() == 2 and "SHA-256" in doc)
    page.click("#dlg [data-action=close]")

    page.locator(".ccard", has_text="Dental Sonrisa").locator("[data-action=hub]").click()
    page.wait_for_timeout(250)
    hub = page.inner_text("#dlg")
    ok("mora sin firma: avisa que el interés no se puede exigir", "Pago atrasado: Bs 1.000" in hub and "solo se puede exigir si está en un contrato firmado" in hub and "Total a reclamar" not in hub)
    page.click("#dlg [data-action=msg-collect]")
    mt = page.input_value("#msg-text")
    ok("mensaje de cobro (sin firma) no menciona interés", "pago vencido de Bs 1.000" in mt and "interés" not in mt, mt[:50])
    page.click("#dlg [data-action=hub]")
    page.click("#dlg [data-action=hub-tab][data-id=contrato]")
    page.click("#dlg [data-action=edit-terms]")
    page.fill("#f-terms input[name=lateRate]", "5")
    page.click("#f-terms button[type=submit]")
    page.wait_for_timeout(250)
    ok("condiciones: se guardan y se ven en el contrato", next(c for c in state(page)["contracts"] if c["client"] == "Dental Sonrisa")["terms"]["lateRate"] == 5 and "5% mensual" in page.inner_text("#dlg"))
    page.click("#dlg [data-action=hub-tab][data-id=pagos]")
    ok("condiciones: el interés se recalcula (1000 x 5% x 4 días / 30 = 6,67)", "Bs 6,67" in page.inner_text("#dlg"), page.inner_text("#dlg")[200:360].replace("\n", " "))
    page.click("#dlg [data-action=hub-tab][data-id=contrato]")
    page.click("#dlg [data-action=view-contract]")
    ok("contrato sin firmar: se ve como borrador", "BORRADOR" in page.inner_text("#dlg .paper"))
    page.click("#dlg [data-action=sign-contract]")
    page.fill("#f-sign input[name=cname]", "Dra. Prueba")
    page.fill("#f-sign input[name=cci]", "7654321")
    page.fill("#f-sign input[name=mname]", "Checo Prueba")
    page.fill("#f-sign input[name=mci]", "1234567")
    page.click("#f-sign button[type=submit]")
    ok("firma: sin dibujar no deja firmar", "Falta la firma del cliente" in page.inner_text("#toast") and page.locator("#f-sign").count() == 1)
    draw(page, "client")
    page.click("#f-sign button[type=submit]")
    ok("firma: sin firma propia tampoco", "Falta tu firma" in page.inner_text("#toast") and page.locator("#f-sign").count() == 1)
    draw(page, "me")
    page.click("#f-sign button[type=submit]")
    page.wait_for_timeout(300)
    dc = next(c for c in state(page)["contracts"] if c["client"] == "Dental Sonrisa")
    sg = dc["sign"]
    ok("firma: queda guardada con hash, fecha y ambas firmas", sg and len(sg["hash"]) == 64 and sg["clientSig"].startswith("data:image/png;base64,") and sg["checoSig"].startswith("data:image/png;base64,") and sg["clientName"] == "Dra. Prueba" and dc["ci"] == "7654321", (sg or {}).get("hash", "")[:12])
    ok("firma: guarda tu nombre, C.I. y firma para la próxima", state(page)["settings"]["fullName"] == "Checo Prueba" and state(page)["settings"]["ci"] == "1234567" and state(page)["settings"]["sig"].startswith("data:image/png"))
    ok("firma: muestra el contrato firmado con 2 firmas", "Contrato firmado" in page.inner_text("#dlg") and page.locator("#dlg .paper .sigimg img").count() == 2)
    okhash = page.evaluate("""async () => {
      const c = JSON.parse(localStorage.getItem('checorec.v1')).contracts.find(x => x.client === 'Dental Sonrisa'), g = c.sign;
      if (!crypto.subtle) return 'sin-subtle';
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify([g.doc, g.clientName, g.clientCI, g.checoName, g.checoCI, g.at])));
      return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('') === g.hash;
    }""")
    ok("firma: el código de integridad coincide con el SHA-256 del navegador", okhash is True or okhash == "sin-subtle", okhash)
    page.click("#dlg [data-action=hub]")
    page.wait_for_timeout(200)
    page.click("#dlg [data-action=hub-tab][data-id=pagos]")
    ok("mora firmada: ahora sí se puede reclamar el interés (Bs 1.000 + Bs 6,67)", "Total a reclamar: Bs 1.006,67" in page.inner_text("#dlg"), page.inner_text("#dlg")[160:330].replace("\n", " "))
    page.click("#dlg [data-action=hub-tab][data-id=contrato]")
    ok("firmado: ya no deja cambiar condiciones", page.locator("#dlg [data-action=edit-terms]").count() == 0)
    page.click("#dlg [data-action=view-contract]")
    page.emulate_media(media="print")
    pdf = ROOT.joinpath("tests", "_contrato.pdf")
    page.pdf(path=str(pdf), format="A4")
    page.emulate_media(media="screen")
    import subprocess
    try:
        txt = subprocess.run(["pdftotext", "-layout", str(pdf), "-"], capture_output=True, text=True).stdout
        pages = txt.count("\f")
        ok("imprimir: el PDF trae el contrato y no la barra lateral", "CONTRATO DE PRESTACIÓN" in txt and "Nuevo video" not in txt and "Dra. Prueba" in txt and pages <= 3, f"{pages} págs")
    except FileNotFoundError:
        pass
    pdf.unlink(missing_ok=True)
    page.click("#dlg [data-action=hub]")
    page.click("#dlg [data-action=unsign]")
    page.wait_for_timeout(250)
    ok("firmas: se pueden quitar", next(c for c in state(page)["contracts"] if c["client"] == "Dental Sonrisa")["sign"] is None)
    page.click("#toast [data-action=toast-act]")
    page.wait_for_timeout(250)
    ok("firmas: deshacer las devuelve intactas", next(c for c in state(page)["contracts"] if c["client"] == "Dental Sonrisa")["sign"]["hash"] == sg["hash"])

    # --- Tablero de videos
    page.goto(URL + "#videos")
    page.wait_for_timeout(300)
    drag(page, page.locator(".kcard", has_text="Calentamiento exprés").first, page.locator('.kcol[data-drop="stage:publicado"] header'))
    ok("videos: arrastrar a Publicado", video(page, "Calentamiento exprés")["stage"] == "publicado")
    page.locator(".kcard", has_text="Cierre de campaña").first.locator(".adv").click()
    page.wait_for_timeout(200)
    ok("videos: botón Pasar a la siguiente etapa", video(page, "Cierre de campaña")["stage"] == "grabar")

    # --- Gastos
    page.goto(URL + "#gastos")
    page.wait_for_timeout(300)
    if page.locator(".xrow").count() == 0:
        page.click("[data-action=g-prev]")
        page.wait_for_timeout(200)
    ok("gastos: se ven movimientos del mes", page.locator(".xrow").count() >= 1)
    n0 = len(state(page)["expenses"])
    page.click(".head-actions [data-action=new-expense]")
    page.fill("#f-expense input[name=concept]", "Trípode nuevo")
    page.fill("#f-expense input[name=amount]", "80")
    page.click("#f-expense button[type=submit]")
    page.wait_for_timeout(300)
    ok("gastos: anotar un gasto", len(state(page)["expenses"]) == n0 + 1 and "Trípode nuevo" in page.inner_text("#view"))
    page.click(".xrow >> nth=0"); page.wait_for_timeout(300)
    page.click("#f-expense [data-action=close]"); page.wait_for_timeout(300)
    ok("botones del formulario (Cancelar) responden al clic", not page.evaluate("document.getElementById('dlg').open"))
    page.click('.fchip[data-id="__gen"]')
    page.wait_for_timeout(200)
    subs = page.locator(".xrow .r-sub").all_inner_texts()
    ok("gastos: filtro Generales", len(subs) >= 1 and all("General" in t for t in subs), len(subs))
    page.locator(".xrow", has_text="Trípode nuevo").first.click()
    page.click("#f-expense [data-action=del-expense]")
    page.wait_for_timeout(250)
    ok("gastos: eliminar", len(state(page)["expenses"]) == n0)
    page.click("#toast .btn")
    page.wait_for_timeout(250)
    ok("gastos: deshacer eliminar", len(state(page)["expenses"]) == n0 + 1)

    # --- Empezar de cero, crear contrato y detectar choque
    page.goto(URL + "#hoy")
    page.wait_for_timeout(200)
    page.click("[data-action=clear-demo]")
    page.wait_for_timeout(250)
    ok("demo: se borran los ejemplos", len(state(page)["contracts"]) == 0)
    ok("demo: borra los gastos de ejemplo y deja el propio", [x["concept"] for x in state(page)["expenses"]] == ["Trípode nuevo"])
    ok("demo: aparece el tutorial", page.locator(".onboard").count() == 1)
    page.click(".onboard [data-action=new-contract]")
    page.fill("input[name=client]", "Tienda Andina")
    page.fill("input[name=total]", "4")
    page.fill("input[name=amount]", "2800")
    page.fill("input[name=paid]", "700")
    page.fill("input[name=phone]", "71234567")
    page.click("#f-contract button[type=submit]")
    page.wait_for_timeout(300)
    s = state(page)
    ok("demo: los recibos de ejemplo no dejan huecos en la numeración", s["settings"]["receiptNext"] == 1, s["settings"]["receiptNext"])
    tc = s["contracts"][0]
    ok("contrato nuevo: anticipo recibido queda como cobro y toma las condiciones por defecto", tc["paid"] == 700 and len(tc["payments"]) == 1 and tc["payments"][0]["receiptNo"] == 0 and tc["terms"]["advancePct"] == 50 and tc["phone"] == "71234567")
    page.goto(URL + "#contratos")
    page.wait_for_timeout(250)
    page.click(".ccard [data-action=hub]")
    page.wait_for_timeout(250)
    page.click("#dlg [data-action=issue-receipt]")
    ok("recibo retroactivo: se emite el REC-0001", "REC-0001" in page.inner_text("#dlg .receipt") and "Bs 2.100" in page.inner_text("#dlg .receipt"))
    page.click("#dlg [data-action=msg-receipt]")
    page.evaluate("window.__op = []; window.open = (u) => { window.__op.push(u); return null; }; 0")
    page.click("#dlg [data-action=wa-open]")
    ok("whatsapp: usa el teléfono del cliente con prefijo 591", page.evaluate("window.__op[0]").startswith("https://wa.me/59171234567?text="))
    page.click("#dlg [data-action=close]")
    page.click(".ccard [data-action=hub]")
    page.click("#dlg [data-action=hub-tab][data-id=contrato]")
    page.click("#dlg [data-action=view-contract]")
    page.click("#dlg [data-action=sign-contract]")
    ok("firma: con firma guardada ya no pide dibujar la tuya", page.locator("canvas[data-pad=me]").count() == 0 and page.locator("canvas[data-pad=client]").count() == 1 and page.input_value("#f-sign input[name=mname]") == "Checo Prueba")
    page.fill("#f-sign input[name=cci]", "5551234")
    draw(page, "client")
    page.click("#f-sign button[type=submit]")
    page.wait_for_timeout(300)
    ok("firma: contrato propio firmado con la firma guardada", state(page)["contracts"][0]["sign"] is not None)
    page.click("#dlg [data-action=close]")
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
    page.fill("#set-city", "El Alto"); page.press("#set-city", "Tab")
    page.fill("input[data-term=lateRate]", "99"); page.press("input[data-term=lateRate]", "Tab")
    ok("ajustes: ciudad y condiciones por defecto se guardan (con tope en 20%)", state(page)["settings"]["city"] == "El Alto" and state(page)["settings"]["terms"]["lateRate"] == 20)
    page.fill("input[data-term=lateRate]", "2"); page.press("input[data-term=lateRate]", "Tab")
    ok("ajustes: la firma guardada se ve", page.locator(".setgrid .sigprev img").count() == 1)
    page.click("[data-action=my-sig-del]")
    page.click("[data-action=my-sig]")
    page.click("#f-mysig button[type=submit]")
    ok("ajustes: no guarda una firma vacía", "Dibuja tu firma" in page.inner_text("#toast") and page.locator("#f-mysig").count() == 1)
    draw(page, "me")
    page.click("#f-mysig button[type=submit]")
    page.wait_for_timeout(250)
    ok("ajustes: dibujar y guardar mi firma", state(page)["settings"]["sig"].startswith("data:image/png;base64,"))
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
    ok("respaldo: importar restaura contratos, videos y gastos", len(state(page)["contracts"]) == 1 and len(state(page)["videos"]) == 6 and len(state(page)["expenses"]) == 1)
    rc0 = state(page)["contracts"][0]
    ok("respaldo: conserva cobros, recibos y firma del contrato", len(rc0["payments"]) == 1 and rc0["payments"][0]["receiptNo"] == 1 and rc0["sign"] and len(rc0["sign"]["hash"]) == 64 and state(page)["settings"]["receiptNext"] == 2)
    bad = backup.replace("data:image/png;base64,", "javascript:alert(1)//", 1)
    page.fill("#backup", bad)
    page.click("[data-action=backup-import]")
    page.wait_for_timeout(250)
    ok("respaldo: una firma con contenido raro no se acepta como imagen", all(x == "" or x.startswith("data:image/png;base64,") for x in (c["sign"][k] for c in state(page)["contracts"] if c["sign"] for k in ("clientSig", "checoSig"))) and "javascript" not in page.evaluate("localStorage.getItem('checorec.v1')"))
    page.fill("#backup", backup)
    page.click("[data-action=backup-import]")
    page.wait_for_timeout(250)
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
    for r in ("hoy", "calendario", "contratos", "videos", "gastos", "ajustes"):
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
    ok("celular: deslizar el dedo hace scroll y no arrastra", mp.locator(".drag-ghost").count() == 0 and mp.evaluate("scrollY") > y0)
    mp.goto(URL + "#contratos")
    mp.wait_for_timeout(250)
    mp.locator(".ccard", has_text="Moda Sol").locator("[data-action=hub]").click()
    mp.wait_for_timeout(300)
    ok("celular: cobros y contrato caben sin scroll lateral", mp.evaluate("(() => { const d = document.querySelector('#dlg'); return d.scrollWidth <= d.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1; })()"))
    mp.screenshot(path=str(ROOT.joinpath("tests", "_movil-hub.png")))
    mp.click("#dlg [data-action=hub-tab][data-id=contrato]")
    mp.click("#dlg [data-action=view-contract]")
    mp.wait_for_timeout(250)
    ok("celular: el contrato firmado cabe y se puede leer", mp.evaluate("(() => { const d = document.querySelector('#dlg'); return d.scrollWidth <= d.clientWidth + 1; })()") and mp.locator("#dlg .paper").is_visible())
    mp.screenshot(path=str(ROOT.joinpath("tests", "_movil-contrato.png")))
    br.close()


with sync_playwright() as pw:
    run(pw)

fallas = [r for r in results if not r[1]]
for name, cond, extra in results:
    print(("OK    " if cond else "FALLA ") + name + (f"  [{extra}]" if extra else ""))
print(f"\n{len(results) - len(fallas)}/{len(results)} pruebas pasaron")
print("Errores de JavaScript:", errors if errors else "ninguno")
sys.exit(1 if fallas or errors else 0)
