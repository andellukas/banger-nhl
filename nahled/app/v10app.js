// app-v2.40 (kritik aplikace) / app-v2.39 (v10, Lukáš 29. 12.: „aplikace podle webu“) – stejné prvky jako web v10: barevné zkratky týmů, ikony sekcí podle významu, zelená karta Tip dne
(function () {
  var IK = { 'z-vysl': 'vysl', 'z-prodej': 'prodej', 'z-tipy': 'tipy', 'z-deb': 'deb', 'z-br': 'br' };
  function ikony(root) {
    root.querySelectorAll('section.sec').forEach(function (s) {
      if (s.dataset.ik !== undefined) return; var ik = '';
      for (var k in IK) if (s.classList.contains(k)) ik = IK[k];
      var h = (s.querySelector('.sec-h h2') || {}).textContent || '';
      if (!ik && /večer|noci|Dnes|Zítra|Pondělí|Úterý|Středa|Čtvrtek|Pátek|Sobota|Neděle/.test(h)) ik = 'tipy';
      if (/^Tvůj tým|^Vyplatí se to|^Jak ukládáme/.test(h)) ik = 'info';
      if (/^Ceník/.test(h)) ik = '';
      s.dataset.ik = ik;
    });
  }
  function odznaky(root) {
    root.querySelectorAll('.ef.zk svg text').forEach(function (tx) {
      var ef = tx.closest('.ef'); if (!ef || ef.dataset.v10) return; ef.dataset.v10 = 1;
      var b = document.createElement('span'); b.className = 'v10-odz' + (ef.classList.contains('v') ? ' v10-odz-v' : '');
      b.textContent = tx.textContent; b.style.setProperty('--tc', tx.getAttribute('fill') || '#8a8f98'); ef.replaceWith(b);
    });
    root.querySelectorAll('.rz8 > span > span[style]').forEach(function (e) {
      if (e.dataset.v10) return; var c = e.style.color; if (!c) return; e.dataset.v10 = 1;
      e.classList.add('v10-odz'); e.style.setProperty('--tc', c);
      var pr = e.parentNode.querySelector('.ef.zk'); if (pr && !pr.querySelector('text')) pr.remove();
    });
  }
  function hero() {   // app-v2.40: karta Tip dne jako na webu – zelené tlačítko a věta pod ním, bez řádku Čechů
    var h = document.querySelector('#hero section.hero'); if (!h || h.dataset.v10) return;
    var x = h.querySelector(':scope > p.x'); if (x) x.remove();
    var l = h.querySelector(':scope > button.lock'); if (!l) return; var go = l.querySelector('.go');
    if (go && /Zobrazit/.test(go.textContent)) { l.classList.add('v10-sek'); var ic = l.querySelector('svg'); if (ic) ic.remove(); var sp = l.querySelector('span:not(.go)'); if (sp) sp.textContent = 'Kdo dá gól'; go.textContent = 'Ukázat ›'; return; }   // app-v2.48: zkoušející/předplatitel – bez zámku, vedlejší tlačítko
    if (!go || !/Vyzkoušet zdarma/.test(go.textContent)) return; h.dataset.v10 = 1;
    l.classList.add('v10-cta'); l.textContent = 'Vyzkoušet 3 dny zdarma';
    var p = document.createElement('p'); p.className = 'v10-cta-p'; p.textContent = 'Tenhle tip máš zdarma. Ostatní zápasy s rozborem odemkneš na 3\u00a0dny.'; h.appendChild(p);
  }
  function garSchovej() {   // app-v2.50 (kritik 10. kolo): zkoušející a předplatitel nevidí „Vyzkoušet 3 dny zdarma“
    var p = document.getElementById('prihlasen'), up = document.getElementById('uPremium');
    var ma = !!(p && !p.hidden && up && /zkouška|ano|aktivní/.test(up.textContent));
    document.querySelectorAll('#v-vysledky section.gar-s').forEach(function (g) { g.hidden = ma; g.style.display = ma ? 'none' : ''; });
  }
  function garText() {
    document.querySelectorAll('#v-vysledky section.gar-s').forEach(function (g) {
      var b = g.querySelector('.v10-gbtn'); if (!b || g.querySelector('.v10-gtxt')) return;
      var gt = document.createElement('div'); gt.className = 'v10-gtxt'; var gb = document.createElement('b'); gb.textContent = 'Odemkni všechno na 3 dny zdarma'; var gp2 = document.createElement('span'); gp2.textContent = 'Tipy u všech zápasů, střelci a góly. Bez karty.'; gt.appendChild(gb); gt.appendChild(gp2); b.parentNode.insertBefore(gt, b);
    });
  }
  function vysledky() {   // app-v2.40: Výsledky jako na webu – karty, ikony nadpisů, starší dny sbalené
    document.querySelectorAll('#v-vysledky .vys-panel').forEach(function (pn) {
      if (pn.dataset.v10 || !pn.querySelector('.skup')) return; pn.dataset.v10 = 1;
      pn.querySelectorAll(':scope > .sec-h').forEach(function (h) { var t = (h.querySelector('h2') || {}).textContent || '';
        if (h.classList.contains('den')) return; h.dataset.ik = /Statistiky/.test(t) ? 'info' : 'vysl'; });
      var g = pn.querySelector(':scope > section.gar-s');
      if (g && !g.querySelector('.v10-gbtn')) { g.dataset.ik = 'prodej'; var a = document.createElement('a'); a.className = 'v10-gbtn'; a.href = '#ucet'; a.dataset.view = 'ucet'; a.textContent = 'Vyzkoušet 3 dny zdarma';
        a.addEventListener('click', function (e) { var t = document.querySelector('.tabbar a[data-view="ucet"]'); if (t) { e.preventDefault(); t.click(); } });
        (g.querySelector('.gar8') || g).appendChild(a); }
      var zv = pn.querySelector(':scope > .hk8.zive8'); if (g && zv && zv.nextElementSibling !== g) zv.after(g);   // app-v2.44: nabídka až za Živými tipy (bez +486 Kč dvakrát pod sebou)
      if (g) { var gp = g.querySelector('.gar8 > p'); if (gp && /^Prosinec|^Leden|zatím/.test(gp.textContent) && /\+\d/.test(gp.textContent)) gp.hidden = true; }   // app-v2.45: číslo je hned nad v grafu
      if (g && !g.querySelector('.v10-gtxt')) { var gt = document.createElement('p'); gt.className = 'v10-gtxt'; gt.textContent = 'Všechny dnešní tipy, střelce a góly odemkneš na 3 dny zdarma, bez karty.'; var g8 = g.querySelector('.gar8') || g; g8.insertBefore(gt, g8.querySelector('.v10-gbtn')); }
      if (g && pn.id === 'vys-vitez') { var go = document.getElementById('vys-goly'); if (go && !go.querySelector('section.gar-s')) { var kl = g.cloneNode(true); kl.querySelectorAll('.v10-gbtn').forEach(function (b) { b.addEventListener('click', function (e) { var t = document.querySelector('.tabbar a[data-view="ucet"]'); if (t) { e.preventDefault(); t.click(); } }); });
        var ref = go.querySelector(':scope > .hk8.zive8') || go.querySelector(':scope > .hk8'); if (ref) ref.after(kl); } }   // app-v2.45 (Lukáš 10:12 + kritik): i u Gólů výzva k odemknutí
      var dny = [].filter.call(pn.children, function (e) { return e.matches('.sec-h.den'); });
      if (dny.length > 3) {
        var skryte = [];
        dny.slice(3).forEach(function (h) { skryte.push(h); var s = h.nextElementSibling; if (s && s.classList.contains('skup')) skryte.push(s); });
        skryte.forEach(function (e) { e.hidden = true; e.classList.add('v10-skryto'); });
        var b = document.createElement('button'); b.type = 'button'; b.className = 'v10-starsi'; b.textContent = 'Zobrazit starší dny (' + (dny.length - 3) + ')';
        b.addEventListener('click', function () { skryte.forEach(function (e) { e.hidden = false; }); b.remove(); });
        var po = dny[2].nextElementSibling; (po && po.classList.contains('skup') ? po : dny[2]).after(b);
      }
    });
  }
  function den() {   // app-v2.41 (kritik aplikace 2. kolo): Včera bez zdvojeného seznamu, vysvětlivka jen kde platí, nabídka bez zdvojeného „bez karty“
    var sel = document.querySelector('#prepinac [aria-selected="true"]'), d = sel ? sel.dataset.den : '';
    var vc = document.querySelector('#v-zapasy section.vc-sec'), dn = document.getElementById('dny'), zitra = !!(sel && /Zítra/.test(sel.textContent));
    if (vc && d !== 'vcera') vc.hidden = zitra;
    if (dn) dn.hidden = d === 'vcera' && !!vc;   // Včera: jen jeden seznam – ten s fajfkami a tipem
    if (vc && dn && d === 'vcera' && dn.nextElementSibling !== vc) dn.after(vc);
    var vt = document.querySelector('#vcera > a.vt8'); if (vc && vt && d !== 'vcera' && vt.nextElementSibling !== vc) vt.after(vc);   // zpět na původní místo
    if (vc) { var vh = vc.querySelector(':scope > .sec-h'); if (vh) vh.hidden = d === 'vcera';
      vc.querySelectorAll('a.lnk').forEach(function (a) { if (!/Ukázat včerejšek/.test(a.textContent)) return; var r = a.parentElement; if (!r || r === vc || !vc.contains(r) || r.querySelector('ol')) r = a; r.hidden = d === 'vcera'; }); }
    var lg = document.querySelector('#v-zapasy .legenda');
    if (lg) { if (!lg.dataset.puv) lg.dataset.puv = lg.textContent; lg.hidden = d === 'vcera';
      var tipy = !!document.querySelector('#dny .s-tipem');
      var t = tipy ? lg.dataset.puv : (zitra ? 'Číslo = šance na výhru · tipy v den zápasu' : 'Číslo = šance na výhru'); if (lg.textContent !== t) lg.textContent = t; }
    var hp = document.getElementById('hlavniPozn'); if (hp) hp.hidden = /bez karty/i.test(hp.textContent) && !!document.querySelector('#nabidka .pozn.gar');
    var vw = document.querySelector('#v-vysledky .vys-web'); if (vw) vw.classList.add('v10-vw');
  }
  function vse() { ikony(document); odznaky(document); hero(); vysledky(); garText(); garSchovej(); den(); }
  var t = 0; new MutationObserver(function () { clearTimeout(t); t = setTimeout(vse, 30); }).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', vse); vse();
})();
