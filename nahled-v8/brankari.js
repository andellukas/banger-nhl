/* brankari-dnes-v1.1 (kritik): pod procentem dvojky „šance CAR · místo 26 %“.
   brankari-dnes-v1.0 (Lukáš 31. 12. 2026 18:28): placená část stránky Brankáři – „Když chytá dvojka“.
   Seznam jmen a stav potvrzení je ve stránce zdarma. Pořadí brankáře mezi brankáři NHL (vlastní xG), čas potvrzení,
   šance s dvojkou a věta „co to znamená pro tip“ přijdou jen předplatitelům a zkoušejícím ze sady rozbor-RRRR-MM-DD (api/unlock.php).
   Každý zápas = vlastní karta; vše přes textContent (žádné HTML z dat). */
(function () {
  var S = String.fromCharCode(47), API = location.origin + S + 'api' + S;
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function api(c, telo) {
    var o = telo === undefined ? { credentials: 'same-origin', cache: 'no-store' } : { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(telo) };
    return fetch(API + c, o).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j.ok = r.ok && j.ok !== false; return j; }); }).catch(function () { return { ok: false }; });
  }
  function pc(p) { return Math.round(p * 100) + '\u00a0%'; }
  function z_(n) { return (/^(1\d\d|4|7)/.test(String(n)) ? 'ze ' : 'z ') + n; }
  function cas(iso) { try { return new Date(iso).toLocaleTimeString('cs-CZ', { hour: 'numeric', minute: '2-digit', timeZone: 'Europe/Prague' }); } catch (e) { return ''; } }
  function radek(g) {
    var d = el('div', 'rb-brr'); var a = el('span', 'rb-brj');
    a.appendChild(el('b', '', g.j || 'zatím nevíme'));
    a.appendChild(el('small', '', g.t + ' · ' + (g.pot ? (g.cas ? 'potvrzený v\u00a0' + g.cas : 'potvrzený') : 'odhad, zatím nepotvrzený')));
    d.appendChild(a);
    var v = el('span', 'rb-brv'); v.appendChild(el('b', 'num', g.rk ? g.rk + '.' : '–')); v.appendChild(el('small', '', g.rk ? 'místo ' + z_(g.N) : 'málo dat')); d.appendChild(v);
    return d;
  }
  function dvojka(g) {   // šedý řádek pod nepotvrzeným: „Když chytá Daws (57.)“ – vpravo šance týmu s ním a místo kolika
    var d = el('div', 'rb-brr bd-alt'); var a = el('span', 'rb-brj');
    a.appendChild(el('b', '', g.alt.jk));   // v1.1: krátce (sekce se jmenuje Když chytá dvojka), ať se na 360 px nic neusekne
    a.appendChild(el('small', '', 'dvojka' + (g.alt.rk ? ' · ' + g.alt.rk + '.\u00a0' + z_(g.N) : '')));
    d.appendChild(a);
    var v = el('span', 'rb-brv'); v.appendChild(el('b', 'num', pc(g.alt.pa))); v.appendChild(el('small', '', 'šance ' + g.t + ' · ' + (pc(g.alt.pa) === pc(g.alt.pt) ? 'beze změny' : 'místo ' + pc(g.alt.pt)))); d.appendChild(v);   // v1.1 (kritik): čí šance
    return d;
  }
  function kresli(box, sady) {
    var k = box.querySelector('.bd-k'); while (k.firstChild) k.removeChild(k.firstChild);
    box.classList.remove('rb-zam'); box.classList.add('rb-ok');
    var ted = new Date().toISOString(), n = 0;
    sady.forEach(function (d) {
      (d.zapasy || []).forEach(function (z) {
        if (!z.gk || z.start <= ted) return;
        var c = el('div', 'karta bd-z'); c.dataset.gid = z.gameId;
        var h = el('p', 'bd-h'); h.appendChild(el('b', '', z.away + ' – ' + z.home)); h.appendChild(el('span', '', cas(z.start))); c.appendChild(h);
        z.gk.forEach(function (g) { c.appendChild(radek(g)); if (g.alt) c.appendChild(dvojka(g)); });
        if (z.gkVeta) c.appendChild(el('p', 'rb-p bd-v', z.gkVeta));
        k.appendChild(c); n++;
      });
    });
    if (!n) { k.appendChild(el('p', 'rb-p rb-zat', 'Brankáře na dnešní večer právě počítáme. Zkus to za chvíli.')); return; }
    k.appendChild(el('p', 'rb-leg', 'Pořadí = kolik gólů brankář chytí navíc oproti průměrnému brankáři (naše vlastní data). Šance = šance týmu na výhru.'));
    try { dispatchEvent(new Event('banger:panel')); } catch (e) { }
  }
  function start() {
    var box = document.getElementById('bdBox'); if (!box) return;
    api('me.php').then(function (ja) {
      if (!(ja.ok && (ja.premium || ja.vip))) return;   // zámek zůstává (je ve stránce)
      var dny = (box.dataset.dny || box.dataset.den || '').split(' ').filter(Boolean), sady = [], hotovo = 0;
      dny.forEach(function (d, i) {
        api('unlock.php', { slug: 'rozbor-' + d }).then(function (u) {
          sady[i] = (u && u.ok && u.pack && u.pack.content) || {};
          if (++hotovo === dny.length) kresli(box, sady);
        });
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
