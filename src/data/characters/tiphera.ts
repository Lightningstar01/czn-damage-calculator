// Tiphera: our additions to the card import (src/data/kits/tiphera.json). Card keys are the import's ids.
// Damage % follows the "+" rule: 'by 20%' (no "+") = multiplicative, '+20%' = additive (owner, 2026-10-25).
// Archetype: △ and Event Horizon raise the first hit of the next Attack card of any ally (owner, 2026-10-28).
// Harmonization "Double all effects" doubles the card % (134% -> 268%), like Creation and Destruction III's Retain +100% (owner, 2026-10-28).
import type { CharacterAdditions } from '../../engine/types'
import { cardBuff, EGO_POTENTIALS_PLUS_3 } from '../helpers'

// The cards that create Archetype cards bring all three into the deck
const archetypes = ['created1', 'created2', 'created3']

/** Card % raised per play: Harmonization (on/off), Retain stacks. */
const cardPct = (id: string, name: string, card: string, counter: string, maxStacks: number) =>
  cardBuff(id, name, '+100%', card, { type: 'Card %', maxStacks, counter })
const harmonization = (card: string) => cardPct('harmonization', 'Harmonization: Double all effects', card, 'Harmonization', 1)

// Archetype heal / shield: 50% + Potential 5-1's +5% (+5% more at Defense 250 or higher); 67% in-game = 60% x 1.12 Signature upgrade
const archetypeText = (effect: string) => `[Exhaust]\n${effect}`
const archetypePct = '{P5-1:{60%}|{50%}}'

export default {
  verified: { date: '2026-10-30', gameVersion: '841' },
  notes: 'Stat potentials are in the stats screen; card upgrades are set on the Setup tab. Per play (Cards tab): Archetype △ '
    + 'stacks (30% each, max 10) and Event Horizon on the first hit of the next Attack card, any ally\'s; Harmonization on '
    + 'Creation and Destruction / I; Retain stacks on III; the Cost of V; Power of Archetype stacks (E4). '
    + 'Not counted: Event Horizon\'s Form Upgrade and Form Convergence doubling a random effect',
  // Potential nodes in the game's wording (owner's screenshots, 2026-10-30)
  potentials: {
    '3-1': { text: 'Decrease Heal Amount of the Barrier Deployment card to 70%, and add a 70% Shield effect.' },
    '5-1': { name: 'Signature Card Proficiency', text: "+5% Heal and Shield Gain Amounts to Archetype cards, and if Tiphera's Defense is 250 or higher, add an additional +5% to the modifier" },
    '7': { text: "If Tiphera's Defense is 300 or higher, at the start of battle, +10% to Critical Damage of allies" },
  },
  // Manifest Ego in the game's wording (owner's screenshots, 2026-10-31)
  ego: {
    1: { text: 'Change the max stack count of Form Upgrade for the Event Horizon card from 3 to 4.' },
    2: { text: "When an Archetype card is activated, gain that card's shape effect.\nWhen shape effects stack to 3, create 1 card consisting of the stacked shape effects.\n○: Heal 150%\n△: Increase Damage Amount of the first Hit of the next Attack Card by 30% (max 300%)\n□: Draw 1 Archetype card\nThis effect can only be activated once per turn, and the shape effect is removed at the end of the turn once it is activated." },
    3: { text: 'Increase the additional creation count of Archetype Resonance to 3 times, and increase the Cost decrease effect of the next Ego Skill used to 3.' },
    4: { text: "When Tiphera's Archetype card is activated, gain the Power of Archetype effect.\nPower of Archetype: Increase Damage Amount of Attack Cards of allies by 5%, increase Order Attribute Damage Amount of allies by 5%, and increase Defense-Based Damage Amount of allies by 5%\nAt the end of the turn, remove Power of Archetype (max 2 stacks)" },
    5: { text: EGO_POTENTIALS_PLUS_3 },
    6: { text: "Tiphera's Signature Cards receive Damage Amount Increase effects gained from Archetype: △ cards, but are changed to not be consumed.\nAt the start of battle, change Archetype: △'s Damage Amount effect to increase from 30% to 35%, and max stacks from 300% to 350%." },
  },
  effects: [
    // 7 (in game): "If Tiphera's Defense is 300 or higher, at the start of battle, +10% to Critical Damage of allies"
    { kind: 'Stat', id: 'p7-crit', node: '7', name: 'Unique Stat Upgrade', category: 'Potential', target: 'allies', stat: 'Crit DMG', value: '10%',
      hint: 'DEF 300+' },
    // E4 Power of Archetype: "When Tiphera's Archetype card is used ... At the end of the turn, remove (max 2 stacks)"
    { kind: 'Buff', id: 'e4-attack', name: 'E4 Power of Archetype: Attack Cards', category: 'Ego Manifestation', target: 'allies',
      value: '5%', appliesTo: 'Attack', hitScope: 'All hits', condition: 'Always', maxStacks: 2, counter: 'Power of Archetype', egoLevel: 4 },
    { kind: 'Buff', id: 'e4-order', name: 'E4 Power of Archetype: Order Attribute', category: 'Ego Manifestation', target: 'allies',
      value: '5%', appliesTo: 'Order', hitScope: 'All hits', condition: 'Always', maxStacks: 2, counter: 'Power of Archetype', egoLevel: 4 },
    { kind: 'Buff', id: 'e4-def', name: 'E4 Power of Archetype: Defense-Based Damage', category: 'Ego Manifestation', target: 'allies',
      value: '5%', appliesTo: 'Defense-Based', hitScope: 'All hits', condition: 'Always', maxStacks: 2, counter: 'Power of Archetype', egoLevel: 4 },
  ],
  // Card text: the in-game wording (owner's screenshots, 2026-10-28), with tokens for the build's numbers (engine/cardText.ts)
  cards: {
    // Ego skill: in-game base is 2 times
    'ego-skill': {
      creates: archetypes, 
    },
    'start2': { notes: 'Heal and Shield only, no damage' },

    // Quantum Seed, I–V
    'start4': { creates: archetypes },
    'start4-ep1': { creates: archetypes },
    'start4-ep2': { creates: archetypes },
    'start4-ep3': {
      creates: archetypes, 
    },
    'start4-ep4': {
      creates: archetypes, 
    },
    'start4-ep5': {
      creates: archetypes, 
    },

    // Form Convergence, I–V

    // Creation and Destruction, I–V
    'unique2': {
      
      notes: 'Harmonization (Cost = AP): switch it on per play', effects: [harmonization('Creation and Destruction')],
    },
    'unique2-ep1': {
      
      notes: 'Harmonization (Cost = AP): switch it on per play', effects: [harmonization('Creation and Destruction I')],
    },
    'unique2-ep3': {
      
      notes: 'Set the turns Retained on each play',
      effects: [cardPct('retain', 'Retain: Increase all effects', 'Creation and Destruction III', 'Retained (C&D III)', 4)],
    },
    'unique2-ep4': {
      creates: ['unique2'], 
    },
    // "for each Cost": 150% (168% in-game) x the play's Cost (owner, 2026-10-28)
    'unique2-ep5': {
      perCost: true, 
      notes: 'Set the Cost (1-9) on each play',
    },

    // Dual Creation, I–V
    'unique3-ep4': { creates: archetypes },

    // Event Horizon: Form Upgrade max 3 stacks, 4 from E1
    'unique4': {
      text: '[Unique / Form Upgrade (0/{E1:4|3})]\n1 AP\nDraw 1\nIncrease Damage Amount of the first Hit of next Attack Card by 40%',
      notes: 'Form Upgrade (a random effect +100% per Archetype card activated while in hand) is not counted',
      effects: [cardBuff('first-hit', 'Damage Amount of the first Hit of next Attack Card', '40%', 'Attack',
        { target: 'allies', hitScope: 'First hit only', maxStacks: 1, counter: 'Event Horizon' })],
    },

    // Archetype cards. △: 30% per card on the next Attack card's first hit, max 300% (E6: 35%, max 350%; E2's △ shape card
    // adds one more). Counted per play as stacks.
    'created1': { text: archetypeText(`Heal ${archetypePct}\n1 AP`) },
    'created2': {
      text: archetypeText(`${archetypePct} Shield\nIncrease Damage Amount of the first Hit of next Attack Card by {E6:35|30}%\n(max {E6:350|300}%)`),
      effects: [
        cardBuff('triangle', 'Damage Amount of the first Hit of next Attack Card', '30%', 'Attack',
          { target: 'allies', hitScope: 'First hit only', maxStacks: 10, counter: 'Archetype △', egoBelow: 6 }),
        cardBuff('triangle-e6', 'Damage Amount of the first Hit of next Attack Card', '35%', 'Attack',
          { target: 'allies', hitScope: 'First hit only', maxStacks: 10, counter: 'Archetype △', egoLevel: 6 }),
      ],
    },
    'created3': { text: archetypeText(`Heal ${archetypePct}\nDraw 1 Archetype card(s)`) },
  },
} satisfies CharacterAdditions
