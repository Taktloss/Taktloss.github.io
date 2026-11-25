// Demo: Lagerverwaltung und RBG tauschen Telegramme
(function () {
  const rack = document.getElementById('rack'), rbg = document.getElementById('rbg'), wagen = document.getElementById('wagen');
  const $ = function (id) { return document.getElementById(id); };
  const hint = $('demoHint'), send = $('demoSend'), abort = $('demoAbort'), quit = $('demoQuit'), reset = $('demoReset');
  const tlog = $('tlog'), segs = document.querySelectorAll('.seg button');
  const STATUS = { 0: '0 bereit', 1: '1 in Arbeit', 2: '2 fertig', 9: '9 Fehler' };
  const FEHLER = { 0: '0', 1: '1 Fach belegt', 2: '2 Fach leer', 6: '6 abgebrochen' };
  const START = [[1,1],[2,1],[2,3],[3,2],[4,4],[5,1],[6,2],[6,5],[7,3],[8,1],[9,4],[10,2],[10,5]];
  let fach = {}, ein, aus, art = 1, quelle = null, ziel = null, laeuft = false, abbruch = false, stoerung = 0;
  let pos = [0, 1], beladen = false, nr = 814, zaehler = 0, st = { status: 0, quit: 0, fehler: 0 };
  const zellen = {};

  // Raster aufbauen: Spalte 0 = Vorzone (Ein-/Auslagerplatz auf Ebene 1)
  for (let e = 5; e >= 1; e--) for (let c = 0; c <= 10; c++) {
    let el;
    if (c === 0) {
      el = document.createElement('div');
      if (e === 1) { el.className = 'platz'; el.innerHTML = 'E · A'; }
      else if (e === 2) { el.className = 'platz'; el.textContent = 'Vorzone'; el.style.border = '0'; }
      else el.className = 'leerzone';
    } else {
      el = document.createElement('button'); el.type = 'button'; el.className = 'fach';
      el.title = 'Spalte ' + c + ', Ebene ' + e; el.setAttribute('aria-label', el.title);
      el.addEventListener('click', function () { waehle(c, e); });
    }
    el.style.gridColumn = c + 1; el.style.gridRow = 6 - e;
    rack.appendChild(el); zellen[c + '/' + e] = el;
  }
  const platz = zellen['0/1'];

  function neu() {
    fach = {}; START.forEach(function (x) { fach[x[0] + '/' + x[1]] = true; });
    ein = true; aus = false; quelle = ziel = null; stoerung = 0; beladen = false; pos = [0, 1];
    st = { status: 0, quit: 0, fehler: 0 }; tlog.innerHTML = '';
    document.querySelectorAll('.fach.unklar').forEach(function (z) { z.classList.remove('unklar'); });
    wagen.className = 'wagen'; quit.hidden = true; fahrBild(0); zeichne(); zeigeStatus();
    log('lvs', 'Lagerverwaltung', 'verbunden · Lebenszeichen jede Sekunde (Typ 0)');
  }
  function zeichne() {
    for (const k in zellen) {
      const z = zellen[k]; if (!z.classList.contains('fach')) continue;
      z.classList.toggle('voll', !!fach[k]);
      z.classList.toggle('quelle', quelle === k); z.classList.toggle('ziel', ziel === k);
      z.disabled = laeuft || stoerung > 0;
    }
    platz.classList.toggle('voll', ein);
    platz.innerHTML = 'E · A' + (aus ? ' ▸' : '');
    segs.forEach(function (b) { b.disabled = laeuft || stoerung > 0; });
    const fertig = art === 1 ? ziel : art === 2 ? quelle : quelle && ziel;
    send.disabled = laeuft || stoerung > 0 || !fertig;
    abort.disabled = !laeuft; reset.disabled = laeuft;
    if (!laeuft && !stoerung) hint.textContent =
      art === 1 ? (ziel ? 'Ziel ' + ziel.replace('/', ' / ') + ' – Auftrag senden' : 'Fach als Ziel anklicken (Quelle: Einlagerplatz)')
      : art === 2 ? (quelle ? 'Quelle ' + quelle.replace('/', ' / ') + ' – Auftrag senden' : 'Fach als Quelle anklicken (Ziel: Auslagerplatz)')
      : (!quelle ? 'Erst Quelle, dann Ziel anklicken' : !ziel ? 'Quelle ' + quelle.replace('/', ' / ') + ' – jetzt das Ziel' : 'Umlagern ' + quelle.replace('/', ' / ') + ' → ' + ziel.replace('/', ' / '));
  }
  function waehle(c, e) {
    const k = c + '/' + e;
    if (art === 1) ziel = k; else if (art === 2) quelle = k;
    else if (!quelle || ziel) { quelle = k; ziel = null; } else if (k !== quelle) ziel = k;
    zeichne();
  }
  segs.forEach(function (b) {
    b.addEventListener('click', function () {
      art = +b.dataset.art; quelle = ziel = null;
      segs.forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); });
      zeichne();
    });
  });

  function hex(w) { return w.map(function (v) { v &= 0xFFFF; return ('0' + (v >> 8).toString(16)).slice(-2) + ' ' + ('0' + (v & 255).toString(16)).slice(-2); }).join(' ').toUpperCase(); }
  function log(kl, wer, txt) {
    const li = document.createElement('li'); li.className = kl;
    li.innerHTML = '<b>' + wer + '</b> ' + txt; tlog.appendChild(li); tlog.scrollTop = tlog.scrollHeight;
  }
  function telegramm(w, richtung) { $('bytesDir').textContent = richtung + ' · Typ ' + w[0] + ' · 20 Byte'; $('bytesHex').textContent = hex(w); }
  function zeigeStatus() {
    [['stStatus', STATUS[st.status]], ['stQuit', st.quit || '–'], ['stFehler', FEHLER[st.fehler] || st.fehler],
     ['stStoer', stoerung ? 'Ursache ' + stoerung + ' – mit LE abgebrochen' : '–']].forEach(function (x) {
      const b = $(x[0]); if (b.textContent !== String(x[1])) { b.textContent = x[1]; b.classList.remove('blitz'); void b.offsetWidth; b.classList.add('blitz'); }
    });
    $('demoPos').textContent = 'RBG: Spalte ' + pos[0] + ' · Ebene ' + pos[1] + (beladen ? ' · beladen' : '');
  }
  function status(kl, txt) {
    zaehler = (zaehler + 1) & 0x7FFF;
    const bits = (laeuft || stoerung ? 0 : 1) | (stoerung ? 2 : 0) | (ein ? 4 : 0) | (aus ? 0 : 8) | (stoerung << 8);
    const w = [2, 1, st.status, st.quit, st.fehler, pos[0], pos[1], bits, 8, zaehler];
    telegramm(w, 'RBG → LVS'); zeigeStatus();
    if (txt) log(kl || 'rbg-m', 'RBG → LVS', txt);
  }
  const warte = function (ms) { return new Promise(function (r) { setTimeout(r, RUHIG ? 0 : ms); }); };
  function fahrBild(ms) {
    const z = zellen[pos[0] + '/' + pos[1]];
    rbg.style.setProperty('--t', (RUHIG ? 0 : ms) + 'ms');
    rbg.style.width = z.offsetWidth + 'px';
    rbg.style.transform = 'translateX(' + (z.offsetLeft - 6) + 'px)';
    wagen.style.height = z.offsetHeight + 'px';
    wagen.style.bottom = (rbg.offsetHeight - (z.offsetTop - 6) - z.offsetHeight) + 'px';
  }
  addEventListener('resize', function () { fahrBild(0); });
  async function fahre(c, e) {
    while (pos[0] !== c || pos[1] !== e) {
      if (abbruch) return false;
      if (pos[0] !== c) pos[0] += pos[0] < c ? 1 : -1;
      if (pos[1] !== e) pos[1] += pos[1] < e ? 1 : -1;
      fahrBild(260); await warte(270);
      status(null, null);
    }
    return !abbruch;
  }
  async function gabel() { wagen.classList.add('aus'); await warte(450); }
  async function gabelEin() { wagen.classList.remove('aus'); await warte(350); }
  function teil(k) { const x = k.split('/'); return [+x[0], +x[1]]; }
  function ende(status_, fehler, kl, txt) {
    st = { status: status_, quit: nr, fehler: fehler }; laeuft = false; status(kl, txt); zeichne();
  }
  async function abbrechen() {
    await gabelEin();
    if (beladen) {
      stoerung = 8; wagen.classList.add('stoer'); quit.hidden = false;
      if (quelle) zellen[quelle].classList.add('unklar');
      hint.textContent = 'Störung: Ladeeinheit auf der Gabel – quittieren, Bediener räumt in Hand ab';
      ende(9, 6, 'err', '9 / Fehler 6 · Störung Ursache 8 – Auftrag ' + nr + ' mit Ladeeinheit abgebrochen');
    } else {
      ende(9, 6, 'err', '9 / Fehler 6 – Auftrag ' + nr + ' abgebrochen, RBG bleibt stehen');
      hint.textContent = 'Abgebrochen – das RBG fährt erst mit dem nächsten Auftrag weiter';
    }
  }

  async function lauf() {
    if (send.disabled) return;
    nr++; laeuft = true; abbruch = false; zeichne();
    const q = art === 1 ? [0, 1] : teil(quelle), z = art === 2 ? [0, 1] : teil(ziel);
    const w = [1, 1, art, nr, q[0], q[1], 1, z[0], z[1], 1];
    telegramm(w, 'LVS → RBG');
    log('lvs', 'LVS → RBG', ['', 'Einlagern', 'Auslagern', 'Umlagern'][art] + ' · Nr ' + nr + ' · ' + q.join('/') + ' → ' + z.join('/'));
    hint.textContent = 'Auftrag ' + nr + ' läuft …';
    await warte(250); st = { status: 1, quit: st.quit, fehler: 0 }; status(null, 'Status 1 – Auftrag ' + nr + ' angenommen');
    // zur Quelle
    if (!await fahre(q[0], q[1])) return abbrechen();
    await gabel(); if (abbruch) return abbrechen();
    const qk = q.join('/'), voll = q[0] === 0 ? ein : fach[qk];
    if (!voll) { await gabelEin(); return ende(9, 2, 'err', '9 / Fehler 2 – Quelle ' + qk + ' ist leer'), heim(); }
    if (q[0] === 0) { ein = false; setTimeout(function () { ein = true; zeichne(); }, RUHIG ? 0 : 2500); } else fach[qk] = false;
    beladen = true; wagen.classList.add('beladen'); zeichne(); await gabelEin();
    status(null, 'beladen an ' + qk);
    // zum Ziel
    if (!await fahre(z[0], z[1])) return abbrechen();
    const zk = z.join('/');
    if (z[0] !== 0 && fach[zk]) {
      log('err', 'RBG', 'Ziel ' + zk + ' belegt – bringt die Ladeeinheit zurück');
      const r = art === 1 ? [0, 1] : q;
      if (!await fahre(r[0], r[1])) return abbrechen();
      await gabel(); if (r[0] === 0) ein = true; else fach[r.join('/')] = true;
      beladen = false; wagen.classList.remove('beladen'); await gabelEin();
      ende(9, 1, 'err', '9 / Fehler 1 – Ziel ' + zk + ' belegt'); return heim();
    }
    await gabel(); if (abbruch) return abbrechen();
    if (z[0] === 0) { aus = true; setTimeout(function () { aus = false; zeichne(); }, RUHIG ? 0 : 3000); } else fach[zk] = true;
    beladen = false; wagen.classList.remove('beladen'); zeichne(); await gabelEin();
    ende(2, 0, 'ok', 'Status 2 – fertig · Quittung ' + nr);
    quelle = ziel = null; zeichne(); heim();
  }
  async function heim() {   // nach "fertig" bzw. Fehler zurück in die Vorzone (nicht nach einem Abbruch)
    await warte(500); if (laeuft || stoerung) return;
    await fahre(0, 1); status(null, 'zurück in der Vorzone, bereit'); zeichne();
  }

  send.addEventListener('click', lauf);
  abort.addEventListener('click', function () {
    if (!laeuft || abbruch) return; abbruch = true;
    log('lvs', 'LVS → RBG', 'Typ 4 – Auftrag ' + nr + ' abbrechen');
  });
  quit.addEventListener('click', function () {
    stoerung = 0; beladen = false; wagen.className = 'wagen'; quit.hidden = true;
    document.querySelectorAll('.fach.unklar').forEach(function (z) { z.classList.remove('unklar'); });
    log('lvs', 'LVS → RBG', 'Typ 3 – Quittieren · Bediener hat die Ladeeinheit abgeräumt');
    st = { status: st.status, quit: st.quit, fehler: st.fehler }; quelle = ziel = null; status(null, 'Störung weg'); zeichne();
  });
  reset.addEventListener('click', neu);
  document.addEventListener('keydown', function (e) {
    if (document.getElementById('lightbox').open) return;
    const r = document.getElementById('demo').getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;            // nur, wenn die Demo zu sehen ist
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.key === 'Enter' && !send.disabled && !(e.target.closest && e.target.closest('button'))) { e.preventDefault(); lauf(); }
    if (e.key === 'Escape' && laeuft) { e.preventDefault(); abort.click(); }
  });
  neu();
})();
