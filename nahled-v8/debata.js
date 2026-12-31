/* debata-v3.0 (31. 12., debata-detail-v1.1): štítek „riziko“. debata-v2.9 (31. 12.): hlásí stav pro debata-detail.js.
   debata-v1.0 (Lukáš 21. 12. 2026): Debata k zápasu a AI průvodce na stránce zápasu.
   Bez přihlášení (a na náhledu bez serveru) zůstane jen Verdikt a zamčený řádek – stránka se nijak nemění.
   Předplatné 249 Kč a zkušební 3 dny: celá debata z placené sady dne (api/unlock.php). debata-v1.8: VIP a AI průvodce zrušeny.
   Všechno se vkládá přes textContent (žádné HTML z dat). */
(function () {
  var k = document.querySelector('.deb-k'); if (!k) return;
  /* debata-v1.2 (Lukáš 21. 12. 20:21): role ze světa sázek, jméno + malé „bot“, ať je jasné, že píše robot */
  var HLASY = { model: ['Pr', 'Profesor', 'počítá šance'], trh: ['Ku', 'Kurzař', 'čte kurzy sázkovek'],
    skeptik: ['Br', 'Brzdař', 'hledá, co se může pokazit'], goly: ['Gó', 'Gólomat', 'počítá góly'], verdikt: ['Šé', 'Šéftipér', 'rozhoduje o tipu'],   /* debata-poradi-v1.0: Šéftipér mluví první */
    pruvodce: ['Ko', 'Kouč', 'odpovídá jen tobě'] };
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function H9() { return document.documentElement.classList.contains('ja-zkus'); }
  function api(cesta, telo) {
    var o = telo === undefined ? { credentials: 'same-origin' } : { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(telo) };
    return fetch('/api/' + cesta, o).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j.ok = r.ok; return j; }); })
      .catch(function () { return { ok: false }; });
  }
  var ZN = { rozhodlo: 'rozhodlo', pro: 'pro', proti: 'proti', nerozhoduje: 'zváženo', riziko: 'riziko' };   // debata-detail-v1.1: riziko (Brzdař)   // debata-v2.1: co robot zvážil
  function body(t, b) { if (!b || !b.length) return; var ul = el('ul', 'db-body'); b.forEach(function (x) { var li = el('li', 'db-b ' + x.s); if (ZN[x.s]) li.appendChild(el('i', '', ZN[x.s])); li.appendChild(el('span', '', x.t)); ul.appendChild(li); }); t.appendChild(ul); }
  function radek(kdo, text, bb) {
    var h = HLASY[kdo] || ['·', kdo, ''];
    var r = el('div', 'db-r' + (kdo === 'verdikt' ? ' db-v' : '')); var a = el('span', 'db-a db-a-' + kdo, h[0]); a.setAttribute('aria-hidden', 'true'); r.appendChild(a);
    var t = el('div', 'db-t'); var n = el('b', '', h[1]); n.appendChild(el('span', 'db-bot', 'bot')); n.appendChild(el('small', '', ' · ' + h[2])); t.appendChild(n); t.appendChild(el('p', '', text)); body(t, bb); r.appendChild(t); return r;
  }
  function cela(hlasy) {
    var v = hlasy.filter(function (h) { return h.kdo === 'verdikt'; })[0], ost = hlasy.filter(function (h) { return h.kdo !== 'verdikt'; });
    while (k.firstChild) k.removeChild(k.firstChild);
    if (v) k.appendChild(radek('verdikt', v.text, v.body));
    ost.forEach(function (h) { k.appendChild(radek(h.kdo, h.text, h.body)); });
  }
  function pruvodce(vip) {
    if (!vip) { var a = el('a', 'odk db-vip'); a.href = '../cenik.html'; var sp = el('span', '', 'Ptej se Kouče na zápas'); sp.appendChild(el('small', '', 'V předplatném')); a.appendChild(sp); a.appendChild(el('span', 'chev')); k.appendChild(a); return; }
    var f = el('form', 'db-q'); var l = el('label', 'db-ql', 'Zeptej se Kouče na tenhle zápas'); l.setAttribute('for', 'db-otazka');
    var i = el('input'); i.id = 'db-otazka'; i.type = 'text'; i.maxLength = 500; i.autocomplete = 'off'; i.placeholder = 'Na co se zeptáš?';
    var b = el('button', 'db-qb', 'Zeptat se'); b.type = 'submit';
    var row = el('div', 'db-qr'); row.appendChild(i); row.appendChild(b);
    var out = el('p', 'db-odp'); out.setAttribute('aria-live', 'polite'); out.hidden = true;
    f.appendChild(l); f.appendChild(row); f.appendChild(out); k.appendChild(f);
    var odp = null;   /* v8-14.1 (kritik): odpověď jako další hlas debaty, ne volný text pod formulářem */
    var hist = [];
    f.addEventListener('submit', function (e) {
      e.preventDefault(); var q = i.value.trim(); if (!q) { out.hidden = false; out.className = 'db-odp e'; out.textContent = 'Napiš otázku.'; return; }
      b.disabled = true; out.hidden = false; out.className = 'db-odp'; out.textContent = 'Kouč přemýšlí…';
      api('ai.php', { question: q, zapas: k.dataset.gid, history: hist.slice(-2) }).then(function (r) {
        b.disabled = false;
        if (r.ok && r.answer) { out.hidden = true; var nr = radek('pruvodce', r.answer); if (odp) k.replaceChild(nr, odp); else k.insertBefore(nr, f); odp = nr; hist.push({ q: q, a: r.answer }); i.value = ''; }
        else { out.className = 'db-odp e'; out.textContent = r.error === 'monthly_limit' ? 'Tento měsíc už jsi vyčerpal dotazy. Další půjdou od 1. dne příštího měsíce.'
          : r.error === 'rate_limited' ? 'Moc dotazů za hodinu. Zkus to později.' : 'Kouč teď neodpovídá. Zkus to za chvíli.'; }
      });
    });
  }
  function odemkniDoporuceni(g) {
    var bloky = document.querySelectorAll('section.karta.blok'), c = null;
    for (var i = 0; i < bloky.length; i++) if (bloky[i].querySelector('.tip-k .zamek') && bloky[i].querySelector('.akce .btn-z')) { c = bloky[i]; break; }
    if (!c || !g) return;
    var tymy = document.querySelectorAll('.tabule .tb-t span'), jm = g.tip === 'home' ? tymy[1] : g.tip === 'away' ? tymy[0] : null;
    while (c.firstChild) c.removeChild(c.firstChild);
    var tk = el('p', 'tip-k'); tk.appendChild(el('span', '', (H9() ? 'Doporučení · odemčeno ve zkoušce' : 'Doporučení · máš v předplatném'))); c.appendChild(tk);
    if (jm) {
      c.appendChild(el('h2', '', 'Tip: ' + jm.textContent));
      c.appendChild(el('p', 'txt', g.vyplatiOd ? 'Vyplatí se od kurzu ' + String(g.vyplatiOd.toFixed(2)).replace('.', ',') + '. Při nižším kurzu nesázej.' : 'Kurz je vyšší, než by měl být.'));
    } else {
      c.appendChild(el('h2', '', 'Tady nesázej'));
      c.appendChild(el('p', 'txt', 'Kurz odpovídá šancím, výhodu tu nevidíme.'));
    }
  }
  // debata-v1.7 (Lukáš 27. 12. 20:04: předplatitel nesmí vidět „Vyzkoušet zdarma“): Kdo dá gól se odemkne skutečnými jmény ze sady dne
  function odemkniGoly(g) {
    var k = document.querySelector('.karta.gt'); if (!k || !g) return;
    if (!g.strelci || !Object.keys(g.strelci).length) {   // debata-v2.4: střelci ještě nejsou – místo zamčené ukázky poctivá věta
      while (k.firstChild) k.removeChild(k.firstChild);
      k.appendChild(el('p', 'gt-nad', 'Střelce doplníme'));
      k.appendChild(el('p', 'txt', 'Jakmile budou známé sestavy, uvidíš tady tři hráče, kteří nejspíš dají gól.'));
      return;
    }
    var radky = k.querySelectorAll('.gt-r'), erby = {};
    for (var i = 0; i < radky.length; i++) { var e = radky[i].firstElementChild; if (e) erby[(e.textContent || '').trim()] = e; }
    var vsichni = [];
    Object.keys(g.strelci).forEach(function (t) { (g.strelci[t] || []).forEach(function (h) { vsichni.push([t, h[0], h[1]]); }); });
    vsichni.sort(function (a, b) { return b[2] - a[2]; });
    vsichni = vsichni.slice(0, 3); if (!vsichni.length) return;
    while (k.firstChild) k.removeChild(k.firstChild);
    // v9 (Petr 29. 12. 14:05): nahoře očekávané góly velkým číslem, pod tím tři nejpravděpodobnější střelci
    if (g.ocekavane_goly) {
      var top = el('div', 'gt-top');
      top.appendChild(el('b', 'num gt-xg', String(Math.round(g.ocekavane_goly * 10) / 10).replace('.', ',')));
      top.appendChild(el('span', 'gt-xgp', 'gólů čekáme v zápase'));
      k.appendChild(top);
    }
    k.appendChild(el('p', 'gt-nad', 'Nejspíš dají gól'));
    vsichni.forEach(function (x) {
      var r = el('div', 'gt-r gt-ok');
      if (erby[x[0]]) r.appendChild(erby[x[0]].cloneNode(true)); else r.appendChild(el('span', 'gt-t', x[0]));
      r.appendChild(el('span', 'gt-j', x[1]));
      r.appendChild(el('b', 'num gt-p', Math.round(x[2] * 100) + ' %'));
      k.appendChild(r);
    });
    k.appendChild(el('p', 'gt-pozn', 'Šance, že hráč dá aspoň jeden gól.'));
    k.classList.remove('nab'); k.classList.add('gt-v9');
    try { dispatchEvent(new Event('banger:panel')); } catch (e) { }
  }
  // debata-detail-v1.0 (31. 12.): stav debaty pro debata-detail.js („Proč takhle“ u robotů)
  function stav(x) { k.dataset.deb = x; try { document.dispatchEvent(new Event('banger:debata')); } catch (e) { } }
  api('me.php').then(function (ja) {
    if (!ja.ok || !(ja.premium || ja.vip)) { stav('zamek'); return; }
    api('packs.php?date=' + encodeURIComponent(k.dataset.den)).then(function (p) {
      var bal = ((p && p.packs) || []).filter(function (x) { return /^goly-/.test(x.slug); })[0];
      if (!bal) {   // debata-v2.2 (kritik-uživatel): zkoušející nesmí vidět zámek – data na večer ještě nejsou
        var c = document.querySelector('section.karta.blok .tip-k .zamek'); c = c && c.closest('section.karta.blok');
        if (c) { while (c.firstChild) c.removeChild(c.firstChild); var tk = el('p', 'tip-k'); tk.appendChild(el('span', '', (H9() ? 'Doporučení · odemčeno ve zkoušce' : 'Doporučení · máš v předplatném'))); c.appendChild(tk);
          var h2 = el('h2', '', 'Předběžně: zatím nesázet'); c.appendChild(h2); var pt = el('p', 'txt', 'Výhodnou sázku zatím nevidíme. Konečné doporučení přidáme, až budou jistí brankáři – uvidíš ho tady i v Telegramu.'); c.appendChild(pt);
          // debata-v2.2 (kritik-uživatel: ve zkoušce hned něco konkrétního): od jakého kurzu by se sázka vyplatila – z veřejných dat dne
          fetch(location.origin + '/nahled/data/dnes.json', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) {
            var z = ((d && d.zapasy) || []).filter(function (x) { return String(x.gameId) === k.dataset.gid; })[0]; if (!z) return; if (z.tipZamceny) { h2.textContent = 'Tip je připravený'; pt.textContent = 'Doplníme ho sem během několika minut, až se nahrají data dne.'; return; } if (!z.vyplatiOd || !z.favShort) return;
            pt.textContent = 'Výhodnou sázku zatím nevidíme. Sázka na favorita (' + z.favShort + ') by se vyplatila až při kurzu ' + String(z.vyplatiOd).replace('.', ',') + ' a víc. Konečné doporučení přidáme, až budou jistí brankáři.';
          }).catch(function () { }); }
        odemkniGoly({});   // debata-v2.7 (kritik 30. 12.): střelce přepnout i když je tip na stránce už odemčený
        k.querySelectorAll('.db-z').forEach(function (z2) { z2.style.setProperty('display', 'none', 'important'); });   // dřív style.display prohrál s !important v CSS
        // debata-v2.8 (kritik celku 4. kolo): zkoušející nesmí vidět méně než návštěvník – verdikt Šéftipéra zůstává
        stav('plna'); return;
      }
      api('unlock.php', { slug: bal.slug }).then(function (u) {
        if (!u.ok || !u.pack) { stav('plna'); return; }
        var g = (u.pack.content || []).filter(function (x) { return String(x.gameId) === k.dataset.gid; })[0];
        odemkniDoporuceni(g); odemkniGoly(g);   // debata-v1.6 (Lukáš 27. 12.: stránky po registraci): předplatitel vidí místo zámku rovnou doporučení
        if (g && g.debata && g.debata.length) { cela(g.debata); if (window.bangerDebata) window.bangerDebata(k); }
        else { k.querySelectorAll('.db-z').forEach(function (z2) { z2.style.setProperty('display', 'none', 'important'); }); if (!k.querySelector('.v10-dalsihl')) { var dh = el('p', 'leg v10-dalsihl', 'Další hlasy debaty přidáme, až budou jistí brankáři.'); var dv = k.querySelector('.db-v'); (dv && dv.parentNode || k).appendChild(dh); } }   // debata-v2.4: bez zámku, když debata ještě není   // debata-v1.5: celá debata se taky „napíše“ živě
        // debata-v1.8 (29. 12.): VIP zrušeno – AI průvodce Kouč se zatím nenabízí
        stav('plna');
      });
    });
  });
})();
