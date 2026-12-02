// Anika: our additions to the card import (src/data/kits/anika.json). Card keys are the import's ids.
// Damage % follows the "+" rule: 'by 20%' (no "+") = multiplicative, '+20%' = additive (owner, 2026-10-25).
// Shockwave's number is turns, not stacks: a flat +50% Damage Amount taken on a Ravaged target, on every ally's hits, the applying hit included (owner, 2026-11-01).
// Stampede gives Anika +10% per stack and allies +5%: 2x replaces the amount for her (owner, 2026-11-01).
// Ignition Slash V's Coordinated Attack goes off on anyone's Basic Attack (owner, 2026-11-01). It's Anika's Extra Attack, like Selena's (owner, 2026-10-28).
import type { CharacterAdditions } from '../../engine/types'
import { cardBuff, effectHits, EGO_POTENTIALS_PLUS_3 } from '../helpers'

const effectHit = effectHits({ element: 'Order', kind: 'Extra Attack' })

export default {
  verified: { date: '2026-11-01', gameVersion: '841' },
  notes: 'Card upgrades are set on the Setup tab. Per play (Cards tab): Target Ravaged (Destroy, Shockwave), Shockwave on the target, Stampede (E2: 0 to 5, on anyone\'s Attack Cards), '
    + 'Lead cards in All Piles (Ignition Slash III), Warming Up II on the next base 2-Cost or higher Attack Card (2 with Efficiency), Attack Cards in hand for Warming Up IV. '
    + 'Not counted: Tenacity Damage and Shockwave\'s 2x Tenacity Damage, AP, draws, cost changes, Lead\'s 50% cost chance, Efficiency\'s conditions, other enemies (all-enemy damage counts one target)',
  // Potential nodes in the game's wording (owner's screenshots, 2026-11-01)
  potentials: {
    '3-1': { text: 'Adds Lead to the Blaster Swing card and the Position Hold card.' },
    '5-1': { text: "+5% Damage Amount to Anika's Blaster Swing\nIf Anika's Attack is 250 or higher, add an additional +10% to the modifier" },
    '7': { text: "If Anika's Attack is 500 or higher, +10% Attack" },
  },
  // Manifest Ego in the game's wording (owner's screenshots, 2026-11-01)
  ego: {
    1: { text: 'The following effect is added to Rampage Trigger: On Ravage, move from Draw Pile to hand.' },
    2: { text: 'When allies activate a Lead card, gain 1 Next Turn Stampede, and when allies activate a Finale card, gain 2 Next Turn Stampede.\nStampede: +5% Damage Amount to ally Attack Cards and apply 2x that amount for Anika. At the end of the turn, remove effect (max 5 stacks).' },
    3: { text: EGO_POTENTIALS_PLUS_3 },
    4: { text: 'For Buffalo Dive, +50% Damage Amount and increase Tenacity Damage by 1.' },
    5: { text: EGO_POTENTIALS_PLUS_3 },
    6: { text: 'On Ravage by allies, gain 2 Stampede and 1 AP (1 time per turn).' },
  },
  effects: [
    // Shockwave (in game): "For 1 turn(s), increase Tenacity Damage taken of the target by 2x, and if in a Ravage state, +50% Damage Amount taken"
    { kind: 'Buff', id: 'shockwave', name: 'Shockwave: Damage Amount taken', category: 'Character', target: 'enemy', value: '+50%', appliesTo: 'ALL', hitScope: 'All hits',
      condition: 'Ravaged only', counter: 'Shockwave', maxStacks: 1 },
    // 5-1 is locked for the owner: Card + like the other characters' 5-1 (Unconfirmed). 7's +10% Attack is on the stats screen, like Owen's 7 (User, 2026-11-01)
    { kind: 'Buff', id: 'p5-1-blaster-swing', node: '5-1', name: 'Basic Card Proficiency', category: 'Potential', type: 'Card +', value: '+5%',
      appliesTo: 'Blaster Swing', hitScope: 'All hits', condition: 'Always', thresholdBonus: { above: 250, value: '+10%', orEqual: true } },
    // E2 Awakening Memory: an ally effect also reaches its owner, so Anika's own part adds the other +5%
    { kind: 'Buff', id: 'e2-stampede', name: 'Stampede: ally Attack Cards', category: 'Ego Manifestation', target: 'allies', value: '+5%', appliesTo: 'Attack', hitScope: 'All hits',
      condition: 'Always', counter: 'Stampede', maxStacks: 5, egoLevel: 2 },
    { kind: 'Buff', id: 'e2-stampede-anika', name: 'Stampede: 2x for Anika', category: 'Ego Manifestation', value: '+5%', appliesTo: 'Attack', hitScope: 'All hits',
      condition: 'Always', counter: 'Stampede', maxStacks: 5, egoLevel: 2 },
  ],
  // Card text: the in-game wording (owner's screenshots, 2026-11-01), with tokens for the build's numbers (engine/cardText.ts)
  cards: {
    'start1': { nodeTags: { '3-1': 'Lead' } },
    'start3': { nodeTags: { '3-1': 'Lead' } },

    // Ignition Slash, I-V
    'start4-ep3': {
      
      effects: [cardBuff('lead-cards', 'Damage Amount for each Lead card in All Piles', '+80%', 'Ignition Slash III', { counter: 'Lead cards in All Piles' })],
    },
    // In game 100% at Signature level 7, where the others are raised: the hit is an effect's, not the card's
    'start4-ep5': {
      
      triggers: [{ card: 'coordinated', on: 'Basic Attack' }],
    },

    // Shock Gun, I-V
    // A Skill in game
    'unique1-ep4': { cardType: 'Skill' },

    // Reloading, I-V

    // Warming Up, I-V
    'unique3-ep2': {
      
      effects: [cardBuff('next-attack', 'Damage Amount of the next base 2-Cost or higher Attack Card', '50%', 'Attack & 2+ cost', { counter: 'Warming Up II (2 with Efficiency)', maxStacks: 2 })],
    },
    'unique3-ep4': {
      
      effects: [cardBuff('attack-cards', 'Damage Amount for each Attack Card in hand', '25%', 'Attack', { counter: 'Warming Up IV: Attack Cards in hand' })],
    },

    'unique4': {
      hits: 4, 
      effects: [cardBuff('destroy', 'Destroy: Damage Amount', '+100%', 'Rampage Trigger', { condition: 'Ravaged only' })],
    },
  },
  extraCards: [
    effectHit('coordinated', 'Coordinated Attack', 1, '100% Coordinated Attack and 1 Tenacity Damage to the target', { tags: 'Coordinated Attack' }),
  ],
} satisfies CharacterAdditions
