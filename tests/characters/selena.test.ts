import { describe, expect, it } from 'vitest'
import { computeBuild, shownPct } from '../../src/engine/calc'
import { renderCardText } from '../../src/engine/cardText'
import { activeBuffs } from '../../src/engine/buffs'
import { PRESETS } from '../../src/data/presets'
import { newCharacterSave } from '../../src/store/save'
import { cardFromPreset, settings } from '../helpers'

describe('Selena', () => {
  const selena = PRESETS.characters.find((c) => c.name === 'Selena')!
  const preset = (id: string) => selena.cards!.find((p) => p.id === id)!
  // Owner's screenshots (2026-10-28): E6, Basic and Unique 6/16 (0 + 6 from E3 and E5: x1.12), 3-1, 5-1 and 7 locked
  const ownerBuild = () => {
    const cs = newCharacterSave()
    const [a] = cs.builds
    Object.assign(a, { egoLevel: 6 })
    a.stats.attack = 100
    a.presetSwitches['Selena|p5-1-fire'] = false
    return { cs, a }
  }

  it("card text matches the owner's in-game screenshots", () => {
    const { a } = ownerBuild()
    const text = (id: string) => {
      const p = preset(id)
      const c = cardFromPreset(p, 'Passion')
      const buffs = activeBuffs(PRESETS, 'Selena', a, settings)
      return renderCardText(p.text, { egoLevel: a.egoLevel, nodeOn: () => true, pct: (base, fixed) => shownPct(base, c, a, selena, buffs, settings, fixed) })
    }
    expect(text('ego-skill')).toBe('350% Damage\n4 Mark')
    expect(text('start1')).toBe('112% Piercing Damage')
    expect(text('start3')).toBe('112% Shield')
    expect(text('unique1')).toBe('168% Damage\nAttunement: 1 Mark to a random enemy')
    expect(text('unique1-ep1')).toBe('112% Damage\nAttunement: 300% Damage to a random enemy')
    expect(text('unique1-ep3')).toBe('168% Shield\n2 Mark to all enemies')
    expect(text('unique2')).toBe('134% Damage to all enemies, 1 Passion Weakness')
    expect(text('unique3-ep1')).toBe('252% Shield\n3 Tenacity Damage')
    expect(text('unique3-ep2')).toContain('168% Damage')
    expect(text('unique4')).toBe('[Unique / Initiation]\n+80% Mark Damage')
  })

  it('Mark: every Attack Card play with Mark adds her 100% Extra Attack (+80% Sniper, +20% E2) and E6 30% of 100%', () => {
    const { a } = ownerBuild()
    a.deck.push({ id: 'ef', preset: 'start1' }, { id: 'sd', preset: 'unique4' }, { id: 'hps', preset: 'start4-ep3' }, { id: 'sk', preset: 'start4' })
    a.rotation = [{ cardId: 'ef', stacks: { Mark: 2 } }, { cardId: 'ef' }, { cardId: 'ef', stacks: { Mark: 1, 'High-Power Scope III': 1 } },
      { cardId: 'sk', stacks: { Mark: 1 } }, { cardId: 'auto:ego-skill', stacks: { Mark: 1 } }]
    const r = computeBuild(PRESETS, 'Selena', a, settings)
    const own = 1.12 * 100 * 0.35
    expect(r.plays[0].triggered.map((t) => t.card.name)).toEqual(['Mark', 'Mark (E6 Extra Attack)'])
    expect(r.plays[0].triggered[0].nonCrit).toBeCloseTo((1 + 0.8 + 0.2) * 35)
    expect(r.plays[0].triggered[1].nonCrit).toBeCloseTo(0.3 * 35)
    expect(r.plays[0].nonCrit).toBeCloseTo(own + 2 * 35 + 0.3 * 35)
    expect(r.plays[1].triggered).toEqual([])
    // High-Power Scope III: +50% Mark Damage on that turn's plays
    expect(r.plays[2].triggered[0].nonCrit).toBeCloseTo(2.5 * 35)
    // A Skill card doesn't activate Mark; the Ego skill, an Attack Card, does
    expect(r.plays[3].triggered).toEqual([])
    expect(r.plays[4].triggered.map((t) => t.card.name)).toEqual(['Mark', 'Mark (E6 Extra Attack)'])
    expect(r.plays[4].nonCrit).toBeCloseTo((3 + 0.5) * 35 + 2 * 35 + 0.3 * 35)
  })

  it('Coordinated Attacks: Drone Bombing V on Passion Attack Cards, IV on Weakness Attacks; Target Spotted I Attunement play', () => {
    const { a } = ownerBuild()
    a.egoLevel = 0
    a.deck.push({ id: 'ef', preset: 'start1' }, { id: 'db5', preset: 'unique2-ep5' }, { id: 'db', preset: 'unique2' },
      { id: 'db4', preset: 'unique2-ep4' }, { id: 'ts1', preset: 'unique1-ep1' })
    a.rotation = [{ cardId: 'ef' }, { cardId: 'ef', stacks: { 'Drone Bombing IV': 1 } },
      { cardId: 'ef', stacks: { 'Drone Bombing IV': 1, 'Passion Weakness': 1 } }, { cardId: 'auto:ts-attunement' }]
    const r = computeBuild(PRESETS, 'Selena', a, settings)
    expect(r.plays[0].triggered.map((t) => [t.card.name, t.nonCrit])).toEqual([['Coordinated Attack (Drone Bombing V)', 0.5 * 35]])
    expect(r.plays[1].triggered).toHaveLength(1)
    // Passion Weakness makes Passion hits Weakness Attacks (x1.25, the Coordinated Attacks too); that sets off Drone Bombing IV
    expect(r.plays[2].nonCrit).toBeCloseTo(1.25 * 35 + 0.5 * 1.25 * 35 + 1.25 * 35)
    // An effect's damage: no card upgrade, and it sets off no Attack Card trigger
    expect(r.plays[3].nonCrit).toBeCloseTo(3 * 35)
    expect(r.plays[3].triggered).toEqual([])
  })
})
