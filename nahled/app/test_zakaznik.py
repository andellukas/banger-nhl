"""Test očima zákazníka (app-v0.21): web „Odemknout góly“ → registrace → góly u zápasu → účet → nákup Premium → GoPay.
Spustit proti PHP serveru s webem, app/ a api/ na 127.0.0.1:8090 a napodobenině GoPay (tools/gopay-mock.php) na 8098. Snímky do /tmp/shots."""
import asyncio
from playwright.async_api import async_playwright
B="http://127.0.0.1:8090"
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); ctx=await b.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
        pg=await ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
        pg.on("console",lambda m:errs.append(m.text) if m.type=="error" else None)
        n=0
        async def snap(nazev):
            nonlocal n; n+=1; await pg.wait_for_timeout(900); await pg.screenshot(path=f"/tmp/shots/k{n:02d}_{nazev}.png"); print(n,nazev,"|",(await pg.inner_text("body"))[:200].replace("\n"," | "))
        await pg.goto(B+"/zapas/2026-12-10-nashville-vancouver.html")
        await pg.click("text=Odemknout góly zdarma"); await snap("po_kliku_odemknout")
        await pg.fill("#email","novak@example.cz"); await pg.fill("#heslo","heslo-dlouhe-1")
        await pg.click("#loginBtn"); await snap("bez_souhlasu")
        await pg.check("#regSouhlas"); await pg.click("#loginBtn"); await pg.wait_for_timeout(1500); print("ERR", await pg.inner_text("#loginErr")); await snap("po_registraci")
        g=await pg.locator(".m.cil .goly").count(); print("GOLY U ZAPASU:",g, (await pg.locator(".m.cil").inner_text()).replace("\n"," | ") if await pg.locator(".m.cil").count() else "")
        await pg.goto(B+"/app/#ucet"); await snap("ucet")
        await pg.locator("#produkty .plan button").nth(1).click(); await snap("nakup_sheet")
        await pg.click("#nakupPlatit", force=True); await snap("platit_bez_souhlasu")
        await pg.check("#hnedSouhlas"); await pg.click("#nakupPlatit"); await pg.wait_for_timeout(2000); await snap("po_platbe")
        print("URL",pg.url); print("CHYBY",errs[:6]); await b.close()
asyncio.run(main())
