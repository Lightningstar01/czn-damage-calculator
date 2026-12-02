// Equipment: the imported pieces (scripts/import_equipment.py -> equipment-pieces.json, generated: never edit by hand) merged with
// our Effects for them (equipmentEffects.ts) and where they're found (equipmentSources.ts), both keyed by the piece ids, and the flat
// stat each slot gives.
import imported from './equipment-pieces.json'
import { EQUIPMENT_EFFECTS } from './equipmentEffects'
import { EQUIPMENT_SOURCES } from './equipmentSources'
import { EQUIP_RARITIES, EQUIP_SLOTS, type EquipmentAdditions, type EquipmentPreset, type EquipRarity, type EquipSlot } from '../engine/types'

/** The flat stat of a piece at its top level (5), per slot and rarity (owner, 2026-11-11: always the rarity's, whatever the piece).
 * The levels' Legendary values, which Rare has x0.9 and Mythic x1.1 of: Weapon: Attack (Rare 25/41/56/67/74, Legendary
 * 28/45/62/74/82, Mythic 31/50/68/81/90). Armor: Defense (9/15/21/24/28, 10/17/23/27/31, 11/19/25/30/34). Trinket: Health
 * (20/37/54/66/75, 22/41/60/73/83, 24/45/66/80/91). */
export const EQUIP_FLAT: Record<EquipSlot, Record<EquipRarity, number>> = {
  weapon: { Rare: 74, Legendary: 82, Mythic: 90 },
  armor: { Rare: 28, Legendary: 31, Mythic: 34 },
  trinket: { Rare: 75, Legendary: 83, Mythic: 91 },
}

/** A piece as the import has it (equipment-pieces.json). */
export interface ImportedPiece {
  id: string
  name: string
  /** 'Weapon' / 'Armor' / 'Trinket'. */
  slot: string
  rarity: string
  text: string
  image?: string
}

/** Where a piece is found (equipmentSources.ts). */
export type EquipmentSource = { source: string, seasonal?: true }

export const IMPORTED_EQUIPMENT: ImportedPiece[] = imported.pieces

export function mergeEquipment(pieces: ImportedPiece[], additions: Record<string, EquipmentAdditions>,
  sources: Record<string, EquipmentSource> = EQUIPMENT_SOURCES): EquipmentPreset[] {
  return pieces.map((p) => ({
    id: p.id, name: p.name, slot: p.slot.toLowerCase() as EquipSlot, rarity: p.rarity as EquipRarity, text: p.text,
    ...(sources[p.id] ? { source: sources[p.id].source } : {}), ...(sources[p.id]?.seasonal ? { seasonal: true } : {}),
    ...(p.image ? { image: p.image } : {}),
    effects: additions[p.id]?.effects ?? [],
    ...(additions[p.id]?.triggers ? { triggers: additions[p.id].triggers } : {}),
    ...(additions[p.id]?.notCounted ? { notCounted: additions[p.id].notCounted } : {}),
  })).sort((a, b) => a.name.localeCompare(b.name))
}

export const EQUIPMENT: EquipmentPreset[] = mergeEquipment(IMPORTED_EQUIPMENT, EQUIPMENT_EFFECTS)

/** What's wrong with the import or our additions (run by the tests): a slot or rarity the site doesn't know, an id or a name used
 * twice (the picker and the Results labels tell pieces apart by name), additions or a source for a piece the import doesn't have, an
 * effect id used twice on a piece, a category other than Equipment, and a trigger that isn't one more hit of the wearer's played card. */
export function checkEquipment(pieces: ImportedPiece[], additions: Record<string, EquipmentAdditions>,
  sources: Record<string, EquipmentSource> = {}): string[] {
  const problems: string[] = []
  const taken = new Set<string>()
  for (const p of pieces) {
    if (!(EQUIP_SLOTS as readonly string[]).includes(p.slot.toLowerCase())) problems.push(`equipment-pieces.json: ${p.id} (${p.name}) has the unknown slot '${p.slot}'`)
    if (!(EQUIP_RARITIES as readonly string[]).includes(p.rarity)) problems.push(`equipment-pieces.json: ${p.id} (${p.name}) has the unknown rarity '${p.rarity}'`)
    for (const key of [p.id, p.name]) {
      if (taken.has(key)) problems.push(`equipment-pieces.json: '${key}' is used twice`)
      taken.add(key)
    }
  }
  for (const id of Object.keys(sources)) {
    if (!pieces.some((p) => p.id === id)) problems.push(`equipmentSources.ts: no piece '${id}' in equipment-pieces.json`)
  }
  for (const [id, a] of Object.entries(additions)) {
    const piece = pieces.find((p) => p.id === id)
    if (!piece) {
      problems.push(`equipmentEffects.ts: no piece '${id}' in equipment-pieces.json`)
      continue
    }
    const ids = new Set<string>()
    for (const e of a.effects ?? []) {
      if (ids.has(e.id)) problems.push(`equipmentEffects.ts: effect id '${e.id}' used twice on ${id} (${piece.name})`)
      ids.add(e.id)
      if (e.category !== 'Equipment') problems.push(`equipmentEffects.ts: effect '${e.id}' on ${id} (${piece.name}) has the category '${e.category}', not Equipment`)
    }
    // A piece has no cards, so its triggers can only repeat the played card; own: the wearer's plays (no piece's text reaches further yet)
    for (const t of a.triggers ?? []) {
      if (!t.repeat || !t.own || t.card !== id) problems.push(`equipmentEffects.ts: a trigger on ${id} (${piece.name}) must have repeat, own and card '${id}'`)
      if (t.chance !== undefined && (t.chance <= 0 || t.chance > 1)) problems.push(`equipmentEffects.ts: a trigger on ${id} (${piece.name}) has the chance ${t.chance}, not a share of 1`)
    }
  }
  return problems
}
