/* predplatne-v1.3 (Lukáš 27. 12. 20:25): kdo má předplatné nebo zkušební 3 večery, vidí na webu to, za co platí:
   - u všech zápasů v seznamech tip (ne zámek),
   - na úvodu místo ukázky debatu robotů k dnešnímu zápasu a odkazy na debaty ostatních zápasů.
   Data z placených sad dne (api/packs.php + api/unlock.php), vkládá se jen přes textContent. */
(function () {
  var S = String.fromCharCode(47), API = location.origin + S + 'api' + S;
  var HLASY = { model: ['Pr', 'Profesor', 'počítá šance'], trh: ['Ku', 'Kurzař', 'čte kurzy sázkovek'],
    skeptik: ['Br', 'Brzdař', 'hledá, co se může pokazit'], goly: ['Gó', 'Gólomat', 'počítá góly'], verdikt: ['Šé', 'Šéftipér', 'rozhoduje o tipu'] };   /* debata-poradi-v1.0 */
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function api(c, telo) {
    var o = telo === undefined ? { credentials: 'same-origin', cache: 'no-store' } : { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(telo) };
    return fetch(API + c, o).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j.ok = r.ok; return j; }); }).catch(function () { return { ok: false }; });
  }
  var ZN = { rozhodlo: 'rozhodlo', pro: 'pro', proti: 'proti', nerozhoduje: 'zváženo' };   // debata-v2.1: co robot zvážil
  function body(t, b) { if (!b || !b.length) return; var ul = el('ul', 'db-body'); b.forEach(function (x) { var li = el('li', 'db-b ' + x.s); if (ZN[x.s]) li.appendChild(el('i', '', ZN[x.s])); li.appendChild(el('span', '', x.t)); ul.appendChild(li); }); t.appendChild(ul); }
  function radek(kdo, text, bb) {
    var h = HLASY[kdo] || ['·', kdo, ''];
    var r = el('div', 'db-r' + (kdo === 'verdikt' ? ' db-v' : '')); var a = el('span', 'db-a db-a-' + kdo, h[0]); a.setAttribute('aria-hidden', 'true'); r.appendChild(a);
    var t = el('div', 'db-t'); var n = el('b', '', h[1]); n.appendChild(el('span', 'db-bot', 'bot')); n.appendChild(el('small', '', ' · ' + h[2])); t.appendChild(n); t.appendChild(el('p', '', text)); body(t, bb); r.appendChild(t); return r;
  }
  function tipyVSeznamu(hry) {
    document.querySelectorAll('a.rz[data-gid]').forEach(function (a) {
      var g = hry[a.dataset.gid]; if (!g) return;
      if (g.tip !== 'home' && g.tip !== 'away') {   // doporučení je u každého zápasu: kde se nevyplatí vsadit, řekneme to (stejné místo jako tip, výška beze změny)
        var st = a.querySelector('.st'); if (st && !st.querySelector('.tipz') && !/Konec|Hraje/.test(st.textContent)) st.appendChild(el('small', 'tipz bez', 'nesázet'));   // jeden-seznam-v1.0: dřív „bez sázky“
        return;
      }
      var zk = a.querySelector('.tipz.zk'); if (!zk) return;
      var tz = a.querySelectorAll('.tz[data-tym]'), tym = g.tip === 'home' ? tz[1] : tz[0]; if (!tym) return;
      var t = tym.dataset.tym; zk.className = 'tipz'; zk.textContent = 'tip ' + t;
      var b = a.querySelector(g.tip === 'home' ? '.h b.num' : '.a b.num'); if (b) { b.classList.remove('hi'); b.classList.add('tp'); }
    });
  }
  // predplatne-v1.2 (Lukáš 27. 12. 20:42: „roboti ať rozebírají tipy na všechny aktuální zápasy a ať se v tom dá orientovat“):
  // na úvodu jedna karta Debata robotů s přepínačem zápasů nahoře (vodorovný pás, jako zápasy v Apple Sports / FotMob).
  // Nahoře vždy jasný závěr (tip a od jakého kurzu, nebo bez sázky), pod ním debata, odkaz na detail zápasu.
  function zkr(gid, g) {
    var a = document.querySelector('a.rz[data-gid="' + gid + '"]'), tz = a ? a.querySelectorAll('.tz[data-tym]') : [];
    return tz.length === 2 ? [tz[0].dataset.tym, tz[1].dataset.tym, a.getAttribute('href')] : [String(g.zapas || '').split(' – ')[0], String(g.zapas || '').split(' – ')[1] || '', null];
  }
  function cas(g) { try { return new Date(g.start).toLocaleTimeString('cs-CZ', { hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; } }
  function debataNaUvodu(hry) {
    var sek = document.getElementById('debata-ukazka'); if (!sek) return;
    var k = sek.querySelector('.deb-k'); if (!k) return;
    var ted = new Date().toISOString();
    var zapasy = Object.keys(hry).map(function (id) { return hry[id]; })
      .filter(function (g) { return g.debata && g.debata.length && g.start > ted; })
      .sort(function (a, b) { return a.start < b.start ? -1 : a.start > b.start ? 1 : 0; });
    if (!zapasy.length) return;
    var tipA = document.querySelector('.hk a[href*="zapas"]'), tipSlug = tipA ? (tipA.getAttribute('href').split(S).pop() || '').split('#')[0] : '';
    var vyb = null; try { vyb = sessionStorage.getItem('banger_deb'); } catch (e) { }
    var start = zapasy.filter(function (g) { return String(g.gameId) === vyb; })[0]
      || zapasy.filter(function (g) { var z = zkr(g.gameId, g); return tipSlug && z[2] && z[2].indexOf(tipSlug) >= 0; })[0] || zapasy[0];
    var h2 = sek.querySelector('.sek-h h2'), meta = sek.querySelector('.sek-h span');
    if (h2) h2.textContent = 'Debata robotů'; if (meta) meta.textContent = zapasy.length + ' ' + (zapasy.length < 5 ? 'zápasy' : 'zápasů') + ' · v předplatném';
    var pas = el('div', 'deb-pas'); pas.setAttribute('role', 'tablist'); pas.setAttribute('aria-label', 'Vyber zápas');
    zapasy.forEach(function (g) {
      var z = zkr(g.gameId, g), b = el('button', 'deb-ch'); b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.gid = g.gameId;
      b.appendChild(el('b', '', z[0] + ' – ' + z[1]));
      var tipT = g.tip === 'home' ? z[1] : g.tip === 'away' ? z[0] : null;
      b.appendChild(el('small', tipT ? 'ma-tip' : '', tipT ? 'tip ' + tipT : cas(g)));
      b.addEventListener('click', function () { ukaz(g); });
      pas.appendChild(b);
    });
    sek.insertBefore(pas, k);
    function ukaz(g) {
      try { sessionStorage.setItem('banger_deb', String(g.gameId)); } catch (e) { }
      pas.querySelectorAll('.deb-ch').forEach(function (b) { var on = b.dataset.gid === String(g.gameId); b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); if (on && b.scrollIntoView && pas.scrollWidth > pas.clientWidth) pas.scrollTo({ left: b.offsetLeft - 16, behavior: 'smooth' }); });
      var z = zkr(g.gameId, g), tipT = g.tip === 'home' ? z[1] : g.tip === 'away' ? z[0] : null;
      while (k.firstChild) k.removeChild(k.firstChild);
      var zav = el('div', 'deb-zav' + (tipT ? ' ok' : ''));
      var zt = el('div', 'deb-zt');
      zt.appendChild(el('b', '', tipT ? 'Tip: ' + tipT : 'Bez sázky'));
      zt.appendChild(el('small', '', tipT ? (g.vyplatiOd ? 'Vyplatí se od kurzu ' + String(Number(g.vyplatiOd).toFixed(2)).replace('.', ',') : 'Kurz je vyšší, než by měl být') : 'Kurz odpovídá šancím, výhodu tu nevidíme'));
      zav.appendChild(zt);
      if (z[2]) { var d = el('a', 'deb-det', 'Zápas'); d.href = z[2]; d.appendChild(el('span', 'chev')); zav.appendChild(d); }
      k.appendChild(zav);
      k.appendChild(el('p', 'db-zap', (g.zapas || (z[0] + ' – ' + z[1])) + ' · ' + cas(g) + ' · napsáno z dat před zápasem'));   // celé názvy jen tady, v pásu zkratky (Lukáš 12:27)
      var v = g.debata.filter(function (x) { return x.kdo === 'verdikt'; })[0];
      if (v) k.appendChild(radek('verdikt', v.text, v.body));   // debata-poradi-v1.0 (Lukáš 31. 12. 21:09): Šéftipér začne, ostatní na něj reagují
      g.debata.filter(function (x) { return x.kdo !== 'verdikt'; }).forEach(function (x) { k.appendChild(radek(x.kdo, x.text, x.body)); });
      if (window.bangerDebata) try { window.bangerDebata(k); } catch (e) { }
    }
    ukaz(start);
    try { dispatchEvent(new Event('banger:panel')); } catch (e) { }
  }
  document.addEventListener('DOMContentLoaded', function () {
    if (!document.querySelector('a.rz[data-gid], #debata-ukazka')) return;
    api('me.php').then(function (ja) {
      if (!ja.ok || !(ja.premium || ja.vip)) return;
      api('packs.php').then(function (p) {
        var baly = ((p && p.packs) || []).filter(function (x) { return /^goly-/.test(x.slug); });
        return Promise.all(baly.map(function (b) { return api('unlock.php', { slug: b.slug }); }));
      }).then(function (vse) {
        var hry = {};
        (vse || []).forEach(function (u) { if (u && u.ok && u.pack) (u.pack.content || []).forEach(function (g) { hry[String(g.gameId)] = g; }); });
        tipyVSeznamu(hry); debataNaUvodu(hry);
      });
    });
  });
})();
