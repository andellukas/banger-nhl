// app-v2.39 (v10, Lukáš 29. 12.: „aplikace podle webu“) – stejné prvky jako web v10: barevné zkratky týmů, ikony sekcí podle významu, zelená karta Tip dne
(function () {
  var IK = { 'z-vysl': 'vysl', 'z-prodej': 'prodej', 'z-tipy': 'tipy', 'z-deb': 'deb', 'z-br': 'br' };
  function ikony(root) {
    root.querySelectorAll('section.sec').forEach(function (s) {
      if (s.dataset.ik !== undefined) return; var ik = '';
      for (var k in IK) if (s.classList.contains(k)) ik = IK[k];
      var h = (s.querySelector('.sec-h h2') || {}).textContent || '';
      if (!ik && /večer|noci|Dnes|Zítra|Pondělí|Úterý|Středa|Čtvrtek|Pátek|Sobota|Neděle/.test(h)) ik = 'tipy';
      if (/^Tvůj tým/.test(h)) ik = 'info';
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
  function vse() { ikony(document); odznaky(document); }
  var t = 0; new MutationObserver(function () { clearTimeout(t); t = setTimeout(vse, 30); }).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', vse); vse();
})();
