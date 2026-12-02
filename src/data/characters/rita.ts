// Rita: our additions to the card import (src/data/kits/rita.json). Card keys are the import's ids.
// Damage % follows the "+" rule: 'by 20%' (no "+") = multiplicative, '+20%' = additive (owner, 2026-10-25).
// Potential 7's +10% Attack is already in the stats-screen Attack, so it adds nothing here (owner, 2026-11-08).
// Fate Distortion (E2): 30%, plus 10% for each Cost of the Attack Card it raises, read from that card (owner, 2026-11-08).
// Hour of Glory at E3: still per Cost of cards activated, 20% each, max 300% (owner, 2026-11-08).
// Chrono Archon II: one 100% hit per Chronal Ascension (Unconfirmed; in-game test rita-archon-hits).
import type { CharacterAdditions } from '../../engine/types'
import { cardBuff, EGO_POTENTIALS_PLUS_3 } from '../helpers'

const FATE_IMPRINT = 'created1'

/** Time Axis Collapse / I: "Increase Damage Amount by 20% for each Cost of cards in hand (max 200%)". */
const costInHand = (card: string) =>
  [cardBuff('cost-in-hand', 'Damage Amount for each Cost of cards in hand', '20%', card, { counter: 'Cost of cards in hand', maxStacks: 10 })]

export default {
  verified: { date: '2026-11-08', gameVersion: '841' },
  notes: 'Card upgrades are set on the Setup tab. Per play (Cards tab): the Cost of cards in hand on Time Axis Collapse / I, the 1-Cost or '
    + 'lower cards in hand on II; Time Axis Collapse III on the next 3 Attack Cards; Hour of Glory (Cost of cards activated this battle) '
    + 'and Fate Distortion (E2) on the next Attack Card; the Cost of each Fate Imprint; Trace of Memory stacks (E4); Vulnerable where a '
    + 'card inflicts it. Chrono Archon II: one play per end of turn, with the Chronal Ascension count; Future Decreed V: one play per '
    + 'card whose Cost was increased, used. Not counted: E6\'s 80% Fixed Damage for each Chronal Ascension used',
  // Potential nodes in the game's wording (owner's screenshots, 2026-11-08)
  potentials: {
    '3-1': { text: '+50% Damage Amount to the Time Acceleration card.' },
    '5-1': { text: "+5% Damage Amount to Rita's Time Acceleration\nIf Rita's Attack is 500 or higher, add an additional +5% to the modifier" },
    '7': { text: "If Rita's Attack is 800 or higher, +10% Attack to herself." },
  },
  // Manifest Ego in the game's wording (owner's screenshots, 2026-11-08)
  ego: {
    1: { text: 'The following effect regarding Chronicle is added to the Time Paradox card: If 6 was decreased, gain 8 Chronal Ascension instead' },
    2: { text: 'When Chronal Ascension is gained, create 1 Fate Distortion.\nFate Distortion: Increase Damage Amount of the next Attack Card of this unit activated by 30%\nIncrease Damage Amount by an additional 10% for each Cost of that card' },
    3: { text: "Changes Hour of Glory's values to the following: increase Damage Amount of the next Attack Card of this unit activated by 20% (max 300%)" },
    4: { text: "When a 2-Cost or higher card is activated, gain 1 Trace of Memory.\nTrace of Memory: Increase Rita's Damage Amount by 5% for 1 turn (max 6 stacks)" },
    5: { text: EGO_POTENTIALS_PLUS_3 },
    6: { text: 'Changes so that Chronicle can be gained even when in possession of Chronal Ascension.\nWhen Chronal Ascension is gained, gain 6 additional Chronal Ascension (1 time per battle).\nWhen Chronal Ascension is removed, inflict 80% Fixed Damage for each Chronal Ascension used over 1 turn.' },
  },
  effects: [
    { kind: 'Buff', id: 'p5-1-time-acceleration', node: '5-1', name: 'Basic Card Proficiency', category: 'Potential', type: 'Card +', value: '+5%',
      appliesTo: 'Time Acceleration', hitScope: 'All hits', condition: 'Always', thresholdBonus: { above: 500, value: '+5%', orEqual: true } },
    // E4 Trace of Memory: "Increase Rita's Damage Amount by 5% for 1 turn (max 6 stacks)"
    { kind: 'Buff', id: 'e4-trace-of-memory', name: 'E4 Trace of Memory', category: 'Ego Manifestation', value: '5%', appliesTo: 'ALL',
      hitScope: 'All hits', condition: 'Always', maxStacks: 6, counter: 'Trace of Memory', egoLevel: 4 },
  ],
  // Card text: the in-game wording (owner's screenshots, 2026-11-08), with tokens for the build's numbers (engine/cardText.ts)
  cards: {
    // Ego skill: 10% per Cost activated this battle, max 200% (E3: 20%, max 300%), on the next Attack Card
    'ego-skill': {
      
      effects: [
        cardBuff('next-attack', 'Damage Amount of the next Attack Card for each Cost of cards activated this battle', '10%', 'Attack',
          { counter: 'Hour of Glory (Cost activated this battle)', maxStacks: 20, egoBelow: 3 }),
        cardBuff('next-attack-e3', 'Damage Amount of the next Attack Card for each Cost of cards activated this battle', '20%', 'Attack',
          { counter: 'Hour of Glory (Cost activated this battle)', maxStacks: 15, egoLevel: 3 }),
      ],
    },

    // Chrono Archon, I–V
    'start4': { text: '[Unique / Initiation]\nWhen a card is activated, 1 Chronicle for each Cost of that card' },
    'start4-ep1': { text: '[Unique / Initiation]\nWhen a card is activated, 1 Chronicle for each Cost of that card\nWhen Chronal Ascension is removed, 3 Chronicle' },
    // 100% in game at Unique 8: not raised
    'start4-ep2': {
      text: '[Unique / Initiation]\nWhen a card is activated, 1 Chronicle for each Cost of that card\nAt the end of the turn, {100%} Damage to a random enemy for each Chronal Ascension',
      upgrade: null, perCount: 'Chronal Ascension', countsHits: true,
      notes: 'The upgrade itself deals no damage: each play stands for one end of turn; set the Chronal Ascension on it (one hit each)',
    },
    'start4-ep3': { text: '[Unique / Initiation]\nWhen a card is Exhausted, 1 Chronicle' },
    'start4-ep4': { text: '[Unique / Initiation]\nWhen a card is activated, 1 Chronicle for each Cost of that card\nWhen a card is Discarded, 1 Chronicle' },
    'start4-ep5': { text: '[Unique / Initiation]\nWhen a card is activated, 1 Chronicle for each Cost of that card\nWhen a Retain effect is activated, 1 Chronicle' },

    // Time Axis Collapse, I–V
    'unique1': { effects: costInHand('Time Axis Collapse') },
    'unique1-ep1': { effects: costInHand('Time Axis Collapse I') },
    'unique1-ep2': {
      
      effects: [cardBuff('low-cost-in-hand', 'Damage Amount for each 1-Cost or lower card in hand', '30%', 'Time Axis Collapse II',
        { counter: '1-Cost or lower cards in hand' })],
    },
    'unique1-ep3': {
      
      effects: [cardBuff('next-3-attacks', 'Damage Amount of the next 3 Attack Cards of this unit', '100%', 'Attack',
        { counter: 'Time Axis Collapse III', maxStacks: 1 })],
    },

    // Future Decreed, I–V
    // 300% in game at Unique 8: not raised.
    'unique2-ep5': {
      text: '[Unique]\nWhen a card whose Cost is increased is used, {300%} Damage to a random enemy', upgrade: null,
      notes: 'The upgrade itself deals no damage: each play stands for one card whose Cost was increased, used',
    },

    // Chrono Circle, I–V
    'unique3': { creates: [FATE_IMPRINT] },
    'unique3-ep1': { creates: [FATE_IMPRINT] },
    'unique3-ep2': { creates: [FATE_IMPRINT] },
    'unique3-ep4': { creates: [FATE_IMPRINT] },

    // Time Paradox: E1 adds 8 Chronal Ascension when 6 Chronicle are decreased
    'unique4': {
      text: '[Unique]\nDecrease all Chronicle\nChronal Ascension for each decreased{E1:. If decreased by 6, 8 Chronal Ascension}',
    },

    // Fate Imprint: 120% (139% in game at Unique 8) x the play's Cost
    [FATE_IMPRINT]: {
      perCost: true,
      text: '[Retain / Exhaust]\n{120%} Damage for each Cost of this card\nIncrease Cost of all Fate Imprint in hand by 1\nWhen this card leaves the hand, change Cost to 2',
      notes: 'Set the Cost on each play',
    },
    // Fate Distortion (E2): joins the deck from E2
    'card1': {
      egoLevel: 2,
      text: '[Exhaust / Ephemeral]\nIncrease Damage Amount of the next Attack Card of this unit activated by 30%\nIncrease Damage Amount by an additional 10% for each Cost of that card',
      effects: [
        cardBuff('next-attack', 'Damage Amount of the next Attack Card', '30%', 'Attack', { counter: 'Fate Distortion' }),
        cardBuff('next-attack-cost', 'Damage Amount of the next Attack Card for each Cost of that card', '10%', 'Attack',
          { counter: 'Fate Distortion', perCardCost: true }),
      ],
    },
  },
} satisfies CharacterAdditions
