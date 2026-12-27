/* predplatne-v1.1 (Lukáš 27. 12. 20:25): kdo má předplatné nebo zkušební 3 večery, vidí na webu to, za co platí:
   - u všech zápasů v seznamech tip (ne zámek),
   - na úvodu místo ukázky debatu robotů k dnešnímu zápasu a odkazy na debaty ostatních zápasů.
   Data z placených sad dne (api/packs.php + api/unlock.php), vkládá se jen přes textContent. */
(function () {
  var S = String.fromCharCode(47), API = location.origin + S + 'api' + S;
  var HLASY = { model: ['Pr', 'Profesor', 'počítá šance'], trh: ['Ku', 'Kurzař', 'čte kurzy sázkovek'],
    skeptik: ['Br', 'Brzdař', 'hledá, co se může pokazit'], goly: ['Gó', 'Gólomat', 'počítá góly'], verdikt: ['Šé', 'Šéftipér', 'má poslední slovo'] };
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function api(c, telo) {
    var o = telo === undefined ? { credentials: 'same-origin', cache: 'no-store' } : { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(telo) };
    return fetch(API + c, o).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j.ok = r.ok; return j; }); }).catch(function () { return { ok: false }; });
  }
  function radek(kdo, text) {
    var h = HLASY[kdo] || ['·', kdo, ''];
    var r = el('div', 'db-r' + (kdo === 'verdikt' ? ' db-v' : '')); var a = el('span', 'db-a', h[0]); a.setAttribute('aria-hidden', 'true'); r.appendChild(a);
    var t = el('div', 'db-t'); var n = el('b', '', h[1]); n.appendChild(el('span', 'db-bot', 'bot')); n.appendChild(el('small', '', ' · ' + h[2])); t.appendChild(n); t.appendChild(el('p', '', text)); r.appendChild(t); return r;
  }
  function tipyVSeznamu(hry) {
    document.querySelectorAll('a.rz[data-gid]').forEach(function (a) {
      var g = hry[a.dataset.gid]; if (!g) return;
      if (g.tip !== 'home' && g.tip !== 'away') {   // doporučení je u každého zápasu: kde se nevyplatí vsadit, řekneme to (stejné místo jako tip, výška beze změny)
        var st = a.querySelector('.st'); if (st && !st.querySelector('.tipz') && !/Konec|Hraje/.test(st.textContent)) st.appendChild(el('small', 'tipz bez', 'bez sázky'));
        return;
      }
      var zk = a.querySelector('.tipz.zk'); if (!zk) return;
      var tz = a.querySelectorAll('.tz[data-tym]'), tym = g.tip === 'home' ? tz[1] : tz[0]; if (!tym) return;
      var t = tym.dataset.tym; zk.className = 'tipz'; zk.textContent = 'tip ' + t;
      var b = a.querySelector(g.tip === 'home' ? '.h b.num' : '.a b.num'); if (b) { b.classList.remove('hi'); b.classList.add('tp'); }
    });
  }
  function debataNaUvodu(hry, poradi) {
    var sek = document.getElementById('debata-ukazka'); if (!sek) return;
    var k = sek.querySelector('.deb-k'); if (!k) return;
    // dnešní zápas s debatou: přednostně Tip dne, jinak první, který se ještě nehraje
    var tipA = document.querySelector('.hk a[href*="zapas"]'), tipSlug = tipA ? (tipA.getAttribute('href').split(S).pop() || '').split('#')[0] : '';
    var rz = [].slice.call(document.querySelectorAll('a.rz[data-gid]'));
    var vid = {}, sDebatou = rz.filter(function (a) { var g = hry[a.dataset.gid]; if (!g || !g.debata || !g.debata.length || /Konec|Hraje/.test(a.textContent) || vid[a.dataset.gid]) return false; vid[a.dataset.gid] = 1; return true; });
    if (!sDebatou.length) return;
    var hlavni = sDebatou.filter(function (a) { return tipSlug && a.getAttribute('href').indexOf(tipSlug) >= 0; })[0] || sDebatou[0];
    var g = hry[hlavni.dataset.gid], tz = hlavni.querySelectorAll('.tz[data-tym]');
    var h2 = sek.querySelector('.sek-h h2'), meta = sek.querySelector('.sek-h span');
    if (h2) h2.textContent = 'Debata robotů'; if (meta) meta.textContent = 'máš v předplatném';
    while (k.firstChild) k.removeChild(k.firstChild);
    k.appendChild(el('p', 'db-zap', (tz[0] ? tz[0].dataset.tym : '') + ' – ' + (tz[1] ? tz[1].dataset.tym : '') + ' · napsáno před zápasem'));
    var v = g.debata.filter(function (x) { return x.kdo === 'verdikt'; })[0];
    g.debata.filter(function (x) { return x.kdo !== 'verdikt'; }).forEach(function (x) { k.appendChild(radek(x.kdo, x.text)); });
    if (v) k.appendChild(radek('verdikt', v.text));
    var dalsi = sDebatou.filter(function (a) { return a !== hlavni; });
    if (dalsi.length) {
      var n = el('section', 'sek deb-dalsi'); var hh = el('div', 'sek-h'); hh.appendChild(el('h2', '', 'Debaty k dalším zápasům')); hh.appendChild(el('span', '', dalsi.length + ' zápasů')); n.appendChild(hh);
      var nav = el('nav', 'karta');
      dalsi.forEach(function (a) {
        var t2 = a.querySelectorAll('.tz[data-tym]'), o = el('a', 'odk'); o.href = a.href.split('#')[0] + '#debata';
        o.appendChild(el('span', '', (t2[0] ? t2[0].dataset.tym : '') + ' – ' + (t2[1] ? t2[1].dataset.tym : ''))); o.appendChild(el('span', 'chev')); nav.appendChild(o);
      });
      n.appendChild(nav); sek.parentNode.insertBefore(n, sek.nextSibling);
    }
    if (window.bangerDebata) try { window.bangerDebata(k); } catch (e) { }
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
