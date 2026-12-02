// Owen: our additions to the card import (src/data/kits/owen.json). Card keys are the import's ids.
// Damage % follows the "+" rule: 'by 20%' (no "+") = multiplicative, '+20%' = additive (owner, 2026-10-25).
// Wind Charge II / V "Decrease Damage Amount": only the next Attack Card, the one that gets the hits; II reaches any ally's next
// Attack Card ("the next Attack Card activated"), V Owen's own ("of this unit") (owner, 2026-11-01).
// Wind Charge III "30% chance to add 1 Hit(s)": 30% of one more hit on each of Owen's Attack plays, expected value (owner, 2026-11-01).
// Break Armor I "Decrease Fortitude by 4": +20% Damage taken per Fortitude decreased, so +80% (owner, 2026-11-01).
// Potential 7's +4% Attack and Defense is on the stats screen, so it has no effect here (owner, 2026-11-01).
// Effect hits (E2, Wind Riding II, Wind Slash IV's end of turn) are normal damage, unraised by card upgrades and skipped by Attack Card
// buffs, as on Selena and Yuki: the game shows 280% and 120% at Signature x1.06, where the other cards are raised (owner's screenshots, 2026-11-01).
import type { CharacterAdditions } from '../../engine/types'
import { cardBuff, effectHits, EGO_POTENTIALS_PLUS_3 } from '../helpers'

/** A hit from an effect, not a card: unraised by card upgrades. */
const effectHit = effectHits({ element: 'Passion', tags: 'Ego effect' })

const nextAttack = 'Add 1 Hit(s) to the next Attack Card of this unit activated'
// "Wind Charge" reaches every epiphany
const windCharge = ['Wind Charge', 'Wind Charge I', 'Wind Charge II', 'Wind Charge III', 'Wind Charge IV', 'Wind Charge V'].join('/')

export default {
  verified: { date: '2026-11-01', gameVersion: '841' },
  notes: 'Stat potentials are in the stats screen; card upgrades are set on the Setup tab. Per play (Cards tab): the hit count of the Attack '
    + 'Card after Wind Charge / II / V or Wind Riding III, Wind Charge II / V on that same card (its Damage Amount decrease), Vulnerable, '
    + 'Target in a Vulnerable state and Target has Shield (Break Armor III / IV), Fortitude decreased on the plays after Break Armor I, '
    + 'Wind Charges this turn (E6). One play of Wind Slash IV per turn; one play of the E2 hit per Wind Charge moved to hand; Wind Slash III '
    + 'again on a Defeat. Wind Riding II and Wind Charge III add their hits by themselves. Not counted: Tenacity damage, Shields, moved cards',
  // Potential nodes in the game's wording (owner's screenshots, 2026-11-01)
  potentials: {
    '3-1': { text: 'The damage of the Downward Cut card is increased by +30%' },
    '5-1': { text: "+5% Damage Amount to Owen's Downward Cut\nIf Owen's Health is 600 or higher, add an additional +5% to the modifier" },
    '7': { text: "+4% to Attack and Defense\nIf Owen's Health is 700 or higher, add an additional +4% to the modifier" },
  },
  // Manifest Ego in the game's wording (owner's screenshots, 2026-11-01)
  ego: {
    1: { text: '+50% Damage and Shield Gain Amounts to the Gale Strike card.' },
    2: { text: "Whenever Owen's Wind Charge Card is moved to hand, deal 80% Damage to all enemies." },
    3: { text: EGO_POTENTIALS_PLUS_3 },
    4: { text: '+50% Damage and Shield Gain Amounts to Raging Storm.' },
    5: { text: EGO_POTENTIALS_PLUS_3 },
    6: { text: 'Each time the Wind Charge card is activated, +20% Damage Amount to Owen for 1 turn.' },
  },
  effects: [
    // 5-1 raises the card %, as 3-1's +30% does (like Rossweisse's 5-1; not unlocked by the owner: Downward Cut 106% = 100% x 1.06)
    { kind: 'Buff', id: 'p5-1-cut', node: '5-1', name: 'Basic Card Proficiency', category: 'Potential', type: 'Card +', value: '+5%',
      appliesTo: 'Downward Cut', hitScope: 'All hits', condition: 'Always', thresholdStat: 'Health', thresholdBonus: { above: 600, value: '+5%', orEqual: true } },
    // E6: "Each time" = a stack per Wind Charge activated that turn (Unconfirmed; in-game test owen-readings)
    { kind: 'Buff', id: 'e6-charge', name: 'E6 Liberated Memory', category: 'Ego Manifestation', value: '+20%',
      appliesTo: 'ALL', hitScope: 'All hits', condition: 'Always', counter: 'Wind Charges this turn', egoLevel: 6 },
  ],
  // Card text: the in-game wording (owner's screenshots, 2026-11-01), with tokens for the build's numbers (engine/cardText.ts)
  cards: {

    // Wind Charge, I–V. The added hits are set on the next Attack Card's play.
    'start4': { text: nextAttack, notes: 'Set the next Attack Card\'s hit count on its play' },
    'start4-ep1': { text: `[Retrieve]\n${nextAttack}`, notes: 'Set the next Attack Card\'s hit count on its play' },
    'start4-ep2': {
      
      notes: 'Set the next Attack Card\'s hit count on its play, and switch on Wind Charge II there',
      effects: [cardBuff('decrease', 'Decrease Damage Amount', '-25%', 'Attack', { target: 'allies', counter: 'Wind Charge II', maxStacks: 1 })],
    },
    'start4-ep3': {
      
      triggers: [{ card: 'start4-ep3', on: 'Attack', own: true, repeat: true, chance: 0.3 }],
    },
    'start4-ep5': {
      
      notes: 'Set the next Attack Card\'s hit count on its play, and switch on Wind Charge V there',
      effects: [cardBuff('decrease', 'Decrease Damage Amount', '-50%', 'Attack', { counter: 'Wind Charge V', maxStacks: 1 })],
    },

    // Wind Slash, I–V
    'unique1-ep3': { notes: 'On a Defeat, add it again as a play' },
    'unique1-ep4': {
      upgrade: null, notACard: true, 
      notes: 'One play per turn',
    },

    // Break Armor, I–V
    'unique2-ep1': {
      
      notes: 'Switch on Fortitude decreased on the plays after it',
      effects: [cardBuff('fortitude', 'Decrease Fortitude by 4', '+80%', 'ALL', { target: 'enemy', counter: 'Fortitude decreased', maxStacks: 1 })],
    },
    'unique2-ep3': {
      
      effects: [cardBuff('vulnerable', 'When the target is in a Vulnerable state, increase Damage Amount', '30%', 'Break Armor III',
        { counter: 'Target in a Vulnerable state', maxStacks: 1 })],
    },
    'unique2-ep4': {
      
      effects: [cardBuff('shield', 'If the target has Shield, increase Damage Amount', '30%', 'Break Armor IV',
        { counter: 'Target has Shield', maxStacks: 1 })],
    },

    // Wind Riding, I–V
    // The import's 120% is the hit each Wind Charge sets off; the card itself deals none
    'unique3-ep2': {
      pct: 0, hits: 0, 
      triggers: [{ card: 'wind-riding-hit', on: windCharge }],
    },
    'unique3-ep3': { text: `{150%} Shield\n${nextAttack}`, notes: 'Set the next Attack Card\'s hit count on its play' },

  },
  extraCards: [
    effectHit('wind-riding-hit', 'Wind Riding II (Wind Charge activated)', 1.2, 'When Wind Charge is activated, 120% Damage to all enemies',
      { tags: '', image: 'cards/owen/unique_1050_02.webp' }),
    // E2: a play of its own, since moving a card to hand isn't a play (Wind Riding, draws...)
    effectHit('e2-hit', 'E2 Awakening Memory', 0.8, "E2: Whenever Owen's Wind Charge Card is moved to hand, 80% Damage to all enemies",
      { egoLevel: 2, image: 'cards/owen/unique_1050_04.webp', notes: 'One play per Wind Charge moved to hand' }),
  ],
} satisfies CharacterAdditions
