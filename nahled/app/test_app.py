"""Test aplikace (přepsáno pro app-v0.23, 9. 12. 2026; původně app-v0.8) v prohlížeči (Playwright). Spustit proti běžícímu PHP serveru s webem, app/ a api/.

  BANGER_CONFIG=... php -S 127.0.0.1:8055 -t <kořen>   # kořen = výstup generátoru + app/ + api/
  python3 web/app/test_app.py [složka pro snímky]
"""
import asyncio, json, os, subprocess, sys
from playwright.async_api import async_playwright

B = os.environ.get("BANGER_TEST_URL", "http://127.0.0.1:8055")
SNIMKY = sys.argv[1] if len(sys.argv) > 1 else "/tmp"
KREDIT = os.path.join(os.path.dirname(__file__), "..", "..", "server", "tools", "kredit.php")

async def main():
    out = []
    ok = lambda n, c: out.append(("OK    " if c else "CHYBA ") + n)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, device_scale_factor=2)
        pg = await ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        cizi = []; pg.on("request", lambda r: cizi.append(r.url) if not r.url.startswith(B) and "gw.example" not in r.url else None)
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" and "Failed to load resource" not in m.text else None)
        await pg.goto(B + "/app/"); await pg.wait_for_timeout(1500)
        n = await pg.locator("#dny .m").count(); ok(f"karty zápasů ({n})", n > 0)
        ok("Tip dne nebo favorit nahoře", await pg.locator("#hero .hero").count() == 1)
        ok("pruh Včera", await pg.locator("#vcera .vcera").count() == 1)
        # kontrola 10/10: do 5 vteřin poznat, na co vsadit → Tip dne je vidět bez posouvání
        box = await pg.locator("#hero h2").bounding_box()
        ok("Tip dne vidět bez posouvání", box is not None and box["y"] + box["height"] < 844)
        zl = await pg.locator("#v-zapasy .btn-gold:visible").count(); ok(f"jedno zlaté tlačítko na obrazovce ({zl})", zl == 1)
        lk = await pg.locator("#hero button.lock").count(); ok(f"zamčené góly v Tipu dne ({lk})", lk == 1)   # od app-v0.12 zámek jen jednou na stránce
        ok("vysvětlivka čísel nad zápasy", await pg.locator("#v-zapasy .legenda").is_visible())
        ok("přepínač Včera / Dnes / Zítra", await pg.locator("#prepinac button").count() == 3)
        await pg.click("#prepinac button[data-den=vcera]"); await pg.wait_for_timeout(200)
        ok("Včera ukáže výsledky", await pg.locator("#dny .m").count() > 0 and "konec" in (await pg.locator("#dny .m .t").first.inner_text()).lower())
        await pg.click("#prepinac button >> nth=2"); await pg.wait_for_timeout(200)
        ok("Zítra ukáže zítřejší zápasy", await pg.locator("#dny .m").count() > 0)
        await pg.click("#prepinac button >> nth=1"); await pg.wait_for_timeout(200)
        await pg.screenshot(path=f"{SNIMKY}/app07_mobil.png", full_page=False)
        await pg.screenshot(path=f"{SNIMKY}/app07_mobil_cela.png", full_page=True)
        # zámek bez účtu → registrace s kredity zdarma, po registraci zpět na zápas
        prvni = pg.locator("#hero button.lock")
        await prvni.click(); await pg.wait_for_timeout(300)
        ok("zámek bez účtu → registrace", await pg.locator("#v-ucet").is_visible() and await pg.locator("#loginUvod").is_visible())
        await pg.fill("#email", "fanousek@example.cz"); await pg.fill("#heslo", "hokej123")
        ok("souhlas s e-maily není předvyplněný", not await pg.is_checked("#regTip"))
        await pg.check("#regTip")
        await pg.click("#loginBtn"); await pg.wait_for_timeout(500)
        ok("bez potvrzení 18+ a podmínek se účet nezaloží", await pg.locator("#v-ucet").is_visible() and await pg.locator("#loginForm").is_visible())
        await pg.check("#regSouhlas")
        await pg.click("#loginBtn"); await pg.wait_for_timeout(1200)
        ok("registrace s heslem 8 znaků → zpět na zápasy", await pg.locator("#v-zapasy").is_visible())
        ok("zvýrazněný zápas, kde začal", await pg.locator('.m.cil').count() == 1)
        slug = await pg.locator('.m.cil').get_attribute("data-slug")
        g = await pg.locator(".goly").count(); ok(f"po registraci góly rovnou odemčené ({g})", g > 0)
        ok("kredit po odemčení 2", await pg.evaluate("fetch('/api/me.php').then(r=>r.json()).then(j=>j.credits??-1)") == 2)
        await pg.screenshot(path=f"{SNIMKY}/app07_mobil_goly.png")
        await pg.reload(); await pg.wait_for_timeout(1500)
        den = slug[:10]   # slug začíná datem zápasu (gameDate)
        if await pg.locator(f'#prepinac button[data-den="{den}"]').count(): await pg.click(f'#prepinac button[data-den="{den}"]')   # odemčený den – po obnovení appka začne na Dnes
        await pg.wait_for_timeout(300)
        g2 = await pg.locator(".goly").count(); ok(f"odemčené zůstane i po obnovení ({g} → {g2})", g2 == g)
        # asistent je skrytý, dokud nebude klíč k AI (app-v0.17)
        ok("záložka Asistent skrytá", not await pg.locator(".tabbar a[data-view=asistent]").is_visible())
        await pg.click(".tabbar a[data-view=ucet]"); await pg.wait_for_timeout(500)
        ok("ceník Den / Měsíc / Sezóna", await pg.locator(".plan").count() == 3)
        ok("kredit v účtu 2", (await pg.inner_text("#uKredit")) == "2 večery")
        platby = []
        pg.on("request", lambda r: platby.append(r.post_data) if r.url.endswith("/api/pay.php") else None)
        await pg.route("https://gw.example/**", lambda r: r.fulfill(status=200, body="GoPay test"))
        cena = (await pg.locator(".plan >> nth=1 >> .c").inner_text()).split(" Kč")[0]
        ok("doporučený plán má zlaté tlačítko a pravdivý štítek", await pg.locator(".plan.doporuc .btn-gold").count() == 1 and "Nejvíc lidí" not in await pg.inner_text("#produkty"))
        await pg.click(".plan >> nth=1 >> button"); await pg.wait_for_timeout(300)
        ok("Koupit → shrnutí nákupu s cenou", await pg.locator("#nakup").is_visible() and cena in await pg.inner_text("#nakupCena"))
        ok("souhlas s okamžitým dodáním není předvyplněný, bez něj nejde platit", not await pg.is_checked("#hnedSouhlas") and await pg.is_disabled("#nakupPlatit"))
        await pg.screenshot(path=f"{SNIMKY}/app07_nakup.png")
        await pg.check("#hnedSouhlas"); await pg.click("#nakupPlatit"); await pg.wait_for_timeout(1500)
        ok("platba odešla se souhlasem a přesměrovala na GoPay", bool(platby) and '"digital_now":true' in (platby[-1] or "") and "gw.example" in pg.url)
        await pg.goto(B + "/app/#ucet"); await pg.wait_for_timeout(1200)
        ok("Tip dne e-mailem zapnutý z registrace", await pg.is_checked("#tipEmail"))
        await pg.uncheck("#tipEmail"); await pg.wait_for_timeout(500); await pg.reload(); await pg.wait_for_timeout(1200)
        await pg.click(".tabbar a[data-view=ucet]"); ok("vypnutí odběru se uloží", not await pg.is_checked("#tipEmail"))
        await pg.screenshot(path=f"{SNIMKY}/app07_mobil_ucet.png", full_page=True)
        await pg.click("#odhlasit"); await pg.wait_for_timeout(500); ok("odhlášení", await pg.locator("#loginForm").is_visible())
        # odkaz z veřejné stránky
        await pg.goto(B + f"/app/?zapas={slug}#goly"); await pg.wait_for_timeout(1500)
        ok("odkaz z webu zvýrazní zápas", await pg.locator(f'.m.cil[data-slug="{slug}"]').count() == 1)
        # tablet a počítač
        for nazev, w, h in (("tablet", 820, 1180), ("pocitac", 1440, 1000)):
            pc = await (await b.new_context(viewport={"width": w, "height": h})).new_page()
            pc.on("pageerror", lambda e: errs.append(str(e)))
            await pc.goto(B + "/app/"); await pc.wait_for_timeout(1500)
            sl = await pc.evaluate("getComputedStyle(document.querySelector('#dny .list')).gridTemplateColumns.split(' ').length")
            sir = await pc.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1")
            ok(f"{nazev}: zápasy po řádcích jako na webu, lišta skrytá, nic nepřetéká", sl == 1 and sir and not await pc.locator(".tabbar").is_visible())
            await pc.screenshot(path=f"{SNIMKY}/app07_{nazev}.png")
        sw = await pg.evaluate("navigator.serviceWorker.getRegistration().then(r => !!(r && (r.active || r.installing || r.waiting)))")
        kes = await pg.evaluate("caches.keys().then(k => Promise.all(k.map(n => caches.open(n).then(c => c.keys().then(x => x.length)))))")
        ok(f"aplikace jde otevřít i bez signálu (service worker, {sum(kes)} souborů v paměti)", sw and sum(kes) >= 5)
        await ctx.set_offline(True); await pg.reload(); await pg.wait_for_timeout(800)
        ok("bez internetu se aplikace otevře", "BANGER" in await pg.inner_text("header"))
        await ctx.set_offline(False)
        ok(f"žádné volání cizích serverů, ani Google Fonts ({len(cizi)})", not cizi)
        ok("písmo Archivo z vlastního webu načtené", await pg.evaluate("[...document.fonts].some(f => f.family.includes('Archivo') && f.status === 'loaded')"))
        sir = await pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"); ok("nic nepřetéká do strany", sir)
        ok("bez chyb v konzoli " + json.dumps(errs[:3], ensure_ascii=False), not errs)
        await b.close()
    print("\n".join(out))
    print(f"Výsledek: {sum(1 for x in out if x.startswith('OK'))}/{len(out)}")

asyncio.run(main())
