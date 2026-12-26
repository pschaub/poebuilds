<p align="center">
  <a href="https://pschaub.github.io/poebuilds/"><img src="docs/de/banner.webp" alt="Buildpfade: Finde deinen Build für Path of Exile 2" width="100%"></a>
</p>

<p align="center">
  <img src="docs/badge-builds.svg" alt="85 Builds">
  <img src="docs/de/badge-languages.svg" alt="Deutsch und Englisch">
  <img src="docs/de/badge-coverage.svg" alt="Testabdeckung 100 %">
  <img src="docs/badge-tech.svg" alt="Preact und TypeScript">
</p>

<p align="center"><a href="README.md">English</a> · <b>Deutsch</b></p>

<h3 align="center">85 Builds. Von Stufe 1 bis 90. Ohne Textwüste.</h3>

<p align="center"><b>Stand: Path of Exile 2 1.0.1</b> · Path of Building 2 v0.28.1 · geprüft am 27.12.2026</p>

<p align="center"><sub>Inoffizielle Fanseite, nicht mit Grinding Gear Games verbunden. Fehler sind möglich.</sub></p>

<p align="center">
  <b><a href="https://pschaub.github.io/poebuilds/">Alle Builds ansehen</a></b>
</p>

![Startseite mit Zielauswahl und allen Klassen](docs/de/start.webp)

## Was dich erwartet

- **Finden statt suchen.** Sag, was dir wichtig ist, und du bekommst einen passenden Build.
- **Sehen, wie es sich spielt.** Kurze Clips zeigen die Fertigkeiten in Aktion.
- **Schritt für Schritt leveln.** Gemmen, Ausrüstung und Passivbaum für jede Etappe.
- **Direkt loslegen.** PoB2-Code kopieren, Lootfilter laden, spielen.

| Passivbaum, der Reihe nach | Werte beim Zeigen auf ein Teil |
|---|---|
| ![Passivbaum mit Reihenfolge der wichtigen Punkte](docs/de/passive-tree.webp) | ![Ausrüstung mit Hinweisfenster](docs/de/gear.webp) |

**Lieber stöbern?** Buildflix zeigt alles in Reihen zum Durchblättern.

![Buildflix](docs/de/buildflix.webp)

## Lokal starten

Benötigt Node.js ab Version 22.12.

```sh
npm ci
npm run dev
```

Dann http://127.0.0.1:5174/ öffnen. Änderungen erscheinen sofort, Strg+C beendet den Server. Bilder und Videos kommen aus dem Netz.

| Befehl | Wirkung |
|---|---|
| `npm run dev` | Lokaler Server mit sofortiger Aktualisierung |
| `npm test` | Tests |
| `npm run coverage` | Tests mit Abdeckung |
| `npm run e2e` | Tests in echten Browsern |
| `npm run mutation` | Mutationstests, dauert etwa eine Stunde |
| `npm run typecheck` | TypeScript prüfen |
| `npm run build` | Fertige Website nach `dist/` schreiben |
| `npm run preview` | Fertige Website auf http://127.0.0.1:4173/ ansehen |

`dist/` ist ein reines Ergebnis und liegt nicht im Repository. Der Inhalt läuft auf jedem Webserver, auch in einem Unterordner.

Jeder Push auf `main` prüft das Projekt und veröffentlicht es auf [GitHub Pages](https://pschaub.github.io/poebuilds/).

## Aufbau

Die Seite ist mit [Preact](https://preactjs.com/), TypeScript und [Vite](https://vite.dev/) gebaut.

| Ordner | Inhalt |
|---|---|
| `public/data/` | Katalog, Gegenstände, ein JSON je Build, Passivbäume |
| `public/builds/` | PoB2-Pläne als XML |
| `public/filter/` | Lootfilter |
| `public/art/` | Gemälde je Klasse und Aszendenz |
| `src/catalog/` | Übersicht, Suche, Filter, Vergleich |
| `src/build/` | Build-Seite mit ihren fünf Bereichen |
| `src/tree/` | Passivbaum |
| `src/clips/` | Steuerung der Clips |
| `src/content/` | Texte und Tipps, immer als Paar aus Deutsch und Englisch, dazu der Stand in `version.ts` |
| `tests/`, `e2e/` | Daten- und Komponententests, Browsertests |
| `docs/` | Bilder für dieses README |

Alle Builds haben dasselbe Format, siehe `BuildFile` in `src/data/types.ts`. Für einen neuen Build kommen ein Eintrag bei `styles` in `public/data/atlas.json`, die Datei `public/data/builds/<id>.json`, die XML-Dateien und `public/filter/<id>.filter` dazu.

## Tests

| Ebene | Was geprüft wird |
|---|---|
| Daten | Fertigkeiten, Gegenstände, Passivbäume, PoB2-Pläne und Lootfilter aller 85 Builds |
| Komponenten | Jeder Build auf jeder Stufe, in jedem Bereich und in beiden Sprachen. Beispielseiten werden mit gespeicherten Vorlagen verglichen. Die Abdeckung muss bei 100 % bleiben |
| Browser | Layout, Suche, Filter, Passivbaum und Ziehen in Chromium und WebKit, am Desktop und auf dem Handy |
| Barrierefreiheit | Automatische Regeln der WCAG 2.2 AA auf jeder Art von Seite und in den Fenstern, mit axe |
| Mutation | Ob die Tests absichtlich eingebaute Fehler bemerken, mit Stryker. Mindestens 85 % müssen auffallen, zuletzt gemessen: 92 % |

Für die Browsertests einmal `npx playwright install chromium webkit` ausführen. Daten, Komponenten, Browser und Barrierefreiheit werden bei jedem Push geprüft. Schlägt etwas fehl, wird nichts veröffentlicht.

## Quellen

| Was | Woher |
|---|---|
| Werte, Passivbaum, Klassenbilder | [Path of Building 2](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2) |
| Symbole und Fertigkeitsclips | Direkt geladen von [PoE2DB](https://poe2db.tw/), nicht kopiert |
| Weitere Clips | Eingebettet von YouTube, Kanal steht jeweils dabei |
| Lootfilter | [NeverSink 1.0.3b](https://github.com/NeverSinkDev/NeverSink-Filter-for-PoE2/tree/1060872099223f442448b5769f0685e58861c1e3) und [FilterBlade](https://github.com/NeverSinkDev/FilterBlade-Public-Assets) |

Die Builds sind eigene Beispiele, durchgerechnet mit Path of Building 2, aber nicht im Spiel getestet. Anleitungen zu einzelnen Builds stehen auf der Website unter „Quellen“.

## Lizenz

Code und eigene Texte stehen unter der [MIT-Lizenz](LICENSE). Davon ausgenommen:

- **Spielinhalte** wie Bilder, Namen und Spieltexte gehören Grinding Gear Games. Das betrifft `public/art/`, die Spieldaten in `public/data/` und die Bilder in `docs/`.
- **Fremde Software, Filter und Schriften** behalten ihre eigenen Lizenzen, siehe [`public/licenses/`](public/licenses/).

Das Projekt ist nicht kommerziell. Issues und Pull Requests sind abgeschaltet.
