/* playoff-v2.1 (audit 31. 12.): změna „+7 za týden“, odkaz na dnešní zápas týmu na hraně v hlavní kartě.
   playoff-v2.0 (Lukáš 31. 12. 2026 18:28): Šance na play-off NHL (playoff.html).
   Pořadí v divizích je ve stránce zdarma; šance na postup a změna za týden přijdou jen předplatitelům a zkoušejícím
   jako placená sada „playoff“ (api/unlock.php). Bez předplatného zůstane zámek a tlačítko. Vše přes textContent. */
(function () {
  var S = String.fromCharCode(47), API = location.origin + S + 'api' + S;
  function api(c, telo) {
    var o = telo === undefined ? { credentials: 'same-origin', cache: 'no-store' } : { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(telo) };
    return fetch(API + c, o).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j.ok = r.ok && j.ok !== false; return j; }); }).catch(function () { return { ok: false }; });
  }
  function sp(x) { return x > 0.995 ? '>99\u00a0%' : x < 0.005 ? '<1\u00a0%' : Math.round(x * 100) + '\u00a0%'; }
  function datum(s) { if (!s) return ''; var p = s.slice(0, 10).split('-'); return +p[2] + '.\u00a0' + +p[1] + '.'; }
  function start() {
    var box = document.getElementById('poBox'); if (!box) return;
    api('me.php').then(function (ja) {
      if (!(ja.ok && (ja.premium || ja.vip))) return;
      api('unlock.php', { slug: 'playoff' }).then(function (u) {
        var d = u && u.ok && u.pack && u.pack.content; if (!d || !d.tymy) return;
        var jm = {};
        [].forEach.call(box.querySelectorAll('.po-r'), function (r) {
          var t = r.getAttribute('data-t'), v = d.tymy[t]; if (!v) return;
          jm[t] = (r.querySelector('.tl-t > span') || {}).textContent || t;
          var b = r.querySelector('.po-p'); b.textContent = sp(v.p); b.classList.remove('po-uk');
          var z = r.querySelector('.po-zm'), zm = Math.round((v.zm || 0) * 100);
          if (v.zm != null && zm !== 0) { z.textContent = (zm > 0 ? '+' : '\u2212') + Math.abs(zm);   /* nove-stranky-v1.5: „za týden“ je v podnadpisu stránky, podřádek týmu se vejde celý */ z.className = 'po-zm ' + (zm > 0 ? 'nah' : 'dol'); z.title = 'změna šance za poslední týden (procentní body)'; }   // playoff-v2.1 (audit): srozumitelně místo ▼ 14
          r.classList.toggle('po-jisty', v.p >= 0.9);
        });
        box.classList.remove('po-zam'); document.documentElement.classList.add('po-odemceno');
        // hlavní karta: tým nejblíž 50 % (na hraně postupu)
        // nove-stranky-v2.0 (kritik celku 5): tým na hraně postupu v konferenci, kterou má přepínač vybranou (stejný zdroj, přepíná se s ním)
        var hk = document.getElementById('poHk'), prvni = true;
        function naHrane() {
          var pan = box.querySelector('[role=tabpanel]:not([hidden])') || box, vk = {};
          [].forEach.call(pan.querySelectorAll('.po-r'), function (r) { vk[r.getAttribute('data-t')] = 1; });
          var hr = Object.keys(d.tymy).filter(function (t) { return jm[t] && vk[t]; }).sort(function (a, b) { return Math.abs(d.tymy[a].p - 0.5) - Math.abs(d.tymy[b].p - 0.5); })[0];
          if (!hk || !hr) return;
          var tb = box.querySelector('[role=tab][aria-selected=true]'), kn = tb ? ' · ' + tb.textContent.trim() : '';
          hk.querySelector('.tip-k span').textContent = 'Na hraně postupu' + kn + (d.aktualizace ? ' · ' + datum(d.aktualizace) : '');
          var hv = hk.querySelector('.hk-v'); hv.textContent = sp(d.tymy[hr].p); hv.classList.add('num'); hv.classList.remove('po-hv');   /* nove-stranky-v1.3: číslo 28 px */
          document.getElementById('poHp').textContent = jm[hr] + ' · čekáme ' + d.tymy[hr].b + '\u00a0bodů';   // nove-stranky-v1.5 (kritik 4. kolo): jeden řádek
          if (prvni) { var c = hk.querySelector('.po-cta'); if (c) c.remove(); var u = hk.querySelector('.po-ukz'); if (u) u.remove(); var z0 = hk.querySelector('.tip-k .zamek'); if (z0) z0.remove(); }
          var dn = hk.querySelector('.po-dnes'); if (dn && (dn.getAttribute('data-t') !== hr || !prvni)) { if (dn.getAttribute('data-t') !== hr) dn.remove(); }   // odkaz jen u týmu, který ho má; výška karty se po načtení už nemění
          prvni = false;
        }
        naHrane();
        [].forEach.call(document.querySelectorAll('.po-seg [role=tab]'), function (b) { b.addEventListener('click', function () { setTimeout(naHrane, 0); }); });
        var sub = document.getElementById('poSub');
        if (sub) sub.textContent = 'Z ' + (d.simulaci || 10000).toLocaleString('cs-CZ') + '\u00a0simulací\u00a0zbytku\u00a0sezóny' + (d.odDne ? ', malé číslo je změna\u00a0za\u00a0týden.' : '.');   // obsah-v1.1: bez osamělého konce   // kritik-v10 bod 15: jedna věta
        try { dispatchEvent(new Event('banger:panel')); } catch (e) { }
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
