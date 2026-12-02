# Backlog

Open questions, waiting items and plans for later. Moved here from CLAUDE.md's "Status / backlog" (2026-11-30).
Open mechanics questions for the owner to test in-game are in [in-game-tests.md](in-game-tests.md).


- Waiting on the owner: text of two Reddit posts on the formula (Reddit is blocked from the
  cloud session; in Claude Code you may be able to fetch them). Another player's calculator sheet
  is in `CZNRedditSheet.xlsx` (on the owner's PC only, never in git: it isn't theirs), to compare against ours line by line.
- Open mechanics questions are in-game tests for the owner to run: docs/in-game-tests.md (from `tests/ingame/checks.ts`).
- Open questions from the code review (2026-11-04; the owner will answer them in a later session). The mechanics ones are in-game tests
  (ego-skill-bonus, adelheid-truth-stacking, rossweisse-brand-and-justice, orlea-softie-cap, seth-scarab-wording, extra-damage-attack-cards, enemy-def-formula); the rest:
  - Chizuru: is the Bind stacks number on a Shadow of the Moon play the total on the target (today: set at least 1, as every stack counts), or only the stacks
    on top of the card's own (1, the + version 3), so it could start at 0?
  - Own Weakness Attack buffs ignore "First hit only", though the buff editor offers it (buffs.ts, Weakness Attack): make it work, or hide the choice?
  - Switching tabs keeps the scroll position, so a tab can open halfway down: open each tab at the top, or where it was left?
  - Removing a play, stat boost or buff is one tap with no way back: an Undo bar for a few seconds, or a confirm?
  - Tap targets (steppers, drag handles, "?") are 18-34px; Android suggests 48px: make them 44px on touch screens (rows get a little taller)?
  - docs/FORMULA.md's log cites an in-game "1121" for Final ATK: did the owner measure it? If not, cite the 2026-10-25 measurement instead.
  - Should the Chained setting go, now that Summed is measured?
  - May a backup of the owner's go in the public repo as an old-save test fixture? It holds their builds, numbers and any names they typed.
  - Renaming an effect id turns its switch back on (documented above): is that OK?
- Smaller review notes not done (2026-11-04), for when they matter:
  - A pure `cardTextContext()` in the engine, shared by the card-text hook and the tests, with a test that `{N%}` matches the hit's upgraded %.
  - Header.tsx's builds `role="tablist"` holds the Add build button, which isn't a tab.
  - The crit cap is applied before and after the per-card crit buffs (calc.ts); it gives the same result while no crit buff is negative.
  - Saved settings and build ids aren't type-checked on load (a setting saved as text, two builds with one id).
  - The stats-screen Attack field has no help on which number to type when the screen shows a base and a bonus (check a screenshot first).
  - Autosave writes the whole save on every change (0.9 ms, fine for now); `presetStates` runs twice per team member.
  - No tests for the Python importer.
  - The data reviewers didn't reach Haru, Maribell, Mei Lin, Mika, Narja, Selena, Tenebria, Tiphera, Tressa, Yuki and half of Rossweisse.
- Decided for later (owner, 2026-10-31):
  - DoT damage: when a character uses it. Only Tressa's Agony and Cursed Gouge have `kind: 'DoT'` so far (a Fixed DoT, measured by the owner 2026-11-01; `countsHits` makes each stack a hit). Other characters' Agony (Lucas) has no tick yet. Ask the owner for the mechanics before reviewing another DoT character.
  - An official, reusable way to model extra and additional damage sources, to think through carefully first. Today there are `triggers`, `followUp`, `extraCards` with `notACard` and per-play counters; the question is whether one
    "damage parts on a card" model should replace them. Not to be started without the owner. Damage waiting for it, shown as text only: Mei Lin E6 (100% Fixed), Orlea E6 (★ x 50% Fixed), Tenebria E2 (200% x Cost), Nine E6 (25% of a Hew card's damage as Fixed), Rita E6 (80% Fixed per Chronal Ascension used), Fei E2 (30% of an Inferno Rhapsody's damage as Fixed),
    Rossweisse's Radiant Sword Flow / I discard damage, Lucas's "70% to another enemy". Each character's `notes` and docs/characters/<slug>.md list what else isn't counted.
  - Match "for every X above Y" thresholds to the game's math (`every` in presetBuffValue, floats on % stats: 69% gives +8%, not +9%): needs the in-game test threshold-every-rounding.
  - Fights with several targets (`Fight.enemies` is a list for this).
- Imported damage: the importer takes a card's first hit (or the hit of a status only that card applies) and no second hit; status hits shared with
  other cards (Counterattack, Agony, Fracture, Mark, Decibel...) or dealt by another combatant stay at 0 until the additions file models them. Check for this in each review.
- Card text (owner, 2026-12-01, no game access for now): where the hand-written text differed from the imported one only in wording (74 texts on cards,
  Potentials and Ego levels), the imported text is used. Kept by hand until checked in-game: 38 texts that show a number the import would show
  differently (a hit raised by its own buffs, `{120%@id}`; a Potential-node number; a Fixed or unraised %, such as Orlea's Heal 20% and Luke's
  +50% base Shield on unique3-ep4) and 12 card names that keep same-named cards apart. Some imported texts have the game's own typos
  (Rita's unique4 "descreased"); they show as the game writes them.
- Character review: only from the owner's in-game screenshots, saved to `card-screenshots/<slug>/` (git-ignored); compare them with
  the cards and confirm corrections with the owner (`card-review` skill). A character is done once `src/data/characters/<slug>.ts` exists.
  Next: Kayron (screenshots filed in card-screenshots/kayron/, not reviewed yet). Fei and Luke were reviewed from the Combatant Archive preview (2026-11-09; the owner doesn't have them).
- Idea for later (owner, 2026-10-27): animated card art. cznmetadecks has the game's animated unique cards as video
  (`https://cdn.czndecksmeta.com/card/cards_animated/<artId>.mp4`, 900x770, ~1 MB each, ~200 MB in all): skipped for size.
- `creates` links: add each character's during their review (until then their created cards can't be added).
- Equipment text (2026-12-02): the pieces now carry the game's own wording. Where it reads differently from the text the Effects were
  read from, and changes what we count: Rune Lance is "5 or more Action Points ... (1 time per battle)" (was "more than 5 AP"; in-game
  test equipment-batch-1-readings), Nerve Hacking Module's +20% says "(2 times per battle)" and no "for 1 turn" (its label no longer says
  "for 1 turn"; how long it lasts is open). Not counted either way: Dice of Discord's Fixed Damage is 60% (was 40%), Incomplete Carapace
  needs 3 or more cards in hand (was 5), Unconfirmed Recovery Ampule also gives 80% Fixed Shield.
- Cards tab "Other": neutral and seasonal cards later.
- Partners (2026-12-02): 52 imported. Lines with no condition (plain stats, a group of cards, Ravaged / Vulnerable targets) are counted
  by themselves: Asteria, Priscilla, Wilhelmina and Zeta in full, Marianne with her hand reading. The other lines (86, with conditions,
  stacks or triggers) wait for reading into `src/data/partners/<slug>.ts`; the owner hasn't decided how (proposed: Claude drafts them
  all, the owner checks one table and answers the open questions).
  Open: which passive part is class-limited (in-game test `partner-class-parts`). Unreleased partners are left out (owner).
