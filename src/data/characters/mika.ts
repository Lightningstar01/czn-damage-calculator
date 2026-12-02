// Mika: our additions to the card import (src/data/kits/mika.json). Card keys are the import's ids.
// Mika is a healer: no damage buffs. Card text from the owner's screenshots (2026-10-28).
// Whirlpool V "114%(228%) Damage ... Increase Damage Amount equal to Heal Amount of this card" counts the bracket
// value, 228% (100% + its 100% Heal, raised by the upgrade); heal buffs aren't added (owner, 2026-10-28).
// Blessing of Waves IV "Inflict Damage equal to Heal Amount" isn't counted (owner, 2026-10-28).
import type { CharacterAdditions } from '../../engine/types'
import { EGO_POTENTIALS_PLUS_3 } from '../helpers'

export default {
  verified: { date: '2026-10-30', gameVersion: '841' },
  notes: 'Healer: Water Arrow and Whirlpool deal damage. Not counted: Blessing of Waves IV damage equal to its Heal Amount',
  // Card text: the in-game wording (owner's screenshots, 2026-10-28), with tokens for the build's numbers (engine/cardText.ts)
  // Potential nodes in the game's wording (owner's screenshots, 2026-10-30)
  potentials: {
    '3-1': { text: '+30% Heal Amount to Water Barrier cards.' },
    '5-1': { text: "+5% Heal Amount to Mika's Water Barrier\nIf Mika's Ego Recovery is 30 or higher, add an additional +5% to that value" },
    '7': { text: "If Mika's Ego Recovery is 40 or higher, +10% Recover Amount to Source of Water\nFor every 5 Ego Recovery exceeding 40, add an additional +2% to the modifier\n(additional +20% max)" },
  },
  // Manifest Ego in the game's wording (owner's screenshots, 2026-10-31)
  ego: {
    1: { text: 'Add Initiation to the Deluge card.' },
    2: { text: 'When Mika gains Stress during battle, Fixed Heal equal to 200%. This effect activates 1 time per turn.' },
    3: { text: EGO_POTENTIALS_PLUS_3 },
    4: { text: 'Add Retain to Source of Water created by the Surge card.' },
    5: { text: EGO_POTENTIALS_PLUS_3 },
    6: { text: 'At the start of the battle, gain 2 Wave.' },
  },
  cards: {
    // E4 Inner Memory adds Retain to the created Source of Water
    'ego-skill': { creates: ['start4'] },
    // 3-1 "+30% Healing of Water Barrier" = +30% base (172% in game = 130% x 1.32). 5-1 "+5% Heal" read as +5% base
    // (Unconfirmed; not unlocked by the owner)
    'start2': { text: 'Heal {P5-1:{P3-1:{135%}|{105%}}|{P3-1:{130%}|{100%}}}' },

    // Source of Water, I–V

    // Blessing of Waves, I–V
    'unique1-ep4': { notes: 'Damage not counted' },

    // Tactical Analysis, I–V

    // Whirlpool, I–V. "Heal X% for each target hit" isn't raised by the upgrade in game
    'unique3-ep5': {
      pct: 2, replaceNotes: true, notes: 'Counts the bracket value: 100% + this card\'s 100% Heal (heal buffs not added)',
      text: 'Heal {100%}\n{100%}({200%}) Damage to all enemies\nIncrease Damage Amount equal to Heal Amount of this card',
    },

    // E1 Sleeping Memory adds Initiation
  },
} satisfies CharacterAdditions
