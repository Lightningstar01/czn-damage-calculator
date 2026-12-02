// Partners: the import (src/data/partners.json) merged with our readings (src/data/partners/<slug>.ts), and the passive level.
import { describe, expect, it } from 'vitest'
import { checkPartners, IMPORTED_PARTNERS, mergePartners, type ImportedPartner } from '../../src/data/partners'
import { PARTNER_ADDITIONS, PRESETS } from '../../src/data/presets'
import { atPartnerLevel, findPartner, partnerLevel, presetStates } from '../../src/engine/buffs'
import type { PartnerAdditions } from '../../src/engine/types'
import { newBuild } from '../../src/store/save'

const marianne = () => findPartner(PRESETS, 'Marianne')!

describe('partners', () => {
  it('the import and our readings agree (classes, plain lines, one value per passive level found in its text)', () => {
    expect(checkPartners(IMPORTED_PARTNERS, PARTNER_ADDITIONS)).toEqual([])
  })

  it('52 released partners (unreleased ones are left out, owner 2026-12-02), each with its icon, stats and a passive of 2 parts x 5 levels', () => {
    expect(PRESETS.partners).toHaveLength(52)
    for (const p of PRESETS.partners) {
      expect(p.image).toBe(`partners/${p.name.toLowerCase()}.webp`)
      expect(p.passive?.parts.map((part) => part.length)).toEqual([5, 5])
    }
  })

  it("Marianne keeps her switches' ids, her stats (level 60, every ascension) and reads in full", () => {
    const p = marianne()
    expect(p.effects.map((e) => e.id).sort()).toEqual(['atk', 'basic-weak', 'ravaged', 'weak'])
    expect([p.baseAtk, p.baseDef, p.baseHp]).toEqual([155, 5, 144])
    expect(p.notCounted).toBeUndefined()
  })

  it('a plain stat line becomes an effect with its value at each level; the rest of the passive shows as not read', () => {
    const p = findPartner(PRESETS, 'Scarlet')!
    const atk = p.effects.find((e) => e.id === 'atk')!
    expect(atk).toMatchObject({ kind: 'Stat', stat: 'ATK%', value: '16%', classLimited: true, levels: ['16%', '18%', '20%', '22%', '24%'] })
    expect(p.notCounted).toBe('the rest of its passive (not read yet)')
  })

  it('"Damage Amount" in a plain line is a multiplicative buff on every hit', () => {
    const both = PRESETS.partners.filter((p) => p.effects.some((e) => e.id === 'dmg'))
    expect(both).toHaveLength(2)
    for (const p of both) expect(p.effects.find((e) => e.id === 'dmg')).toMatchObject({ kind: 'Buff', appliesTo: 'ALL', condition: 'Always' })
  })

  it('a line aimed at a group of cards, or at Ravaged / Vulnerable targets, is read too; "+" makes it Additive (owner, 2026-12-02)', () => {
    const effect = (name: string, id: string) => findPartner(PRESETS, name)!.effects.find((e) => e.id === id)
    // "Increase Damage Amount of the assigned Combatant's Bullet cards by 10%.": no "+", Multiplicative
    expect(effect('Akad', 'dmg-bullet-cards')).toMatchObject({ kind: 'Buff', value: '10%', appliesTo: 'Bullet', condition: 'Always', classLimited: true,
      levels: ['10%', '13%', '15%', '18%', '20%'] })
    // "+10% Damage Amount to 1-Cost or lower Attack Cards of the assigned Combatant."
    expect(effect('Lillian', 'dmg-1-cost-or-lower-attack-cards')).toMatchObject({ value: '+10%', appliesTo: 'Attack & 0-cost/1-cost' })
    expect(effect('Janet', 'crit-1-cost-or-lower-attack-cards')).toMatchObject({ type: 'Crit Chance', value: '+9%' })
    expect(effect('Peko', 'dmg-attack-cards-ravaged')).toMatchObject({ value: '20%', appliesTo: 'Attack', condition: 'Ravaged only' })
    expect(effect('Wilhelmina', 'def-dmg-attack-cards-vulnerable')).toMatchObject({ value: '+10%', appliesTo: 'Defense-Based & Attack', vsVulnerable: true })
    expect(effect('Eunie', 'atk')).toMatchObject({ kind: 'Stat', stat: 'ATK%', value: '16%' }) // "Increase Attack of the assigned Combatant by 16%."
    // Whose Extra Attacks isn't said: left for reading by hand
    expect(findPartner(PRESETS, 'Tina')!.effects.map((e) => e.id)).toEqual(['atk'])
  })

  it('an imported line the site cannot take is refused', () => {
    const imp = (auto: ImportedPartner['auto']): ImportedPartner => ({ name: 'Test', class: 'Striker', rarity: 'SR', stats: { atk: 1, def: 2, hp: 3 },
      passive: { name: 'X', parts: [['a'], ['b']] }, auto, unread: 0 })
    const values = ['1%', '2%', '3%', '4%', '5%']
    expect(checkPartners([imp([{ id: 'hp', name: 'Health', stat: 'HP%', values }])], {})).toHaveLength(1)
    expect(checkPartners([imp([{ id: 'x', name: 'X', appliesTo: 'Attack', type: 'Card %', values }])], {})).toHaveLength(1)
    expect(checkPartners([imp([{ id: 'x', name: 'X', appliesTo: 'Attack', type: 'Crit Chance', values }])], {})).toEqual([])
  })

  it('our reading replaces the plain line with the same id', () => {
    const imp: ImportedPartner = { name: 'Test', class: 'Striker', rarity: 'SR', stats: { atk: 1, def: 2, hp: 3 },
      passive: { name: 'X', parts: [['a'], ['b']] }, auto: [{ id: 'atk', name: 'Attack', stat: 'ATK%', values: ['10%', '11%', '12%', '13%', '14%'] }], unread: 1 }
    const add: PartnerAdditions = { effects: [{ kind: 'Stat', id: 'atk', name: 'Mine', category: 'Partner', stat: 'ATK%', value: '10%' }] }
    const [p] = mergePartners([imp], { test: add })
    expect(p.effects.map((e) => e.name)).toEqual(['Mine'])
    expect(p.notCounted).toBeUndefined() // a reading covers the whole passive
    expect(mergePartners([imp], {})[0].notCounted).toBe('the rest of its passive (not read yet)')
  })

  it('a reading whose level value is not in that level\'s text, or with a number but no levels, is refused', () => {
    const imp = IMPORTED_PARTNERS.find((p) => p.name === 'Marianne')!
    const wrong: PartnerAdditions = { effects: [
      { kind: 'Stat', id: 'weak', name: 'W', category: 'Partner', stat: 'Weakness DMG', value: '5%', levels: ['5%', '10%', '15%', '20%', '99%'] },
      { kind: 'Stat', id: 'flat', name: 'F', category: 'Partner', stat: 'Weakness DMG', value: '5%' },
    ] }
    expect(checkPartners([imp], { marianne: wrong })).toEqual([
      "partners/marianne.ts: 'weak' at level 5 (99%) isn't in that level's text",
      "partners/marianne.ts: 'flat' has a number but no value per passive level (levels)",
    ])
    expect(checkPartners([imp], { nobody: { effects: [] } })).toEqual(["partners/nobody.ts: no partner 'nobody' in partners.json"])
  })
})

describe('passive level', () => {
  it('picks each effect\'s value at the level; a missing or odd level counts as 1', () => {
    const e = marianne().effects
    expect(atPartnerLevel(e, 5).find((x) => x.id === 'atk')!.value).toBe('24%')
    expect(atPartnerLevel(e, 3).find((x) => x.id === 'ravaged')!.value).toBe('23%')
    expect(atPartnerLevel(e, undefined).find((x) => x.id === 'weak')!.value).toBe('5%')
    expect([partnerLevel(0), partnerLevel(6), partnerLevel(2.5), partnerLevel(4)]).toEqual([1, 1, 1, 4])
  })

  it("the build's level reaches its preset switches", () => {
    const b = { ...newBuild('A'), partner: 'Marianne', partnerLevel: 4 }
    const s = presetStates(PRESETS, 'Mei Lin', b).find((x) => x.owner === 'Marianne' && x.effect.id === 'weak')!
    expect(s.effect.value).toBe('20%')
    expect(s.key).toBe('Marianne|weak') // the switch key doesn't change with the level
  })
})
