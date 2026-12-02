// All presets: characters, partners, memory fragment sets and their effects (keep effect ids unique per owner).
// Effect value: as shown in-game. Stats: '16%' or '74'. Buffs: '+30%' = additive, '30%' = multiplicative,
// 'Weakness Attack' = Weakness DMG applies to matching cards. See docs/FORMULA.md for the rules.
//
// Characters and their cards are imported (scripts/import_cards.py -> kits/<slug>.json,
// generated: never edit by hand). Our additions (buffs, notes, corrections) go in characters/<slug>.ts, keyed by
// the imported card ids, so a re-import never overwrites them. Fragment sets (fragmentSets.ts) are entered by hand. Equipment pieces
// are imported too (scripts/import_equipment.py -> equipment-pieces.json), with our Effects for them in equipmentEffects.ts
// (equipment.ts merges the two), and partners (scripts/import_partners.py -> partners.json), with our reading of their passives in
// partners/<slug>.ts (partners.ts merges the two).
import type { CharacterAdditions, ImportedCharacter, PartnerAdditions, Presets } from '../engine/types'
import { EQUIP_FLAT, EQUIPMENT } from './equipment'
import { FRAGMENT_SETS } from './fragmentSets'
import { mergeCharacter } from './merge'
import { IMPORTED_PARTNERS, mergePartners } from './partners'

const bySlug = <T>(modules: Record<string, T>) =>
  Object.fromEntries(Object.entries(modules).map(([path, m]) => [path.replace(/^.*\/|\.\w+$/g, ''), m]))

export const IMPORTED: Record<string, ImportedCharacter> = bySlug(
  import.meta.glob<ImportedCharacter>(['./kits/*.json', '!./kits/_meta.json'], { eager: true, import: 'default' }))
export const ADDITIONS: Record<string, CharacterAdditions> = bySlug(
  import.meta.glob<CharacterAdditions>('./characters/*.ts', { eager: true, import: 'default' }))

export const PARTNER_ADDITIONS: Record<string, PartnerAdditions> = bySlug(
  import.meta.glob<PartnerAdditions>('./partners/*.ts', { eager: true, import: 'default' }))

export const PRESETS: Presets = {
  characters: Object.values(IMPORTED)
    .map((c) => mergeCharacter(c, ADDITIONS[c.slug]))
    .sort((a, b) => a.name.localeCompare(b.name)),
  partners: mergePartners(IMPORTED_PARTNERS, PARTNER_ADDITIONS),
  fragmentSets: FRAGMENT_SETS,
  equipment: EQUIPMENT,
  equipFlat: EQUIP_FLAT,
}
