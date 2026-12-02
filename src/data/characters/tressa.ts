// Tressa: our additions to the card import (src/data/kits/tressa.json). Card keys are the import's ids.
// Damage % follows the "+" rule: 'by 20%' (no "+") = multiplicative, '+20%' = additive (owner, 2026-10-25).
// Agony (measured in game, owner 2026-11-01): each stack is its own hit, each can crit, and Enemy DEF and the DoT stat raise it; Vulnerable doesn't.
// One hit = 50% x Final ATK x 0.35 x (1 + Void) x (1 + DoT) x Enemy DEF (docs/characters/tressa.md).
// Ticks are plays with the count typed in, and the owner adds and halves the count by hand (it rounds down), so nothing tracks stacks across plays.
import type { CharacterAdditions } from '../../engine/types'
import { cardBuff, EGO_POTENTIALS_PLUS_3, effectHits } from '../helpers'

const AGONY = 'Agony on target'
const AGONY_3 = 'Target has 3+ Agony'
const MAX_AGONY = 20
const DAGGER = 'created1'
const ADVANCED = 'created2'
const TICK = 'agony'

/** "If the target is in an Agony state": on from 1 Agony. */
const inAgony = (value: string, appliesTo: string) => cardBuff('agony', 'Damage Amount if the target is in an Agony state', value, appliesTo, { counter: AGONY, maxStacks: 1, onTarget: true })
/** "for each Agony on the target". */
const perAgony = (value: string, appliesTo: string) => cardBuff('per-agony', 'Damage Amount for each Agony on the target', value, appliesTo, { counter: AGONY, maxStacks: MAX_AGONY, onTarget: true })

const AGONY_TEXT = 'At the end of the turn, {F50%} Fixed DoT × Agony count\nOn effect activation, decrease Agony stacks by half (max 20 stacks)'

export default {
  verified: { date: '2026-11-01', gameVersion: '841' },
  notes: 'Card upgrades are set on the Setup tab. Agony: add an Agony play at each end of turn and set its Agony on target (one hit per stack); Cursed Gouge is a tick too. '
    + 'Add and halve the count yourself, rounding down. Per play (Cards tab): Agony on target (the Vital Attack bonuses, Advanced Shadow Dagger, E2), Target has 3+ Agony '
    + '(Vital Attack IV). Shadow Reload I: set Hits to 1 + the Shadow Daggers it exhausts. Not counted: Agony a card applies (add it to the count yourself), Heals, '
    + 'cost changes (E1), E6\'s created Shadow Dagger',
  // 'Target has 3+ Agony' is read only by Vital Attack IV's added hit
  playStacks: { [AGONY_3]: 0 },
  // Potential nodes in the game's wording (owner's screenshots, 2026-11-01)
  potentials: {
    '3-1': { text: 'The Dagger Throw card gains the effect 2 Agony.' },
    '5-1': { text: "+5% Damage Amount to Tressa's Dagger Throw\nIf Tressa's Damage over Time is 15% or higher, add an additional +5% to the modifier" },
    '7': { text: "+4% Void Attribute Damage Amount\nIf Tressa's Damage over Time is 30% or higher, add an additional +4% to the modifier" },
  },
  // Manifest Ego in the game's wording (owner's screenshots, 2026-11-01)
  ego: {
    1: { text: 'Decrease the cost of Cursed Gouge cards by 1.' },
    2: { text: '+20% Damage Amount to the Shadow Dagger card when activated against targets in a Agony state.' },
    3: { text: EGO_POTENTIALS_PLUS_3 },
    4: { text: 'The Wave of Darkness card increases Agony by 2.' },
    5: { text: EGO_POTENTIALS_PLUS_3 },
    6: { text: 'When defeating an enemy with Agony, create Shadow Dagger card × 1.' },
  },
  effects: [
    // 5-1 (in game): "+5% Damage Amount to Tressa's Dagger Throw. If Tressa's Damage over Time is 15% or higher, add an additional +5% to the
    // modifier": raises the card %, like Selena's 5-1 (locked for the owner: Dagger Throw 122% = 100% x 1.22)
    { kind: 'Buff', id: 'p5-1-throw', node: '5-1', name: 'Basic Card Proficiency', category: 'Potential', type: 'Card +', value: '+5%',
      appliesTo: 'Dagger Throw', hitScope: 'All hits', condition: 'Always', thresholdStat: 'Damage over Time',
      thresholdBonus: { above: 0.15, value: '+5%', orEqual: true } },
    // 7 (in game): "+4% Void Attribute Damage Amount. If Tressa's Damage over Time is 30% or higher, add an additional +4%": on the stats screen
    // (Void Damage), as every character's attribute node 7 is, so nothing is added on top (owner, 2026-11-08; locked for the owner)
    // E2 Awakening Memory (in game): "+20% Damage Amount to the Shadow Dagger card when activated against targets in a Agony state".
    // The card's name only: Advanced Shadow Dagger is an in-game test (tressa-readings)
    { kind: 'Buff', id: 'e2-dagger', name: 'E2 Awakening Memory', category: 'Ego Manifestation', value: '+20%', appliesTo: 'Shadow Dagger',
      hitScope: 'All hits', condition: 'Always', counter: AGONY, maxStacks: 1, onTarget: true, egoLevel: 2 },
  ],
  // Card text: the in-game wording (owner's screenshots, 2026-11-01), with tokens for the build's numbers (engine/cardText.ts)
  cards: {
    // Ego skill: E4 "increases Agony by 2" (in game 4 × 2 at E6)
    'ego-skill': { creates: [DAGGER, TICK] },

    // Unsheathe Dagger, I–V
    'start4': { creates: [DAGGER] },
    'start4-ep1': { creates: [DAGGER] },
    'start4-ep2': { creates: [DAGGER] },
    'start4-ep3': { creates: [DAGGER] },
    'start4-ep4': { creates: [DAGGER] },
    'start4-ep5': { creates: [DAGGER] },

    // Curse, I–V

    // Shadow Reload, I–V (II: in game 168% = 150% x 1.12)
    'unique2': { creates: [ADVANCED] },
    'unique2-ep1': {
      
      notes: 'Set Hits to 1 + the Shadow Daggers it exhausts',
    },
    'unique2-ep2': { creates: [ADVANCED] },
    'unique2-ep3': { creates: [DAGGER, ADVANCED] },
    'unique2-ep4': { creates: [ADVANCED] },
    'unique2-ep5': { creates: [DAGGER] },

    // Vital Attack, I–V
    'unique3': { effects: [inAgony('+50%', 'Vital Attack')] },
    'unique3-ep2': { effects: [inAgony('+70%', 'Vital Attack II')] },
    'unique3-ep4': {
      
      counterHits: { counter: AGONY_3, hits: 1 },
    },
    'unique3-ep5': { effects: [perAgony('+10%', 'Vital Attack V')] },

    // Cursed Gouge: one Agony tick (measured: 53 x 8, the same as the end of turn). The upgrade doesn't raise Agony's 50%, shown orange and whole at Unique 6
    'unique4': {
      scaling: 'Fixed', kind: 'DoT', pct: 0.5, hits: 1, upgrade: null, perCount: AGONY, maxCount: MAX_AGONY, countsHits: true,  notes: 'Set the Agony on target: the count before it halves',
    },

    'created2': {
      
      effects: [perAgony('+10%', 'Advanced Shadow Dagger')],
      notes: 'Set the Agony on target with its own 4 added (1 before it = 5; Unconfirmed, in-game test tressa-readings)',
    },
  },
  extraCards: [
    // The Agony keyword (in game): comes with the Ego skill, so it's always in the deck
    effectHits({ element: 'Void', scaling: 'Fixed', kind: 'DoT', tags: 'Agony' })(TICK, 'Agony', 0.5, AGONY_TEXT, {
      perCount: AGONY, maxCount: MAX_AGONY, countsHits: true, image: 'cards/tressa/unique_1009_02.webp', notes: 'One play per tick: set the Agony on target, the count before it halves',
    }),
  ],
} satisfies CharacterAdditions
