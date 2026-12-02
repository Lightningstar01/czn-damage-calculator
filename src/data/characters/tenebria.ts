// Tenebria: our additions to the card import (src/data/kits/tenebria.json). Card keys are the import's ids.
// Damage % follows the "+" rule: 'by 20%' (no "+") = multiplicative, '+20%' = additive (owner, 2026-10-25).
// Rhythm cards are Basic Attacks (Fermata: Basic Skill): raised by the Basic level, and other characters' Basic / Basic Attack
// buffs reach them (owner, 2026-10-28). Call & Response base / I / V ("If in hand, treat as a Rhythm card") get every Rhythm
// buff (owner, 2026-10-28). Both carry the tag 'Rhythm Card' (the base card is named Rhythm, so a 'Rhythm' tag would match it by name).
// "+X% base Damage Amount for each Rhythm" (Rhythm, Staccato) and Arpeggio's "X% Damage for each Rhythm" read one per-play number,
// Rhythms; the +X% is added to the shown % and isn't raised by the upgrade (owner, 2026-10-28).
// Photo Time deals its Performance Buzz damage: 100% (E1 150%) x Buzz, not raised by the Signature level (owner, 2026-10-28).
// Allies' own Rhythm cards (Music, Start! gives each ally 2) aren't in the calculator: 5-1's ally part isn't modeled.
import type { CharacterAdditions } from '../../engine/types'
import { cardBuff, EGO_POTENTIALS_PLUS_3 } from '../helpers'

const rhythm = 'Basic, Basic Attack, Rhythm Card'
const crescendo = 'created2', staccato = 'created3', fortissimo = 'created4', fermata = 'created5'
const arpeggios = ['created6', 'created7', 'created8', 'created9', 'created10', 'created11']

/** "+X% base Damage Amount for each <counter>" on one Rhythm card. */
const perRhythm = (value: string, card: string, counter: string) =>
  [cardBuff('per-rhythm', `base Damage Amount for each ${counter.replace(/s\b/, '')}`, value, card, { type: 'Base %', counter })]

/** Rhythm: Arpeggio(N), "X% Damage for each Rhythm". */
const arpeggio = (n: number, line: string) => ({
  name: `Rhythm: Arpeggio(${n})`, tags: rhythm + (n >= 3 ? ', Haste' : ''), perCount: 'Rhythms',
  text: `${n >= 3 ? '[Haste]\n' : ''}{${[15, 20, 40, 50, 80, 90][n]}%} Damage for each Rhythm\n${line}`,
})

export default {
  verified: { date: '2026-10-30', gameVersion: '841' },
  notes: 'Card upgrades are set on the Setup tab (Rhythm cards use the Basic level). Per play (Cards tab): Rhythms (Rhythm, '
    + 'Staccato, Arpeggio), Rhythms in Graveyard (Crescendo), Linked Rhythms (Fortissimo), Everyone\'s Idol on the next 7 Rhythm '
    + 'cards, Encore V on a drawn Rhythm card, E4 Everyone\'s Cheer stacks / at max; Performance Buzz on Photo Time; the hits '
    + 'added by Everyone\'s Idol (7 times), Encore III, Call & Response IV and Fortissimo. Procs (Encore, Spotlight III, Arpeggio, '
    + 'Call & Response II): add them as plays. Not counted: E2 Ego Skill damage, 5-1 on allies\' Rhythm cards',
  // Potential nodes in the game's wording (owner's screenshots, 2026-10-30)
  potentials: {
    '3-1': { text: 'Add the following effect to Sound Check: Incinerate: Heal 50%.' },
    '5-1': { text: "At the start of battle, increase Damage Amount of Tenebria's Rhythm cards by 10%, and if Tenebria's Attack is 500 or higher, increase Damage Amount of other Combatants' Rhythm cards by 10% as well" },
    '7': { text: "If Tenebria's Attack is 600 or higher, +5% Passion Attribute Damage Amount, and for every 20 Attack exceeding 600, add an additional +1% (additional +10% max)" },
  },
  // Manifest Ego in the game's wording (owner's screenshots, 2026-10-31)
  ego: {
    1: { text: 'Increases Damage Amount of Performance Buzz for the Photo Time card from 100% to 150%.' },
    2: { text: 'At the start of battle, create 1 Photo Card card.\nWhen an Ego Skill is used, 200% Damage × original Cost to random enemies.\nPhoto Card: 2 Ego Points' },
    3: { text: "Increases the Damage Amount increase effect that Everyone's Idol gives to Rhythm cards from 7% to 11%." },
    4: { text: "When a Rhythm card is moved to hand or activated, gain Everyone's Cheer.\nEveryone's Cheer: Increase Tenebria's Damage Amount by 1% (max 20 stacks)\nWhen stacked to max, increase Damage Amount of Rhythm cards by an additional 10%" },
    5: { text: EGO_POTENTIALS_PLUS_3 },
    6: { text: "When Photo Card is activated, decrease Cost of Tenebria's next Ego Skill used by 3.\nWhen a Rhythm card is activated, inflicts 1 All Eyes On You on the target.\nAll Eyes On You: Increase Damage Amount taken from Rhythm cards by 40%, and if a Rhythm card is procced, this monster becomes the target of those Rhythm cards.\nWhen applied to a different target, remove All Eyes On You" },
  },
  effects: [
    // 5-1 (in game): "At the start of battle, increase Damage Amount of Tenebria's Rhythm cards by 10%, and if Tenebria's Attack is
    // 500 or higher, increase Damage Amount of other Combatants' Rhythm cards by 10% as well". Allies' Rhythm cards aren't modeled
    { kind: 'Buff', id: 'p5-1-rhythm', node: '5-1', name: 'Basic Card Proficiency', category: 'Potential', value: '10%', appliesTo: 'Rhythm Card',
      hitScope: 'All hits', condition: 'Always' },
    // 7 (in game): "If Tenebria's Attack is 600 or higher, +5% Passion Attribute Damage Amount, and for every 20 Attack exceeding 600,
    // add an additional +1% (additional +10% max)": on the stats screen (Passion Damage 15.0% at Attack 1092), so nothing
    // is added on top (owner, 2026-11-08)
    // E1 Sleeping Memory: "Increases Damage Amount of Performance Buzz for the Photo Time card from 100% to 150%" (x1.5)
    { kind: 'Buff', id: 'e1-buzz', name: 'E1 Sleeping Memory', category: 'Ego Manifestation', type: 'Final', value: '50%',
      appliesTo: 'Photo Time', hitScope: 'All hits', condition: 'Always', egoLevel: 1 },
    // E4 Inner Memory: "When a Rhythm card is moved to hand or activated, gain Everyone's Cheer. Everyone's Cheer: Increase
    // Tenebria's Damage Amount by 1% (max 20 stacks). When stacked to max, increase Damage Amount of Rhythm cards by an additional 10%"
    { kind: 'Buff', id: 'e4-cheer', name: "E4 Everyone's Cheer", category: 'Ego Manifestation', value: '1%', appliesTo: 'ALL',
      hitScope: 'All hits', condition: 'Always', egoLevel: 4, counter: "Everyone's Cheer", maxStacks: 20 },
    { kind: 'Buff', id: 'e4-cheer-max', name: "E4 Everyone's Cheer at max: Damage Amount of Rhythm cards", category: 'Ego Manifestation',
      value: '10%', appliesTo: 'Rhythm Card', hitScope: 'All hits', condition: 'Always', egoLevel: 4,
      counter: "Everyone's Cheer at max", maxStacks: 1 },
    // E6 Liberated Memory: "When a Rhythm card is activated, inflicts 1 All Eyes On You on the target. All Eyes On You: Increase
    // Damage Amount taken from Rhythm cards by 40%"
    { kind: 'Buff', id: 'e6-eyes', name: 'E6 All Eyes On You: Damage Amount taken from Rhythm cards', category: 'Ego Manifestation',
      target: 'enemy', value: '40%', appliesTo: 'Rhythm Card', hitScope: 'All hits', condition: 'Always', egoLevel: 6 },
  ],
  // Card text: the in-game wording (owner's screenshots, 2026-10-28), with tokens for the build's numbers (engine/cardText.ts)
  cards: {
    // Ego skill: the 7 times' extra Hit is set per play
    'ego-skill': {
      
      effects: [
        cardBuff('idol', "Everyone's Idol: Damage Amount of Rhythm cards", '7%', 'Rhythm Card', { counter: "Everyone's Idol", maxStacks: 1, egoBelow: 3 }),
        cardBuff('idol-e3', "Everyone's Idol: Damage Amount of Rhythm cards", '11%', 'Rhythm Card', { counter: "Everyone's Idol", maxStacks: 1, egoLevel: 3 }),
      ],
    },
    // 3-1 adds Incinerate

    // Music, Start!, I–V
    'start4': {
      creates: ['created1'], 
    },
    'start4-ep1': {
      creates: [crescendo], 
    },
    'start4-ep2': {
      creates: [staccato], 
    },
    'start4-ep3': {
      creates: [fortissimo], 
    },
    'start4-ep4': {
      creates: [fermata], 
    },
    'start4-ep5': { creates: arpeggios },

    // Spotlight, I–V. II creates Spotlight
    'unique1-ep2': {
      creates: ['unique1'], 
    },

    // Call & Response, I–V. Base, I and V count as Rhythm cards
    'unique2': {
      tags: 'Haste, Rhythm Card', 
    },
    'unique2-ep1': {
      tags: 'Haste, Rhythm Card', 
    },
    'unique2-ep4': {
      
      notes: 'Set the hits on each play (1 + Rhythm cards activated, max 6)',
    },
    'unique2-ep5': {
      tags: 'Retain, Haste, Rhythm Card', 
    },

    // Encore, I–V. II's 100% isn't raised by the upgrade in game
    'unique3-ep2': {
      upgrade: null, notes: 'Add one play per 2 Rhythm cards activated', 
    },
    'unique3-ep3': { notes: 'Set the hits on those plays' },
    'unique3-ep5': {
      
      effects: [cardBuff('drawn', 'Drawn Rhythm card: Damage Amount', '100%', 'Rhythm Card', { counter: 'Encore V', maxStacks: 1 })],
    },

    // Photo Time: its Performance Buzz damage, "At the end of the turn, 100% (E1 150%) Damage x Performance Buzz count to random
    // enemies (max 10 stacks)"
    'unique4': {
      pct: 1, hits: 1, upgrade: null, perCount: 'Performance Buzz', maxCount: 10, replaceNotes: true,
      notes: 'Damage: its Performance Buzz at the end of the turn, 100% (E1 150%) x Buzz (set per play, max 10)',
      text: '[Unique / Retain]\n+1 Performance Buzz\nIf a Rhythm card is activated or moved to hand, increase Performance Buzz by 1 '
        + 'until this card is activated (max 9 times)',
    },

    // Rhythm cards
    'created1': {
      tags: rhythm, 
      effects: perRhythm('+30%', 'Rhythm', 'Rhythms'),
    },
    [crescendo]: {
      tags: rhythm,
      text: '{180%} Damage\n+40% base Damage Amount for each Rhythm in Graveyard\nFor 1 turn, decrease Cost of the next Rhythm card activated by 1',
      effects: perRhythm('+40%', 'Rhythm: Crescendo', 'Rhythms in Graveyard'),
    },
    [staccato]: {
      tags: rhythm, text: '{80%} Damage\n+50% base Damage Amount for each Rhythm\nIf the last card activated was a Rhythm card, increase Cost by 1',
      effects: perRhythm('+50%', 'Rhythm: Staccato', 'Rhythms'),
    },
    [fortissimo]: {
      tags: `${rhythm}, Linked, Retain`, notes: 'Set the hits on each play (2 when 3 or more cards are Linked)',
      text: '[Linked / Retain]\n{90%} Damage\n+55% base Damage Amount for each Linked Rhythm before activation\nWhen 3 or more cards are Linked, add 1 Hit',
      effects: perRhythm('+55%', 'Rhythm: Fortissimo', 'Linked Rhythms'),
    },
    // Fermata's 4 Rhythm cards (its Related Cards screen): Rhythm, Crescendo, Staccato, Fortissimo
    [fermata]: {
      creates: ['created1', crescendo, staccato, fortissimo], tags: 'Basic, Basic Skill, Rhythm Card, Haste',
      text: '[Haste]\nSelect 1 of 4 Rhythm cards\nChange all Rhythm cards into the selected card for 1 turn and Draw 2 of them',
    },
    [arpeggios[0]]: arpeggio(0, 'Draw 1 of the lowest-Cost Rhythm cards and decrease Cost by 1 until activated'),
    [arpeggios[1]]: arpeggio(1, 'Draw 2 of the lowest-Cost Rhythm cards and decrease Cost by 1 until activated'),
    [arpeggios[2]]: arpeggio(2, 'Proc 1 of the highest-Cost Rhythm cards in hand'),
    [arpeggios[3]]: arpeggio(3, 'Proc 1 of the highest-Cost Rhythm card(s) from among Draw Pile and Discard Pile'),
    [arpeggios[4]]: arpeggio(4, 'Decrease Cost of this card by 1 for each Rhythm card in Graveyard'),
    [arpeggios[5]]: arpeggio(5, 'Decrease Cost of this card by 1 for each Rhythm card activated this turn'),
  },
} satisfies CharacterAdditions
