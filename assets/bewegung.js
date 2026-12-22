// Bewegung mit anime.js (assets/anime.umd.min.js, MIT-Lizenz). Reine Zugabe: ohne dieses Skript, ohne anime.js
// oder bei „weniger Bewegung“ (RUHIG aus seite.js) bleibt die Seite vollständig lesbar und bedienbar.
(function () {
  const wurzel = document.documentElement, A = window.anime;
  if (RUHIG || !A) { wurzel.classList.remove('startet'); return; }
  const feder = A.spring({ bounce: .5, duration: 450 });
  const alle = function (s, el) { return Array.from((el || document).querySelectorAll(s)); };

  // Auftritt beim Laden: Überschrift Wort für Wort, dann der Rest leicht versetzt
  (function () {
    const kopf = document.querySelector('.hero, .phero, .repo-hero');
    if (!kopf) return;
    const h1 = kopf.querySelector('h1'), original = h1.innerHTML;
    const grad = h1.querySelector('.grad');
    // Verlauf über die ganze (auch umbrochene) Zeile: jedes Wort bekommt seinen Ausschnitt davon
    const breite = grad ? Array.from(grad.getClientRects()).reduce(function (s, r) { return s + r.width; }, 0) : 0;
    const woerter = [];
    (function zerlege(knoten) {
      Array.from(knoten.childNodes).forEach(function (n) {
        if (n.nodeType === 1) return zerlege(n);
        if (n.nodeType !== 3) return;
        const neu = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(function (t) {
          if (!t.trim()) { neu.append(t); return; }
          const w = document.createElement('span'); w.className = 'wort'; w.textContent = t;
          neu.append(w); woerter.push(w);
        });
        n.replaceWith(neu);
      });
    })(h1);
    if (grad) {
      let x = 0, zeile = null, rechts = 0;
      alle('.wort', grad).forEach(function (w) {
        const r = w.getBoundingClientRect();
        if (zeile !== null && Math.abs(r.top - zeile) < 4) x += r.left - rechts;   // Leerzeichen in derselben Zeile
        w.style.backgroundSize = breite + 'px 100%'; w.style.backgroundPosition = -x + 'px 0';
        x += r.width; rechts = r.right; zeile = r.top;
      });
      grad.classList.add('zerlegt');
    }
    const rest = alle('.eyebrow, .crumb, .kopf > img, .kopf .tag, .lead, .cta, .stats, .grid > div > .meta', kopf);
    const bild = alle('.hero-shot, .bildrahmen', kopf);
    const weg = function (els) { els.forEach(function (e) { e.style.opacity = e.style.transform = ''; }); };
    A.animate(woerter, { opacity: [0, 1], translateY: ['.5em', '0em'], duration: 550, delay: A.stagger(70), ease: 'outCubic',
      onComplete: function () { h1.innerHTML = original; } });
    A.animate(rest, { opacity: [0, 1], translateY: [14, 0], duration: 500, delay: A.stagger(70, { start: 150 }), ease: 'outCubic',
      onComplete: function () { weg(rest); } });
    if (bild.length) A.animate(bild, { opacity: [0, 1], translateY: [28, 0], duration: 750, delay: 200, ease: 'outCubic',
      onComplete: function () { weg(bild); } });
    wurzel.classList.remove('startet');
  })();
  wurzel.classList.remove('startet');

  // Rollenbahn: das Paket fährt mit dem Scrollen, die Rollen drehen passend zum Weg
  (function () {
    const band = document.querySelector('.band');
    if (!band) return;
    const svg = band.querySelector('svg'), paket = band.querySelector('.paket'), rolle = band.querySelector('.rolle');
    const melder = band.querySelector('.ls'), text = band.querySelector('.ls-text');
    const B = 1200, H = 120, PAKET = 64, RADIUS = 13, LS = 600, stand = { p: 0 };
    let links = 0, weg = 0, belegt = null;
    function zeichne() {
      const x = links + weg * stand.p;
      paket.setAttribute('transform', 'translate(' + x.toFixed(1) + ' 0)');
      rolle.setAttribute('transform', 'rotate(' + (x / RADIUS * 180 / Math.PI % 360).toFixed(1) + ' 20 80)');
      const jetzt = x < LS && x + PAKET > LS;
      if (jetzt !== belegt) { belegt = jetzt; melder.classList.toggle('belegt', jetzt); text.textContent = 'Lichtschranke: ' + (jetzt ? 'belegt' : 'frei'); }
    }
    function messen() {   // sichtbarer Ausschnitt der Zeichnung (am Handy nur die Mitte)
      const r = svg.getBoundingClientRect(), halb = r.width / Math.max(r.width / B, r.height / H) / 2;
      links = B / 2 - halb + 10; weg = 2 * halb - 20 - PAKET; zeichne();
    }
    addEventListener('resize', messen); messen();
    A.animate(stand, { p: [0, 1], duration: 1000, ease: 'linear', onUpdate: zeichne,
      autoplay: A.onScroll({ target: band, sync: .5 }) });
  })();

  // Zusammenspiel: ein Telegramm wandert TIA → TwinReAction → Lagerverwaltung und zurück
  (function () {
    const flow = document.querySelector('.flow');
    if (!flow || !('IntersectionObserver' in window)) return;
    const knoten = alle('.node', flow), draht = alle('.wire', flow);
    if (knoten.length !== draht.length + 1) return;
    flow.classList.add('telegramm');
    const punkte = draht.map(function (d) { const p = document.createElement('i'); d.append(p); return p; });
    const tl = A.createTimeline({ loop: true, loopDelay: 500, autoplay: false });
    function sende(i, hin) {
      const ziel = knoten[hin ? i + 1 : i];
      tl.add(punkte[i], { left: hin ? ['0%', '100%'] : ['100%', '0%'], duration: 900, ease: 'inOutQuad',
        onBegin: function () { punkte[i].classList.toggle('antwort', !hin); punkte[i].style.opacity = 1; },
        onComplete: function () {
          punkte[i].style.opacity = 0; ziel.classList.add('empfang');
          setTimeout(function () { ziel.classList.remove('empfang'); }, 450);
        } }, '+=250');
    }
    draht.forEach(function (d, i) { sende(i, true); });
    draht.slice().reverse().forEach(function (d, i) { sende(draht.length - 1 - i, false); });
    new IntersectionObserver(function (es) { if (es[es.length - 1].isIntersecting) tl.play(); else tl.pause(); }).observe(flow);
  })();

  // Filter: Karten gleiten an ihren neuen Platz. seite.js filtert am Knopf; gemessen wird davor (capture) und danach.
  (function () {
    const filter = document.querySelector('.filter'), karten = alle('#programme .card[data-tags]');
    if (!filter) return;
    let vorher = null, lauf = [];
    const frei = function (c) { c.classList.remove('gleitet'); c.style.transform = c.style.opacity = ''; };
    filter.addEventListener('click', function (e) {
      if (!e.target.closest('button')) return;
      vorher = karten.map(function (c) { return c.classList.contains('weg') ? null : c.getBoundingClientRect(); });
      lauf.forEach(function (a) { a.pause(); }); lauf = [];
      karten.forEach(function (c) { frei(c); if (c.classList.contains('reveal')) c.classList.add('in'); c.classList.add('gleitet'); });
    }, true);
    filter.addEventListener('click', function () {
      if (!vorher) return;
      karten.forEach(function (c, i) {
        if (c.classList.contains('weg')) return frei(c);
        const alt = vorher[i], r = c.getBoundingClientRect(), ende = function () { frei(c); };
        if (!alt) lauf.push(A.animate(c, { opacity: [0, 1], scale: [.96, 1], duration: 350, ease: 'outCubic', onComplete: ende }));
        else if (alt.left !== r.left || alt.top !== r.top)
          lauf.push(A.animate(c, { translateX: [alt.left - r.left, 0], translateY: [alt.top - r.top, 0], duration: 450, ease: 'outCubic', onComplete: ende }));
        else frei(c);
      });
      vorher = null;
    });
  })();

  // Logo federt beim Überfahren mit der Maus
  alle('.card, .verwandt a').forEach(function (el) {
    const logo = el.querySelector('h3 img') || (el.matches('.verwandt a') && el.querySelector('img'));
    if (!logo) return;
    el.addEventListener('pointerenter', function (e) {
      if (e.pointerType !== 'mouse') return;
      A.animate(logo, { scale: [.8, 1], rotate: [-10, 0], ease: feder, onComplete: function () { logo.style.transform = ''; } });
    });
  });

  // Knöpfe geben beim Drücken nach
  (function () {
    let knopf = null;
    addEventListener('pointerdown', function (e) {
      const k = e.target.closest && e.target.closest('.btn, .filter button, .theme-btn, .blaettern a');
      if (!k || k.disabled || e.button) return;
      knopf = k; A.animate(k, { scale: .95, duration: 90, ease: 'outQuad' });
    });
    function los() {
      if (!knopf) return;
      const k = knopf; knopf = null;
      A.animate(k, { scale: 1, ease: feder, onComplete: function () { if (knopf !== k) k.style.transform = ''; } });
    }
    ['pointerup', 'pointercancel', 'dragend', 'blur'].forEach(function (n) { addEventListener(n, los); });
  })();
})();
