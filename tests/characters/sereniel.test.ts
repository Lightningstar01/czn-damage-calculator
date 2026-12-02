import { describe, expect, it } from 'vitest'
import { computeBuild, shownPct } from '../../src/engine/calc'
import { renderCardText } from '../../src/engine/cardText'
import { activeBuffs } from '../../src/engine/buffs'
import { PRESETS } from '../../src/data/presets'
import { newCharacterSave } from '../../src/store/save'
import { type Build, type RotationPlay } from '../../src/engine/types'
import { cardFromPreset, settings } from '../helpers'

describe('Sereniel', () => {
  const sereniel = PRESETS.characters.find((c) => c.name === 'Sereniel')!
  const preset = (id: string) => sereniel.cards!.find((p) => p.id === id)!
  // Owner's screenshots (2026-11-08): level 60, Attack 923, Critical 59.1% / 168.8%, Instinct 31%, E0, Basic level 1, Signature level 10,
  // 3-1 and 7 on, 5-1 locked
  const ownerBuild = () => {
    const cs = newCharacterSave()
    const [a] = cs.builds
    Object.assign(a, { egoLevel: 0, basicLevel: 1, signatureLevel: 10, potentialNodes: { '5-1': false } })
    Object.assign(a.stats, { attack: 923, defense: 199, health: 567, critChance: 0.591, critDmg: 1.688 })
    a.stats.elemDmg.Instinct = 0.31
    return { cs, a }
  }
  const damage = (id: string, play: Partial<RotationPlay> = {}, change: (a: Build) => void = () => {}) => {
    const { a } = ownerBuild()
    a.deck.push({ id: 'c', preset: id })
    change(a)
    a.rotation = [{ cardId: 'c', ...play }]
    return computeBuild(PRESETS, 'Sereniel', a, settings).plays[0].nonCrit
  }
  const text = (id: string, change: (a: Build) => void = () => {}) => {
    const { a } = ownerBuild()
    change(a)
    const p = preset(id)
    const c = cardFromPreset(p, 'Instinct')
    const buffs = activeBuffs(PRESETS, 'Sereniel', a, settings)
    return renderCardText(p.text, { egoLevel: a.egoLevel, nodeOn: (n) => a.potentialNodes?.[n] !== false, pct: (base, fixed) => shownPct(base, c, a, sereniel, buffs, settings, fixed) })
  }

  it("card text matches the owner's in-game screenshots", () => {
    expect(text('ego-skill')).toBe('500% Damage to all enemies\nMove all Homing Laser L from Exhaust Pile to hand')
    expect(text('start1')).toBe('102% Damage\n50% chance to create 1 Homing Laser L')
    expect(text('start3')).toBe('102% Shield')
    expect(text('start4')).toBe('144% Damage\n2 Afterglow\nOn Ravage, move from Graveyard to hand')
    expect(text('start4-ep1')).toBe('216% Damage\nOn Ravage, move to hand\nDestroy: Add 1 Hit(s)')
    expect(text('start4-ep2')).toBe('216% Damage\n3 Afterglow\nOn Ravage, move to hand')
    expect(text('start4-ep3')).toBe('270% Damage\n2 Afterglow\nCreate 2 Homing Laser L in Discard Pile')
    expect(text('start4-ep4')).toBe('144% Damage\n1 Afterglow\nOn Ravage or at the start of the turn, move to hand')
    expect(text('start4-ep5')).toBe('216% Damage\n2 Afterglow\nMove all Homing Laser L in Graveyard to hand')
    expect(text('unique1')).toBe('144% Damage\n0.5 Tenacity Damage\nIf the target is not Ravaged, proc 1 more time.')
    expect(text('unique1-ep1')).toContain('216% Damage\n1 Tenacity Damage')
    expect(text('unique1-ep2')).toContain('216% Damage\n+60% base Damage Amount')
    expect(text('unique1-ep3')).toBe('144% Damage\n2 Instinct Weakness\n+60% Damage Amount to Homing Laser for 1 turn(s)')
    expect(text('unique1-ep4')).toBe('144% Damage\nCreate 3 Homing Laser L in Draw Pile')
    expect(text('unique1-ep5')).toContain('[Unique]\nAt the end of the turn, 50% Damage to a random enemy')
    expect(text('unique3')).toBe('168% Damage × 4 to random enemies\n1 Tenacity Damage for each Hit')
    expect(text('unique3-ep1')).toContain('252% Damage × 4')
    expect(text('unique3-ep2')).toContain('[Retain]\n168% Damage × 4')
    expect(text('unique3-ep3')).toContain('168% Damage × 4')
    expect(text('unique3-ep4')).toContain('168% Damage to random enemies')
    expect(text('unique3-ep5')).toBe('[Weakness Attack]\n168% Damage × 4\nRavage: Activate effect 1 more time')
    expect(text('unique4')).toBe('180% Damage\nProc 3 Homing Laser in Draw Pile and Graveyard')
    expect(text('start4-plus')).toBe('[Exhaust 2]\n72% Damage\n1 Afterglow\nOn Ravage, move from Graveyard to hand')
    // Ego levels: E1's 5 procs, E3's 650% Death Halo; 5-1 on with Critical Chance 20%+: (100% + 10%) x 1.02
    expect(text('unique4', (a) => { a.egoLevel = 1 })).toContain('Proc 5 Homing Laser')
    expect(text('ego-skill', (a) => { a.egoLevel = 3 })).toContain('650% Damage')
    expect(text('start1', (a) => { a.potentialNodes = {} })).toContain('112% Damage')
  })

  it('Afterglow adds +100% on a Ravaged target only', () => {
    const plain = damage('start4', { ravaged: true })
    expect(damage('start4', { ravaged: true, stacks: { Afterglow: 1 } }) / plain).toBeCloseTo((1.44 + 1) / 1.44)
    expect(damage('start4', { stacks: { Afterglow: 1 } })).toBeCloseTo(damage('start4'))
  })

  it("Homing Laser I's Destroy adds a hit on a Ravaged target", () => {
    expect(damage('start4-ep1', { ravaged: true })).toBeCloseTo(2 * damage('start4-ep1'))
    // The play's own hit count still wins
    expect(damage('start4-ep1', { ravaged: true, hits: 1 })).toBeCloseTo(damage('start4-ep1'))
  })

  it("Plasma Missile II adds +60% base per decreased Tenacity, max 10", () => {
    const base = damage('unique1-ep2')
    expect(damage('unique1-ep2', { stacks: { 'Decreased Tenacity': 10 } }) / base).toBeCloseTo((2.16 + 6) / 2.16)
    expect(damage('unique1-ep2', { stacks: { 'Decreased Tenacity': 12 } })).toBeCloseTo(damage('unique1-ep2', { stacks: { 'Decreased Tenacity': 10 } }))
  })

  it("E6: +20% Weakness DMG, and 80% x the target's max Tenacity on an ally's Ravage", () => {
    const e6 = (a: Build) => { a.egoLevel = 6 }
    const withStat = damage('unique3-ep5', {}, e6)
    const without = damage('unique3-ep5', {}, (a) => { e6(a); a.presetSwitches['Sereniel|e6-weakness'] = false })
    expect(withStat / without).toBeCloseTo(1.45 / 1.25)
    const ravage = (count: number) => {
      const { a } = ownerBuild()
      e6(a)
      a.rotation = [{ cardId: 'auto:e6-ravage', stacks: { 'Max Tenacity of the target': count } }]
      return computeBuild(PRESETS, 'Sereniel', a, settings).plays[0].nonCrit
    }
    expect(ravage(5)).toBeGreaterThan(0)
    expect(ravage(5)).toBeCloseTo(5 * ravage(1))
  })
})
