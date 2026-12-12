"""Website bauen: Startseite und eine Seite je Programm.

    python bauen.py

Quellen: vorlage.html (Rahmen: Kopf, Fuß, Bildbetrachter), programme.json (Name, Logo, Kurztext, Vorschaubild je
Programm), seiten/index.html (Inhalt der Startseite, {{programme}} = Programmkarten) und seiten/<slug>.html (Inhalt
der Programmseite unter dem Kopfbereich). Ergebnis: index.html und <slug>/index.html – diese nicht von Hand ändern.
Nur Python-Standardbibliothek.
"""
import json
import sys
from html import escape
from pathlib import Path

HIER = Path(__file__).resolve().parent
VORLAGE = (HIER / 'vorlage.html').read_text(encoding='utf-8')
PROGRAMME = json.loads((HIER / 'programme.json').read_text(encoding='utf-8'))
NACH_SLUG = {p['slug']: p for p in PROGRAMME}
# alte Adressen → neue (Umbenennung); die alte Seite leitet weiter, damit Links und Lesezeichen gehen
UMLEITUNGEN = {'konviasim': 'twinreaction'}
NAV = [('programme', 'Programme'), ('demo', 'Ausprobieren'), ('zusammenspiel', 'Zusammenspiel'), ('installieren', 'Installieren')]
NAV_PROJEKTE = '<a href="/projekte/">GitHub-Projekte</a>'


def tag(p):
    klasse = ('tag ' + p['farbe']).strip()
    return f'<span class="{klasse}">{escape(p["tag"])}</span>'


def vorschau(p, w):
    """Vorschaubild: Bildschirmfoto oder Terminal-Ausschnitt."""
    if 'bild' in p:
        return f'<img src="{w}img/{p["bild"]["src"]}" alt="{escape(p["bild"]["alt"])}" loading="lazy">'
    return f'<pre class="term">{p["term"]}</pre>'


def karte(p):
    art = 'bild' if 'bild' in p else 'code'
    punkte = ''.join(f'<li>{escape(x)}</li>' for x in p['punkte'])
    chips = ''.join(f'<span class="chip">{escape(c)}</span>' for c in p['chips'])
    return f'''      <a class="card{' gross' if p.get('gross') else ''}" href="{p['slug']}/" data-tags="{p['filter']}">
        <div class="shot {art}">{vorschau(p, '')}</div>
        <div class="body">
          <h3><img src="img/{p['logo']}" alt="">{escape(p['name'])} {tag(p)}</h3>
          <p>{escape(p['kurz'])}</p>
          <ul>{punkte}</ul>
          <div class="meta">{chips}</div>
          <span class="mehr-link">Mehr zu {escape(p['name'])} →</span>
        </div>
      </a>'''


def kopfbereich(p):
    w = '../'
    if 'bild' in p:
        bild = (f'<button type="button" data-cap="{escape(p["bild"]["alt"])}">'
                f'<img src="{w}img/{p["bild"]["src"]}" alt="{escape(p["bild"]["alt"])}"></button>')
    else:
        bild = f'<pre class="term">{p["term"]}</pre>'
    chips = ''.join(f'<span class="chip">{escape(c)}</span>' for c in p['chips'])
    return f'''<section class="phero">
  <div class="wrap">
    <a class="crumb" href="{w}#programme">← Alle Programme</a>
    <div class="grid">
      <div>
        <div class="kopf"><img src="{w}img/{p['logo']}" alt=""><div><h1>{escape(p['name'])}</h1>{tag(p)}</div></div>
        <p class="lead">{escape(p.get('lead', p['kurz']))}</p>
        <div class="cta">
          <a class="btn primary" href="{w}#installieren">Installieren</a>
          <a class="btn ghost" href="{w}#programme">Alle Programme</a>
        </div>
        <div class="meta" style="margin-top:22px;display:flex;gap:8px;flex-wrap:wrap">{chips}</div>
      </div>
      <div class="bildrahmen">{bild}</div>
    </div>
  </div>
</section>'''


def fussbereich(p):
    w = '../'
    links = []
    for s in p['verwandt']:
        q = NACH_SLUG[s]
        links.append(f'<a href="{w}{s}/"><img src="{w}img/{q["logo"]}" alt=""><div><b>{escape(q["name"])}</b>'
                     f'<span>{escape(q["rolle"])}</span></div></a>')
    i = PROGRAMME.index(p)
    vor, nach = PROGRAMME[i - 1], PROGRAMME[(i + 1) % len(PROGRAMME)]
    return f'''<section class="alt">
  <div class="wrap">
    <h2>Passt dazu</h2>
    <p class="sub">Jedes Werkzeug funktioniert für sich – zusammen decken sie den Weg vom SPS-Programm bis zur laufenden Anlage ab.</p>
    <div class="verwandt">{''.join(links)}</div>
  </div>
</section>
<section>
  <div class="wrap blaettern">
    <a href="{w}{vor['slug']}/"><span>← vorheriges Programm</span>{escape(vor['name'])}</a>
    <a class="weiter" href="{w}{nach['slug']}/"><span>nächstes Programm →</span>{escape(nach['name'])}</a>
  </div>
</section>'''


def seite(titel, beschreibung, w, inhalt, favicon, skripte=''):
    nav = '\n'.join(f'      <a href="{"#" if not w else w + "#"}{z}">{t}</a>' for z, t in NAV)
    nav += '\n      ' + NAV_PROJEKTE
    ersetzt = {'{{titel}}': escape(titel), '{{beschreibung}}': escape(beschreibung), '{{nav}}': nav,
               '{{inhalt}}': inhalt, '{{favicon}}': favicon, '{{skripte}}': skripte, '{{w}}': w}
    t = VORLAGE
    for k, v in ersetzt.items():
        t = t.replace(k, v)
    return t


def main():
    fehler = [p['slug'] for p in PROGRAMME if not (HIER / 'seiten' / f'{p["slug"]}.html').exists()]
    if not (HIER / 'seiten' / 'projekte.html').exists():
        fehler.append('projekte')
    if fehler:
        print('Es fehlen Seiten:', ', '.join(f'seiten/{s}.html' for s in fehler))
        return 1
    start = (HIER / 'seiten' / 'index.html').read_text(encoding='utf-8')
    start = start.replace('{{programme}}', '\n\n'.join(karte(p) for p in PROGRAMME))
    (HIER / 'index.html').write_text(seite(
        'Taktloss – Werkzeuge für SPS und Fördertechnik',
        'SPS-Agent, TwinReAction, SPS-Git, Lagerverwaltung, SchaltWerk und weitere Werkzeuge für SPS-Programmierung, '
        'Simulation und Inbetriebnahme von Förderanlagen.', '', start, 'sps-agent.svg',
        '<script src="assets/demo.js"></script>'), encoding='utf-8')
    projekte = (HIER / 'seiten' / 'projekte.html').read_text(encoding='utf-8')
    (HIER / 'projekte').mkdir(exist_ok=True)
    (HIER / 'projekte' / 'index.html').write_text(seite(
        'Öffentliche Projekte und Tools – Taktloss',
        'Öffentliche Projekte und Tools von Taktloss auf GitHub.',
        '../', projekte, 'sps-agent.svg', '<script src="../assets/projekte.js"></script>'),
        encoding='utf-8')
    for p in PROGRAMME:
        inhalt = (HIER / 'seiten' / f'{p["slug"]}.html').read_text(encoding='utf-8')
        ordner = HIER / p['slug']
        ordner.mkdir(exist_ok=True)
        (ordner / 'index.html').write_text(seite(
            p['titel'], p['kurz'], '../', kopfbereich(p) + '\n' + inhalt.strip() + '\n' + fussbereich(p), p['logo']),
            encoding='utf-8')
    for alt, neu in UMLEITUNGEN.items():
        ordner = HIER / alt
        ordner.mkdir(exist_ok=True)
        name = escape(NACH_SLUG[neu]['name'])
        (ordner / 'index.html').write_text(f'''<!DOCTYPE html>
<html lang="de"><head><meta charset="utf-8"><title>{name}</title>
<meta http-equiv="refresh" content="0; url=../{neu}/"><link rel="canonical" href="https://taktloss.github.io/{neu}/">
<meta name="robots" content="noindex"></head>
<body><p>Diese Seite ist umgezogen: <a href="../{neu}/">{name}</a></p></body></html>
''', encoding='utf-8')
    print(f'ok: Startseite und {len(PROGRAMME)} Programmseiten, {len(UMLEITUNGEN)} Umleitung(en)')
    return 0


if __name__ == '__main__':
    sys.exit(main())
