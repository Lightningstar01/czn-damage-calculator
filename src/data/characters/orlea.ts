// Orlea: our additions to the card import (src/data/kits/orlea.json). Card keys are the import's ids.
// Damage % follows the "+" rule: 'by 20%' (no "+") = multiplicative, '+20%' = additive (owner, 2026-10-25).
// Softie's buffs (this turn, and Retain: next Attack card) raise any ally's damage (owner, 2026-10-28).
// Swiftie's Retain "+40% Damage Amount" adds up every turn it is retained (owner, 2026-10-28).
// Annoying "40% Fixed Damage for each card in hand": a Cards in hand setting per play (owner, 2026-10-28).
// Potential 7 "Critical Chance to allies" reaches all allies (owner, 2026-10-28).
import type { BuffEffect, CharacterAdditions } from '../../engine/types'
import { cardBuff, EGO_POTENTIALS_PLUS_3 } from '../helpers'

// Creation cards evolve (★ -> ★★ -> ★★★), so every card that creates one brings all nine into the deck
const creations = ['created1', 'created4', 'created7', 'created2', 'created5', 'created8', 'created3', 'created10', 'created9']
const swifties = 'Swiftie ★/Swiftie ★★/Swiftie ★★★'

/** Softie: "Increase Damage Amount by X% for 1 turn"; "Retain: ... of the next Attack Card activated by X% (max 350%)". */
const softie = (stars: string, value: number): { text: string, effects: BuffEffect[] } => ({
  text: `[Exhaust / Retain / Creation]\nIncrease Damage Amount by ${value}% for 1 turn\n`
    + `Retain: Increase Damage Amount of the next Attack Card activated by ${value}% (max 350%)`,
  effects: [
    cardBuff('turn', 'Increase Damage Amount for 1 turn', `${value}%`, 'ALL', { target: 'allies', counter: `Softie ${stars} used` }),
    cardBuff('retain', 'Retain: Damage Amount of the next Attack Card', `${value}%`, 'Attack',
      { target: 'allies', counter: `Softie ${stars} retains`, maxStacks: Math.floor(350 / value) }),
  ],
})

/** Swiftie: "{X%} Damage", "Retain: +Y% Damage Amount" per turn retained. */
const swiftie = (stars: string, pct: string, retain: number) => ({
  text: `[Exhaust / Retain / Creation]\n{${pct}} Damage\nRetain: +${retain}% Damage Amount`,
  effects: [cardBuff('retain', 'Retain: Damage Amount', `+${retain}%`, `Swiftie ${stars}`, { counter: 'Swiftie retains' })],
})

const sturdie = (shield: string, heal: string) => ({ text: `[Exhaust / Retain / Creation]\n{${shield}} Shield\nRetain: Heal {${heal}}` })

export default {
  verified: { date: '2026-10-30', gameVersion: '841' },
  notes: 'Stat potentials are in the stats screen; card upgrades are set on the Setup tab. Per play (Cards tab): Softie used this '
    + 'turn / turns retained (any ally\'s damage), Swiftie turns retained, Sacred Censer IV on the next Swiftie, Annoying\'s Cards '
    + 'in hand (I and base) or Creations (II, V), E4 Creation in hand. Not counted: E6 Fixed damage when a Creation is used',
  // Potential nodes in the game's wording (owner's screenshots, 2026-10-30)
  potentials: {
    '3-1': { text: "Add 50% chance to Healing of Light card to create 1 Creation★ card in hand." },
    '5-1': { text: "+10% Heal Amount to Orlea's Healing of Light" },
    '7': { text: "If Orlea's Attack is 700 or higher, or her Defense is 300 or higher, then at the start of battle, +6% Critical Chance to allies" },
  },
  // Manifest Ego in the game's wording (owner's screenshots, 2026-10-31)
  ego: {
    1: { text: 'Adds Retain to the Will of Light card.' },
    2: { text: 'When a Creation card evolves into a Creation★★★ card, retain is triggered.' },
    3: { text: 'Evolved Creation effect is added to Salvation.' },
    4: { text: 'If there is a Creation Card in hand, increase Damage Amount of allies by 10%.' },
    5: { text: EGO_POTENTIALS_PLUS_3 },
    6: { text: 'When Orlea activates a Creation card, deal ★ x 50% Fixed Damage to all enemies.' },
  },
  effects: [
    // 7 (in game): "If Orlea's Attack is 700 or higher, or her Defense is 300 or higher, then at the start of battle, +6% Critical Chance to allies"
    { kind: 'Stat', id: 'p7-crit', node: '7', name: 'Unique Stat Upgrade', category: 'Potential', target: 'allies', stat: 'Crit Rate', value: '6%',
      hint: 'ATK 700+ or DEF 300+' },
    // E4 Inner Memory: "If holding Creation Card in hand, increase Damage Amount of allies by 10%"
    { kind: 'Buff', id: 'e4-damage', name: 'E4 Inner Memory', category: 'Ego Manifestation', target: 'allies', value: '10%',
      appliesTo: 'ALL', hitScope: 'All hits', condition: 'Always', egoLevel: 4, hint: 'Creation in hand' },
  ],
  // Card text: the in-game wording (owner's screenshots, 2026-10-28), with tokens for the build's numbers (engine/cardText.ts)
  cards: {
    'ego-skill': { creates: creations, text: 'Create 1 of each Creation★★' },
    'start1': { text: '{100%} Damage' },
    // In-game name Healing of Light; Potential 3-1's 50% chance is on this card.
    // 5-1 "Healing of Light's Healing +10%" read as +10% base (Unconfirmed; off in the owner's screenshots)
    'start2': {
      name: 'Healing of Light', creates: creations,
      text: 'Heal {P5-1:{110%}|{100%}}\n{P3-1:Has a 50% chance to create 1 Creation★}', notes: 'Heal only, no damage',
    },

    // Sacred Censer, I–V
    'start4': { creates: creations },
    'start4-ep1': { creates: creations },
    'start4-ep2': { creates: creations },
    'start4-ep3': { creates: creations },
    'start4-ep4': {
      creates: creations, 
      effects: [cardBuff('next-swiftie', 'Damage Amount of the next Swiftie', '40%', swifties, { counter: 'Sacred Censer IV', maxStacks: 1 })],
    },
    'start4-ep5': { creates: creations },

    // Growth Acceleration, I–V

    // Annoying, I–V. Fixed % isn't raised by the upgrade (40% in-game); the base card's Heal 20% isn't either.
    'unique2': {
      perCount: 'Cards in hand', text: 'For each card in hand, {F40%} Fixed Damage and Heal 20%', notes: 'Set the Cards in hand on each play',
    },
    'unique2-ep1': {
      perCount: 'Cards in hand', 
      notes: 'Set the Cards in hand on each play',
    },
    'unique2-ep2': {
       notes: 'Set the Creations in hand on each play',
      effects: [cardBuff('creations', 'For each Creation in hand, Damage Amount', '+100%', 'Annoying II', { counter: 'Creations in hand' })],
    },
    'unique2-ep4': { creates: creations },
    'unique2-ep5': {
      
      notes: 'Set the Creations created on each play',
      effects: [cardBuff('created', 'For each Creation created, Damage Amount', '+120%', 'Annoying V', { counter: 'Creations created (Annoying V)' })],
    },

    // Growing Creature, I–V
    'unique3': { creates: creations },
    'unique3-ep1': { creates: creations },
    'unique3-ep2': { creates: creations },
    'unique3-ep3': { creates: creations },
    'unique3-ep4': { creates: creations },
    'unique3-ep5': { creates: creations, text: '[Retain]\nCreate 1 Creation★\nRetain: Change this card to Sturdie★★★, then 3 Weaken to all enemies' },

    // E1 Sleeping Memory adds Retain

    // Creations: Softie, Swiftie, Sturdie (★ / ★★ / ★★★). Buff %s aren't raised by the upgrade (in-game 10% / 40%)
    'created1': softie('★', 10),
    'created4': swiftie('★', '100%', 40),
    'created7': sturdie('100%', '60%'),
    'created2': softie('★★', 20),
    'created5': swiftie('★★', '200%', 80),
    'created8': sturdie('200%', '120%'),
    'created3': softie('★★★', 35),
    'created10': swiftie('★★★', '350%', 150),
    'created9': sturdie('350%', '200%'),
  },
} satisfies CharacterAdditions
