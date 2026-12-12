# BANGER aplikace (app-v0.11)

Webová aplikace. Od app-v0.2 má stejný vzhled, kartu zápasu a texty jako veřejné stránky (web-gen-v0.5, docs/UX_KRITIKA.md). Jde přidat na plochu telefonu jako aplikace (PWA) a otevře se i bez signálu.
Žádné knihovny, jen HTML, CSS a JavaScript.

| Soubor | Co dělá |
| --- | --- |
| `index.html` | obrazovky Zápasy, Asistent, Účet; spodní lišta na mobilu, horní menu na tabletu a počítači |
| `app.js` | načte `/data/dnes.json`, účet a kredity přes `/api/*.php`, odemykání tipů na góly, AI asistent, platby GoPay |
| `app.css` | doplněk ke společnému `/styl.css` z generátoru (spodní lišta, účet, ceník, asistent, zámek gólů) |
| `manifest.webmanifest`, `sw.js`, `ikona-*.png` | instalace na plochu a offline režim (účet a platby nikdy z mezipaměti) |
| `test_app.py` | test v prohlížeči (21 kontrol): Tip dne bez posouvání, jedno zlaté tlačítko, zámek → registrace → zpět na zápas, odemčení gólů, asistent, ceník, odkaz z webu, tablet a počítač |

- Zápasy se řadí podle hokejového večera: noční zápas v 1:00 patří k předchozímu dni. Časy jsou v našem čase.
- Hlavní obrazovka shora: Včera → Tip dne → zápasy po večerech → důvěra → jedno zlaté tlačítko (Vyzkoušet zdarma / Premium).
- Karta: čas, zápas, favorit a šance, zelený tip s „vyplatí se od kurzu“, čeští hráči, zamčený řádek gólů (po odemčení „spíš víc / méně než 5,5 gólu“).
- Zámek bez účtu vede na registraci s kredity zdarma a po ní zpět na stejný zápas. Po začátku zápasu se zamčené góly nenabízejí.
- U asistenta „první dotaz máš zdarma“ (app-v0.8).
- Přepínač Včera / Dnes / Zítra a výsledky včerejška přímo v aplikaci; prázdný večer „Dnes se v NHL nehraje“ s odkazem na zítřek; před platbou shrnutí (co, za kolik, jak zrušit) se zákonným souhlasem; po zaplacení návrat rovnou na zápas; u sezóny přepočet na měsíc (app-v0.7).
- Souhlasy (app-v0.6): při registraci „je mi 18 let a souhlasím s obchodními podmínkami“, nad ceníkem žádost o okamžité dodání; nic není předvyplněné. V patičce odkazy na podmínky, osobní údaje a odpovědné hraní.
- Tip dne e-mailem (app-v0.4): zaškrtnutí při registraci (nepředvyplněné) a přepínač v Účtu.
- Asistent si pamatuje poslední 2 výměny (app-v0.3).
- Odkaz z veřejné stránky `/app/?zapas=<slug>#goly` zvýrazní zápas.
- Zdarma: šance a tip. Za kredit nebo s Premium: tipy na góly (sada na večer). Ceny zatím [CENA].
- Data z internetu se vkládají jen jako text, nikdy jako HTML (ochrana proti podvrženému obsahu).

Na hostingu: kořen webu = výstup generátoru + složka `app/` + `api/` ze `server/public`.
Ověřeno 7. 12. 2026 celé dohromady (MariaDB 10.11, PHP server, skutečné stínové tipy): app-v0.1 10/10, app-v0.2 21/21, app-v0.4 24/24, app-v0.5 26/26, app-v0.6 28/28, app-v0.7 33/33, app-v0.8 34/34, app-v0.11 36/36 kontrol (navíc: funguje bez internetu) (navíc: žádné volání cizích serverů, písma z vlastního webu).
