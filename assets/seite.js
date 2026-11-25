// Hell/Dunkel: System → Hell → Dunkel, gemerkt im Browser
(function () {
  const root = document.documentElement, btn = document.getElementById('themeBtn');
  const labels = { system: '◐ System', light: '☀ Hell', dark: '☾ Dunkel' };
  let mode = 'system';
  try { mode = localStorage.getItem('theme') || 'system'; } catch (e) {}
  function apply() {
    if (mode === 'system') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', mode);
    btn.textContent = labels[mode];
  }
  btn.addEventListener('click', function () {
    mode = mode === 'system' ? 'light' : mode === 'light' ? 'dark' : 'system';
    try { localStorage.setItem('theme', mode); } catch (e) {}
    apply();
  });
  apply();
})();
const RUHIG = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// Bildbetrachter mit Blättern (← →), Esc schließt
(function () {
  const box = document.getElementById('lightbox'), img = box.querySelector('img'), cap = box.querySelector('p');
  const bilder = Array.from(document.querySelectorAll('[data-cap]')).filter(function (b) { return b.querySelector('img'); });
  let nr = 0;
  function zeige(i) {
    nr = (i + bilder.length) % bilder.length;
    const b = bilder[nr], q = b.querySelector('img');
    img.src = q.src; img.alt = q.alt; cap.textContent = b.dataset.cap + '  ·  ' + (nr + 1) + ' / ' + bilder.length;
  }
  bilder.forEach(function (b, i) { b.addEventListener('click', function () { zeige(i); box.showModal(); }); });
  box.querySelector('.lb-prev').addEventListener('click', function (e) { e.stopPropagation(); zeige(nr - 1); });
  box.querySelector('.lb-next').addEventListener('click', function (e) { e.stopPropagation(); zeige(nr + 1); });
  box.querySelector('.lb-close').addEventListener('click', function () { box.close(); });
  box.addEventListener('click', function (e) { if (e.target === box || e.target === img) box.close(); });
  box.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') zeige(nr - 1);
    if (e.key === 'ArrowRight') zeige(nr + 1);
  });
})();

// Scroll: Fortschritt, aktiver Menüpunkt, Einblenden
(function () {
  const bar = document.getElementById('progress');
  // nur Sprungmarken auf dieser Seite (auf Programmseiten zeigen die Links auf die Startseite)
  const links = Array.from(document.querySelectorAll('nav.links a')).filter(function (a) { return a.getAttribute('href').charAt(0) === '#'; });
  const ziele = links.map(function (a) { return document.querySelector(a.getAttribute('href')); });
  function scroll() {
    const h = document.documentElement.scrollHeight - innerHeight;
    bar.style.width = (h > 0 ? scrollY / h * 100 : 0) + '%';
    let aktiv = -1;
    ziele.forEach(function (z, i) { if (z && z.getBoundingClientRect().top < innerHeight * .35) aktiv = i; });
    links.forEach(function (a, i) { a.classList.toggle('aktiv', i === aktiv); });
  }
  addEventListener('scroll', scroll, { passive: true }); scroll();
  if (RUHIG || !('IntersectionObserver' in window)) return;
  const teile = document.querySelectorAll('section h2, section .sub, .agent-grid .pane, .panes .pane, .card, .steps li, .node, .demo, .gallery, ul.checks li, .fakten div, .verwandt a');
  const io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  teile.forEach(function (t, i) {
    if (t.getBoundingClientRect().top < innerHeight) return;   // schon sichtbar: nicht verstecken
    t.classList.add('reveal'); t.style.transitionDelay = (i % 4) * 60 + 'ms'; io.observe(t);
  });
})();

// Lichtschein im Kopf folgt der Maus
(function () {
  const hero = document.querySelector('.hero');
  if (RUHIG || !hero) return;
  hero.addEventListener('pointermove', function (e) {
    const r = hero.getBoundingClientRect();
    hero.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    hero.style.setProperty('--my', (e.clientY - r.top) + 'px');
  });
})();

// Zahlen hochzählen und Terminals tippen, sobald sichtbar
(function () {
  if (RUHIG || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const el = e.target;
      if (el.dataset.count) {
        const ziel = +el.dataset.count, t0 = performance.now();
        (function lauf(t) { const k = Math.min(1, (t - t0) / 900); el.textContent = Math.round(ziel * k * (2 - k)); if (k < 1) requestAnimationFrame(lauf); })(t0);
      } else {
        const zeilen = el.dataset.html.split('\n');
        let i = 0; el.innerHTML = '<span class="cursor">&nbsp;</span>';
        (function weiter() {
          i++;
          el.innerHTML = zeilen.slice(0, i).join('\n') + (i < zeilen.length ? '\n<span class="cursor">&nbsp;</span>' : '');
          if (i < zeilen.length) setTimeout(weiter, 420);
        })();
      }
    });
  }, { threshold: .6 });
  document.querySelectorAll('[data-count]').forEach(function (el) { io.observe(el); });
  document.querySelectorAll('.agent-grid pre.term, .card .shot.code pre.term, .phero pre.term, .panes pre.term').forEach(function (el) {
    el.dataset.html = el.innerHTML; el.style.minHeight = el.offsetHeight + 'px'; io.observe(el);
  });
})();

// Werkzeuge filtern
(function () {
  const knoepfe = document.querySelectorAll('.filter button'), karten = document.querySelectorAll('#programme .card[data-tags]'), n = document.querySelector('.filter-n');
  knoepfe.forEach(function (k) {
    k.addEventListener('click', function () {
      const f = k.dataset.filter.split(' ');
      let sichtbar = 0;
      knoepfe.forEach(function (x) { x.classList.toggle('on', x === k); x.setAttribute('aria-pressed', x === k); });
      karten.forEach(function (c) {
        const ok = f[0] === 'alle' || f.indexOf(c.dataset.tags) >= 0;
        c.classList.toggle('weg', !ok); if (ok) sichtbar++;
      });
      n.textContent = f[0] === 'alle' ? '' : sichtbar + ' von ' + karten.length;
    });
  });
})();
