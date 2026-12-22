# taktloss.github.io

Website: https://taktloss.github.io – Werkzeuge für SPS und Fördertechnik (SPS-Agent, TwinReAction, SPS-Git, Lagerverwaltung, SchaltWerk u. a.).

Startseite mit Programmkarten, eine eigene Seite je Programm (`<programm>/index.html`) und eine öffentliche Projektübersicht (`projekte/index.html`).

## Ändern

Die HTML-Seiten werden erzeugt – nicht `index.html` oder `<programm>/index.html` von Hand ändern, sondern:

| Datei | Inhalt |
|---|---|
| `programme.json` | je Programm: Name, Logo, Status, Kurztext, Einleitung, Stichpunkte der Karte, Vorschaubild, verwandte Programme |
| `seiten/index.html` | Inhalt der Startseite; `{{programme}}` wird durch die Programmkarten ersetzt |
| `seiten/projekte.html` | Öffentliche GitHub-Projekte und Tools |
| `seiten/<programm>.html` | Inhalt der Programmseite unterhalb des Kopfbereichs |
| `vorlage.html` | Rahmen aller Seiten: Kopf, Menü, Fuß, Bildbetrachter |
| `assets/seite.css`, `assets/seite.js` | Aussehen und Verhalten aller Seiten; `assets/demo.js` nur für die Demo auf der Startseite, `assets/projekte.js` für die GitHub-Projektübersicht |
| `assets/bewegung.js` | Animationen: Auftritt beim Laden, Rollenbahn, Telegramme im Zusammenspiel, gleitende Karten beim Filtern, Knöpfe/Logos |
| `assets/anime.umd.min.js` | anime.js 5.1.0 (MIT, Lizenz in `assets/anime-LICENSE.md`), unverändert von npm; liegt lokal, damit nichts Externes geladen wird; nicht von Hand ändern |

Danach bauen (nur Python-Standardbibliothek):

```
python bauen.py
```

Die Projektübersicht lädt öffentliche, nicht als Fork markierte Repositories live über die GitHub-API. Ein neues Programm: Eintrag in `programme.json`, `seiten/<slug>.html` und Logo in `img/` anlegen, bauen.
