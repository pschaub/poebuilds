<p align="center">
  <a href="https://pschaub.github.io/poebuilds/"><img src="docs/en/banner.webp" alt="Build Paths: Find your build for Path of Exile 2" width="100%"></a>
</p>

<p align="center">
  <img src="docs/badge-builds.svg" alt="85 builds">
  <img src="docs/en/badge-languages.svg" alt="German and English">
  <img src="docs/en/badge-coverage.svg" alt="Test coverage 100%">
  <img src="docs/badge-tech.svg" alt="Preact and TypeScript">
</p>

<p align="center"><b>English</b> · <a href="README.de.md">Deutsch</a></p>

<h3 align="center">85 builds. From level 1 to 90. No walls of text.</h3>

<p align="center"><b>Version: Path of Exile 2 1.0.1</b> · Path of Building 2 v0.28.1 · checked 27 Dec 2026</p>

<p align="center"><sub>Unofficial fan site, not affiliated with Grinding Gear Games. Mistakes are possible.</sub></p>

<p align="center">
  <b><a href="https://pschaub.github.io/poebuilds/">Browse all builds</a></b>
</p>

![Home page with goals and all classes](docs/en/start.webp)

## What you get

- **Find, don't search.** Say what matters to you and get a build that fits.
- **See how it plays.** Short clips show the skills in action.
- **Level step by step.** Gems, gear and passive tree for every stage.
- **Start right away.** Copy the PoB2 code, load the loot filter, play.

| Passive tree, in order | Stats when you point at an item |
|---|---|
| ![Passive tree with the order of key points](docs/en/passive-tree.webp) | ![Gear with tooltip](docs/en/gear.webp) |

**Prefer browsing?** Buildflix lays everything out in rows.

![Buildflix](docs/en/buildflix.webp)

## Run locally

Requires Node.js 22.12 or later.

```sh
npm ci
npm run dev
```

Then open http://127.0.0.1:5174/. Changes show up instantly, Ctrl+C stops the server. Images and videos are loaded from the web.

| Command | Effect |
|---|---|
| `npm run dev` | Local server with instant updates |
| `npm test` | Tests |
| `npm run coverage` | Tests with coverage |
| `npm run e2e` | Tests in real browsers |
| `npm run mutation` | Mutation tests, takes about an hour |
| `npm run typecheck` | Check TypeScript |
| `npm run build` | Write the finished site to `dist/` |
| `npm run preview` | View the finished site at http://127.0.0.1:4173/ |

`dist/` is build output and not part of the repository. It runs on any web server, even in a subfolder.

Every push to `main` checks the project and publishes it to [GitHub Pages](https://pschaub.github.io/poebuilds/).

## Structure

Built with [Preact](https://preactjs.com/), TypeScript and [Vite](https://vite.dev/). Code comments are in German.

| Folder | Content |
|---|---|
| `public/data/` | Catalogue, items, one JSON per build, passive trees |
| `public/builds/` | PoB2 plans as XML |
| `public/filter/` | Loot filters |
| `public/art/` | Artwork for each class and ascendancy |
| `src/catalog/` | Overview, search, filters, comparison |
| `src/build/` | Build page with its five sections |
| `src/tree/` | Passive tree |
| `src/clips/` | Clip playback |
| `src/content/` | Texts and tips, always as a German and English pair, plus the checked version in `version.ts` |
| `tests/`, `e2e/` | Data and component tests, browser tests |
| `docs/` | Images for this README |

All builds share one format, see `BuildFile` in `src/data/types.ts`. A new build needs an entry under `styles` in `public/data/atlas.json`, the file `public/data/builds/<id>.json`, its XML files and `public/filter/<id>.filter`.

## Tests

| Layer | What it checks |
|---|---|
| Data | Skills, items, passive trees, PoB2 plans and loot filters of all 85 builds |
| Components | Every build at every level, in every section and in both languages. Example pages are compared with stored templates. Coverage must stay at 100% |
| Browser | Layout, search, filters, passive tree and dragging in Chromium and WebKit, on desktop and phone |
| Accessibility | Automated WCAG 2.2 AA rules on every kind of page and in the dialogs, with axe |
| Mutation | Whether the tests notice deliberately broken code, with Stryker. At least 85% must be caught, last measured: 92% |

The browser tests need `npx playwright install chromium webkit` once. Data, component, browser and accessibility tests run on every push. If one fails, nothing is published.

## Sources

| What | From |
|---|---|
| Stats, passive tree, class artwork | [Path of Building 2](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2) |
| Icons and skill clips | Loaded directly from [PoE2DB](https://poe2db.tw/), not copied |
| Other clips | Embedded from YouTube, with the channel named each time |
| Loot filters | [NeverSink 1.0.3b](https://github.com/NeverSinkDev/NeverSink-Filter-for-PoE2/tree/1060872099223f442448b5769f0685e58861c1e3) and [FilterBlade](https://github.com/NeverSinkDev/FilterBlade-Public-Assets) |

The builds are original examples, calculated with Path of Building 2, but not tested in game. Guides for individual builds are listed on the site under “Sources”.

## License

Code and original texts are under the [MIT license](LICENSE). Exceptions:

- **Game content** such as images, names and game texts belongs to Grinding Gear Games. This covers `public/art/`, the game data in `public/data/` and the images in `docs/`.
- **Third-party software, filters and fonts** keep their own licenses, see [`public/licenses/`](public/licenses/).

This project is non-commercial. Issues and pull requests are turned off.
