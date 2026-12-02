// Beryl: our additions to the card import (src/data/kits/beryl.json). Card keys are the import's ids.
// Damage % follows the "+" rule: 'by 20%' (no "+") = multiplicative, '+20%' = additive (owner, 2026-10-25).
// Potential 3-1 adds to the base % before the upgrade, measured on the cards (Card +): Launcher 137% = (100% + 20%) x 1.14, Charge Launcher 274% = (220% + 20%) x 1.14.
// "Retain: +X% Damage Amount" adds up each time the card is Retained and lasts until it's played; Charged Shot IV caps it at 1 time (owner, 2026-11-01).
// Heavy Weapons Specialist's created cards have the normal cards' numbers (in game 179% = 160% x 1.12), not 120% / 200% (owner, 2026-11-01).
// Unlimited Firepower IV's "next Attack Card activated" is Beryl's own card only, though it lacks "of this unit" (owner, 2026-11-01).
import type { BuffEffect, CharacterAdditions } from '../../engine/types'
import { cardBuff, createdCopy, effectHits, EGO_POTENTIALS_PLUS_3 } from '../helpers'

const RETAINED = 'Times Retained'
const OPENING_FOUND = 'Opening Found (created)'
const CHARGED_SHOT = 'Charged Shot (created)'
const CREATED = ['start4-created', 'unique1-created']

/** Node 7's cards: exact names, so Opening Found V (an Upgrade with its own Extra Attack) stays out. */
const openingFounds = `Opening Found/Opening Found I/Opening Found II/Opening Found III/Opening Found IV/${OPENING_FOUND}`
const chargedShots = `Charged Shot/Charged Shot I/Charged Shot II/Charged Shot III/Charged Shot IV/Charged Shot V/${CHARGED_SHOT}`

/** "Retain: +X% Damage Amount": on the play, the times this card was Retained. */
const retainBonus = (value: string, card: string, extra: Partial<BuffEffect> = {}) =>
  [cardBuff('retain', 'Retain: Damage Amount', value, card, { counter: RETAINED, ...extra })]

/** "+X% Damage Amount to the next Attack Card": on the play, the versions played since Beryl's last Attack Card. */
const nextAttack = (value: string, version: string) =>
  [cardBuff('next-attack', 'Damage Amount to the next Attack Card', value, 'Attack', { counter: `${version} played` })]

const ONE_HIT = "Retained: raise the play's hits by 1 for each Retain this turn"
const TWO_HITS = "Retained: raise the play's hits by 2 for each Retain this turn"

export default {
  verified: { date: '2026-11-01', gameVersion: '841' },
  notes: 'Card upgrades are set on the Setup tab. Per play (Cards tab): Times Retained (Charged Shot, Opening Found IV), Streak (Charged Shot II), '
    + "Unlimited Firepower played since Beryl's last Attack Card, Unlimited Firepower II for that turn's plays, Condense on Attack Cards (E6: Beryl's cards Retained since the last one, max 3). "
    + "Opening Found's and III's added hits: raise the play's hits. Opening Found V: one play per card Retained. Guilty Pleasure I's Morale: add it on the Buffs tab. "
    + 'Not counted: Shields, draws, cost changes, other enemies (all-enemy damage counts one target)',
  // Potential nodes in the game's wording (owner's screenshots, 2026-11-01)
  potentials: {
    '3-1': { text: '+20% damage of Launcher and Charge Launcher Cards.' },
    '5-1': { text: "+5% Damage Amount to Beryl's Launcher and Charge Launcher\nIf Beryl's Critical Damage is 160% or higher, add an additional 5% to the modifier." },
    '7': { text: "+10% Damage Amount to Beryl's Opening Found\nIf Beryl's Critical Damage is 230% or higher, +10% Damage Amount to Charged Shot" },
  },
  // Manifest Ego in the game's wording (owner's screenshots, 2026-11-01)
  ego: {
    1: { text: 'Reduces the cost of Heavy Weapons Specialist cards by 1.' },
    2: { text: "Beryl's Retain card damage is increased by +20%." },
    3: { text: EGO_POTENTIALS_PLUS_3 },
    4: { text: 'The damage of the Max Output Charged Shot card is increased by +50%.' },
    5: { text: EGO_POTENTIALS_PLUS_3 },
    6: { text: "Each time Beryl's cards are Retained, she gains 1 Condense.\nCondense: When Beryl's Attack Cards are activated, 50% Extra Attack × Condense count, and when activated, remove Condense (max 3 stacks)." },
  },
  effects: [
    // 5-1 and 7 are locked for the owner: Card + like 3-1 (Unconfirmed)
    { kind: 'Buff', id: 'p5-1-launchers', node: '5-1', name: 'Basic Card Proficiency', category: 'Potential', type: 'Card +', value: '+5%',
      appliesTo: 'Launcher/Charge Launcher', hitScope: 'All hits', condition: 'Always', thresholdStat: 'Critical Damage', thresholdBonus: { above: 1.6, value: '+5%', orEqual: true } },
    { kind: 'Buff', id: 'p7-opening-found', node: '7', name: 'Unique Stat Upgrade', category: 'Potential', type: 'Card +', value: '+10%',
      appliesTo: openingFounds, hitScope: 'All hits', condition: 'Always' },
    { kind: 'Buff', id: 'p7-charged-shot', node: '7', name: 'Unique Stat Upgrade: Charged Shot', category: 'Potential', type: 'Card +', value: '+10%',
      appliesTo: chargedShots, hitScope: 'All hits', condition: 'Always', thresholdStat: 'Critical Damage', thresholdMin: 2.3 },
    // E2 Awakening Memory: cards with the Retain keyword
    { kind: 'Buff', id: 'e2-retain', name: 'Retain card damage', category: 'Ego Manifestation', value: '+20%', appliesTo: 'Retain', hitScope: 'All hits', condition: 'Always', egoLevel: 2 },
  ],
  // E6 Liberated Memory: the 50% stays 50% at the owner's levels; Attack Cards only, so Opening Found V and this hit don't set it off
  triggers: [{ card: 'condense', on: 'Attack', own: true, counter: 'Condense', maxStacks: 3, perStack: true, egoLevel: 6 }],
  // Card text: the in-game wording (owner's screenshots, 2026-11-01), with tokens for the build's numbers (engine/cardText.ts)
  cards: {
    'ego-skill': { name: 'Max Output Charged Shot' },

    // Opening Found, I-V
    'start4': { notes: ONE_HIT },
    'start4-ep1': { notes: ONE_HIT },
    'start4-ep3': { notes: TWO_HITS },
    'start4-ep4': { effects: retainBonus('+80%', 'Opening Found IV') },
    // In game 150% at Signature level 6, where the others are raised: no upgrade, like Mei Lin's Jewel V
    'start4-ep5': { text: 'When a card of this unit is Retained, {150%} Extra Attack to random enemies', pct: 1.5, hits: 1, kind: 'Extra Attack', upgrade: null, notes: 'One play per card Retained' },

    // Charged Shot, I-V
    'unique1': { effects: retainBonus('+135%', 'Charged Shot') },
    'unique1-ep1': { effects: retainBonus('+180%', 'Charged Shot I') },
    'unique1-ep2': {
      
      effects: [cardBuff('streak', 'Streak: Damage Amount', '+135%', 'Charged Shot II', { counter: 'Streak', maxStacks: 1 })],
    },
    'unique1-ep4': { effects: retainBonus('+240%', 'Charged Shot IV', { maxStacks: 1 }) },
    'unique1-ep5': { effects: retainBonus('+80%', 'Charged Shot V') },

    // Guilty Pleasure, I-V
    'unique2-ep1': { notes: 'Add the Morale on the Buffs tab' },
    'unique2-ep4': { notes: "Count it in the cards' Times Retained" },

    // Unlimited Firepower, I-V
    'unique3': { effects: nextAttack('+80%', 'Unlimited Firepower') },
    'unique3-ep1': { effects: nextAttack('+120%', 'Unlimited Firepower I') },
    'unique3-ep2': {
      
      effects: [cardBuff('turn', 'Damage Amount to Attack Cards for 1 turn', '+80%', 'Attack', { counter: 'Unlimited Firepower II played this turn' })],
    },
    'unique3-ep3': { effects: nextAttack('+160%', 'Unlimited Firepower III') },
    'unique3-ep4': { effects: nextAttack('+80%', 'Unlimited Firepower IV') },
    'unique3-ep5': { effects: [cardBuff('attack-cards', 'Damage Amount of Attack Cards', '30%', 'Attack')] },

    // The cost stays the import's 1: in game it's 0 from E1 (no damage depends on it)
    'unique4': { creates: CREATED },
  },
  extraCards: [
    // The created cards: the normal cards' numbers (see above), renamed so they aren't taken for the picked ones
    createdCopy('beryl', 'start4', { name: OPENING_FOUND, base: OPENING_FOUND, text: '[Retain]\n{160%} Damage\nRetain: Add 1 Hit(s) for 1 turn', notes: ONE_HIT }),
    createdCopy('beryl', 'unique1', { name: CHARGED_SHOT, base: CHARGED_SHOT, text: '[Retain]\n{270%} Damage\nRetain: +135% Damage Amount',
      effects: retainBonus('+135%', CHARGED_SHOT) }),
    effectHits({ element: 'Justice', kind: 'Extra Attack' })('condense', 'Condense', 0.5,
      "When Beryl's Attack Cards are activated, 50% Extra Attack × Condense count, and when activated, remove Condense (max 3 stacks)", { tags: 'Condense' }),
  ],
} satisfies CharacterAdditions
