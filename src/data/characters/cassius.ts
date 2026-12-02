// Cassius: our additions to the card import (src/data/kits/cassius.json). Card keys are the import's ids.
// Damage % follows the "+" rule: 'by 20%' (no "+") = multiplicative, '+20%' = additive (owner, 2026-10-25).
// Quests (Pop Eyed Popper) create Quest cards on completion (Triple 0, Triple 1, Straight, Full House); Dice Trick V and Pop Eyed
// Popper III create the stronger ones, named 'Empowered ...' here (in game: the same names) (owner, 2026-10-28).
// Devil Dice V's damage is x the drawn card's Cost, set per play (owner, 2026-10-28).
// Dice Trick IV's Fixed damage is its own play, one per Quest card activated (owner, 2026-10-28).
// 5-1 works like Mei Lin's: it raises the card % (owner, 2026-10-28).
// Decrease Morale (enemies' Morale: -20% Damage amount per Morale) lowers their damage, not ours: text only.
import type { CharacterAdditions } from '../../engine/types'
import { cardBuff, EGO_POTENTIALS_PLUS_3 } from '../helpers'

const quests = ['created5', 'created10', 'created11', 'created8']
const questCards = ['created1', 'created2', 'created3', 'created4']
const empoweredCards = ['created13', 'created14', 'created15', 'created16']

export default {
  verified: { date: '2026-10-30', gameVersion: '841' },
  notes: 'Card upgrades are set on the Setup tab. Per play (Cards tab): Completed Quests (Dice Trick III), Attack Cards activated '
    + 'this turn (Triple 0), the drawn card\'s Cost (Devil Dice V). Dice Trick IV: add one play per Quest card activated. '
    + 'Morale from Straight and Potential 7 (1 per Quest completed, for 1 turn): add it on the Buffs tab',
  // Potential nodes in the game's wording (owner's screenshots, 2026-10-30)
  potentials: {
    '3-1': { text: 'Add a 30% chance to draw 1 card to Card and Wild Card.' },
    '5-1': { text: "+5% Damage Amount to Cassius's Cards and Wild Card\nIf Cassius's Health is 600 or higher, add an additional +5% to the modifier" },
    '7': { text: "Upon completing a Quest, gain 1 Morale for 1 turn\nIf Cassius's Health is 700 or higher, when a Quest is completed, 1 Fortitude for 1 turn" },
  },
  // Manifest Ego in the game's wording (owner's screenshots, 2026-10-31)
  ego: {
    1: { text: "Add the Discard Pile as a targeted area for the Joker card's effect." },
    2: { text: 'Each time Cassius draws through an ability, Fixed Heal equal to 40%.' },
    3: { text: EGO_POTENTIALS_PLUS_3 },
    4: { text: 'Increase Morale Reduction by 2 of Death Trick to all enemies' },
    5: { text: EGO_POTENTIALS_PLUS_3 },
    6: { text: 'Whenever Cassius completes a Quest, apply 1 Morale Reduction to all enemies for 1 turn.' },
  },
  effects: [
    // 5-1 (in game): "+5% Damage Amount to Cassius's Cards and Wild Card. If Cassius's Health is 600 or higher, add an additional
    // +5% to the modifier". Like Mei Lin's 5-1: it raises the card % (owner, 2026-10-28)
    { kind: 'Buff', id: 'p5-1-cards', node: '5-1', name: 'Basic Card Proficiency', category: 'Potential', type: 'Card +', value: '+5%',
      appliesTo: 'Cards/Wild Card', hitScope: 'All hits', condition: 'Always', thresholdStat: 'Health',
      thresholdBonus: { above: 600, value: '+5%', orEqual: true } },
  ],
  // Card text: the in-game wording (owner's screenshots, 2026-10-28), with tokens for the build's numbers (engine/cardText.ts)
  cards: {
    // Ego skill. E4 Inner Memory: +2 Morale decrease
    'ego-skill': { creates: questCards },
    // 3-1 adds the draw chance
    'start1': { name: 'Cards' },

    // Pop Eyed Popper, I–V
    'start4': { creates: quests },
    'start4-ep1': { creates: quests },
    'start4-ep2': { creates: quests },
    'start4-ep3': {
      creates: [...quests, ...empoweredCards], 
    },
    'start4-ep4': { creates: quests },
    'start4-ep5': { creates: quests },

    // Quests
    'created5': { creates: ['created1'] },
    'created10': { creates: ['created2'] },
    'created11': { creates: ['created3'] },
    'created8': { creates: ['created4'] },

    // Devil Dice, I–V
    'unique1-ep1': { creates: questCards },
    'unique1-ep5': {
      perCount: "Drawn card's Cost", 
      notes: "Set the drawn card's Cost on each play",
    },

    // Shuffle, I–V

    // Dice Trick, I–V
    // In game "+80% base Damage Amount"
    'unique3-ep3': {
      
      effects: [cardBuff('quests', 'base Damage Amount for each Quest completed', '+80%', 'Dice Trick III',
        { type: 'Base %', counter: 'Completed Quests', maxStacks: 5 })],
    },
    // A 100% Fixed damage play; the Heal and Fixed % aren't raised by the upgrade in game
    'unique3-ep4': {
      scaling: 'Fixed', pct: 1, hits: 1,
      text: '[Unique]\nWhen a Quest card is activated, Heal 100%, then {F100%} Fixed Damage to a random enemy',
      notes: 'One play per Quest card activated',
    },
    'unique3-ep5': { creates: empoweredCards },

    // E1 Sleeping Memory: adds the Discard Pile
    'unique4': { text: 'Select 1 card(s) from Draw Pile{E1: or Discard Pile}, then move those cards to hand' },

    // Quest cards
    'created1': {
      
      effects: [cardBuff('attacks', 'base Damage Amount for each Attack Card activated this turn', '+40%', 'Triple 0',
        { type: 'Base %', counter: 'Attack Cards activated this turn', maxStacks: 4 })],
    },
    // Empowered (Dice Trick V, Pop Eyed Popper III): named apart from the normal cards, which the game names the same
    'created13': {
      name: 'Empowered Triple 0', 
      effects: [cardBuff('attacks', 'base Damage Amount for each Attack Card activated this turn', '+50%', 'Empowered Triple 0',
        { type: 'Base %', counter: 'Attack Cards activated this turn', maxStacks: 4 })],
    },
    'created14': { name: 'Empowered Triple 1' },
    'created15': { name: 'Empowered Straight' },
    'created16': { name: 'Empowered Full House' },
  },
} satisfies CharacterAdditions
