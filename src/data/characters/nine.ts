// Nine: our additions to the card import (src/data/kits/nine.json). Card keys are the import's ids.
// Damage % follows the "+" rule: 'by 20%' (no "+") = multiplicative, '+20%' = additive (owner, 2026-10-25).
// Honed Edge, Experienced Strike's and node 3-1's Exhaust card buffs reach only Nine's cards (owner, 2026-11-01; Unconfirmed in game).
// Honed Edge+ reaches allies' Attack Cards (owner's wording, 2026-11-01).
// E3's "+150 Damage Amount" (no % in game) raises the base: 250% -> 400%, under the multipliers (owner, 2026-11-01).
// Hew (Massacre)'s "by 10% for each target" is -10% with one target (owner, 2026-11-01).
import type { CharacterAdditions } from '../../engine/types'
import { cardBuff, EGO_POTENTIALS_PLUS_3 } from '../helpers'

const honedEdge = cardBuff('honed-edge', 'Honed Edge: Defense-Based Damage Amount of Attack Cards', '20%', 'Defense-Based & Attack',
  { maxStacks: 3, counter: 'Honed Edge' })
const exhaustCards = (value: string) => cardBuff('exhaust', 'Damage Amount of Exhaust cards', value, 'Exhaust',
  { counter: 'Experienced Strike (Exhaust cards)' })

// Each Hew brings its levels into the deck
const hewText = (keywords: string, pct: number, effect: string, incinerate: string) =>
  `[${keywords}]\n{${pct}%} Defense-Based Damage${effect}\nIncinerate: ${incinerate}`
const next = (card: string) => `Create 1 ${card}`
const again = (card: string) => `At the start of the turn, create 1 ${card} in hand`

const SHIELD = '\n{200%} Shield'
const MASSACRE = ' to all enemies\nDecrease Damage Amount by 10% for each target'
const AMBUSH = '\nOn ally Counterattack, proc this card'

export default {
  verified: { date: '2026-11-01', gameVersion: '841' },
  notes: 'Card upgrades are set on the Setup tab. Per play (Cards tab): Honed Edge, Honed Edge+ and Improvisation (E4) stacks; Experienced Strike '
    + '(Exhaust cards) and Slash (Exhaust cards, node 3-1) stacks on Exhaust cards; the combined Cost on the Ego skill; the Cost on Fatal Strike and I, II; '
    + 'Exhaust cards in hand on Experienced Strike IV; a card Exhausted this turn on II; Fatal Strike IV\'s cards Exhausted on the next Attack Card; '
    + 'allies owning Counterattack on Fatal Strike V. Each proc (Fighting Spirit, Hew (Ambush), Counterblade V) is another play of that card. '
    + 'Not counted: E6 Fixed damage when a Hew card is activated, Counterattacks, Shields',
  // Potential nodes in the game's wording (owner's screenshots, 2026-11-01)
  potentials: {
    '3-1': { text: '+30% Damage Amount to Slash cards, and adds the following effect: increase Damage Amount of Exhaust cards by 15% for 1 turn (max 2 stacks)' },
    '5-1': { text: "+5% Damage Amount to Nine's Slash, and if Nine's Defense is 250 or higher, add an additional +5% to the modifier" },
    '7': { text: "If Nine's Defense is 300 or higher, +5% Order Attribute Damage Amount, and for every 10 Defense exceeding 300, add an additional +2% to the modifier (additional +10% max)" },
  },
  // Manifest Ego in the game's wording (owner's screenshots, 2026-11-01)
  ego: {
    1: { text: 'Targets may be selected for attack with the Fighting Spirit card.' },
    2: { text: 'At the start of battle, create 1 Exploit Opening card.\nExploit Opening: 1 Vulnerable, 1 Tenacity Damage' },
    3: { text: '+150 Damage Amount to Reflection: Zero, and +50% Damage Amount to the modifier for the combined Cost of the 2 highest-Cost cards effect.' },
    4: { text: "When Nine's cards are Exhausted, gain 1 Improvisation for each Cost of that card.\nImprovisation: +50% Defense-Based Damage Amount to Nine's Attack Cards (max 3 stacks)" },
    5: { text: EGO_POTENTIALS_PLUS_3 },
    6: { text: 'When Hew cards are activated, inflict Fixed Damage equal to 25% of the Damage dealt to the target (this Damage cannot inflict a Critical Hit).' },
  },
  effects: [
    { kind: 'Buff', id: 'p3-1-exhaust', node: '3-1', name: 'Slash: Damage Amount of Exhaust cards', category: 'Potential', value: '15%',
      appliesTo: 'Exhaust', hitScope: 'All hits', condition: 'Always', maxStacks: 2, counter: 'Slash (Exhaust cards)' },
    // 5-1 is part of the in-game Slash %, like 3-1's +30% (Card +, unconfirmed for Nine: in-game test nine-readings)
    { kind: 'Buff', id: 'p5-1-slash', node: '5-1', name: 'Basic Card Proficiency', category: 'Potential', type: 'Card +', value: '+5%',
      appliesTo: 'Slash', hitScope: 'All hits', condition: 'Always', thresholdStat: 'Defense', thresholdBonus: { above: 250, value: '+5%', orEqual: true } },
    // 7's Order Damage is on the stats screen, as every character's attribute node 7 is, so nothing is added on top (owner, 2026-11-08)
    { kind: 'Buff', id: 'e3-cost', name: 'E3 Vivid Memory: combined Cost', category: 'Ego Manifestation', value: '+50%',
      appliesTo: 'Reflection: Zero', hitScope: 'All hits', condition: 'Always', counter: 'Combined Cost (2 highest)', egoLevel: 3 },
    { kind: 'Buff', id: 'e4-improvisation', name: 'E4 Improvisation', category: 'Ego Manifestation', value: '+50%',
      appliesTo: 'Defense-Based & Attack', hitScope: 'All hits', condition: 'Always', maxStacks: 3, counter: 'Improvisation', egoLevel: 4 },
  ],
  // Card text: the in-game wording (owner's screenshots, 2026-11-01), with tokens for the build's numbers (engine/cardText.ts)
  cards: {
    'ego-skill': {
      
      effects: [cardBuff('cost', 'Damage Amount for each point of the combined Cost', '+50%', 'Reflection: Zero', { counter: 'Combined Cost (2 highest)' })],
    },
    'start1': { text: '{100%} Defense-Based Damage\n{P3-1:Increase Damage Amount of Exhaust cards by 15% for 1 turn (max 2 stacks)}' },
    'start3': { notes: 'Shield only, no damage' },

    // Hew and its levels, then the epiphanies'
    'start4': { creates: ['start4-plus', 'start4-plus2', 'start4-plus3'], text: hewText('Unique / Initiation / Exhaust / Ephemeral', 350, '', next('Hew Lv. 1')) },
    'start4-ep1': { creates: ['start4-ep1-plus', 'start4-ep1-plus2', 'start4-ep1-plus3'], text: hewText('Unique / Initiation / Exhaust / Ephemeral', 400, SHIELD, next('Hew (Ironclad) Lv. 1')) },
    'start4-ep2': {
      creates: ['start4-ep2-plus', 'start4-ep2-plus2', 'start4-ep2-plus3', 'start4-ep2-plus4', 'start4-ep2-plus5'],
      text: hewText('Unique / Initiation / Exhaust / Ephemeral', 300, '', next('Hew (Extreme) Lv. 1')),
    },
    'start4-ep3': { creates: ['start4-ep3-plus', 'start4-ep3-plus2', 'start4-ep3-plus3'], text: hewText('Unique / Initiation / Ignition / Exhaust / Retain', 400, '', next('Hew (Flash) Lv. 1')) },
    'start4-ep4': {
      creates: ['start4-ep4-plus', 'start4-ep4-plus2', 'start4-ep4-plus3'],
      text: hewText('Unique / Initiation / Exhaust / Ephemeral', 400, MASSACRE, next('Hew (Massacre) Lv. 1')),
      effects: [cardBuff('targets', 'Decrease Damage Amount for each target', '-10%', 'Hew (Massacre)/Hew (Massacre) Lv. 1/Hew (Massacre) Lv. 2/Hew (Massacre) Lv. 3')],
    },
    'start4-ep5': {
      creates: ['start4-ep5-plus', 'start4-ep5-plus2', 'start4-ep5-plus3'], notes: 'Add one play per proc',
      text: hewText('Unique / Initiation / Exhaust / Retain', 400, AMBUSH, next('Hew (Ambush) Lv. 1')),
    },
    'start4-plus': { text: hewText('Unique / Exhaust / Ephemeral', 420, '', next('Hew Lv. 2')) },
    'start4-plus2': { text: hewText('Unique / Exhaust / Ephemeral', 500, '', next('Hew Lv. 3')) },
    'start4-plus3': { text: hewText('Unique / Exhaust / Retain', 600, '', again('Hew')) },
    'start4-ep1-plus': { text: hewText('Unique / Exhaust / Ephemeral', 480, SHIELD, next('Hew (Ironclad) Lv. 2')) },
    'start4-ep1-plus2': { text: hewText('Unique / Exhaust / Ephemeral', 580, SHIELD, next('Hew (Ironclad) Lv. 3')) },
    'start4-ep1-plus3': { text: hewText('Unique / Exhaust / Retain', 700, SHIELD, again('Hew (Ironclad)')) },
    'start4-ep2-plus': { text: hewText('Unique / Exhaust / Ephemeral', 360, '', next('Hew (Extreme) Lv. 2')) },
    'start4-ep2-plus2': { text: hewText('Unique / Exhaust / Ephemeral', 420, '', next('Hew (Extreme) Lv. 3')) },
    'start4-ep2-plus3': { text: hewText('Unique / Exhaust / Ephemeral', 550, '', next('Hew (Extreme) Lv. 4')) },
    'start4-ep2-plus4': { text: hewText('Unique / Exhaust / Ephemeral', 680, '', next('Hew (Extreme) Lv. 5')) },
    'start4-ep2-plus5': { text: hewText('Unique / Exhaust / Retain', 1000, '', again('Hew (Extreme)')) },
    'start4-ep3-plus': { text: hewText('Unique / Ignition / Exhaust / Retain', 480, '', next('Hew (Flash) Lv. 2')) },
    'start4-ep3-plus2': { text: hewText('Unique / Ignition / Exhaust / Retain', 580, '', next('Hew (Flash) Lv. 3')) },
    'start4-ep3-plus3': { text: hewText('Unique / Ignition / Exhaust / Retain', 700, '', again('Hew (Flash)')) },
    'start4-ep4-plus': { text: hewText('Unique / Exhaust / Ephemeral', 480, MASSACRE, next('Hew (Massacre) Lv. 2')) },
    'start4-ep4-plus2': { text: hewText('Unique / Exhaust / Ephemeral', 580, MASSACRE, next('Hew (Massacre) Lv. 3')) },
    'start4-ep4-plus3': { text: hewText('Unique / Exhaust / Retain', 700, MASSACRE, again('Hew (Massacre)')) },
    'start4-ep5-plus': { text: hewText('Unique / Exhaust / Retain', 480, AMBUSH, next('Hew (Ambush) Lv. 2')), notes: 'Add one play per proc' },
    'start4-ep5-plus2': { text: hewText('Unique / Exhaust / Retain', 580, AMBUSH, next('Hew (Ambush) Lv. 3')), notes: 'Add one play per proc' },
    'start4-ep5-plus3': { text: hewText('Unique / Exhaust / Retain', 700, AMBUSH, again('Hew (Ambush)')), notes: 'Add one play per proc' },

    // Experienced Strike, I–V. In game "Exhaust cards"
    'unique1': {
      
      effects: [exhaustCards('20%')],
    },
    'unique1-ep1': {
      
      effects: [exhaustCards('30%')],
    },
    'unique1-ep2': {
      
      effects: [cardBuff('exhausted', 'Damage Amount of this card if a card was Exhausted this turn', '30%', 'Experienced Strike II', { maxStacks: 1, counter: 'A card was Exhausted this turn' })],
    },
    'unique1-ep4': {
      
      effects: [cardBuff('in-hand', 'Damage Amount for each Exhaust card in hand', '+60%', 'Experienced Strike IV', { counter: 'Exhaust cards in hand' })],
    },

    // Fatal Strike, I–V
    'unique2': {
      
      effects: [cardBuff('cost', 'Damage Amount for each Cost of the highest-Cost Exhaust card in hand', '20%', 'Fatal Strike', { counter: 'Cost of highest-Cost Exhaust card in hand' })],
    },
    'unique2-ep1': {
      
      effects: [cardBuff('cost', 'Damage Amount for each Cost of the highest-Cost Exhaust card in hand', '30%', 'Fatal Strike I', { counter: 'Cost of highest-Cost Exhaust card in hand' })],
    },
    'unique2-ep2': {
      
      effects: [cardBuff('cost', 'Damage Amount for each Cost of the highest-Cost card in hand', '20%', 'Fatal Strike II', { counter: 'Cost of highest-Cost card in hand' })],
    },
    'unique2-ep4': {
      
      effects: [cardBuff('next-attack', 'Damage Amount of the next activated Attack Card', '30%', 'Attack', { maxStacks: 2, counter: 'Fatal Strike IV (cards Exhausted)' })],
    },
    'unique2-ep5': {
      
      effects: [cardBuff('counterattack', 'Damage Amount for each ally owning Counterattack', '80%', 'Fatal Strike V', { counter: 'Allies owning Counterattack' })],
    },

    // Counterblade, I–V
    'unique3': { effects: [honedEdge] },
    'unique3-ep1': { effects: [honedEdge] },
    'unique3-ep2': { effects: [honedEdge] },
    'unique3-ep3': { effects: [honedEdge] },
    // Honed Edge+ (owner's wording, 2026-11-01): "Increase Defense-Based Damage Amount of Attack Cards of allies by 20% for 1 turn (max 3 stacks)"
    'unique3-ep4': {
      
      effects: [cardBuff('honed-edge-plus', 'Honed Edge+: Defense-Based Damage Amount of Attack Cards of allies', '20%', 'Defense-Based & Attack',
        { target: 'allies', maxStacks: 3, counter: 'Honed Edge+' })],
    },
    'unique3-ep5': { notes: 'Add one play of Hew per proc' },

    'unique4': { text: 'Proc 1 highest-Cost Attack Card(s) of this unit in hand, then Exhaust those cards', notes: 'Add the procced card as a play' },

    // E2. No screenshot of the card: its text is E2's, its keywords the imported ones
    'card1': { egoLevel: 2, text: '[Exhaust 2 / Retrieve / Retain]\n1 Vulnerable\n1 Tenacity Damage', notes: 'Switch Vulnerable on for the plays it reaches' },
  },
} satisfies CharacterAdditions
