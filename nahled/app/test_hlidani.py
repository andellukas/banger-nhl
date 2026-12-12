"""Test hlídání brankářů očima zákazníka (app-v0.23): web „Dát mi vědět“ → registrace → hlídání zapnuto → vypnout/zapnout. Server na 127.0.0.1:8090."""
import asyncio
from playwright.async_api import async_playwright
B="http://127.0.0.1:8090"
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); ctx=await b.new_context(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
        pg=await ctx.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
        await pg.goto(B+"/zapas/2026-12-10-boston-tampa-bay.html"); await pg.click("text=Dát mi vědět e-mailem, až se potvrdí"); await pg.wait_for_timeout(1200)
        print("1",await pg.inner_text("#loginUvod"))
        await pg.fill("#email","hlidac@example.cz"); await pg.fill("#heslo","heslo-dlouhe-1"); await pg.check("#regSouhlas"); await pg.click("#loginBtn"); await pg.wait_for_timeout(2000)
        c=pg.locator(".m.cil"); print("2 karta:",(await c.inner_text()).replace("\n"," | ") if await c.count() else "žádná")
        await pg.screenshot(path="/tmp/shots/hl1.png")
        await pg.locator(".m.cil .hlidat").click(); await pg.wait_for_timeout(900); print("3 po zrušení:",await pg.locator(".m.cil .hlidat").inner_text())
        await pg.locator(".m.cil .hlidat").click(); await pg.wait_for_timeout(900); print("4 znovu:",await pg.locator(".m.cil .hlidat").inner_text())
        print("ERR",errs); await b.close()
asyncio.run(main())
