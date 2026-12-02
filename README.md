# CZN Damage Calculator

A fan-made card damage calculator for Chaos Zero Nightmare, for comparing builds per character: partners, memory fragments,
Manifest Ego, potentials, equipment, teammates and attack order. It works on a phone, and everything you enter stays in your browser.

**Use it: https://lightningstar01.github.io/czn-damage-calculator/**

## How it works

The site is a set of files that runs entirely in the browser: there is no server and no database.

- **Your data** (builds, attack lists, settings) is saved in the browser you use. It is not shared between your phone and your PC.
  Settings > Backup exports it to a file, and that file can be imported on another device. It's also the only copy outside the browser.
- **Publishing**: every change pushed to the `main` branch on GitHub is checked (lint, tests, a build, then the site in a test
  browser) and, if everything passes, published to the address above a few minutes later (`.github/workflows/deploy.yml`).
  If a check fails, the old site stays up.

What happens inside, in four steps:

1. **Game data is imported.** Two scripts write characters, cards and equipment into the repo: one reads the owner's card data
   file, the other reads equipment from Prydwen. These generated files are never edited by hand: a re-import would overwrite the changes.
2. **Corrections go on top.** For each character checked against the game there's a hand-written file with the in-game card
   wording, buffs and fixes. Partners, memory fragment sets and equipment effects are written by hand the same way.
3. **The engine does the math.** It combines a build with those presets and works out each hit of each card in the attack list.
   It has no screen code, so it can be tested on its own.
4. **The tabs show it.** Setup, Buffs, Cards, Results (the damage, with a color-coded formula strip for each play) and Settings.

## Where things are

| Folder | What's in it | Edited by |
|---|---|---|
| `src/engine/` | The math: the damage formula (`calc.ts`), which buffs apply to which card (`buffs.ts`), the shape of all the data (`types.ts`) | Hand |
| `src/data/kits/`, `src/data/prydwen-equipment.json` | Characters, cards and equipment as imported | The import scripts only |
| `src/data/characters/` | One file per reviewed character: in-game wording, buffs, corrections | Hand, during a card review |
| `src/data/` (the rest) | Partners, memory fragment sets, equipment effects, formula settings, and the code that merges imports with corrections | Hand |
| `src/store/` | Saving, loading, backups, and upgrading saves made by older versions of the site | Hand |
| `src/ui/` | The tabs and the parts they're built from | Hand |
| `public/` | Card art and equipment icons | The import scripts |
| `tests/` | Tests of the math, one test file per character, and the open in-game questions | Hand |
| `e2e/` | Browser tests: the built site on an Android phone and a desktop screen | Hand |
| `scripts/` | The two import scripts and a screenshot tool | Hand |
| `docs/` | The documentation (below) | Hand |

## Documentation

- [docs/FORMULA.md](docs/FORMULA.md): the damage formula, with where each rule comes from and what's still unconfirmed.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how the code works, part by part, in detail.
- [docs/BACKLOG.md](docs/BACKLOG.md): open questions and plans for later.
- [docs/in-game-tests.md](docs/in-game-tests.md): open questions written as tests to run in the game (generated from `tests/ingame/checks.ts`).
- [docs/characters/](docs/characters/): what's known about each reviewed character.
- [CLAUDE.md](CLAUDE.md): instructions Claude Code reads at the start of every session: commands, working rules, where to look.

## Running it yourself

```bash
npm install
npm run dev        # local dev server
npm run check      # lint, tests, production build
npm run test:e2e   # the built site in a browser (first: npx playwright install chromium)
```

## Credits

Not affiliated with the game's developers. Card text, art and equipment come from the game,
the art by way of [cznmetadecks](https://cznmetadecks.com) and the equipment by way of
[Prydwen](https://www.prydwen.gg/chaos-zero-nightmare), and belong to their owners.
