import { animate, createTimeline, createLayout, createDraggable, onScroll, engine, spring, stagger, splitText, scrambleText } from './anime.esm.min.js'

const $ = id => document.getElementById(id), alle = (s, w = document) => [...w.querySelectorAll(s)]
const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches
let halt = false

// ---- Steuerpult: Zeitleiste, Tempo und Not-Halt ----
{
  const zeit = $('zeit'), teile = alle('[data-marke], main > section > .wrap > h2').map(x => x.dataset.marke ? [x, x.dataset.marke] : x.closest('[data-marke]') ? null : [x.closest('section'), x.textContent.trim()]).filter(Boolean)
  const marken = teile.map(([, name]) => { const s = document.createElement('span'); s.textContent = name; $('marken').append(s); return s })
  const strecke = () => document.documentElement.scrollHeight - innerHeight
  const lies = () => { const h = strecke() || 1, orte = teile.map(([t]) => Math.min(t.getBoundingClientRect().top + scrollY, h) / h)
    zeit.value = scrollY / h * 1000; let hier = 0
    marken.forEach((m, i) => { m.style.left = orte[i] * 100 + '%'; m.style.setProperty('--b', Math.max(0, (orte[i + 1] ?? 1) - orte[i]) * 100 + '%'); if (scrollY / h >= orte[i] - .012) hier = i })
    marken.forEach((m, i) => { m.classList.toggle('hier', i === hier); m.classList.toggle('rand', i === hier && orte[i] > (innerWidth < 640 ? .5 : .92)) }); zeit.setAttribute('aria-valuetext', teile[hier]?.[1] ?? '') }
  zeit.addEventListener('input', () => scrollTo({ top: zeit.value / 1000 * strecke(), behavior: 'instant' }))
  addEventListener('scroll', lies, { passive: true }); new ResizeObserver(lies).observe(document.body); lies()
  $('tempo').addEventListener('input', () => { engine.speed = +$('tempo').value; $('tempo-wert').textContent = $('tempo').value.replace('.', ',') + '×' })
  $('halt').addEventListener('click', () => { halt = !halt; halt ? engine.pause() : engine.resume(); $('halt').setAttribute('aria-pressed', halt); $('halt').lastElementChild.textContent = halt ? 'Entriegeln' : 'Not-Halt' })
  // anime.js läuft nach einem Tabwechsel von selbst weiter. Ein gedrückter Not-Halt soll aber gedrückt bleiben.
  document.addEventListener('visibilitychange', () => { if (!document.hidden && halt) engine.pause() })
  $('pult').hidden = false
}

// ---- Die Palette: Beim Laden stapeln sich die Kisten, beim Scrollen fährt alles auseinander ----
if ($('buehne') && !ruhig) {
  const wege = alle('.weg'), kisten = alle('.kiste')
  animate(kisten, { translateY: [-900, 0], duration: 900, delay: stagger(55), ease: 'out(4)' })
  animate(alle('.rollen line'), { strokeDashoffset: [0, 0], opacity: [.35, 1], duration: 500, delay: stagger(14, { from: 'center' }) })
  const fahrt = createTimeline({ defaults: { ease: 'inOut(2)', duration: 1000 }, autoplay: onScroll({ target: '#buehne', enter: 'top top', leave: 'bottom bottom', sync: .6 }) })
  fahrt.add('.titel', { translateY: '-130%', duration: 700, ease: 'in(2)' }, 0)
    .add('#stapel', { scale: innerWidth > 992 ? [1, .8] : [1, .9], translateX: innerWidth > 992 ? [250, -20] : [0, -62], translateY: innerWidth > 992 ? [70, 75] : [0, -230] }, 0)
    .add(wege, { translateX: k => +k.dataset.ex, translateY: k => +k.dataset.ey, delay: stagger(28, { from: 'last' }) }, 80)
    .add({}, { duration: 300 })
  for (const k of kisten) { const hebe = y => !halt && animate(k, { translateY: y, duration: 400, ease: 'out(3)' }); k.addEventListener('pointerenter', () => hebe(-22)); k.addEventListener('pointerleave', () => hebe(0)) }
}

// ---- Große Namen: Die Buchstaben weichen dem Zeiger aus ----
for (const h of alle('.wort, .titel h1')) {
  if (ruhig) break
  await document.fonts.ready
  const text = h.textContent, { chars } = splitText(h, { words: { wrap: false }, chars: true })
  h.setAttribute('aria-label', text)
  if (h.matches('.wort')) animate(chars, { translateY: ['-1.1em', 0], rotate: [() => Math.random() * 30 - 15, 0], delay: stagger(35), ease: spring({ stiffness: 190, damping: 13 }) })
  chars.forEach((c, i) => c.addEventListener('pointerenter', () => { if (halt) return
    animate(chars, { translateY: [{ to: (_, k) => -Math.max(0, 26 - Math.abs(k - i) * 9), duration: 140, ease: 'out(3)' }, { to: 0, ease: spring({ stiffness: 170, damping: 9 }) }], delay: stagger(22, { from: i }) }) }))
}

// ---- Etiketten: filtern, scannen ----
if (document.querySelector('.karten')) {
  const kasten = document.querySelector('.karten'), karten = alle('.karte'), plan = createLayout(kasten, { children: '.karte', duration: 650, ease: 'inOut(3)', enterFrom: { opacity: 0, scale: .8 }, leaveTo: { opacity: 0, scale: .8 } })
  for (const b of alle('[data-filter]')) b.addEventListener('click', () => { const f = b.dataset.filter
    for (const x of alle('[data-filter]')) x.setAttribute('aria-pressed', x === b)
    const tu = () => { kasten.classList.toggle('gefiltert', f !== 'alle'); for (const k of karten) k.hidden = f !== 'alle' && k.dataset.gruppe !== f }
    halt || ruhig ? tu() : plan.update(tu) })
  if (!ruhig) for (const k of karten) {
    const s = document.createElement('div'); s.className = 'strahl'; k.append(s)
    k.addEventListener('pointerenter', () => { if (halt) return
      animate(s, { translateY: [0, -36, 0], opacity: [{ to: 1, duration: 60 }, { to: 1, duration: 620 }, { to: 0, duration: 120 }], duration: 800, ease: 'inOut(2)' })
      animate(k.querySelectorAll('.code rect'), { scaleY: [1, 1.35, 1], transformOrigin: '0 20px', duration: 420, delay: stagger(5) }) })
  }
}

// ---- Sortieranlage ----
if ($('pakete')) {
  const reihe = JSON.parse($('pakete').textContent); for (let i = reihe.length; i > 1;) { const j = Math.floor(Math.random() * i--);[reihe[i], reihe[j]] = [reihe[j], reihe[i]] }
  const rutschen = alle('[data-rutsche]'); let nr = 0, treffer = 0, daneben = 0, jetzt = null
  const sag = (text, slug) => { $('ansage-leise').textContent = text; const s = document.createElement('span'); s.setAttribute('aria-hidden', true); $('ansage').replaceChildren(s); if (halt || ruhig) s.textContent = text; else { s.textContent = text; animate(s, { innerHTML: scrambleText({ chars: 'A-Z0-9', revealRate: 90, settleDuration: 180 }) }) }
    if (slug) { const a = document.createElement('a'); a.href = slug + '/'; a.textContent = 'Ansehen'; $('ansage').append(' ', a) } }
  const komm = () => {
    if (nr >= reihe.length) { jetzt = null; sag(daneben ? `Schicht zu Ende. ${daneben} Mal daneben.` : 'Schicht zu Ende, und kein einziges Paket daneben. Stark.'); const b = document.createElement('button'); b.type = 'button'; b.className = 'knopf'; b.textContent = 'Neue Schicht'
      b.addEventListener('click', () => { nr = treffer = daneben = 0; $('treffer').textContent = $('daneben').textContent = 0; sag('Das erste Paket kommt.'); komm() }); $('paketplatz').replaceChildren(b); return }
    const p = reihe[nr++], lauf = document.createElement('div'), k = document.createElement('div'), b = document.createElement('b')
    k.className = 'paket'; b.textContent = p.name; k.append(b); lauf.append(k); $('paketplatz').replaceChildren(lauf)
    animate(lauf, { translateX: [-Math.max(innerWidth, 700) * .75, 0], duration: ruhig ? 1 : 900, ease: 'out(3)' })
    const unter = () => { const r = k.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height * .7; return rutschen.find(z => { const q = z.getBoundingClientRect(); return x > q.left && x < q.right && y > q.top }) }
    const zieh = createDraggable(k, { releaseStiffness: 120, releaseDamping: 16, onGrab: () => animate(k, { rotate: -4, scale: 1.05, duration: 150 }),
      onDrag: () => { const u = unter(); for (const z of rutschen) z.classList.toggle('ueber', z === u) },
      onRelease: () => { for (const z of rutschen) z.classList.remove('ueber'); const u = unter(); u ? wirf(u) : heim() } })
    const heim = () => { zieh.stop(); zieh.disable(); animate(k, { x: 0, y: 0, rotate: 0, scale: 1, duration: 450, ease: 'out(4)', onComplete: () => { if (jetzt?.p === p) { zieh.reset(); zieh.enable() } } }) }
    const wirf = z => { if (!jetzt || jetzt.p !== p) return
      if (z.dataset.rutsche !== p.gruppe) { $('daneben').textContent = ++daneben; sag(`${p.name} gehört nicht zu „${z.textContent}“.`); if (!ruhig) animate(z, { translateX: [0, -9, 9, -6, 0], duration: 320 }); heim(); return }
      jetzt = null; $('treffer').textContent = ++treffer; sag(`${p.name}: ${p.rolle}.`, p.slug); zieh.stop(); zieh.disable()
      const a = k.getBoundingClientRect(), q = z.getBoundingClientRect(), dx = q.left + q.width / 2 - a.left - a.width / 2, dy = q.top + q.height * .55 - a.top - a.height / 2
      createTimeline({ onComplete: () => { zieh.revert(); komm() } }).add(lauf, { translateX: `+=${dx}`, translateY: `+=${dy}`, duration: ruhig ? 1 : 380, ease: 'inOut(2)' }).add(lauf, { scale: .15, opacity: 0, translateY: `+=${q.height * .5}`, duration: ruhig ? 1 : 260, ease: 'in(2)' }) }
    jetzt = { p, wirf }
  }
  for (const z of rutschen) z.addEventListener('click', () => jetzt?.wirf(z))
  komm()
}

// ---- Lager: Fahren und Heben laufen gleichzeitig, jede Achse mit eigenem Tempo ----
if ($('regal')) {
  const R = $('regal'), VOLL = ['1/1', '2/1', '2/3', '3/2', '4/4', '5/1', '6/2', '6/5', '7/3', '8/1', '9/4', '10/2', '10/5'], auftraege = []
  const mach = (tag, cls, ort) => { const x = document.createElement(tag); x.className = cls; if (ort) x.style.gridArea = ort; if (tag === 'button') x.type = 'button'; R.append(x); return x }
  const aus = mach('div', 'platz', '4/1'), ein = mach('div', 'platz', '5/1'); aus.textContent = 'Aus'; ein.textContent = 'Ein'
  const box = wohin => { const b = document.createElement('div'); b.className = 'box'; wohin.append(b); return b }
  const kran = document.createElement('div'), gabel = document.createElement('div'); kran.className = 'kran'; gabel.className = 'gabel'; kran.append(gabel)
  const schild = f => f.b.setAttribute('aria-label', `Fach ${f.name}, ${f.voll ? 'belegt' : 'frei'}${f.dran ? ', Auftrag wartet' : ''}`)
  for (let eb = 5; eb; eb--) for (let sp = 1; sp <= 10; sp++) {
    const f = { b: mach('button', '', `${6 - eb}/${sp + 1}`), sp, eb, name: `${sp}/${eb}`, voll: VOLL.includes(`${sp}/${eb}`), dran: false }; if (f.voll) box(f.b); schild(f)
    f.b.addEventListener('click', () => { if (f.dran) return; f.dran = true; f.b.classList.add('dran'); schild(f); auftraege.push(f); if (!faehrt) arbeite() })
  }
  R.append(kran); box(ein)
  let faehrt = false, sp = 0, eb = 1
  const fahre = (x, y) => new Promise(fertig => { const g = parseFloat(getComputedStyle(R).columnGap), w = kran.offsetWidth + g, h = gabel.offsetHeight + g, dx = Math.abs(x - sp), dy = Math.abs(y - eb); sp = x; eb = y
    createTimeline({ defaults: { ease: 'inOut(2)' }, onComplete: () => fertig() }).add(kran, { translateX: x * w, duration: ruhig ? 1 : 200 + dx * 150 }, 0).add(gabel, { translateY: -(y - 1) * h, duration: ruhig ? 1 : 200 + dy * 260 }, 0) })
  const greif = (von, nach) => new Promise(fertig => { const b = von.querySelector('.box'), a = b.getBoundingClientRect(); nach.append(b); const z = b.getBoundingClientRect()
    animate(b, { translateX: [a.left - z.left, 0], translateY: [{ from: a.top - z.top, to: a.top - z.top - 7 }, { to: 0 }], duration: ruhig ? 1 : 420, ease: 'inOut(2)', onComplete: () => fertig() }) })
  const arbeite = async () => { faehrt = true
    for (let f; f = auftraege.shift();) { const rest = () => auftraege.length ? ` Danach noch ${auftraege.length}.` : ''
      if (f.voll) { $('meldung').textContent = `Hole die Kiste aus Fach ${f.name}.${rest()}`; await fahre(f.sp, f.eb); await greif(f.b, gabel); f.voll = false; await fahre(0, 2); await greif(gabel, aus)
        const b = aus.querySelector('.box'); await animate(b, { translateX: '-160%', opacity: 0, duration: ruhig ? 1 : 420, ease: 'in(2)' }); b.remove() }
      else { $('meldung').textContent = `Bringe eine Kiste in Fach ${f.name}.${rest()}`; await fahre(0, 1); await greif(ein, gabel); const n = box(ein); animate(n, { translateX: ['-160%', '0%'], opacity: [0, 1], duration: ruhig ? 1 : 500 }); await fahre(f.sp, f.eb); await greif(gabel, f.b); f.voll = true }
      f.dran = false; f.b.classList.remove('dran'); schild(f) }
    faehrt = false; $('meldung').textContent = 'Der Kran ist bereit.' }
}

// ---- Zusammenspiel: Pakete pendeln auf den Leitungen ----
if (!ruhig) for (const [n, w] of alle('.wire').entries()) { const p = document.createElement('i'); w.append(p); const quer = w.offsetWidth > w.offsetHeight
  animate(p, { [quer ? 'translateX' : 'translateY']: [0, quer ? w.offsetWidth - 28 : w.offsetHeight - 20], duration: 1500, delay: n * 400, loop: true, alternate: true, loopDelay: 350, ease: 'inOut(3)', autoplay: onScroll({ target: w }) }) }

// ---- Bilder groß ----
{
  const d = $('gross'), bilder = alle('button[data-cap]'); let nr = 0
  const zeig = (i, von = 0) => { nr = (i + bilder.length) % bilder.length; const q = bilder[nr].querySelector('img'), b = d.querySelector('img')
    b.src = q.src; b.alt = q.alt; d.querySelector('p').textContent = bilder[nr].dataset.cap; if (von && !halt && !ruhig) animate(b, { translateX: [von * 90, 0], duration: 380, ease: 'out(4)' }) }
  bilder.forEach((b, i) => b.addEventListener('click', () => { zeig(i); d.showModal() }))
  for (const b of alle('[data-tat]', d)) { if (b.dataset.tat !== 'zu') b.hidden = bilder.length < 2; b.addEventListener('click', () => b.dataset.tat === 'zu' ? d.close() : zeig(nr + +b.dataset.tat, +b.dataset.tat)) }
  d.addEventListener('click', ev => ev.target === d && d.close())
  d.addEventListener('keydown', ev => { if (ev.key === 'ArrowLeft') zeig(nr - 1, -1); if (ev.key === 'ArrowRight') zeig(nr + 1, 1) })
}

// ---- Projektliste von GitHub ----
if ($('projekte')) {
  const weg = new Set(['taktloss.github.io', 'uetrans', 'itf', 'itf-collection', 'itf-recomp-ui', 'itf-psxrecomp', 'steamkeytresor', 'currencyconverter'])
  let artikel = [], plan
  const passt = a => a.dataset.text.includes($('suche').value.trim().toLocaleLowerCase('de'))
  const zeig = () => { for (const a of artikel) a.hidden = !passt(a); const n = artikel.filter(a => !a.hidden).length; $('stand').textContent = n ? `${n} ${n === 1 ? 'Projekt' : 'Projekte'}` : 'Kein Projekt passt zu dieser Suche.' }
  $('suche').addEventListener('input', () => plan && !halt && !ruhig ? plan.update(zeig) : zeig())
  try {
    let liste = []
    for (let url = 'https://api.github.com/users/Taktloss/repos?per_page=100&sort=updated'; url;) { const r = await fetch(url); if (!r.ok) throw Error(r.status); liste.push(...await r.json()); url = /<([^>]+)>; rel="next"/.exec(r.headers.get('Link') || '')?.[1] }
    artikel = liste.filter(r => !r.fork && !weg.has(r.name.toLowerCase())).sort((a, b) => b.updated_at.localeCompare(a.updated_at)).map(r => {
      const a = document.createElement('article'), h = document.createElement('h2'), l = document.createElement('a'), p = document.createElement('p'), s = document.createElement('p')
      l.href = r.html_url; l.textContent = r.name; h.append(l); p.textContent = r.description || 'Keine Beschreibung hinterlegt.'; s.className = 'stand'; s.textContent = `${r.language ? r.language + ', ' : ''}aktualisiert am ${new Date(r.updated_at).toLocaleDateString('de-DE')}`
      a.dataset.text = `${r.name} ${r.description || ''} ${r.language || ''}`.toLocaleLowerCase('de'); a.append(h, p, s); return a })
    $('projekte').replaceChildren(...artikel); zeig(); plan = createLayout($('projekte'), { children: 'article', duration: 450, enterFrom: { opacity: 0, scale: .85 }, leaveTo: { opacity: 0, scale: .85 } })
  } catch { $('stand').textContent = 'GitHub antwortet gerade nicht. Lade die Seite später neu oder öffne die Liste direkt auf GitHub.' }
}
