# CZN Damage Calculator

Calculates Chaos Zero Nightmare card damage so the owner can compare builds (partners, equipment, memory fragments,
save-data setups) per character and maximize damage. A website: React + TypeScript, mobile-first (the owner plays on an
Android phone, and also on desktop), data saved in the browser.

## Working with the owner

- **Never assume — ask.** The owner's standing preference: when anything is ambiguous
  (game mechanics, layout, scope), ask a question instead of guessing.
- Before settling on any plan or fix, however small (bug fixes and workarounds count, and "it works" doesn't end the search): poke holes
  in it, look for the alternatives, weigh the pros and cons of each and pick the best. For a bug in a tool or library, first look for a known
  issue and try its settings. When presenting the result, name the options compared and why this one won, so the owner can see it happened.
- The owner knows the game well. Their stated mechanics (see docs/FORMULA.md and docs/characters/<slug>.md, marked "User")
  take precedence over web guides unless they agree to change them.
- When research conflicts, report the conflict with sources and ask, or make it a toggle
  in the Settings tab rather than silently picking one.

## Committing and publishing

- **Ask before committing.** If the owner agrees, run `npm run check`, then commit.
- After UI changes, also run `npm run test:e2e` and `npm run screenshot`, and look at the phone pictures for layout,
  readability and ease of use.
- **Push to `main` only when the owner asks**: each push to `main` publishes the site to GitHub Pages
  (`.github/workflows/deploy.yml`; failing lint, tests or browser tests stop it).
- **The repo is public and the owner's real name must not appear in it** (owner, 2026-10-30): commit with the GitHub noreply
  email, and check that binary files such as spreadsheets carry no author name before adding them.

## Rules for every change

- **Read the sections of [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) you need before changing code in `src/`**: it holds the
  rules decided for each feature.
- `src/data/kits/*.json`, `src/data/equipment-pieces.json` and `src/data/partners.json` are generated: never edit them by hand; corrections go in
  `src/data/characters/<slug>.ts`, `src/data/equipmentEffects.ts` and `src/data/partners/<slug>.ts`.
- Effect ids must be unique per owner and never renamed (saved switches are keyed by them; a rename resets the switch).
- Constants and rules belong in settings (`src/data/settings.ts`), never hard-coded in the engine.
- If you change the save format, bump `SAVE_VERSION` and add a step to `migrate()` so the owner's saved data keeps working.
- Document every new assumption with its source or "Unconfirmed": general rules in docs/FORMULA.md, one character's in
  docs/characters/<slug>.md, and add it to `tests/ingame/checks.ts` as a test the owner can run in-game.
- "+X%" buff text = Additive; "X%" without "+" = Multiplicative (owner's rule; equipment text is the game's own wording, see ARCHITECTURE.md).
- When a change adds or changes a feature, update docs/ARCHITECTURE.md; when it settles or adds an open question, update docs/BACKLOG.md.

## Commands

```bash
npm install
npm run dev        # local dev server (add -- --host to open it on the phone over Wi-Fi)
npm test           # Vitest: tests/ (engine, migrations, each character)
npm run check      # lint + test + build (what the deploy runs before the browser tests)
npm run test:e2e   # builds, then Playwright: the real site in a browser, Android phone + desktop (e2e/site.e2e.ts)
npm run build      # type-check + production build to dist/
npm run lint       # oxlint
npm run screenshot # phone (390px) + desktop PNGs of every tab -> screenshots/ (--tab Buffs, --phone, --tap "text", --save file)
# Import scripts (after a game update; review the git diff; what they do: docs/ARCHITECTURE.md, Import scripts).
# On the owner's PC Python is not on PATH, so use the project venv; in a cloud session (Linux) use python3.
.venv\Scripts\python.exe scripts/import_cards.py --from <card data file>               # every character (the file is the owner's, kept outside the repo)
.venv\Scripts\python.exe scripts/import_cards.py --from <card data file> --only <slug> # one new character only
.venv\Scripts\python.exe scripts/import_equipment.py --from <equipment data file>       # every equipment piece and its icon (the file is the owner's)
.venv\Scripts\python.exe scripts/import_partners.py --from <partner data file>           # every partner, its passive and icon (the file is the owner's)
```

To use the site yourself (try a change, read real numbers), run `npm run dev` in the background and drive it with the Playwright CLI;
the browser stays open between commands. Full command list: `node_modules/playwright-core/lib/tools/skills/playwright-cli/SKILL.md`.
Close sessions when done.
```bash
npx playwright cli -s=phone open http://localhost:5173 --mobile   # Pixel 10; for desktop: -s=desktop open <url>, then resize 1280 900
npx playwright cli -s=phone snapshot                              # the page as text, with refs to click
npx playwright cli -s=phone click "getByRole('button', { name: 'Buffs', exact: true })"
# Load a save (too long for a command line to set directly): Settings tab, click Import backup, then
npx playwright cli -s=phone upload tests/fixtures/save-v1.json
npx playwright cli -s=phone dialog-accept
```

## Where to read more

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how the code works, part by part (data files, deck, team, triggers, attack list,
  fights, equipment, saves, import scripts).
- [docs/FORMULA.md](docs/FORMULA.md): the damage formula, each rule's source (Sourced / User / Unconfirmed) and the owner's measurements.
- [docs/BACKLOG.md](docs/BACKLOG.md): open questions, waiting items and plans for later. Check it before starting new work.
- `docs/characters/<slug>.md`: what's known about each reviewed character. `docs/in-game-tests.md`: open questions as in-game tests.
- The `card-review` skill (`.claude/skills/card-review`): the step-by-step character review.
- `card-screenshots/<slug>/` (the owner's PC only, git-ignored): in-game screenshots of every reviewed character. Look there before
  asking the owner for a level, a stat or a card's wording; how to read them is in the `card-review` skill, section 1c. In a cloud
  session they aren't available, so card reviews need a session on the owner's PC.

Map: `src/engine/` the math (no UI code) · `src/data/` characters, partners, sets, equipment, settings · `src/store/` saves,
migration, backups · `src/ui/` the tabs · `tests/` engine and per-character tests · `e2e/` browser tests · `scripts/` importers.
