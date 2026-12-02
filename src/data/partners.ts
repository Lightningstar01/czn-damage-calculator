// Partners: the imported ones (scripts/import_partners.py -> partners.json, generated: never edit by hand) merged with our reading of
// each passive (partners/<slug>.ts, keyed by the partner's name). The importer reads the lines with no condition ("Increase the assigned
// Combatant's Attack by 16%.", "+10% Damage Amount to 1-Cost or lower Attack Cards of the assigned Combatant."); every other line waits
// for a reading by hand, and until then the partner shows it as not counted.
import imported from './partners.json'
import { CLASSES, PARTNER_LEVELS, type CharClass, type Condition, type Effect,type PartnerAdditions, type PartnerPreset } from '../engine/types'

/** A partner as the import has it (partners.json). */
export interface ImportedPartner {
  name: string
  class: string
  rarity: string
  stats: { atk: number; def: number; hp: number }
  passive: { name: string; parts: string[][] }
  image?: string
  /** The lines the importer read, with their value at each passive level ('+' = Additive): a stat (`stat`), or a buff (`appliesTo`,
   * with `type`, `condition` and `vsVulnerable` when the line says so). */
  auto: AutoLine[]
  /** How many lines of the passive the importer didn't read: they need a reading by hand. */
  unread: number
}

export const IMPORTED_PARTNERS: ImportedPartner[] = imported.partners

export const partnerSlug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

const NOT_READ = 'the rest of its passive (not read yet)'

export interface AutoLine {
  id: string
  name: string
  values: string[]
  stat?: string
  appliesTo?: string
  type?: string
  condition?: string
  vsVulnerable?: boolean
}

const AUTO_STATS: readonly string[] = ['ATK%', 'DEF%']
const AUTO_TYPES: readonly string[] = ['Crit Chance']
const AUTO_CONDITIONS: readonly string[] = ['Always', 'Ravaged only']

/** A line the importer read, as an effect: undefined if it's one the site doesn't take (checkPartners says so). Class-limited, like
 * every partner effect, until the in-game test partner-class-parts says which part is. */
function autoEffect(a: AutoLine): Effect | undefined {
  const base = { id: a.id, name: a.name, category: 'Partner', value: a.values[0], levels: a.values, classLimited: true }
  if (a.stat) return AUTO_STATS.includes(a.stat) && !a.appliesTo ? { kind: 'Stat', ...base, stat: a.stat as 'ATK%' | 'DEF%' } : undefined
  if (!a.appliesTo || (a.type && !AUTO_TYPES.includes(a.type)) || (a.condition && !AUTO_CONDITIONS.includes(a.condition))) return undefined
  return {
    kind: 'Buff', ...base, appliesTo: a.appliesTo, hitScope: 'All hits', condition: (a.condition ?? 'Always') as Condition,
    ...(a.type ? { type: a.type as 'Crit Chance' } : {}), ...(a.vsVulnerable ? { vsVulnerable: true } : {}),
  }
}

export function mergePartners(list: ImportedPartner[], additions: Record<string, PartnerAdditions | undefined>): PartnerPreset[] {
  return list.map((p): PartnerPreset => {
    const add = additions[partnerSlug(p.name)]
    const own = add?.effects ?? []
    const auto = p.auto.flatMap((a) => autoEffect(a) ?? []).filter((e) => !own.some((o) => o.id === e.id))
    const notCounted = add ? add.notCounted : p.unread ? NOT_READ : undefined
    return {
      name: p.name, class: p.class as CharClass, rarity: p.rarity, baseHp: p.stats.hp, baseDef: p.stats.def, baseAtk: p.stats.atk,
      passive: p.passive, ...(p.image ? { image: p.image } : {}), effects: [...auto, ...own],
      ...(notCounted ? { notCounted } : {}), ...(add?.notes ? { notes: add.notes } : {}),
    }
  }).sort((a, b) => a.name.localeCompare(b.name))
}

const numbers = (s: string): string[] => s.match(/\d+(?:\.\d+)?/g) ?? []

/** What's wrong with the import or our readings (run by the tests): a class the site doesn't know, a plain line the site can't use, a
 * reading for a partner the import doesn't have (or a file without a default export), an effect id used twice, and an effect whose value
 * has a number but no value per passive level, or a level's value that isn't in that level's text. */
export function checkPartners(list: ImportedPartner[], additions: Record<string, PartnerAdditions | undefined>): string[] {
  const problems: string[] = []
  for (const p of list) {
    if (!(CLASSES as readonly string[]).includes(p.class)) problems.push(`partners.json: ${p.name} has the unknown class '${p.class}'`)
    for (const a of p.auto) if (!autoEffect(a)) problems.push(`partners.json: ${p.name}'s plain line '${a.id}' isn't one the site reads`)
  }
  for (const [slug, add] of Object.entries(additions)) {
    const p = list.find((x) => partnerSlug(x.name) === slug)
    if (!add) problems.push(`partners/${slug}.ts: no default export`)
    if (!p) problems.push(`partners/${slug}.ts: no partner '${slug}' in partners.json`)
    if (!add || !p) continue
    const ids = new Set(p.auto.map((a) => a.id).filter((id) => !add.effects.some((e) => e.id === id)))
    for (const e of add.effects) {
      if (ids.has(e.id)) problems.push(`partners/${slug}.ts: effect id '${e.id}' used twice on ${p.name}`)
      ids.add(e.id)
      if (e.category !== 'Partner') continue
      if (!e.levels) {
        if (numbers(e.value).length) problems.push(`partners/${slug}.ts: '${e.id}' has a number but no value per passive level (levels)`)
        continue
      }
      if (e.levels.length !== PARTNER_LEVELS) problems.push(`partners/${slug}.ts: '${e.id}' has ${e.levels.length} levels, not ${PARTNER_LEVELS}`)
      if (e.levels[0] !== e.value) problems.push(`partners/${slug}.ts: '${e.id}' has the value ${e.value}, not its level 1 value ${e.levels[0]}`)
      e.levels.forEach((v, i) => {
        const text = p.passive.parts.map((part) => part[i] ?? '').join('\n')
        if (!numbers(v).every((n) => numbers(text).includes(n))) problems.push(`partners/${slug}.ts: '${e.id}' at level ${i + 1} (${v}) isn't in that level's text`)
      })
    }
  }
  return problems
}
