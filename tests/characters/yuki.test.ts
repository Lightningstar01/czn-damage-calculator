import { describe, expect, it } from 'vitest'
import { computeBuild, shownPct } from '../../src/engine/calc'
import { renderCardText } from '../../src/engine/cardText'
import { activeBuffs } from '../../src/engine/buffs'
import { PRESETS } from '../../src/data/presets'
import { newCharacterSave } from '../../src/store/save'
import { cardFromPreset, settings } from '../helpers'

describe('Yuki', () => {
  const yuki = PRESETS.characters.find((c) => c.name === 'Yuki')!
  const preset = (id: string) => yuki.cards!.find((p) => p.id === id)!
  // Owner's screenshots (2026-10-30): E0, Basic 1 (x1.02), Signature 6 (x1.12), 3-1 and 7 unlocked, 5-1 locked, Attack 830
  const ownerBuild = (attack = 830) => {
    const cs = newCharacterSave()
    const [a] = cs.builds
    Object.assign(a, { egoLevel: 0, basicLevel: 1, signatureLevel: 6 })
    a.stats.attack = attack
    a.presetSwitches['Yuki|p5-1-basic'] = false
    return { cs, a }
  }
  const atk = 830 * 0.35

  it("card text matches the owner's in-game screenshots", () => {
    const { a } = ownerBuild()
    const text = (id: string) => {
      const p = preset(id)
      const c = cardFromPreset(p, 'Order')
      const buffs = activeBuffs(PRESETS, 'Yuki', a, settings)
      return renderCardText(p.text, { egoLevel: a.egoLevel, nodeOn: () => true, pct: (base, fixed) => shownPct(base, c, a, yuki, buffs, settings, fixed) })
    }
    const single = 'If there is only a single target, increase Damage Amount by 50%'
    expect(text('ego-skill')).toBe('450% Damage to all enemies\nMove all Attack Cards of this unit in hand to the top of Draw Pile\n'
      + '+100% base Damage Amount for each card moved to top of Draw Pile')
    expect(text('start1')).toBe('102% Damage\nInspiration: Decrease Cost by 1')
    expect(text('start2')).toBe('224% Damage\nInspiration: Increase Damage Amount by 30%')
    expect(text('start3')).toBe('102% Shield')
    expect(text('unique1')).toBe(`258% Damage to all enemies\n${single}\nInspiration: Decrease Cost by 1`)
    expect(text('unique1-ep1')).toBe(`381% Damage to all enemies\n${single}\nInspiration: Decrease Cost by 1`)
    expect(text('unique1-ep3')).toBe(`258% Damage to all enemies\n${single}\nInspiration: Add 1 Hit`)
    expect(text('unique1-ep4')).toContain('459% Damage')
    expect(text('unique1-ep5')).toContain('414% Damage to all enemies')
    expect(text('unique2')).toContain('202% Damage')
    expect(text('unique2-ep1')).toContain('269% Damage')
    expect(text('unique2-ep4')).toContain('202% Damage')
    expect(text('unique2-ep5')).toBe('224% Damage\nInspiration: Add 1 Hit')
    expect(text('unique3')).toContain('120% Damage to all enemies')
    expect(text('unique4')).toBe('213% Damage to all enemies\nInspiration: Add 1 Hit')
  })

  it('Inspiration adds the hit and sets off Freezing Blade, skipped by Attack Card buffs; a Rapid Slash gets 30%', () => {
    const { a } = ownerBuild()
    a.deck.push({ id: 'ice', preset: 'unique4' }, { id: 'fb', preset: 'unique3' }, { id: 'rs', preset: 'start2' }, { id: 'ps', preset: 'start4' })
    a.rotation = [{ cardId: 'ice' }, { cardId: 'ice', stacks: { Inspiration: 1, 'Prepare to Subdue': 1 } }, { cardId: 'rs', stacks: { Inspiration: 1 } },
      { cardId: 'ice', hits: 5, stacks: { Inspiration: 1 } }]
    const [off, on, rapid, set] = computeBuild(PRESETS, 'Yuki', a, settings).plays
    const ice = 1.9 * 1.12 * atk
    expect(off.hits.length).toBe(1)
    expect(off.triggered).toEqual([])
    expect(on.hits.length).toBe(2)
    expect(on.hits[1].nonCrit).toBeCloseTo(ice * 1.4)
    expect(on.triggered[0].card.name).toBe('Freezing Blade (hit)')
    expect(on.triggered[0].nonCrit).toBeCloseTo(1.2 * atk)
    expect(rapid.hits[0].nonCrit).toBeCloseTo(2.2 * 1.02 * 1.3 * atk)
    expect(set.hits.length).toBe(5)
  })

  it('Potential 7: +5 at Attack 600, +1 per 20 above it, at most +10', () => {
    const flash = (attack: number) => {
      const { a } = ownerBuild(attack)
      a.deck.push({ id: 'fs', preset: 'unique1' })
      a.rotation = [{ cardId: 'fs' }]
      const r = computeBuild(PRESETS, 'Yuki', a, settings).plays[0].hits[0]
      return r.cardPct
    }
    expect(flash(599)).toBeCloseTo(2.2)
    expect(flash(600)).toBeCloseTo(2.25)
    expect(flash(640)).toBeCloseTo(2.27)
    expect(flash(830)).toBeCloseTo(2.3)
  })

  it('Flash Slash IV, Freezing Blade IV, the Ego skill per card and Sword Dance', () => {
    const { a } = ownerBuild()
    a.deck.push({ id: 'iv', preset: 'unique1-ep4' }, { id: 'fs', preset: 'unique1' }, { id: 'fb', preset: 'unique3-ep4' })
    a.rotation = [{ cardId: 'iv', stacks: { 'Cards Drawn this turn': 9 } }, { cardId: 'fs' }, { cardId: 'auto:ego-skill', stacks: { 'Cards moved to Draw Pile': 2 } }]
    const [iv, fs, ego] = computeBuild(PRESETS, 'Yuki', a, settings).plays
    expect(iv.hits[0].nonCrit).toBeCloseTo((4.1 * 1.12 + 1.5 * 5) * atk)
    // Summed multipliers: 50% single target + 50% All-Target
    expect(fs.hits[0].nonCrit).toBeCloseTo(2.3 * 1.12 * 2 * atk)
    expect(ego.hits[0].nonCrit).toBeCloseTo((4.5 + 2) * atk)
    a.egoLevel = 6
    a.rotation = [{ cardId: 'fs', stacks: { 'Sword Dance': 9, 'Swiftblade Flurry': 1 } }, { cardId: 'auto:ego-skill', stacks: { 'Cards moved to Draw Pile': 2 } }]
    const [e6, ego6] = computeBuild(PRESETS, 'Yuki', a, settings).plays
    // E5 adds 3 levels: Signature x1.18. 15% x 4 Sword Dance + 20% Swiftblade Flurry + 50% + 50%
    expect(e6.hits[0].nonCrit).toBeCloseTo(2.3 * 1.18 * (1 + 0.6 + 0.2 + 1) * atk)
    expect(ego6.hits[0].nonCrit).toBeCloseTo((4.5 + 3 + 1.5) * atk)
  })
})
