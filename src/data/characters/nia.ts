// Nia: our additions to the card import (src/data/kits/nia.json). Card keys are the import's ids.
// Damage % follows the "+" rule: 'by 20%' (no "+") = multiplicative, '+20%' = additive (owner, 2026-10-25).
// Extra Attacks "by the Combatant who owns that card" (Mute Accent, G Chord III, Soul Riff III) count as Nia's own Extra Attacks,
// added when the card is Nia's; their in-game %s aren't raised by Unique Card Upgrade (owner, 2026-10-28).
// Decibel: on Shuffle each ally (Nia too) performs a 50% Extra Attack; the +50% x Decibel count only boosts that shuffle Extra
// Attack, then Decibel is removed (owner, 2026-10-28). E2 Rhythm Boost raises only Nia's damage (owner, 2026-10-28).
import type { CharacterAdditions } from '../../engine/types'
import { cardBuff, EGO_POTENTIALS_PLUS_3 } from '../helpers'

const ownerEA = 'Extra Attack to a random enemy by the Combatant who owns that card'

export default {
  verified: { date: '2026-10-30', gameVersion: '841' },
  notes: 'Card upgrades are set on the Setup tab. Per play (Cards tab): Rhythm Boost (E2, 0-4: 4 on Shuffle, E6 4 at battle '
    + 'start, -1 each turn), Decibel count on the Decibel (Shuffle) play (max 5). Extra Attacks by the owner of a card (Mute '
    + 'Accent, G Chord III, Soul Riff III): add a play only when that card is Nia\'s; teammates\' Extra Attacks and their shuffle '
    + 'Extra Attacks are not counted. Soul Riff IV (next Decibel effect 1 more time): add the Decibel play twice',
  // Potential nodes in the game's wording (owner's screenshots, 2026-10-30)
  potentials: {
    '3-1': { text: 'Adds the following effect to the Amp Therapy card: 2 Elasticity' },
    '5-1': { text: "+5% Heal Amount to Nia's Amp Therapy\nIf Nia's Ego Recovery is 30 or higher, add an additional +5% to that value" },
    '7': { text: "+30% Heal Amount to Elasticity\nIf Nia's Ego Recovery is 70 or higher, add an additional +20% to the modifier" },
  },
  // Manifest Ego in the game's wording (owner's screenshots, 2026-10-31)
  ego: {
    1: { text: "The Cost of Nia's Curiosity card decreases by 1." },
    2: { text: 'Each time a Shuffle is performed, gain 4 Rhythm Boost. At the start of the turn, decrease Rhythm Boost by 1.\nRhythm Boost: +5% Damage Amount (max 4 stacks)' },
    3: { text: EGO_POTENTIALS_PLUS_3 },
    4: { text: "Increase Rock & Roll's Decibel gain effect by 2" },
    5: { text: EGO_POTENTIALS_PLUS_3 },
    6: { text: 'At the start of battle, gain 4 Rhythm Boost, and whenever a shuffle occurs, Heal 40% for each Decibel' },
  },
  effects: [
    // E2 Awakening Memory (in game): "Each time a Shuffle is performed, gain 4 Rhythm Boost. At the start of the turn, decrease
    // Rhythm Boost by 1. Rhythm Boost: +5% Damage Amount (max 4 stacks)". E6 Liberated Memory: "At the start of battle, gain 4
    // Rhythm Boost, and whenever a shuffle occurs, Heal 40% for each Decibel"
    { kind: 'Buff', id: 'e2-rhythm-boost', name: 'Rhythm Boost', category: 'Ego Manifestation', value: '+5%', appliesTo: 'ALL',
      hitScope: 'All hits', condition: 'Always', counter: 'Rhythm Boost', maxStacks: 4, egoLevel: 2 },
  ],
  // Card text: the in-game wording (owner's screenshots, 2026-10-28), with tokens for the build's numbers (engine/cardText.ts)
  cards: {
    // Ego skill. E4 Inner Memory: +2 Decibel. Its Decibel brings the shuffle Extra Attack.
    'ego-skill': { creates: ['decibel'] },
    // 3-1: "When using an Amp Therapy card, +2 Elasticity"

    // G Chord, I–V
    'start4-ep3': {
      text: '2 Decibel\n{120%} Extra Attack to a random enemy by the Combatant who possesses the topmost card of Draw Pile\n'
        + 'Proc that card',
      pct: 1.2, hits: 1, kind: 'Extra Attack', upgrade: null, notes: 'Damage only when the top card is Nia\'s',
    },

    // Mute Accent, I–V
    'unique1': {
      text: `Discard 1 card(s) with the highest Cost\n{150%} ${ownerEA}`,
      pct: 1.5, hits: 1, kind: 'Extra Attack', upgrade: null, notes: 'Damage only when the discarded card is Nia\'s',
    },
    'unique1-ep1': {
      text: `Discard 1 random card(s)\n{250%} ${ownerEA}`,
      pct: 2.5, hits: 1, kind: 'Extra Attack', upgrade: null, notes: 'Damage only when the discarded card is Nia\'s',
    },
    'unique1-ep2': {
      text: `Discard 1\n{200%} ${ownerEA}`,
      pct: 2, hits: 1, kind: 'Extra Attack', upgrade: null, notes: 'Damage only when the discarded card is Nia\'s',
    },
    'unique1-ep4': {
      text: `At the start of the turn, Discard 1\n{150%} ${ownerEA}`,
      pct: 1.5, hits: 1, kind: 'Extra Attack', upgrade: null,
      notes: 'One play per turn, when the discarded card is Nia\'s',
    },
    'unique1-ep5': {
      text: 'Discard all cards with the highest Cost\n{100%} Extra Attack to a random enemy by the Combatants who own those cards',
      pct: 1, hits: 1, kind: 'Extra Attack', upgrade: null, notes: 'Set the hits to the number of Nia\'s cards discarded',
    },

    // Soul Riff, I–V. Base heal 150% in game, no heal on discard.
    'unique2': { name: 'Soul Riff' },
    'unique2-ep1': { name: 'Soul Riff I' },
    'unique2-ep2': {
      name: 'Soul Riff II', 
    },
    'unique2-ep3': {
      name: 'Soul Riff III', text: `[Retain]\nFor 1 turn, when a card in hand is Discarded, {100%} ${ownerEA}`,
      pct: 1, hits: 1, kind: 'Extra Attack', upgrade: null,
      replaceNotes: true, notes: 'One play per Nia card discarded from hand that turn',
    },
    'unique2-ep4': { name: 'Soul Riff IV' },
    'unique2-ep5': { name: 'Soul Riff V' },

    // Adagio, I–V

    // E1 Sleeping Memory: Cost 1 -> 0
  },
  extraCards: [
    // Decibel keyword (in game): "On Shuffle, 50% Extra Attack by allies to a random enemy, and on activation, remove Decibel. Heal
    // 50% x Decibel count, and +50% Damage Amount x Decibel count to Extra Attacks (max 5 stacks)". Damage from an effect, not a
    // card: no card upgrade. Comes with the Ego skill (Rock and Roll gives Decibel).
    {
      id: 'decibel', base: 'Decibel', name: 'Decibel (Shuffle)', category: 'Generated Card', cardType: 'Skill', cost: null,
      element: 'Instinct', tags: 'Decibel', scaling: 'ATK', kind: 'Extra Attack', pct: 0.5, hits: 1, weaknessApplies: false,
      upgrade: null,
      text: 'On Shuffle, {50%} Extra Attack by allies to a random enemy, and on activation, remove Decibel\n'
        + 'Heal 50% × Decibel count, and +50% Damage Amount × Decibel count to Extra Attacks (max 5 stacks)',
      notes: 'One play per Shuffle while Nia has Decibel; set the Decibel count per play',
      effects: [cardBuff('decibel', 'Damage Amount × Decibel count to Extra Attacks', '+50%', 'Decibel (Shuffle)',
        { counter: 'Decibel', maxStacks: 5 })],
    },
  ],
} satisfies CharacterAdditions
