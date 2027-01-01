/* zive-v2.0 (Lukáš 31. 12. 2026 23:05: „Washington už dohrál, a přitom se furt zobrazuje, že nedohrál“):
   živá vrstva webu i aplikace. Jen když je dnes nějaký zápas kolem svého času (10 min před začátkem až 5 h po něm)
   každých 30 s (a hned po návratu na kartu) načte /api/zive.php (server, zdroje dat / mezipaměť),
   když server neodpoví, zive.json (ukládá workflow BANGER live). Přepíše jen text uvnitř existujících prvků –
   rozložení stránky se neposune (výška řádků, tabule i hlavičky tipu zůstává stejná):
   - řádek zápasu (data-gid): živé skóre + „2. tř. · 12:34“, po konci skóre + „Konec / Po prodl. / Po nájezdech“,
     u našeho tipu „tip vyšel / tip nevyšel“ (stejně jako stavba stránky po zápase);
   - tabule stránky zápasu: skóre, třetina a čas, po konci „Konec“;
   - hlavička Tipu dne / tipu (b.vsad s data-zgid): „· hraje 3:2“, po konci „· konec 8:3 · vyšel“ (zeleně) / „· nevyšel“ (šedě);
   - nadpis úvodu „(N se hraje)“ podle skutečného stavu.
   Když endpoint ani zive.json nejdou, nic se nemění – zůstane stav ze stavby stránky.
   zive-v1.2 (14. 12.): tabule stránky zápasu; v1.1 (13. 12.): zive.json místo NHL. */
(function () {
  var SRC = (document.currentScript && document.currentScript.src) || location.href;
  var API = (window.BANGER_ZIVE_API || '/api/zive.php');
  var ZJ = new URL('zive.json', SRC).href;
  var PRED = 10 * 60000, PO = 5 * 3600000;
  var apiMimo = 0;   // kdy naposledy server neodpověděl (pak 5 min rovnou zive.json)
  var posledni = null;

  function txt(el, t) { if (el && el.textContent !== t) el.textContent = t; }
  function tret(t, cas, pr) {
    t = String(t || '').toUpperCase();
    var n = /^(OT|PP|P)/.test(t) ? 'Prodl.' : /^(SO|SN|N)/.test(t) ? 'Nájezdy' : (parseInt(t, 10) || 1) + '. tř.';
    if (n === 'Nájezdy') return n;
    if (pr) return 'Přestávka po ' + (n === 'Prodl.' ? 'prodl.' : n);
    return n + (cas && cas !== '00:00' && cas !== '0:00' ? ' · ' + cas : '');
  }
  function konecTxt(k) { k = String(k || '').toUpperCase(); return k === 'PP' || k === 'OT' ? 'Po prodl.' : k === 'SN' || k === 'SO' ? 'Po nájezdech' : 'Konec'; }

  /* Odpověď serveru i zive.json na jeden tvar: {gid: {stav, h, a, popis, konecTyp}} */
  function zApi(d) {
    var o = {}; if (!d || !d.zapasy || !d.zapasy.forEach) return null;
    d.zapasy.forEach(function (g) {
      if (!g || g.gameId == null) return;
      var st = g.stav === 'hraje' || g.stav === 'konec' ? g.stav : 'pred';
      o[String(g.gameId)] = { stav: st, h: g.homeScore != null ? +g.homeScore : 0, a: g.awayScore != null ? +g.awayScore : 0,
        popis: st === 'hraje' ? tret(g.tretina, g.cas, g.prestavka) : '', konecTyp: g.konecTyp || '' };
    });
    return o;
  }
  function zJson(d) {
    var o = {}; if (!d || !d.games || !d.games.forEach) return null;
    d.games.forEach(function (g) {
      var s = g.gameState, st = s === 'LIVE' || s === 'CRIT' ? 'hraje' : s === 'FINAL' || s === 'OFF' ? 'konec' : 'pred';
      var pd = g.periodDescriptor || {}, c = g.clock || {};
      var typ = pd.periodType === 'SO' ? 'SO' : pd.periodType === 'OT' ? 'OT' : String(pd.number || 1);
      o[String(g.id)] = { stav: st, h: (g.homeTeam && g.homeTeam.score) || 0, a: (g.awayTeam && g.awayTeam.score) || 0,
        popis: st === 'hraje' ? tret(typ, c.timeRemaining, c.inIntermission) : '',
        konecTyp: st === 'konec' ? (pd.periodType === 'SO' ? 'SN' : pd.periodType === 'OT' ? 'PP' : '') : '' };
    });
    return o;
  }
  function vysel(tym, r, el) {   // tým tipu podle řádku (hosté vlevo .a, domácí vpravo .h) nebo podle data-home/away
    var A = el && el.querySelector('.a .tz, .a span'), H = el && el.querySelector('.h .tz, .h span');
    var a = (el && el.dataset.away) || (A && A.textContent.trim()), h = (el && el.dataset.home) || (H && H.textContent.trim());
    if (tym === a) return r.a > r.h; if (tym === h) return r.h > r.a; return null;
  }

  function radek(el, r) {
    var st = el.querySelector('.st'); if (!st) return false;
    if (st.querySelector('.skr:not(.zv)')) return false;   // dohraný zápas už má skóre ze stavby
    if (r.stav === 'pred') return false;
    var tipEl = st.querySelector('small.tipz, small.tipm');
    var m = tipEl && /tip\s+([A-Z]{3})/.exec(tipEl.textContent || ''), tym = (m && m[1]) || st.dataset.tym || null;
    if (tym) st.dataset.tym = tym;   // tým tipu si řádek pamatuje, i když se tip během zápasu nevešel
    var sk = r.a + ':' + r.h, zive = r.stav === 'hraje';
    if (zive) {
      var v0 = st.dataset.zh ? +st.dataset.zh : st.getBoundingClientRect().height; st.dataset.zh = v0;
      st.innerHTML = '<b class="num skr zv zive">' + sk + '</b><small class="m zive">' + r.popis + '</small>';
      if (tipEl) { st.appendChild(tipEl); if (st.getBoundingClientRect().height > v0 + 1) st.removeChild(tipEl); }   // tip se nevejde (aplikace) – je i v kartě
    } else {
      var ok = tym ? vysel(tym, r, el) : null;
      st.innerHTML = '<b class="num skr zv">' + sk + '</b>' + (ok === null ? '<small class="m">' + konecTxt(r.konecTyp) + '</small>'
        : '<small class="' + (ok ? 'ok zv-ok' : 'ko zv-ko') + '">' + (ok ? 'tip vyšel' : 'tip nevyšel') + '</small>');
    }
    el.classList.toggle('hraje-zive', zive);
    return true;
  }
  function tabule(el, r) {
    var c = el.querySelector('.tb-c'); if (!c || r.stav === 'pred') return;
    if (c.querySelector('.skore:not(.zv)')) return;
    var zive = r.stav === 'hraje';
    c.innerHTML = '<b class="num skore zv">' + r.a + '<i>:</i>' + r.h + '</b><small class="' + (zive ? 'zive' : '') + '">' + (zive ? r.popis : konecTxt(r.konecTyp)) + '</small>';
    el.classList.toggle('hraje-zive', zive);
  }
  function hlavicka(b, r) {   // b.vsad v hlavičce tipu – text se zkrátí, když by se hlavička zalomila nebo přetekla
    if (r.stav === 'pred') return;
    var p = b.closest('p') || b.parentElement, sp = b.parentElement;
    if (!b.dataset.zv) b.dataset.h0 = p.getBoundingClientRect().height;
    b.dataset.zv = '1';
    var h0 = +b.dataset.h0 || 0, sk = r.a + ':' + r.h, var_ = [], cls = 'vsad';
    if (r.stav === 'hraje') var_ = [' · hraje ' + sk + ' · ' + r.popis, ' · hraje ' + sk, ' · ' + sk];
    else {
      var ok = b.dataset.tym ? (b.dataset.tym === b.dataset.home ? r.h > r.a : b.dataset.tym === b.dataset.away ? r.a > r.h : null) : null;
      if (ok === null) { var t = konecTxt(r.konecTyp).toLowerCase(); var_ = [' · ' + t + ' ' + sk, ' · ' + sk]; }
      else { cls = ok ? 'vsad hned' : 'vsad'; var s = ok ? 'vyšel' : 'nevyšel'; var_ = [' · konec ' + sk + ' · ' + s, ' · ' + sk + ' · ' + s, ' · ' + s]; }
    }
    b.className = cls;
    for (var i = 0; i < var_.length; i++) {
      txt(b, var_[i]);
      if (!(h0 && p.getBoundingClientRect().height > h0 + 1) && sp.scrollWidth <= sp.clientWidth + 1) break;
    }
  }
  function nadpis(p, hry) {   // „Dnes v noci 8 zápasů (5 se hraje) · zítra 5“
    var ids = (p.dataset.zgids || '').split(',').filter(Boolean), n = 0, zn = 0;
    ids.forEach(function (i) { if (hry[i]) { zn++; if (hry[i].stav === 'hraje') n++; } });
    if (!zn) return;
    var t = p.textContent, m = /^(.*?\d+\s+zápas\S*)(\s\(\d+ (?:se \S+|živě)\))?(.*)$/.exec(t); if (!m) return;
    // zive-v2.4 (noc NA): podnadpis se nesmí zalomit – „(5 se hraje)“ na 360 px přidal řádek a celý úvod sjel o 23 px.
    // Výška a konec věty („ · večer 14“) se uloží před první změnou; použije se první varianta, která se vejde na stejnou výšku.
    if (p.dataset.zh0 === undefined) { p.dataset.zh0 = p.getBoundingClientRect().height; p.dataset.zb = m[3]; }
    var h0 = +p.dataset.zh0, zb = p.dataset.zb, se = n ? ' (' + n + ' se ' + (n === 1 ? 'hraje' : n < 5 ? 'hrají' : 'hraje') + ')' : '', zv = n ? ' (' + n + ' živě)' : '';
    var v = [m[1] + se + zb, m[1] + zv + zb, m[1] + se, m[1] + zv, m[1]];
    for (var i = 0; i < v.length; i++) { txt(p, v[i]); if (!h0 || p.getBoundingClientRect().height <= h0 + 1) break; }
  }
  function karta(el, r) {   // aplikace: karta zápasu bez řádku (span.t nahoře)
    var t = el.querySelector(':scope > .t'); if (!t || r.stav === 'pred' || /^Konec \d/.test(t.textContent) && !t.classList.contains('zv')) return;
    t.classList.add('zv'); txt(t, r.stav === 'hraje' ? r.a + ':' + r.h + ' · ' + r.popis : konecTxt(r.konecTyp) + ' ' + r.a + ':' + r.h);
  }

  function kresli(hry) {
    var i, x, r;
    var els = document.querySelectorAll('[data-gid]');
    for (i = 0; i < els.length; i++) {
      x = els[i]; r = hry[x.getAttribute('data-gid')]; if (!r) continue;
      if (x.classList.contains('tb')) tabule(x, r); else radek(x, r);
    }
    els = document.querySelectorAll('b.vsad[data-zgid]');
    for (i = 0; i < els.length; i++) { x = els[i]; r = hry[x.dataset.zgid]; if (r) hlavicka(x, r); }
    els = document.querySelectorAll('[data-zgid]:not(b)');
    for (i = 0; i < els.length; i++) { x = els[i]; r = hry[x.dataset.zgid]; if (r) karta(x, r); }
    els = document.querySelectorAll('p[data-zgids]');
    for (i = 0; i < els.length; i++) nadpis(els[i], hry);
    window.BangerZive.posledni = hry;
  }
  function aktivni() {   // je nějaký zápas na stránce kolem svého času?
    var n = Date.now(), els = document.querySelectorAll('[data-start]'), bez = false;
    for (var i = 0; i < els.length; i++) {
      var s = Date.parse(els[i].getAttribute('data-start'));
      if (isNaN(s)) { bez = true; continue; }
      if (n >= s - PRED && n <= s + PO) return true;
    }
    if (bez || !els.length) {   // starší stránky bez data-start: podle textu „Hraje se“
      var g = document.querySelectorAll('[data-gid]');
      for (var j = 0; j < g.length; j++) if (/Hraje se|\d+\. tř\.|Prodl\.|Nájezdy|Přestávka/.test(g[j].textContent)) return true;
    }
    return false;
  }
  function stahni(u, f) {
    var ac = window.AbortController ? new AbortController() : null, tm = ac && setTimeout(function () { ac.abort(); }, 8000);
    return fetch(u + (u.indexOf('?') < 0 ? '?' : '&') + 't=' + Date.now(), { cache: 'no-store', signal: ac && ac.signal })
      .then(function (o) { if (tm) clearTimeout(tm); return o.ok ? o.json() : null; }).then(f).catch(function () { if (tm) clearTimeout(tm); return null; });
  }
  var bezi = false;
  function nacti(vynutit) {
    if (bezi || (!vynutit && !aktivni())) return;
    bezi = true;
    var z = function () { return stahni(ZJ, zJson); };
    var cesta = !vynutit && Date.now() - apiMimo < 300000 ? z() : stahni(API, zApi).then(function (h) { if (h) return h; apiMimo = Date.now(); return z(); });
    cesta.then(function (h) { bezi = false; if (h) { posledni = h; try { kresli(h); } catch (e) {} } }, function () { bezi = false; });
  }
  window.BangerZive = { nacti: nacti, kresli: kresli, verze: 'zive-v2.0', posledni: null };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { nacti(); }); else nacti();
  setInterval(function () { if (!document.hidden) nacti(); }, 30000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) nacti(); });
  addEventListener('pageshow', function (e) { if (e.persisted) nacti(); });
})();
