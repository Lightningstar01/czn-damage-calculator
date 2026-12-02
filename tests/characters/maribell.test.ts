import { describe, expect, it } from 'vitest'
import { computeBuild, shownPct } from '../../src/engine/calc'
import { renderCardText } from '../../src/engine/cardText'
import { buildDeck } from '../../src/engine/deck'
import { activeBuffs } from '../../src/engine/buffs'
import { PRESETS } from '../../src/data/presets'
import { newBuff, newCharacterSave } from '../../src/store/save'
import { type Build, type RotationPlay } from '../../src/engine/types'
import { cardFromPreset, settings } from '../helpers'

const NODES_OFF = { '3-1': false, '5-1': false, '7': false }

describe('Maribell', () => {
  const maribell = PRESETS.characters.find((c) => c.name === 'Maribell')!
  const preset = (id: string) => maribell.cards!.find((p) => p.id === id)!
  // Owner's screenshots (2026-11-01): level 30, Attack 252, Defense 129, Health 281, E6, upgrades 6/16 (all from E3 and E5), 3-1, 5-1 and 7 locked
  const ownerBuild = () => {
    const cs = newCharacterSave()
    const [a] = cs.builds
    Object.assign(a, { egoLevel: 6, basicLevel: 0, signatureLevel: 0, potentialNodes: { ...NODES_OFF } })
    Object.assign(a.stats, { attack: 252, defense: 129, health: 281, critChance: 0, critDmg: 1.25 })
    return { cs, a }
  }
  const UNIT = (252 * 0.3 + 129 * 2.1) * 0.35
  const COUNTER = 'auto:counterattack'
  const damage = (id: string, play: Partial<RotationPlay> = {}, change: (a: Build) => void = () => {}, pick = id) => {
    const { a } = ownerBuild()
    a.deck.push({ id: 'c', preset: pick })
    change(a)
    a.rotation = [{ cardId: id === COUNTER ? COUNTER : 'c', ...play }]
    return computeBuild(PRESETS, 'Maribell', a, settings).plays[0].nonCrit
  }
  const text = (id: string, change: (a: Build) => void = () => {}) => {
    const { a } = ownerBuild()
    change(a)
    const p = preset(id)
    const c = cardFromPreset(p, 'Passion')
    const buffs = activeBuffs(PRESETS, 'Maribell', a, settings)
    return renderCardText(p.text, { egoLevel: a.egoLevel, nodeOn: (n) => a.potentialNodes?.[n] !== false, pct: (base, fixed) => shownPct(base, c, a, maribell, buffs, settings, fixed) })
  }

  it("card text matches the owner's in-game screenshots", () => {
    expect(text('ego-skill')).toBe('450% Shield')
    expect(text('start1')).toBe('112% Defense-Based Damage')
    expect(text('start2')).toBe('112% Shield')
    expect(text('start3')).toBe('246% Shield')
    expect(text('start4')).toBe('[Pulverize]\n157% Defense-Based Damage\n20% DMG-Based Shield\n1 Counterattack')
    expect(text('start4-ep1')).toBe('[Pulverize]\n235% Defense-Based Damage\n20% DMG-Based Shield\n1 Counterattack\nWhen Damage is inflicted, add 1 Counterattack')
    expect(text('start4-ep3')).toBe('[Pulverize]\n235% Defense-Based Damage to all enemies\n20% DMG-Based Shield\nGain Counterattack for each target Damaged')
    expect(text('start4-ep4')).toBe('[Pulverize]\n235% Defense-Based Damage\n20% DMG-Based Shield\nIncreases Damage Amount equal to 30% of Shield owned')
    expect(text('start4-ep5')).toBe('At the end of the turn, 1 Counterattack\n210% Defense-Based Damage to random enemies')
    expect(text('unique1')).toBe('[Pulverize]\n134% Defense-Based Damage\n100% DMG-Based Shield')
    expect(text('unique1-ep2')).toBe('[Pulverize]\n179% Defense-Based Damage\n100% DMG-Based Shield')
    expect(text('unique1-ep3')).toBe('[Pulverize]\n314% Defense-Based Damage\n100% DMG-Based Shield')
    expect(text('unique1-ep4')).toBe('[Pulverize]\n179% Defense-Based Damage\n+50% Damage Amount for each Counterattack of this unit')
    expect(text('unique2-ep3')).toBe('2 Counterattack\nAt the start of the turn, 2 Counterattack\n2 Crystallization')
    expect(text('unique2-ep5')).toBe('[Lead]\nAt the start of the turn, 2 Counterattack\n+20% Damage Amount to Counterattacks of this unit')
    expect(text('unique3')).toBe('112% Shield\n1 Counterattack\n1 Weaken to all enemies')
    expect(text('unique3-ep1')).toBe('168% Shield\n1 Counterattack\n2 Weaken to all enemies')
    expect(text('unique3-ep4')).toBe('At the end of the turn, Fixed Damage equal to 50% of Shield owned to the enemy with the lowest HP')
    expect(text('unique4')).toBe('[Pulverize]\nFixed Damage equal to 150% of Shield owned')
  })

  it('Ego levels and Potential nodes change the wording', () => {
    expect(text('ego-skill', (a) => { a.egoLevel = 3 })).toBe('350% Shield')
    expect(text('unique4', (a) => { a.egoLevel = 0 })).toBe('[Pulverize]\nFixed Damage equal to 100% of Shield owned')
    expect(text('start2', (a) => { delete a.potentialNodes!['3-1'] })).toBe('112% Shield\n1 Counterattack')
    // 5-1: (100% + 5%) x 1.12; at Health 600, (100% + 10%) x 1.12
    expect(text('start2', (a) => { delete a.potentialNodes!['5-1'] })).toBe('118% Shield')
    expect(text('start2', (a) => { delete a.potentialNodes!['5-1']; a.stats.health = 600 })).toBe('123% Shield')
  })

  it('card upgrades: E3 and E5 give the 1.12, Resolute Blitz V stays at 210%', () => {
    expect(damage('start1')).toBeCloseTo(1.12 * UNIT)
    expect(damage('start4')).toBeCloseTo(1.4 * 1.12 * UNIT)
    expect(damage('start4-ep5')).toBeCloseTo(2.1 * UNIT)
  })

  it('Shelter Strike: Fixed Damage = % x Shield owned, nothing else raises it but Pulverize', () => {
    expect(damage('unique4', { stacks: { 'Shield owned': 400 } })).toBeCloseTo(1.5 * 400)
    expect(damage('unique4', { stacks: { 'Shield owned': 400 } }, (a) => { a.egoLevel = 0 })).toBeCloseTo(400)
    expect(damage('unique4', { stacks: { 'Shield owned': 400, 'Target holding Shield': 1 } })).toBeCloseTo(1.5 * 1.2 * 400)
    expect(damage('unique4', { stacks: { 'Shield owned': 400, 'Target holding Shield': 1 } }, (a) => { a.egoLevel = 0 })).toBeCloseTo(1.2 * 400)
    expect(damage('unique4', { vulnerable: true, stacks: { 'Shield owned': 400 } })).toBeCloseTo(1.5 * 400)
  })

  it('Shelter Strike without Shield owned deals nothing, and says so', () => {
    const { a } = ownerBuild()
    a.deck.push({ id: 'c', preset: 'unique4' })
    a.rotation = [{ cardId: 'c' }]
    const r = computeBuild(PRESETS, 'Maribell', a, settings)
    expect(r.plays[0].nonCrit).toBe(0)
    expect(r.warnings.join()).toContain('Shield owned')
    expect(r.counterOptions[0].map((c) => c.name)).toContain('Shield owned')
  })

  it('with potentialFixed on, the text and the damage agree: E1\'s +50% comes after the upgrade', () => {
    const on = { ...settings, potentialFixed: true }
    const { a } = ownerBuild()
    a.deck.push({ id: 'c', preset: 'unique4' })
    a.rotation = [{ cardId: 'c', stacks: { 'Shield owned': 400 } }]
    expect(computeBuild(PRESETS, 'Maribell', a, on).plays[0].nonCrit).toBeCloseTo(1.62 * 400)
    const p = preset('unique4')
    const shown = renderCardText(p.text, { egoLevel: 6, nodeOn: () => false, pct: (base, fixed) => shownPct(base, cardFromPreset(p, 'Passion'), a, maribell, activeBuffs(PRESETS, 'Maribell', a, on), on, fixed) })
    expect(shown).toContain('162%')
  })

  it('a negative Shield owned from a hand-edited backup counts as 0', () => {
    expect(damage('unique4', { stacks: { 'Shield owned': -400 } })).toBe(0)
  })

  it('Shield owned counters are amounts, whatever they are called; the others are stacks', () => {
    const { a } = ownerBuild()
    a.deck.push({ id: 'c', preset: 'unique4' }, { id: 'd', preset: 'start4-ep4' }, { id: 'e', preset: 'start4' })
    a.rotation = [{ cardId: 'c' }, { cardId: 'd' }, { cardId: COUNTER }]
    const r = computeBuild(PRESETS, 'Maribell', a, settings)
    const amount = (i: number, name: string) => r.counterOptions[i].find((c) => c.name === name)?.amount
    expect(amount(0, 'Shield owned')).toBe(true)
    expect(amount(1, 'Shield owned')).toBe(true)
    expect(amount(2, 'Shield owned (first Counterattack)')).toBe(true)
    expect(amount(0, 'Target holding Shield')).toBeUndefined()
  })

  it('Flat damage is a number of its own: it counts with no stats, and a Fixed card adds it as it is', () => {
    const stacks = { 'Shield owned': 400 }
    const noStats = (a: Build) => { a.stats.attack = 0; a.stats.defense = 0 }
    expect(damage('start4-ep4', { stacks }, noStats)).toBeCloseTo(120)
    expect(damage('start4-ep4', { vulnerable: true, stacks }, noStats)).toBeCloseTo(120 * (1 + settings.vulnerable))
    const { a } = ownerBuild()
    a.deck.push({ id: 'c', preset: 'unique4' })
    a.rotation = [{ cardId: 'c', stacks }]
    a.buffs.push({ ...newBuff(), value: '5000', typeOverride: 'Flat', appliesTo: 'Shelter Strike' })
    expect(computeBuild(PRESETS, 'Maribell', a, settings).plays[0].nonCrit).toBeCloseTo(1.5 * 400 + 50)
    // In hand and on target stay the card's %
    const blitz = ownerBuild()
    blitz.a.deck.push({ id: 'c', preset: 'start4-ep4' })
    blitz.a.rotation = [{ cardId: 'c', stacks }]
    const hit = computeBuild(PRESETS, 'Maribell', blitz.a, settings).plays[0].hits[0]
    expect(hit.inHand).toBeCloseTo(2.1 * 1.12)
    expect(hit.flat?.value).toBeCloseTo(120)
  })

  it('Oh... I see. IV is a share of Shield owned too', () => {
    expect(damage('unique3-ep4', { stacks: { 'Shield owned': 400 } })).toBeCloseTo(200)
  })

  it('Resolute Blitz IV: 30% of Shield owned, added under the multipliers', () => {
    const base = 2.1 * 1.12 * UNIT
    expect(damage('start4-ep4')).toBeCloseTo(base)
    expect(damage('start4-ep4', { stacks: { 'Shield owned': 400 } })).toBeCloseTo(base + 120)
    expect(damage('start4-ep4', { stacks: { 'Shield owned': 400, 'Target holding Shield': 1 } })).toBeCloseTo((base + 120) * 1.2)
    expect(damage('start4-ep4', { vulnerable: true, stacks: { 'Shield owned': 400 } })).toBeCloseTo((base + 120) * (1 + settings.vulnerable))
  })

  it('Pulverize: +20% on a target holding Shield, only on Pulverize cards', () => {
    expect(damage('start4', { stacks: { 'Target holding Shield': 1 } })).toBeCloseTo(1.4 * 1.12 * 1.2 * UNIT)
    expect(damage('start4-ep5', { stacks: { 'Target holding Shield': 1 } })).toBeCloseTo(2.1 * UNIT)
  })

  it('Counterattack joins the deck with the cards that give it, as 150% or 300%, not raised by upgrades', () => {
    const { a } = ownerBuild()
    a.deck.push({ id: 'c', preset: 'unique1' })
    expect(buildDeck(maribell, a).map((i) => i.card.id)).not.toContain(COUNTER)
    a.deck.push({ id: 'd', preset: 'start4' })
    expect(buildDeck(maribell, a).map((i) => i.card.id)).toContain(COUNTER)
    expect(damage(COUNTER, {}, () => {}, 'start4')).toBeCloseTo(1.5 * UNIT)
    expect(damage(COUNTER, { stacks: { 'Completely blocked by Shield': 1 } }, () => {}, 'start4')).toBeCloseTo(3 * UNIT)
  })

  it("Wolves' Dome V: +20% on Counterattacks; MK.II IV: +50% per Counterattack owned", () => {
    expect(damage(COUNTER, {}, () => {}, 'unique2-ep5')).toBeCloseTo(1.7 * UNIT)
    expect(damage(COUNTER, { stacks: { 'Completely blocked by Shield': 1 } }, () => {}, 'unique2-ep5')).toBeCloseTo(3.2 * UNIT)
    expect(damage('unique1-ep4', { stacks: { 'Counterattack owned': 3 } })).toBeCloseTo((1.6 * 1.12 + 1.5) * UNIT)
    expect(damage('unique1-ep4', { stacks: { 'Counterattack owned': 20 } })).toBeCloseTo((1.6 * 1.12 + 5) * UNIT)
  })

  it('E6: the first Counterattack gains 20% of Shield owned', () => {
    const stacks = { 'Shield owned (first Counterattack)': 500 }
    expect(damage(COUNTER, { stacks }, () => {}, 'start4')).toBeCloseTo(1.5 * UNIT + 100)
    expect(damage(COUNTER, { stacks }, (a) => { a.egoLevel = 5 }, 'start4')).toBeCloseTo(1.5 * UNIT)
  })

  it('node 7: +5% on Attack Cards and Resolute Blitz V, +5% more at Health 800, not on Counterattacks or Fixed Damage', () => {
    const on = (health: number) => (a: Build) => { delete a.potentialNodes!['7']; a.stats.health = health }
    expect(damage('start1', {}, on(799))).toBeCloseTo((1.12 + 0.05) * UNIT)
    expect(damage('start1', {}, on(800))).toBeCloseTo((1.12 + 0.1) * UNIT)
    expect(damage('start4-ep5', {}, on(800))).toBeCloseTo((2.1 + 0.1) * UNIT)
    expect(damage(COUNTER, {}, on(800), 'start4')).toBeCloseTo(1.5 * UNIT)
    expect(damage('unique4', { stacks: { 'Shield owned': 400 } }, on(800))).toBeCloseTo(600)
  })
})
