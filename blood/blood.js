// Der Klebstoff zwischen Browser und Blood: Gerechnet wird in blood.wasm, hier wird gezeichnet und geklickt.
const $ = id => document.getElementById(id), alle = (q, e = document) => [...e.querySelectorAll(q)]
const ruhig = matchMedia('(prefers-reduced-motion: reduce)')

// ---- Filter, Bilder groß, Projektliste: geht alles auch ohne WebAssembly ----
for (const b of alle('[data-filter]')) b.addEventListener('click', () => {
  for (const x of alle('[data-filter]')) x.setAttribute('aria-pressed', x === b)
  for (const g of alle('.gruppe')) g.hidden = b.dataset.filter !== 'alle' && g.dataset.gruppe !== b.dataset.filter
})
{
  const d = $('gross'), bilder = alle('button[data-cap]'); let nr = 0
  const zeig = i => { nr = (i + bilder.length) % bilder.length; const q = bilder[nr].querySelector('img')
    d.querySelector('img').src = q.src; d.querySelector('img').alt = q.alt; d.querySelector('p').textContent = bilder[nr].dataset.cap }
  bilder.forEach((b, i) => b.addEventListener('click', () => { zeig(i); d.showModal() }))
  for (const b of alle('[data-tat]', d)) { if (b.dataset.tat !== 'zu') b.hidden = bilder.length < 2; b.addEventListener('click', () => b.dataset.tat === 'zu' ? d.close() : zeig(nr + +b.dataset.tat)) }
  d.addEventListener('click', ev => ev.target === d && d.close())
  d.addEventListener('keydown', ev => { if (ev.key === 'ArrowLeft') zeig(nr - 1); if (ev.key === 'ArrowRight') zeig(nr + 1) })
}
if ($('projekte')) {
  const weg = new Set(['taktloss.github.io', 'uetrans', 'itf', 'itf-collection', 'itf-recomp-ui', 'itf-psxrecomp', 'steamkeytresor', 'currencyconverter'])
  let projekte = []
  const zeig = () => {
    const wort = $('suche').value.trim().toLocaleLowerCase('de')
    const da = projekte.filter(r => `${r.name} ${r.description || ''} ${r.language || ''}`.toLocaleLowerCase('de').includes(wort))
    $('stand').textContent = da.length ? `${da.length} Projekte` : 'Kein Projekt passt zu dieser Suche.'
    $('projekte').replaceChildren(...da.map(r => {
      const a = document.createElement('article'), h = document.createElement('h2'), l = document.createElement('a'), p = document.createElement('p'), s = document.createElement('p')
      l.href = r.html_url; l.textContent = r.name; h.append(l); p.textContent = r.description || 'Keine Beschreibung hinterlegt.'
      s.className = 'stand'; s.textContent = `${r.language ? r.language + ', ' : ''}aktualisiert am ${new Date(r.updated_at).toLocaleDateString('de-DE')}`
      a.append(h, p, s); return a
    }))
  }
  $('suche').addEventListener('input', zeig)
  try {
    for (let url = 'https://api.github.com/users/Taktloss/repos?per_page=100&sort=updated'; url;) {
      const r = await fetch(url); if (!r.ok) throw Error(r.status)
      projekte.push(...await r.json()); url = /<([^>]+)>; rel="next"/.exec(r.headers.get('Link') || '')?.[1]
    }
    projekte = projekte.filter(r => !r.fork && !weg.has(r.name.toLowerCase())).sort((a, b) => b.updated_at.localeCompare(a.updated_at)); zeig()
  } catch { $('stand').textContent = 'GitHub antwortet gerade nicht. Lade die Seite später neu oder öffne die Liste direkt auf GitHub.' }
}

// ---- Blood laden ----
const { instance: { exports: e } } = await WebAssembly.instantiate(await (await fetch(new URL('blood.wasm', import.meta.url))).arrayBuffer(), {})
e.__wasm_call_ctors?.()
const hol = n => { const p = e.blood_alloc(n, 16) >>> 0; if (!p) throw Error('Kein Speicher'); new Uint8Array(e.memory.buffer, p, n).fill(0); return p }

// ---- Das Lager ----
if ($('regal')) {
  const st = hol(52), tg = hol(20), W = () => new Uint32Array(e.memory.buffer, st, 13)
  const tat = (t, a = 0, b = 0) => e.tinte_lager(st, 13, t, a, b)
  const FAECHER = [[1,1],[2,1],[2,3],[3,2],[4,4],[5,1],[6,2],[6,5],[7,3],[8,1],[9,4],[10,2],[10,5]]
  const STATUS = { 0: '0 bereit', 1: '1 in Arbeit', 2: '2 fertig', 9: '9 Fehler' }, FEHLER = { 0: '0 keiner', 1: '1 Fach belegt', 2: '2 Fach leer', 6: '6 abgebrochen' }
  let art = 1, quelle = 0, ziel = 0, nr = 814, quittung = 0, zaehler = 0, uhr = 0
  const zellen = [], name = p => p ? `${Math.floor((p - 1) / 5) + 1}/${(p - 1) % 5 + 1}` : '0/1'
  const aus = document.createElement('div'), ein = document.createElement('div')
  ein.className = aus.className = 'platz'; ein.textContent = 'Ein'; aus.textContent = 'Aus'; ein.style.gridArea = '5/1'; aus.style.gridArea = '4/1'
  $('regal').prepend(ein, aus)
  for (let eb = 5; eb >= 1; eb--) for (let sp = 1; sp <= 10; sp++) {
    const b = document.createElement('button'), p = (sp - 1) * 5 + eb; b.type = 'button'; b.style.gridArea = `${6 - eb}/${sp + 1}`
    b.addEventListener('click', () => { if (art === 1) ziel = p; else if (art === 2) quelle = p; else if (!quelle || ziel) { quelle = p; ziel = 0 } else if (p !== quelle) ziel = p; male() })
    zellen[p] = b; $('regal').insertBefore(b, $('kran'))
  }
  const voll = (w, p) => p <= 32 ? w[0] >>> (p - 1) & 1 : w[1] >>> (p - 33) & 1
  const sag = (wer, text, fehler) => { const li = document.createElement('li'); li.textContent = `${wer}: ${text}`; if (fehler) li.className = 'fehler'; $('verlauf').append(li); $('verlauf').scrollTop = 1e6 }
  const funk = a => { e.tinte_telegramm(st, 13, a, nr, quittung, zaehler = (zaehler + 1) & 32767, tg, 20)
    $('richtung').textContent = a ? 'Lagerverwaltung an Gerät, 20 Byte' : 'Gerät an Lagerverwaltung, 20 Byte'
    $('bytes').textContent = [...new Uint8Array(e.memory.buffer, tg, 20)].map(x => x.toString(16).padStart(2, '0')).join(' ').toUpperCase() }
  const male = () => {
    const w = W(), laeuft = w[10] === 1, zu = laeuft || w[12]
    for (let p = 1; p <= 50; p++) { const b = zellen[p], v = voll(w, p); b.classList.toggle('voll', !!v); b.classList.toggle('quelle', p === quelle); b.classList.toggle('ziel', p === ziel); b.disabled = !!zu
      b.setAttribute('aria-label', `Fach ${name(p)}, ${v ? 'belegt' : 'frei'}${p === quelle ? ', Quelle' : p === ziel ? ', Ziel' : ''}`) }
    ein.classList.toggle('voll', !!w[2]); aus.classList.toggle('voll', !!w[3])
    const k = $('kran'); k.style.setProperty('--x', w[5]); k.style.setProperty('--y', w[6] - 1); k.classList.toggle('voll', !!w[4]); k.classList.toggle('stoer', !!w[12])
    $('d-status').textContent = STATUS[w[10]]; $('d-fehler').textContent = FEHLER[w[11]]; $('d-quittung').textContent = quittung || 'keine'; $('d-ort').textContent = `Spalte ${w[5]}, Ebene ${w[6]}`
    const fertig = art === 1 ? ziel : art === 2 ? quelle : quelle && ziel
    $('senden').disabled = zu || !fertig; $('abbrechen').disabled = !laeuft; $('quittieren').hidden = !w[12]; $('neu').disabled = laeuft
    for (const b of alle('[data-art]')) b.disabled = !!zu
    $('hinweis').textContent = w[12] ? 'Störung: Eine Kiste liegt noch auf der Gabel. Quittieren, dann räumt sie jemand ab.' : laeuft ? `Auftrag ${nr} läuft` : fertig ? `Von ${name(quelle)} nach ${name(ziel)}. Jetzt senden.`
      : art === 1 ? 'Fach als Ziel anklicken' : art === 2 ? 'Fach als Quelle anklicken' : quelle ? `Quelle ${name(quelle)}, jetzt das Ziel anklicken` : 'Erst die Quelle, dann das Ziel anklicken'
  }
  const ende = () => { const w = W(); quittung = nr; funk(0); sag('Gerät', `${STATUS[w[10]]}${w[11] ? `, Fehler ${FEHLER[w[11]]}` : ''}, Auftrag ${nr}`, w[11]); quelle = ziel = 0 }
  const takte = () => { const vorher = W()[10]; tat(1); const w = W()
    if (vorher === 1 && w[10] !== 1) ende(); else funk(0)
    if (w[3]) setTimeout(() => { tat(6); male() }, 2500)
    if (!w[2]) tat(5)
    male(); if (!w[7] || w[12]) { clearInterval(uhr); uhr = 0 } }
  const los = () => { uhr ||= setInterval(takte, 270) }
  $('senden').addEventListener('click', () => { nr++; tat(2, quelle, ziel); funk(art); sag('Lagerverwaltung', `${['', 'Einlagern', 'Auslagern', 'Umlagern'][art]} von ${name(quelle)} nach ${name(ziel)}, Auftrag ${nr}`); male(); los() })
  $('abbrechen').addEventListener('click', () => { tat(3); sag('Lagerverwaltung', `Auftrag ${nr} abbrechen`); ende(); male() })
  $('quittieren').addEventListener('click', () => { tat(4); tat(5); funk(0); sag('Lagerverwaltung', 'Störung quittiert, Kiste von Hand abgeräumt'); male() })
  for (const b of alle('[data-art]')) b.addEventListener('click', () => { art = +b.dataset.art; quelle = ziel = 0; for (const x of alle('[data-art]')) x.setAttribute('aria-pressed', x === b); male() })
  const neu = () => { let lo = 0, hi = 0; for (const [s, b] of FAECHER) { const p = (s - 1) * 5 + b - 1; p < 32 ? lo |= 1 << p : hi |= 1 << (p - 32) }
    clearInterval(uhr); uhr = 0; quelle = ziel = quittung = 0; tat(0, lo, hi); $('verlauf').replaceChildren(); $('bytes').textContent = ''; $('richtung').textContent = 'Noch kein Telegramm'; sag('Lagerverwaltung', 'verbunden'); male() }
  $('neu').addEventListener('click', neu); neu()
}

// ---- Die Fehlersuche: Blood sucht den kürzesten Weg zum Unglück, der kleine Kran spielt ihn vor ----
if ($('mini')) {
  const L = 3 + 16 * 40, p = hol(L * 4), felder = []; let lauf = 0
  for (const [n, sp, eb] of [['Ein', 1, 2], ['Aus', 1, 1], [1, 2, 2], [2, 2, 1], [3, 3, 2], [4, 3, 1]]) { const d = document.createElement('div'); d.style.gridArea = `${eb}/${sp}`; d.className = typeof n === 'string' ? 'platz' : 'fach'; if (typeof n === 'string') d.textContent = n; felder.push(d) }
  const kran = document.createElement('div'); kran.className = 'kran'; kran.append(document.createElement('i')); $('mini').append(...felder, kran)
  const ort = n => n ? `Fach ${Math.floor((n - 1) / 2) + 1}/${(n - 1) % 2 + 1}` : null
  const male = b => { [b[2], b[3], b[0] & 1, b[0] >> 1 & 1, b[0] >> 2 & 1, b[0] >> 3 & 1].forEach((v, i) => felder[i].classList.toggle('voll', !!v)); felder.forEach((f, i) => f.classList.toggle('ziel', i > 1 && b[9] === i - 1 && b[7] > 0 && b[7] < 7))
    kran.style.setProperty('--x', b[5]); kran.style.setProperty('--y', b[6] - 1); kran.classList.toggle('voll', !!b[4]) }
  const satz = (b, v) => { switch (b[13]) {
    case 2: return `Auftrag: ${b[14] ? 'aus ' + ort(b[14]) : 'vom Einlagerplatz'} ${b[15] ? 'nach ' + ort(b[15]) : 'zum Auslagerplatz'}`
    case 3: return 'Jemand bricht den Auftrag ab'; case 4: return 'Störung quittiert'; case 5: return 'Eine neue Kiste kommt an'; case 6: return 'Die Kiste wird abgeholt' }
    if (!v[4] && b[4]) return 'Die Gabel nimmt die Kiste'; if (v[4] && !b[4]) return b[9] && b[8] === b[9] ? 'Die Kiste liegt wieder am alten Platz' : v[7] === 6 ? 'Der Kran legt die Kiste zurück' : 'Der Kran legt die Kiste ab'
    if (v[5] !== b[5] || v[6] !== b[6]) return 'Der Kran fährt'; if (b[7] === 5) return 'Das Fach ist belegt, der Kran kehrt um'; return 'Der Kran ist angekommen' }
  const ENDE = { 1: 'Am Einlagerplatz steht schon eine neue Kiste. Zwei Kisten, ein Platz: Eine ist verloren.', 2: 'Im Fach stand schon eine Kiste. Jetzt ist eine weg.', 3: 'Der Kran meldet sich bereit und hat noch eine Kiste auf der Gabel.' }
  for (const b of alle('[data-fehler]')) b.addEventListener('click', async () => {
    const ich = ++lauf, f = +b.dataset.fehler, t = performance.now(); e.tinte_suche(f, p, L); const ms = Math.max(1, Math.round(performance.now() - t))
    const a = new Uint32Array(e.memory.buffer, p, L).slice(), bild = i => a.subarray(3 + i * 16, 19 + i * 16)
    for (const x of alle('[data-fehler]')) x.setAttribute('aria-pressed', x === b); $('mini').classList.remove('knall'); $('hergang').replaceChildren()
    if (a[0] === 1) { male(new Uint32Array([5, 0, 1, 0, 0, 0, 1])); $('urteil').textContent = `Bewiesen: In allen ${a[1].toLocaleString('de-DE')} Zuständen fehlt keine Kiste. Gesucht in ${ms} ms, gerade eben auf deinem Gerät.`; return }
    if (a[0] !== 2) { $('urteil').textContent = 'Die Suche hat kein Ergebnis geliefert. Lade die Seite neu und versuch es noch einmal.'; return }
    const n = a[2]; $('urteil').textContent = `Fehler gefunden in ${ms} ms. Kürzer als mit ${n - 1} Schritten geht es nicht:`
    male(bild(0))
    for (let i = 1; i < n; i++) { await new Promise(r => setTimeout(r, i === 1 ? 900 : 650)); if (ich !== lauf) return
      male(bild(i)); alle('.jetzt', $('hergang')).forEach(x => x.classList.remove('jetzt')); const li = document.createElement('li'); li.className = 'jetzt'; li.textContent = satz(bild(i), bild(i - 1)) + (i === n - 1 ? `. ${ENDE[f]}` : ''); $('hergang').append(li) }
    $('mini').classList.add('knall')
  })
  male(new Uint32Array([5, 0, 1, 0, 0, 0, 1]))
}

// ---- Flüssige Bilder: Blood verschiebt keine Farben, sondern Bildstellen. So bleibt das Bild scharf. ----
const shader = (gl, fs) => { const pr = gl.createProgram()
  for (const [art, q] of [[gl.VERTEX_SHADER, `out vec2 o; void main(){ vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2); o=vec2(q.x,1.-q.y); gl_Position=vec4(q*2.-1.,0,1); }`], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(art); gl.shaderSource(s, '#version 300 es\nprecision highp float;\n' + q); gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s))
    gl.attachShader(pr, s) }
  gl.linkProgram(pr); gl.useProgram(pr); return pr }
const flaeche = (gl, platz) => { gl.activeTexture(gl.TEXTURE0 + platz); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  for (const [k, w] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, w) }
{
  const knopf = document.querySelector('.schau.gross button'), img = knopf?.querySelector('img')
  if (img && !ruhig.matches) { await img.decode().catch(() => {})
    const c = document.createElement('canvas'), gl = img.naturalWidth && c.getContext('webgl2', { antialias: false })
    if (gl) {
      const B = 300, H = Math.max(8, Math.round(B * img.naturalHeight / img.naturalWidth)), N = B * H, z = {}
      for (const [k, n] of Object.entries({ u: 4, v: 4, p: 4, tmp2: 4, farbe: 12, tmp: 12 })) z[k] = hol(N * n)
      e.tinte_ordne(B, H, z.farbe, N * 3, 1); new Uint8Array(e.memory.buffer, z.tmp, N * 12).set(new Uint8Array(e.memory.buffer, z.farbe, N * 12))
      const pr = shader(gl, `in vec2 o; out vec4 f; uniform sampler2D ort,bild; void main(){ vec2 g=vec2(textureSize(ort,0)); vec2 s=(o*(g-1.)+.5)/g; vec2 q=texture(ort,s).rg; vec2 e=1./g;
  float kante=length(texture(ort,s+vec2(e.x,0)).rg-texture(ort,s-vec2(e.x,0)).rg-vec2(2.*e.x,0)); f=vec4(texture(bild,q).rgb+vec3(.9,.25,.2)*smoothstep(.01,.12,kante)*.35,1); }`)
      gl.bindVertexArray(gl.createVertexArray()); flaeche(gl, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); flaeche(gl, 0)
      gl.uniform1i(gl.getUniformLocation(pr, 'ort'), 0); gl.uniform1i(gl.getUniformLocation(pr, 'bild'), 1)
      c.setAttribute('aria-hidden', 'true'); knopf.append(c)
      let laeuft = 0, vorher = 0, geruehrt = 0, alt = null, weg = 0
      const bild = jetzt => { const dt = Math.min(Math.max(jetzt - vorher, 1) / 1000, .033); vorher = jetzt; const ruhe = (jetzt - geruehrt) / 1000
        e.tinte_schritt(B, H, z.u, N, z.v, N, z.p, N, z.farbe, N * 3, z.tmp, N * 3, z.tmp2, N, dt, 6, 0)
        const weit = e.tinte_ordne(B, H, z.farbe, N * 3, 1 - Math.exp(-dt * 3 * Math.min(Math.max((ruhe - .7) / 1.5, 0), 1)))
        const r = knopf.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); if (c.width !== Math.round(r.width * d)) { c.width = Math.round(r.width * d); c.height = Math.round(r.height * d) }
        gl.viewport(0, 0, c.width, c.height); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB16F, B, H, 0, gl.RGB, gl.FLOAT, new Float32Array(e.memory.buffer, z.farbe, N * 3)); gl.drawArrays(gl.TRIANGLES, 0, 3); c.style.visibility = 'visible'
        if (ruhe > 2 && weit < .0015 || ruhe > 8) { c.style.visibility = 'hidden'; laeuft = 0; for (const k of ['u', 'v', 'p']) new Uint8Array(e.memory.buffer, z[k], N * 4).fill(0) } else laeuft = requestAnimationFrame(bild) }
      knopf.addEventListener('pointerdown', () => weg = 0)
      knopf.addEventListener('pointermove', ev => { const r = knopf.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * B, y = (ev.clientY - r.top) / r.height * H
        if (alt) { const dx = x - alt[0], dy = y - alt[1], l = Math.hypot(dx, dy), n = Math.min(Math.ceil(l / 4), 30); if (ev.buttons) weg += l
          for (let i = 1; i <= n; i++) e.tinte_stoss(B, H, z.u, N, z.v, N, z.farbe, N * 3, alt[0] + dx * i / n, alt[1] + dy * i / n, dx / n * 16, dy / n * 16, 0, 16, 0, 0, 0)
          if (l > .3) { geruehrt = performance.now(); if (!laeuft) { vorher = geruehrt; laeuft = requestAnimationFrame(bild) } } }
        alt = [x, y] })
      knopf.addEventListener('pointerleave', () => alt = null)
      // Wer gezogen hat, wollte rühren und nicht vergrößern.
      knopf.addEventListener('click', ev => { if (weg > 12) { ev.stopImmediatePropagation(); ev.preventDefault() } weg = 0 }, true)
      knopf.addEventListener('dragstart', ev => ev.preventDefault())
    } }
}

// ---- Gerasterte Bilder: Blood rechnet das Raster, beim Zeigen läuft die Farbe herunter ----
const finger = matchMedia('(hover: none)').matches
const sicht = new IntersectionObserver(xs => { for (const x of xs) if (x.isIntersecting) { x.target.vorbereiten?.(); if (finger && x.intersectionRatio > .95) x.target.auf?.(1) } }, { threshold: [0, .96], rootMargin: '100px 0px' })
for (const s of alle('[data-raster]')) {
  const img = s.querySelector('img'), karte = s.closest('a'); let auf = 0, soll = 0, lauf = 0, c, g, roh, ziel, B, H
  s.vorbereiten = async () => { s.vorbereiten = null; try { await img.decode() } catch { return }
    c = document.createElement('canvas'); B = c.width = 420; H = c.height = Math.round(B * 9 / 16); g = c.getContext('2d', { willReadFrequently: true })
    const k = Math.max(B / img.naturalWidth, H / img.naturalHeight); g.drawImage(img, (B - img.naturalWidth * k) / 2, 0, img.naturalWidth * k, img.naturalHeight * k)
    roh = hol(B * H * 4); ziel = hol(B * H * 4); new Uint8Array(e.memory.buffer, roh, B * H * 4).set(g.getImageData(0, 0, B, H).data); male(); c.setAttribute('aria-hidden', 'true'); s.append(c) }
  const male = () => { e.tinte_raster(B, roh, B * H * 4, ziel, B * H * 4, auf); g.putImageData(new ImageData(new Uint8ClampedArray(e.memory.buffer, ziel, B * H * 4).slice(), B, H), 0, 0); c.style.visibility = auf >= 1 ? 'hidden' : 'visible' }
  const weiter = () => { lauf = 0; if (!c) return; auf = ruhig.matches ? soll : Math.min(Math.max(auf + (soll ? .035 : -.06), 0), 1); male(); if (auf !== soll) lauf = requestAnimationFrame(weiter) }
  s.auf = z => { soll = z; lauf ||= requestAnimationFrame(weiter) }
  if (!finger) { karte.addEventListener('pointerenter', () => s.auf(1)); karte.addEventListener('pointerleave', () => s.auf(0)) }
  karte.addEventListener('focus', () => s.auf(1)); karte.addEventListener('blur', () => finger || s.auf(0))
  sicht.observe(s)
}

// ---- Das Becken ----
const becken = document.querySelector('.becken'), c = becken?.querySelector('canvas'), gl = c?.getContext('webgl2', { antialias: false, alpha: false })
if (gl) {
  await document.fonts.load('900 40px Schwarz')
  const pr = gl.createProgram()
  for (const [art, q] of [[gl.VERTEX_SHADER, `out vec2 o; void main(){ vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2); o=vec2(q.x,1.-q.y); gl_Position=vec4(q*2.-1.,0,1); }`],
    [gl.FRAGMENT_SHADER, `in vec2 o; out vec4 f; uniform sampler2D t; uniform vec2 g; uniform float punkt;
// Bikubisch: glättet das Gitter, damit man die Zellen nicht sieht.
vec3 hol(vec2 uv){ vec2 s=uv*g-.5,i=floor(s),r=s-i;
  vec2 w0=(1.-r)*(1.-r)*(1.-r)/6., w1=(4.-6.*r*r+3.*r*r*r)/6., w3=r*r*r/6., w2=1.-w0-w1-w3;
  vec2 a=w0+w1,b=w2+w3, p=(i-.5+w1/a)/g, q=(i+1.5+w3/b)/g;
  return (texture(t,p).rgb*a.x+texture(t,vec2(q.x,p.y)).rgb*b.x)*a.y+(texture(t,vec2(p.x,q.y)).rgb*a.x+texture(t,q).rgb*b.x)*b.y; }
void main(){
  vec3 k=hol(o); float menge=k.r*1.8;
  // Druckraster um 45 Grad: Wo viel Farbe ist, laufen die Punkte zu einer Fläche zusammen.
  vec2 z=mat2(.7071,-.7071,.7071,.7071)*gl_FragCoord.xy/punkt*3.14159;
  float schwelle=.5+.25*(sin(z.x*2.)+sin(z.y*2.)), an=smoothstep(-.09,.09,menge-.06-schwelle*.86);
  vec3 b=mix(vec3(.039,.031,.031),mix(vec3(.62,.12,.10),vec3(.84,.22,.19),smoothstep(.3,.5,k.r)),an);
  // Frisch aufgerührte Farbe glüht heller.
  b=mix(b,vec3(1.,.62,.56),an*smoothstep(.15,.7,k.g));
  f=vec4(b,1); }`]]) {
    const s = gl.createShader(art); gl.shaderSource(s, '#version 300 es\nprecision highp float;\n' + q); gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s))
    gl.attachShader(pr, s)
  }
  gl.linkProgram(pr); gl.useProgram(pr); gl.bindVertexArray(gl.createVertexArray()); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  for (const [k, w] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, w)
  const uG = gl.getUniformLocation(pr, 'g'), uP = gl.getUniformLocation(pr, 'punkt')
  const FELDER = { u: 4, v: 4, p: 4, tmp2: 4, farbe: 12, tmp: 12, rgba: 4, maske: 1 }, ZELLEN = becken.classList.contains('klein') ? 60000 : 90000
  let B, H, N, z = null, wort = becken.dataset.wort, gegossen = performance.now(), geruehrt = -1e9, da = true, dpr = 1
  const maler = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  /** Verteilt die Wörter so auf Zeilen, dass die Schrift möglichst groß wird. */
  const zeilen = (text, breit, hoch) => { const w = text.trim().split(/\s+/), art = g => maler.font = `900 ${g}px Schwarz`; art(100); let best = { g: 0 }
    for (let m = 0; m < 1 << Math.min(w.length - 1, 8); m++) { const zs = [w[0]]; for (let i = 1; i < w.length; i++) m >> (i - 1) & 1 ? zs.push(w[i]) : zs[zs.length - 1] += ' ' + w[i]
      const g = Math.min(breit / Math.max(...zs.map(t => maler.measureText(t).width)) * 100, hoch / zs.length); if (g > best.g) best = { g, zs } }
    art(best.g); return best }
  const setze = () => { maler.canvas.width = B; maler.canvas.height = H; const { g, zs } = zeilen(wort, B * .9, H * .82); maler.textAlign = 'center'; maler.textBaseline = 'middle'
    zs.forEach((t, i) => maler.fillText(t, B / 2, H * .5 + (i - (zs.length - 1) / 2) * g * .96))
    const px = maler.getImageData(0, 0, B, H).data, m = new Uint8Array(e.memory.buffer, z.maske, N); for (let i = 0; i < N; i++) m[i] = px[i * 4 + 3] }
  const schreibe = kraft => e.tinte_schrift(z.maske, N, z.u, N, z.v, N, z.farbe, N * 3, kraft, 1.05, 0, 0)
  const leere = () => new Uint8Array(e.memory.buffer, z.farbe, N * 12).fill(0)
  const giesse = text => { wort = text; gegossen = performance.now(); geruehrt = -1e9; setze(); if (ruhig.matches) { leere(); schreibe(1) } }
  const baue = () => { const r = c.getBoundingClientRect(); if (!r.width || !r.height) return; dpr = Math.min(devicePixelRatio || 1, 2); const form = Math.min(Math.max(r.width / r.height, .35), 6)
    c.width = r.width * dpr; c.height = r.height * dpr
    const b = Math.round(Math.sqrt(ZELLEN * form)), h = Math.round(ZELLEN / b); if (z && Math.abs(b / B - 1) < .04) return
    if (z) for (const k in FELDER) e.blood_free(z[k], N * FELDER[k])
    B = b; H = h; N = B * H; z = {}; for (const k in FELDER) z[k] = hol(N * FELDER[k])
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, B, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); setze(); schreibe(1) }
  const stoss = (x, y, dx, dy, druck, r, rot, glut) => e.tinte_stoss(B, H, z.u, N, z.v, N, z.farbe, N * 3, x, y, dx, dy, druck, r, rot, glut, 0)
  const zeiger = new Map(), ort = ev => { const r = c.getBoundingClientRect(); return [(ev.clientX - r.left) / r.width * B, (ev.clientY - r.top) / r.height * H] }
  c.addEventListener('pointerdown', ev => { const [x, y] = ort(ev); zeiger.set(ev.pointerId, [x, y]); stoss(x, y, 0, 0, 260, 24, .5, .8); geruehrt = performance.now() })
  c.addEventListener('pointermove', ev => { const [x, y] = ort(ev), [ax, ay] = zeiger.get(ev.pointerId) || [x, y], dx = x - ax, dy = y - ay, weg = Math.hypot(dx, dy), n = Math.min(Math.ceil(weg / 4), 40)
    for (let i = 1; i <= n; i++) stoss(ax + dx * i / n, ay + dy * i / n, dx / n * 26, dy / n * 26, 0, 13, .05, .07)
    zeiger.set(ev.pointerId, [x, y]); if (weg > .5) geruehrt = performance.now() })
  for (const n of ['pointerleave', 'pointercancel']) c.addEventListener(n, ev => zeiger.delete(ev.pointerId))
  $('giessen')?.addEventListener('submit', ev => { ev.preventDefault(); const t = $('eigenes').value.trim(); t ? giesse(t) : $('eigenes').focus() })
  new IntersectionObserver(xs => da = xs.at(-1).isIntersecting).observe(c)
  let schlag = () => {}
  // ---- Der Takt: Blood rechnet eine Schleife, der Browser spielt sie, die Schrift zuckt mit ----
  if ($('takt-an')) {
    const NAMEN = ['Kick', 'Snare', 'Clap', 'Hi-Hat', 'Bass', 'Glocke'], TEMPI = [122, 140, 126, 88]
    const MUSTER = ['x...x...x...x... ................ ....x.......x... ..x...x...x...x. ..x..x....x..x.x x......x...x....', 'x.....x...x..... ........x....... ........x......x x.x.x.xxx.x.xxxx x.....x...x..... x..x..x.........',
      'x..x..x...x.x... ....x.......x..x ............x... x.x.xxx.x.x.xxx. x.xx..x.x.x..xx. ....x..x......x.', 'x.........x..... ....x.......x... ................ x...x...x...x... x.......x....... x..x..x..x..x.x.'].map(m => m.split(' ').map(z => [...z].reduce((n, b, i) => n | (b === 'x') << i, 0)))
    const spuren = hol(24), sp = () => new Uint32Array(e.memory.buffer, spuren, 6)
    let ctx, quelle, start = 0, dauer = 1, letzter = -1, an = false, spaeter = 0, tempo = 122
    const knoepfe = NAMEN.map((n, s) => { const r = document.createElement('div'), t = document.createElement('span'); r.className = 'spur'; t.textContent = n; r.append(t)
      const ks = Array.from({ length: 16 }, (_, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `${n}, Schritt ${i + 1}`); b.addEventListener('click', () => { sp()[s] ^= 1 << i; zeig(); neu() }); return b }); r.append(...ks); $('spuren').append(r); return ks })
    const zeig = () => { const w = sp(); knoepfe.forEach((ks, s) => ks.forEach((b, i) => b.setAttribute('aria-pressed', !!(w[s] >> i & 1)))) }
    const rechne = () => { const n = e.tinte_takt_laenge(tempo), p = hol(n * 4); e.tinte_takt(spuren, 6, tempo, p, n); const puffer = ctx.createBuffer(1, n, 48000); puffer.copyToChannel(new Float32Array(e.memory.buffer, p, n).slice(), 0); e.blood_free(p, n * 4); return puffer }
    // Beim Umbauen läuft der Takt an derselben Stelle weiter.
    const spiele = () => { if (!an) return; const stelle = quelle ? ((ctx.currentTime - start) % dauer) / dauer : 0, puffer = rechne(), wann = ctx.currentTime + .02
      const q = ctx.createBufferSource(), l = ctx.createGain(); q.buffer = puffer; q.loop = true; q.connect(l).connect(ctx.destination); l.gain.setValueAtTime(0, wann); l.gain.linearRampToValueAtTime(.8, wann + .01)
      quelle?.halt(wann); dauer = puffer.duration; start = wann - stelle * dauer; q.start(wann, stelle * dauer); q.halt = t => { l.gain.setValueAtTime(.8, t); l.gain.linearRampToValueAtTime(0, t + .02); q.stop(t + .03) }; quelle = q }
    const neu = () => { clearTimeout(spaeter); spaeter = setTimeout(spiele, 40) }
    const lade = i => { sp().set(MUSTER[i]); tempo = TEMPI[i]; $('tempo').value = tempo; zeig(); neu() }
    $('takt-an').addEventListener('click', () => { an = !an; $('takt-an').textContent = an ? 'Takt aus' : 'Gib mir einen Takt'; $('takt-an').setAttribute('aria-pressed', an); $('pult').hidden = !an
      if (an) { ctx ||= new AudioContext(); ctx.resume(); letzter = -1; spiele() } else { quelle?.halt(ctx.currentTime); quelle = null; knoepfe.flat().forEach(b => b.classList.remove('jetzt')) } })
    for (const b of alle('[data-beat]')) b.addEventListener('click', () => lade(+b.dataset.beat))
    $('tempo').addEventListener('input', () => { tempo = +$('tempo').value; neu() })
    $('wuerfeln').addEventListener('click', () => { const w = sp(), z = [[95, 8, 22, 8], [3, 3, 8, 3], [3, 3, 10, 5], [60, 25, 75, 30], [60, 20, 40, 25], [30, 18, 25, 18]]
      for (let s = 0; s < 6; s++) { w[s] = 0; for (let i = 0; i < 16; i++) if (Math.random() * 100 < (s === 1 && i % 8 === 4 ? 92 : z[s][i % 4])) w[s] |= 1 << i } zeig(); neu() })
    document.addEventListener('visibilitychange', () => { if (ctx && an) document.hidden ? ctx.suspend() : ctx.resume() })
    lade(0)
    schlag = () => { if (!an || !quelle) return; const t = ctx.currentTime - (ctx.outputLatency || 0) - start; if (t < 0) return
      const paar = (t % dauer) / dauer * 8, i = Math.floor(paar) * 2 + (paar % 1 >= .54 ? 1 : 0); if (i === letzter) return; letzter = i
      knoepfe.forEach(ks => ks.forEach((b, n) => b.classList.toggle('jetzt', n === i))); if (ruhig.matches) return
      const K = Math.min(H, B * .28), w = sp(), da = s => w[s] >> i & 1
      if (da(0)) for (let k = 0; k < 7; k++) stoss(B * (.08 + .14 * k), H * .78, 0, -K * .62, 34, K * .2, .1, .3)
      if (da(1) || da(2)) for (let k = 0; k < 5; k++) stoss(B * (.1 + .2 * k), H * (.3 + .1 * (k % 3)), (k % 2 ? -1 : 1) * K * .75, 0, 0, K * .16, .1, .6)
      if (da(3)) stoss(B * (.06 + .88 * Math.random()), H * .34, 0, -K * .35, 18, K * .1, .1, .6)
      if (da(5)) stoss(B * (.1 + .8 * i / 15), H * .5, 0, 0, 95, K * .16, .1, 1) }
  }
  let vorher = performance.now()
  const bild = jetzt => { requestAnimationFrame(bild); const dt = Math.min(Math.max(jetzt - vorher, 1) / 1000, .033); vorher = jetzt; schlag(); if (!da) return
    if (!ruhig.matches || jetzt - geruehrt < 5000) {
      // Eine träge Strömung zieht Fahnen aus den Buchstaben, die Schwerkraft lässt sie laufen.
      if (!ruhig.matches) for (let i = 0; i < 4; i++) { const a = jetzt / 1000 * (.23 + i * .07) + i * 2.1; stoss(B * (.5 + .46 * Math.sin(a * 1.3)), H * (.5 + .4 * Math.cos(a + i)), Math.cos(a * 2.1) * 200 * dt, (Math.sin(a * 1.7) * 140 + 110) * dt, 0, 30, 0, 0) }
      // Nach dem Umrühren wartet die Farbe kurz, dann findet das Wort wieder zusammen.
      const alt = (jetzt - gegossen) / 1000, zug = Math.min(Math.max(((jetzt - geruehrt) / 1000 - .5) / 2.5, 0), 1) * Math.min(alt / .9, 1)
      schreibe(1 - Math.exp(-dt * 4 * zug)); e.tinte_schritt(B, H, z.u, N, z.v, N, z.p, N, z.farbe, N * 3, z.tmp, N * 3, z.tmp2, N, dt, 10, alt < 1.4 ? 2.6 : 1.1)
    }
    e.tinte_bild(z.farbe, N * 3, z.rgba, N * 4); gl.viewport(0, 0, c.width, c.height)
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, B, H, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(e.memory.buffer, z.rgba, N * 4))
    gl.uniform2f(uG, B, H); gl.uniform1f(uP, Math.min(5.5, Math.max(3, c.clientWidth / 110)) * dpr); gl.drawArrays(gl.TRIANGLES, 0, 3) }
  baue(); new ResizeObserver(baue).observe(c); becken.classList.add('nass'); requestAnimationFrame(bild)
}
