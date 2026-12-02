import { describe, expect, it } from 'vitest'
import { computeBuild, shownPct } from '../../src/engine/calc'
import { renderCardText } from '../../src/engine/cardText'
import { buildDeck } from '../../src/engine/deck'
import { activeBuffs } from '../../src/engine/buffs'
import { PRESETS } from '../../src/data/presets'
import { newCharacterSave } from '../../src/store/save'
import { type Build, type RotationPlay } from '../../src/engine/types'
import { cardFromPreset, settings } from '../helpers'

describe('Beryl', () => {
  const beryl = PRESETS.characters.find((c) => c.name === 'Beryl')!
  const preset = (id: string) => beryl.cards!.find((p) => p.id === id)!
  // Owner's screenshots (2026-11-01): Attack 483, E6, Basic 7/16 (1 + E3 and E5's 6), Signature 6/16 (0 + 6), 3-1 unlocked, 5-1 and 7 locked
  const ownerBuild = () => {
    const cs = newCharacterSave()
    const [a] = cs.builds
    Object.assign(a, { egoLevel: 6, basicLevel: 1, signatureLevel: 0, potentialNodes: { '5-1': false, '7': false } })
    Object.assign(a.stats, { attack: 483, defense: 131, health: 324, critChance: 0, critDmg: 1.25 })
    return { cs, a }
  }
  const UNIT = 483 * 0.35
  const play = (id: string, stacks: RotationPlay['stacks'] = {}, change: (a: Build) => void = () => {}) => {
    const { a } = ownerBuild()
    a.deck.push({ id: 'c', preset: id })
    change(a)
    a.rotation = [{ cardId: 'c', stacks }]
    return computeBuild(PRESETS, 'Beryl', a, settings).plays[0]
  }
  const damage = (id: string, stacks: RotationPlay['stacks'] = {}, change: (a: Build) => void = () => {}) => play(id, stacks, change).nonCrit

  it("Charged Shot IV's 1 time doesn't stop the other Retain cards in the deck", () => {
    const { a } = ownerBuild()
    a.deck.push({ id: 'iv', preset: 'unique1-ep4' }, { id: 'of', preset: 'start4-ep4' }, { id: 'cs', preset: 'unique1' })
    const stacks = { 'Times Retained': 3 }
    a.rotation = [{ cardId: 'iv', stacks }, { cardId: 'of', stacks }, { cardId: 'cs', stacks }]
    const r = computeBuild(PRESETS, 'Beryl', a, settings)
    expect(r.plays[0].nonCrit).toBeCloseTo((4.032 + 2.4 + 0.2) * UNIT)
    expect(r.plays[1].nonCrit).toBeCloseTo((2.016 + 2.4 + 0.2) * UNIT)
    expect(r.plays[2].nonCrit).toBeCloseTo((3.024 + 4.05 + 0.2) * UNIT)
    // The stepper stops at 1 on Charged Shot IV only, E6's trigger or not
    const max = (i: number) => r.counterOptions[i].find((c) => c.name === 'Times Retained')?.max
    expect([max(0), max(1), max(2)]).toEqual([1, null, null])
  })
  const text = (id: string, change: (a: Build) => void = () => {}) => {
    const { a } = ownerBuild()
    change(a)
    const p = preset(id)
    const c = cardFromPreset(p, 'Justice')
    const buffs = activeBuffs(PRESETS, 'Beryl', a, settings)
    return renderCardText(p.text, { egoLevel: a.egoLevel, nodeOn: (n) => a.potentialNodes?.[n] !== false, pct: (base, fixed) => shownPct(base, c, a, beryl, buffs, settings, fixed) })
  }

  it("card text matches the owner's in-game screenshots", () => {
    expect(preset('ego-skill').name).toBe('Max Output Charged Shot')
    expect(text('ego-skill')).toBe('400% Damage to all enemies')
    expect(text('start1')).toBe('137% Damage')
    expect(text('start2')).toBe('274% Damage')
    expect(text('start3')).toBe('114% Shield')
    expect(text('start4')).toBe('[Retain]\n179% Damage\nRetain: Add 1 Hit(s) for 1 turn')
    expect(text('start4-ep1')).toBe('[Retain]\n235% Damage\nRetain: Add 1 Hit(s) for 1 turn')
    expect(text('start4-ep2')).toBe('[Retain]\n291% Damage\nRetain: Change Cost to 0')
    expect(text('start4-ep3')).toBe('[Retain]\n123% Damage\nRetain: Add 2 Hit(s) for 1 turn')
    expect(text('start4-ep4')).toBe('[Retain]\n202% Damage\nRetain: +80% Damage Amount')
    expect(text('start4-ep5')).toBe('When a card of this unit is Retained, 150% Extra Attack to random enemies')
    expect(text('unique1')).toBe('[Retain]\n302% Damage\nRetain: +135% Damage Amount')
    expect(text('unique1-ep1')).toBe('[Retain]\n403% Damage\nRetain: +180% Damage Amount')
    expect(text('unique1-ep2')).toBe('[Retain]\n302% Damage\nStreak: +135% Damage Amount')
    expect(text('unique1-ep3')).toBe('[Retain]\n560% Damage\nRetain: Decrease Cost by 1 until activated')
    expect(text('unique1-ep4')).toBe('[Retain]\n403% Damage\nRetain: +240% Damage Amount (max 1 time)')
    expect(text('unique1-ep5')).toBe('[Retain]\n157% Damage × 2\nRetain: +80% Damage Amount')
    expect(text('unique3')).toBe('112% Shield\n+80% Damage Amount to the next Attack Card of this unit activated')
    expect(text('unique3-ep1')).toBe('168% Shield\n+120% Damage Amount to the next Attack Card of this unit activated')
    expect(text('unique3-ep4')).toBe('168% Shield\n+80% Damage Amount to the next Attack Card activated')
    expect(text('start4-created')).toBe('[Retain]\n179% Damage\nRetain: Add 1 Hit(s) for 1 turn')
    expect(preset('unique1-ep2').cost).toBe(1)
    expect(preset('unique1-ep3').cost).toBe(3)
  })

  it("nodes 5-1 and 7 add to the shown %, 7's Charged Shot part from Critical Damage 230%", () => {
    const on = (critDmg: number) => (a: Build) => {
      a.potentialNodes = {}
      a.stats.critDmg = critDmg
    }
    expect(text('start1', on(1.59))).toBe('143% Damage') // (100% + 20% + 5%) x 1.14
    expect(text('start1', on(1.6))).toBe('148% Damage') // (100% + 20% + 10%) x 1.14
    expect(text('start4', on(1.25))).toContain('190% Damage') // (160% + 10%) x 1.12
    expect(text('unique1', on(2.29))).toContain('302% Damage')
    expect(text('unique1', on(2.3))).toContain('314% Damage') // (270% + 10%) x 1.12
    expect(text('start4-created', on(1.25))).toContain('190% Damage')
    expect(text('unique1-created', on(2.3))).toContain('314% Damage')
    expect(text('start4-ep5', on(2.3))).toContain('150% Extra Attack')
  })

  it("Retain: +X% adds up per Retain, Charged Shot IV's once; E2 counts on Retain cards", () => {
    expect(damage('unique1')).toBeCloseTo((3.024 + 0.2) * UNIT)
    expect(damage('unique1', { 'Times Retained': 2 })).toBeCloseTo((3.024 + 2.7 + 0.2) * UNIT)
    expect(damage('unique1-ep4', { 'Times Retained': 3 })).toBeCloseTo((4.032 + 2.4 + 0.2) * UNIT)
    expect(damage('start4-ep4', { 'Times Retained': 2 })).toBeCloseTo((2.016 + 1.6 + 0.2) * UNIT)
    expect(damage('unique1-created', { 'Times Retained': 1 })).toBeCloseTo((3.024 + 1.35 + 0.2) * UNIT)
    expect(damage('unique1-ep2', { Streak: 1 })).toBeCloseTo((3.024 + 1.35 + 0.2) * UNIT)
    // E2 stays off the Basic Launcher
    expect(damage('start1')).toBeCloseTo(1.368 * UNIT)
  })

  it('E4 raises the Ego skill by 50%, not by the upgrades', () => {
    const { a } = ownerBuild()
    a.rotation = [{ cardId: 'auto:ego-skill' }]
    expect(computeBuild(PRESETS, 'Beryl', a, settings).plays[0].nonCrit).toBeCloseTo(4 * UNIT)
  })

  it('Heavy Weapons Specialist brings the created cards, at the normal numbers', () => {
    const { a } = ownerBuild()
    a.deck.push({ id: 'h', preset: 'unique4' })
    const names = buildDeck(beryl, a).map((d) => d.card.name)
    expect(names).toEqual(expect.arrayContaining(['Opening Found (created)', 'Charged Shot (created)']))
    a.rotation = [{ cardId: 'auto:start4-created' }, { cardId: 'auto:unique1-created', stacks: { 'Times Retained': 1 } }]
    const { plays } = computeBuild(PRESETS, 'Beryl', a, settings)
    expect(plays[0].nonCrit).toBeCloseTo((1.792 + 0.2) * UNIT)
    expect(plays[1].nonCrit).toBeCloseTo((3.024 + 1.35 + 0.2) * UNIT)
  })

  it("Unlimited Firepower's buffs reach Beryl's Attack Cards", () => {
    const pick = (id: string) => (a: Build) => a.deck.push({ id: 'u', preset: id })
    const firepower = (id: string, stacks: RotationPlay['stacks'], extra: number) =>
      expect(damage('start1', stacks, pick(id))).toBeCloseTo((1.368 + extra) * UNIT)
    firepower('unique3', { 'Unlimited Firepower played': 1 }, 0.8)
    firepower('unique3-ep1', { 'Unlimited Firepower I played': 1 }, 1.2)
    firepower('unique3-ep2', { 'Unlimited Firepower II played this turn': 1 }, 0.8)
    firepower('unique3-ep3', { 'Unlimited Firepower III played': 1 }, 1.6)
    firepower('unique3-ep4', { 'Unlimited Firepower IV played': 1 }, 0.8)
    // V: "by 30%" multiplies the card %, always on
    expect(damage('start1', {}, pick('unique3-ep5'))).toBeCloseTo(1.368 * 1.3 * UNIT)
  })

  it('E6: Condense adds a 50% Extra Attack per stack on Attack Cards, max 3', () => {
    const condense = (stacks: number, id = 'start1') => play(id, { Condense: stacks }).triggered.reduce((n, t) => n + t.expected, 0)
    expect(condense(0)).toBe(0)
    expect(condense(1)).toBeCloseTo(0.5 * UNIT)
    expect(condense(3)).toBeCloseTo(1.5 * UNIT)
    expect(condense(5)).toBeCloseTo(1.5 * UNIT)
    // Skills and Opening Found V aren't Attack Cards
    expect(condense(3, 'start4-ep5')).toBe(0)
    // Below E6, nothing
    const below = play('start1', { Condense: 3 }, (a) => { a.egoLevel = 5 })
    expect(below.triggered).toEqual([])
  })

  it('Opening Found V is its own 150% Extra Attack, without Attack Card buffs', () => {
    const v = (change: (a: Build) => void = () => {}) => damage('start4-ep5', {}, change)
    expect(v()).toBeCloseTo(1.5 * UNIT)
    expect(v((a) => a.deck.push({ id: 'u', preset: 'unique3-ep5' }))).toBeCloseTo(1.5 * UNIT)
  })
})
