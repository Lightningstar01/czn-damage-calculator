// Narja: our additions to the card import (src/data/kits/narja.json). Card keys are the import's ids.
// Damage % follows the "+" rule: 'by 20%' (no "+") = multiplicative, '+20%' = additive (owner, 2026-10-25).
// Voracity and Predation are set per play (owner, 2026-10-28): each hit uses up a stack, so a play may have them or not.
// Bottomless Hunger IV's "+100% Defense-Based Damage" and Domain of Voracity II's "+100% Defense-Based Damage taken by the target"
// are additive on Defense-Based cards; Domain II's debuff counts for the plays after it, not its own hit (owner, 2026-10-28).
// E6's end-of-turn damage is its own card that joins the deck at E6 (owner, 2026-10-28).
import type { CharacterAdditions } from '../../engine/types'
import { cardBuff, EGO_POTENTIALS_PLUS_3 } from '../helpers'

export default {
  verified: { date: '2026-10-30', gameVersion: '841' },
  notes: 'Card upgrades are set on the Setup tab. Per play (Cards tab): Voracity and Predation (1 while Narja has a stack; Voracity '
    + 'needs Health 50% or higher, Predation needs Voracity), Bottomless Hunger IV (played this turn), Domain of Voracity II (on '
    + 'target), Voracity decreased by Shackles of Hunger IV (up to 5), Voracity activations this turn (Bottomless Hunger V, for the '
    + 'next Mealtime). Shackles of Hunger III: set the hits (3, +1 per 4 Voracity, max 6). Domain of Voracity IV with both '
    + 'Voracity and Predation: add it twice. Voluntary Control II\'s Morale: add it on the Buffs tab',
  // Potential nodes in the game's wording (owner's screenshots, 2026-10-30)
  potentials: {
    '3-1': { text: 'Adds 2 Voracity to NA: Defense Response.' },
    '5-1': { text: "+5% Heal Amount to Narja's NA: Defense Response\nIf Narja's Defense is 250 or higher, add an additional +5% to the modifier" },
    '7': { text: "+10% Damage Amount to Voracity\nIf Narja's Defense is 300 or higher, +20% Damage Amount to Predation" },
  },
  // Manifest Ego in the game's wording (owner's screenshots, 2026-10-31)
  ego: {
    1: { text: "Increase Mealtime card's Predation by 2." },
    2: { text: 'When Voracity is decreased, 40% chance to gain 1 Voracity.' },
    3: { text: "Increases Predator's Hunting Method's Predation gained if Mealtime is in Graveyard by 3." },
    4: { text: '+40% Damage Amount to Predation.' },
    5: { text: EGO_POTENTIALS_PLUS_3 },
    6: { text: 'At the start of the turn, gain 4 Voracity and 2 Predation.\nAt the end of the turn, 50% Defense-Based Damage to random enemies and Heal 1% Health × Predation count decreased this turn.' },
  },
  effects: [
    // Keywords (in game): "Voracity: When Hitting with an Attack Card, 40% Fixed Heal. If Health is 50% or higher, +30% Damage
    // Amount dealt by Attack Cards. When the effect is activated, decrease by 1 (max 30 stacks)". "Predation: If in a Voracity
    // state, +80% Damage Amount dealt by Attack Cards. When the effect is activated, decrease by 1"
    { kind: 'Buff', id: 'voracity', name: 'Voracity', category: 'Character', value: '+30%', appliesTo: 'Attack',
      hitScope: 'All hits', condition: 'Always', counter: 'Voracity', maxStacks: 1, hint: 'Health ≥ 50%' },
    { kind: 'Buff', id: 'predation', name: 'Predation', category: 'Character', value: '+80%', appliesTo: 'Attack',
      hitScope: 'All hits', condition: 'Always', counter: 'Predation', maxStacks: 1, hint: 'with Voracity' },
    // 7 (in game): "+10% Damage Amount to Voracity. If Narja's Defense is 300 or higher, +20% Damage Amount to Predation"
    // Voracity's +30% becomes +40%, Predation's +80% +100% (owner, 2026-10-28)
    { kind: 'Buff', id: 'p7-voracity', node: '7', name: 'Unique Stat Upgrade: Voracity', category: 'Potential', value: '+10%',
      appliesTo: 'Attack', hitScope: 'All hits', condition: 'Always', counter: 'Voracity', maxStacks: 1 },
    { kind: 'Buff', id: 'p7-predation', node: '7', name: 'Unique Stat Upgrade: Predation', category: 'Potential', value: '+20%',
      appliesTo: 'Attack', hitScope: 'All hits', condition: 'Always', counter: 'Predation', maxStacks: 1,
      thresholdStat: 'Defense', thresholdMin: 300 },
    // E4 Inner Memory (in game): "+40% Damage Amount to Predation"
    { kind: 'Buff', id: 'e4-predation', name: 'E4 Inner Memory', category: 'Ego Manifestation', value: '+40%', appliesTo: 'Attack',
      hitScope: 'All hits', condition: 'Always', counter: 'Predation', maxStacks: 1, egoLevel: 4 },
  ],
  // Card text: the in-game wording (owner's screenshots, 2026-10-28), with tokens for the build's numbers (engine/cardText.ts)
  cards: {
    // Ego skill. E3 Vivid Memory: +3 Predation if Mealtime is in Graveyard
    // 3-1: "Adds 2 Voracity to NA: Defense Response"

    // Shackles of Hunger, I–V
    'start4-ep4': {
      
      effects: [cardBuff('next', 'Damage Amount to the next Attack Card for each Voracity decreased', '+40%', 'Attack',
        { counter: 'Shackles of Hunger IV (Voracity decreased)', maxStacks: 5 })],
    },

    // Bottomless Hunger, I–V
    'unique1-ep4': {
      
      effects: [cardBuff('def', 'Defense-Based Damage for 1 turn', '+100%', 'Defense-Based',
        { counter: 'Bottomless Hunger IV', maxStacks: 1 })],
    },
    'unique1-ep5': {
      
      effects: [cardBuff('mealtime', 'Damage Amount to the next Mealtime for each Voracity activated', '+40%', 'Mealtime',
        { counter: 'Voracity activations (Bottomless Hunger V)' })],
    },

    // Voluntary Control, I–V
    'unique2-ep5': {
      
      effects: [cardBuff('basic', 'Damage Amount to Basic Attack Cards', '+50%', 'Basic Attack')],
    },

    // Domain of Voracity, I–V
    'unique3-ep2': {
      
      effects: [cardBuff('taken', 'Defense-Based Damage taken by the target', '+100%', 'Defense-Based',
        { target: 'enemy', counter: 'Domain of Voracity II (on target)', maxStacks: 1 })],
    },

    // E1 Sleeping Memory: "Increase Mealtime's Predation by 2"
  },
  extraCards: [
    // E6 Liberated Memory (in game): "At the start of the turn, gain 4 Voracity and 2 Predation. At the end of the turn, 50%
    // Defense-Based Damage to random enemies and Heal 1% Health × Predation count decreased this turn".
    // Damage from an effect, not a card: no Attack Card buffs and no
    // card upgrade (owner, 2026-10-28).
    {
      id: 'liberated-memory', base: 'Liberated Memory', name: 'Liberated Memory', category: 'Generated Card', cardType: 'Skill',
      cost: null, element: 'Instinct', tags: 'Ego effect', scaling: 'DEF', pct: 0.5, hits: 1, weaknessApplies: false, upgrade: null,
      egoLevel: 6,
      text: 'E6: At the start of the turn, gain 4 Voracity and 2 Predation\nAt the end of the turn, {50%} Defense-Based Damage to '
        + 'random enemies and Heal 1% Health × Predation count decreased this turn',
      notes: 'One play per turn',
    },
  ],
} satisfies CharacterAdditions
