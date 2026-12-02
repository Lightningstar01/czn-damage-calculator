// Which stat boosts and buffs are active for a build, and which buffs match a card.
import { buildDeck, deckPresets, teammateDeck } from './deck'
import { CARD_TYPES, EQUIP_SLOTS, PARTNER_LEVELS } from './types'
import type {
  BuffEffect, BuffType, Build, Card, CardPreset, CharacterPreset, Condition, Effect, EquipmentPreset, EquipRarity, EquipSlot, Equipment,
  FragmentSetPreset, HitScope, LiveBuild, PartnerPreset, Presets, ScreenStats, Settings, StatEffect, StatName, Switch,
} from './types'

/** Where a number came from, for the "tap a chip" breakdown. */
export interface Source {
  label: string
  value: number
  /** How the value is shown: '%' (fraction) or 'flat'. */
  unit: '%' | 'flat' | 'x'
  /** Only counts once the card targets the enemy (a 'Ravaged only' buff such as Ember, or an onTarget effect), so not in the in-hand card %. */
  onTarget?: boolean
  /** A Multiplicative buff that also raises Fixed DoT hits (BuffEffect.fixedDot). */
  fixedDot?: boolean
}

/** A typed number: a comma between digits separates thousands ('1,272' -> 1272, as the game shows it), a dot is the decimal point
 * (owner, 2026-11-03); undefined if it isn't one ('12,5', 'abc', ''). */
export function readNumber(text: string): number | undefined {
  const t = text.trim()
  if (!/\d/.test(t) || !/^[+-]?(\d{1,3}(,\d{3})+|\d*)(\.\d*)?$/.test(t)) return undefined
  return Number(t.replace(/,/g, ''))
}

/** A value's number without its leading '+' and trailing '%'. */
const valueNumber = (text: string) => readNumber(text.trim().replace(/^\+/, '').replace(/%$/, ''))

/** Stats kept as a share (0.16 = 16%): all but Flat ATK / Flat DEF / Flat HP. */
export const statIsPct = (stat: StatName) => !stat.startsWith('Flat')

/** Stat value as typed, undefined if it can't be read. A % stat reads a plain number as a % too (owner, 2026-11-03): '16%' and '16'
 * -> 0.16 for ATK%; a flat stat: '74' -> 74, and a '%' can't be read there. */
export function readStatValue(stat: StatName, text: string): number | undefined {
  const pct = statIsPct(stat)
  if (!pct && text.includes('%')) return undefined
  const n = valueNumber(text)
  return n === undefined ? undefined : pct ? n / 100 : n
}

export const parseStatValue = (stat: StatName, text: string): number => readStatValue(stat, text) ?? 0

/** Buff value as typed, undefined if it can't be read: '+30%' -> 0.3, '30%' -> 0.3, '30' -> 0.3. */
export const readBuffValue = (text: string): number | undefined => {
  const n = valueNumber(text)
  return n === undefined ? undefined : n / 100
}

/** 'Weakness Attack' -> 0, like a value that can't be read. */
export const parseBuffValue = (text: string): number => readBuffValue(text) ?? 0

/** Whether a typed value can be read (an empty one is a plain 0). */
export const statReadable = (stat: StatName, text: string) => !text.trim() || readStatValue(stat, text) !== undefined
export const buffReadable = (text: string, override: BuffType | '' = '') =>
  !text.trim() || buffType(text, override) === 'Weakness Attack' || readBuffValue(text) !== undefined

/** Threshold stats kept as a share (0.6 = 60%), shown as a %. */
export const thresholdIsPct = (stat: BuffEffect['thresholdStat']) => stat === 'Critical Chance' || stat === 'Critical Damage' || stat === 'Extra Damage' || stat === 'Damage over Time'

/** A preset buff's value for its owner: its own value (0 below thresholdMin), plus its thresholdBonus when the owner's stats-screen Attack
 * (or Defense / Health / Critical Chance / Critical Damage / Extra Damage / Damage over Time, with thresholdStat) is above the threshold (once, or for every `every` above it up to `max`).
 * stats: the owner's ("If Mei Lin's Attack is 500 or higher"), not the receiver's; without them no threshold is met. */
export function presetBuffValue(e: BuffEffect, stats: ScreenStats | undefined): { value: number; bonus: boolean } {
  const atk = !stats ? -Infinity : e.thresholdStat === 'Defense' ? stats.defense : e.thresholdStat === 'Health' ? stats.health
    : e.thresholdStat === 'Critical Chance' ? stats.critChance : e.thresholdStat === 'Critical Damage' ? stats.critDmg
    : e.thresholdStat === 'Extra Damage' ? stats.extraDmg : e.thresholdStat === 'Damage over Time' ? stats.dotDmg : stats.attack
  if (e.thresholdMin !== undefined && atk < e.thresholdMin) return { value: 0, bonus: false }
  const ab = e.thresholdBonus
  const bonus = !!ab && (ab.orEqual ? atk >= ab.above : atk > ab.above)
  let extra = bonus ? parseBuffValue(ab!.value) : 0
  if (bonus && ab!.every) {
    // + 1e-9: a stat exactly on a step counts it (Critical Chance 50% over 40% every 5% is 2 steps, not 1.9999)
    extra *= Math.floor((atk - ab!.above) / ab!.every + 1e-9)
    if (ab!.max) extra = Math.min(extra, parseBuffValue(ab!.max))
  }
  return { value: parseBuffValue(e.value) + extra, bonus: extra > 0 }
}

/** '+X%' = Additive, 'X%' = Multiplicative (owner's rule), 'Weakness Attack' = Weakness DMG applies. */
export function buffType(text: string, override: BuffType | '' = ''): BuffType {
  if (override) return override
  const t = text.trim()
  if (t.replace(/\s+/g, ' ').toUpperCase() === 'WEAKNESS ATTACK') return 'Weakness Attack'
  return t.startsWith('+') ? 'Additive' : 'Multiplicative'
}

/** Effective stacks of a switch: true = default stacks, a number = that many, false/0 = off. */
export function switchStacks(sw: Switch | undefined, defaultStacks = 1): number {
  if (sw === true) return defaultStacks || 1
  if (typeof sw === 'number' && Number.isFinite(sw)) return Math.max(0, sw)
  return 0
}

export interface ActiveStat {
  label: string
  stat: StatName
  value: number
  stacks: number
  unit: '%' | 'flat'
}

export interface ActiveBuff {
  label: string
  type: BuffType
  value: number
  stacks: number
  appliesTo: string
  hitScope: HitScope
  condition: Condition
  /** Per-play counter that sets the stacks (filled in per play by the engine). */
  counter?: string
  maxStacks?: number
  /** See BuffEffect.onTarget. */
  onTarget?: boolean
  /** See BuffEffect.perCardCost. */
  perCardCost?: boolean
  /** See BuffEffect.sharedCap. */
  sharedCap?: { group: string; max: number }
  /** See BuffEffect.fixedDot. */
  fixedDot?: boolean
  /** See BuffEffect.weakness. */
  weakness?: boolean
  /** See BuffEffect.afterFirst. */
  afterFirst?: boolean
  /** See BuffEffect.vsVulnerable. */
  vsVulnerable?: boolean
  /** See BuffEffect.firstOnly. */
  firstOnly?: boolean
  /** See BuffEffect.everyNth. */
  everyNth?: number
  /** See BuffEffect.minStacks. */
  minStacks?: number
}

/** Why a preset effect is (in)active for a build — shown greyed out in the UI. */
export interface PresetState {
  owner: string
  ownerKind: 'Character' | 'Partner' | 'Memory Fragment' | 'Card' | 'Equipment'
  effect: Effect
  /** Class-limited partner effect with a class mismatch. */
  classBlocked: boolean
  /** Stat already on the stats screen: shown for reference, not added. */
  onStatsScreen: boolean
  /** Needs a higher Manifest Ego level than the build has, or is replaced at the build's level (egoBelow). */
  egoLocked: boolean
  /** Comes from a Potential node that's switched off (Setup > Potentials). */
  nodeLocked: boolean
  /** A "(cannot stack)" effect that another combatant's copy already gives: switched on, but not counted again. */
  doubled?: boolean
  /** The stats of whoever owns the effect, read by its thresholds; missing for a teammate without a linked build. */
  ownerStats?: ScreenStats
  stacks: number
  /** Card preset id, for effects of a deck card. */
  cardId?: string
  /** Team slot (0-based) for a teammate's effect; undefined = the build's own character. */
  teammate?: number
  /** The teammate's character name (teammate effects only). */
  teammateName?: string
  /** Key in Build.presetSwitches. */
  key: string
}

export function findCharacter(presets: Presets, name: string): CharacterPreset | undefined {
  return presets.characters.find((c) => c.name === name)
}

export function findPartner(presets: Presets, name: string): PartnerPreset | undefined {
  return presets.partners.find((p) => p.name === name)
}

/** The passive level a build or teammate has (1 when missing or out of range: what saves before levels counted). */
export function partnerLevel(level: number | undefined): number {
  return level !== undefined && Number.isInteger(level) && level >= 1 && level <= PARTNER_LEVELS ? level : 1
}

/** A partner's effects at a passive level: each effect with `levels` takes that level's value. */
export function atPartnerLevel(effects: Effect[], level: number | undefined): Effect[] {
  const i = partnerLevel(level) - 1
  return effects.map((e) => e.levels?.[i] ? { ...e, value: e.levels[i] } : e)
}

export function findFragmentSet(presets: Presets, name: string): FragmentSetPreset | undefined {
  return presets.fragmentSets.find((f) => f.name === name)
}

/** The build's distinct memory fragment sets (a set picked twice counts once). */
export function buildFragmentSets(presets: Presets, build: Build): FragmentSetPreset[] {
  return distinctSets(presets, build.fragments ?? [])
}

function distinctSets(presets: Presets, fragments: string[]): FragmentSetPreset[] {
  const names = [...new Set(fragments.filter(Boolean))]
  return names.map((n) => findFragmentSet(presets, n)).filter((f): f is FragmentSetPreset => !!f)
}

/** Fragment pieces the build's picked sets use (every pick counts, so a set picked twice is over-counted on purpose). */
export function fragmentPiecesUsed(presets: Presets, build: Build): number {
  return (build.fragments ?? []).reduce((n, name) => n + (findFragmentSet(presets, name)?.pieces ?? 0), 0)
}

/** The flat stat each slot's piece gives, and what the game calls it. */
export const EQUIP_STAT: Record<EquipSlot, { stat: StatName; label: string }> = {
  weapon: { stat: 'Flat ATK', label: 'Attack' }, armor: { stat: 'Flat DEF', label: 'Defense' }, trinket: { stat: 'Flat HP', label: 'Health' },
}

/** A slot's pick as it counts: the named piece when the presets have it (its rarity then wins over the saved one, so a re-import
 * that changes it is followed), else the saved rarity alone; `lost` is the id of a named piece the presets don't have any more. */
export interface Equipped {
  slot: EquipSlot
  rarity: EquipRarity
  piece?: EquipmentPreset
  lost?: string
  /** The slot's flat stat at that rarity (0 without values in the presets). */
  flat: number
}

/** The picked slots of a build's equipment, in slot order. */
export function equipped(presets: Presets, equipment: Equipment | undefined): Equipped[] {
  return EQUIP_SLOTS.flatMap((slot) => {
    const pick = equipment?.[slot]
    if (!pick) return []
    const piece = pick.piece ? presets.equipment?.find((p) => p.id === pick.piece && p.slot === slot) : undefined
    const rarity = piece?.rarity ?? pick.rarity
    return [{ slot, rarity, flat: presets.equipFlat?.[slot]?.[rarity] ?? 0, ...(piece ? { piece } : pick.piece ? { lost: pick.piece } : {}) }]
  })
}

/** 'Abyssal Bug Tooth (Legendary)', or 'Weapon (Rare)' for a rarity alone. */
export const equippedLabel = (e: Pick<Equipped, 'slot' | 'rarity' | 'piece'>) =>
  `${e.piece?.name ?? `${e.slot[0].toUpperCase()}${e.slot.slice(1)}`} (${e.rarity})`

/** Key of a preset effect in Build.presetSwitches. */
export function presetKey(owner: string, effect: Effect): string {
  return `${owner}|${effect.id}`
}

/** Key of a teammate's preset effect: prefixed with the teammate, so the same partner or set on two characters keeps two switches. */
export function teamKey(teammate: string, owner: string, effect: Effect): string {
  return `${teammate}>${presetKey(owner, effect)}`
}

/** The build has at least one teammate picked. */
export function hasTeam(build: Pick<Build, 'team'>): boolean {
  return (build.team ?? []).some((t) => !!t.character)
}

/** Effects of a teammate that reach the build's character: ally buffs and enemy debuffs. */
export function reachesTeam(e: Effect): boolean {
  return e.target === 'allies' || e.target === 'enemy'
}

/** Label prefix of a preset state: the owner, or 'Teammate › owner' for a teammate's partner, set or card. */
export function stateLabel(s: Pick<PresetState, 'owner' | 'teammateName'>): string {
  return s.teammateName && s.teammateName !== s.owner ? `${s.teammateName} › ${s.owner}` : s.owner
}

/** Whose effects are being listed: their Manifest Ego level, stats, Potential nodes and equipment. */
interface Who {
  ego: number
  stats?: ScreenStats
  nodes?: Build['potentialNodes']
  equipment?: Equipment
}

/** The preset effects of the build's character, partner, memory fragment sets, equipment and deck cards, with their switch state;
 * then each teammate's ally / enemy effects (character, partner, sets, a linked build's equipment, deck cards). */
export function presetStates(presets: Presets, charName: string, build: LiveBuild): PresetState[] {
  const out: PresetState[] = []
  const counted = new Set<string>()
  const add = (owner: string, ownerKind: PresetState['ownerKind'], effects: Effect[], blocked: (e: Effect) => boolean,
    who: Who, cardId?: string, team?: { slot: number; name: string }, keyOwner = owner) => {
    const ego = who.ego
    for (const e of effects) {
      if (team && !reachesTeam(e)) continue
      const key = team ? teamKey(team.name, keyOwner, e) : presetKey(keyOwner, e)
      const sw = build.presetSwitches[key]
      const classBlocked = blocked(e)
      // On the stats screen means the build's own screen; a teammate's ally stat isn't on it
      const onStatsScreen = !team && e.kind === 'Stat' && !!e.onStatsScreen
      const egoLocked = (e.egoLevel ?? 0) > ego || (e.egoBelow !== undefined && ego >= e.egoBelow)
      const nodeLocked = e.node !== undefined && who.nodes?.[e.node] === false
      let stacks = classBlocked || onStatsScreen || egoLocked || nodeLocked ? 0 : switchStacks(sw === undefined ? true : sw, e.defaultStacks)
      // "(cannot stack)": the same effect worn by two combatants counts once, the first one that's on (the build's own before a teammate's)
      const same = `${keyOwner}|${e.id}`
      const doubled = !!e.noStack && stacks > 0 && counted.has(same)
      if (doubled) stacks = 0
      else if (e.noStack && stacks > 0) counted.add(same)
      out.push({ owner, ownerKind, effect: e, classBlocked, onStatsScreen, egoLocked, nodeLocked, ownerStats: who.stats, stacks, cardId, key,
        ...(doubled ? { doubled } : {}), ...(team ? { teammate: team.slot, teammateName: team.name } : {}) })
    }
  }
  const addAll = (ch: CharacterPreset | undefined, partner: string, level: number | undefined, fragments: string[], who: Who,
    cardPresets: CardPreset[], team?: { slot: number; name: string }) => {
    if (ch) add(ch.name, 'Character', ch.effects, () => false, who, undefined, team)
    const p = partner ? findPartner(presets, partner) : undefined
    if (p) add(p.name, 'Partner', atPartnerLevel(p.effects, level), (e) => !!e.classLimited && p.class !== ch?.class, who, undefined, team)
    for (const f of distinctSets(presets, fragments)) add(f.name, 'Memory Fragment', f.effects, () => false, who, undefined, team)
    // Keyed by the piece's id, not its name: a piece can share its name with a card (Flashbang), and a rename upstream keeps the switch
    for (const e of equipped(presets, who.equipment)) if (e.piece) add(e.piece.name, 'Equipment', e.piece.effects, () => false, who, undefined, team, e.piece.id)
    for (const c of cardPresets) add(c.name, 'Card', c.effects ?? [], () => false, who, c.id, team)
  }
  const ch = findCharacter(presets, charName)
  addAll(ch, build.partner, build.partnerLevel, build.fragments ?? [], { ego: build.egoLevel ?? 0, stats: build.stats, nodes: build.potentialNodes, equipment: build.equipment },
    deckPresets(buildDeck(ch, build)))
  ;(build.team ?? []).forEach((t, slot) => {
    if (!t.character || t.character === charName) return
    const tch = findCharacter(presets, t.character)
    addAll(tch, t.partner, t.partnerLevel, t.fragments ?? [], { ego: t.egoLevel ?? 0, stats: t.live?.stats, nodes: t.live?.potentialNodes, equipment: t.live?.equipment },
      deckPresets(teammateDeck(tch, t)), { slot, name: t.character })
  })
  return out
}

/** Stat boosts active for the build: preset stat effects, then the owner's own boosts. */
export function activeStats(presets: Presets, charName: string, build: LiveBuild): ActiveStat[] {
  const out: ActiveStat[] = []
  for (const s of presetStates(presets, charName, build)) {
    if (s.effect.kind !== 'Stat' || s.stacks <= 0) continue
    const e = s.effect as StatEffect
    out.push({ label: `${stateLabel(s)}: ${e.name}`, stat: e.stat, value: parseStatValue(e.stat, e.value), stacks: s.stacks,
      unit: statIsPct(e.stat) ? '%' : 'flat' })
  }
  for (const e of equipped(presets, build.equipment)) {
    if (e.flat) out.push({ label: equippedLabel(e), stat: EQUIP_STAT[e.slot].stat, value: e.flat, stacks: 1, unit: 'flat' })
  }
  for (const b of build.boosts ?? []) {
    const stacks = switchStacks(b.on)
    if (stacks <= 0) continue
    out.push({ label: b.source || b.stat, stat: b.stat, value: parseStatValue(b.stat, b.value), stacks,
      unit: statIsPct(b.stat) ? '%' : 'flat' })
  }
  return out
}

/** Rows typed under My stat boosts / My buffs that look like a picked piece of equipment, which would then count twice (owner,
 * 2026-11-11: typed rows are never converted, only warned about): a switched-on row of this character's (no From) that adds the
 * slot's flat stat, or one named like the piece. */
export function equipmentDoubles(presets: Presets, build: Pick<Build, 'equipment' | 'boosts' | 'buffs'>): string[] {
  const mine = (r: { on?: Switch; from?: string }) => !r.from && switchStacks(r.on) > 0
  const boosts = (build.boosts ?? []).filter(mine)
  const buffs = (build.buffs ?? []).filter(mine)
  // 'Obsidian' for Obsidian Sword, or 'Obsidian Sword ATK'; a word of 3 letters or fewer is too little to go by
  const named = (source: string, name: string) => {
    const s = norm(source), n = norm(name)
    return s.length > 3 && (n.includes(s) || s.includes(n))
  }
  const out: string[] = []
  for (const e of equipped(presets, build.equipment)) {
    const { stat, label } = EQUIP_STAT[e.slot]
    const flat = e.flat ? boosts.filter((b) => b.stat === stat) : []
    if (flat.length) {
      out.push(`My stat boosts also add flat ${label} (${flat.map((b) => `${b.source || 'Unnamed boost'}: ${b.value || '0'}`).join(', ')}). `
        + `If that's this ${e.slot}, switch it off or delete it, or it counts twice.`)
    }
    const piece = e.piece
    if (!piece) continue
    const same = [...boosts.filter((b) => !flat.includes(b)), ...buffs].filter((r) => named(r.source, piece.name))
    if (!same.length) continue
    const rows = same.map((r) => r.source).join(', ')
    out.push(piece.effects.length || piece.triggers?.length
      ? `My stat boosts / My buffs have rows named like ${piece.name} (${rows}). Its effects are in the preset lists now: switch the typed rows off or delete them, or they count twice.`
      : `My stat boosts / My buffs have rows named like ${piece.name} (${rows}). The piece's effect isn't counted by itself yet, so keep them for now.`)
  }
  return out
}

/** The owner's switched-on boosts and buffs whose value can't be read, so they count as 0 (shown on the Results tab). */
export function unreadableValues(build: Pick<Build, 'boosts' | 'buffs'>): string[] {
  const on = (sw: Switch | undefined) => switchStacks(sw) > 0
  return [
    ...(build.boosts ?? []).filter((b) => on(b.on) && !statReadable(b.stat, b.value))
      .map((b) => `My stat boost ${b.source || b.stat}: its value '${b.value}' can't be read, so it counts as 0.`),
    ...(build.buffs ?? []).filter((b) => on(b.on) && !buffReadable(b.value, b.typeOverride))
      .map((b) => `My buff ${b.source || b.value}: its text '${b.value}' can't be read, so it counts as 0.`),
  ]
}

/** Buffs active for the build: Morale, preset buffs, then the owner's own buffs (max stacks applied). */
export function activeBuffs(presets: Presets, charName: string, build: LiveBuild, settings: Settings): ActiveBuff[] {
  const out: ActiveBuff[] = []
  const morale = Math.min(Math.max(0, build.morale || 0), settings.moraleMax)
  if (morale > 0) {
    out.push({ label: 'Morale', type: 'Additive', value: settings.moralePerStack, stacks: morale,
      appliesTo: 'ALL', hitScope: 'All hits', condition: 'Always' })
  }
  for (const s of presetStates(presets, charName, build)) {
    if (s.effect.kind !== 'Buff' || s.stacks <= 0) continue
    const e = s.effect as BuffEffect
    const v = presetBuffValue(e, s.ownerStats)
    const above = e.thresholdBonus && thresholdIsPct(e.thresholdStat) ? `${Math.round(e.thresholdBonus.above * 100)}%` : e.thresholdBonus?.above
    out.push({ label: `${stateLabel(s)}: ${e.name}${v.bonus ? ` (${e.thresholdStat ?? 'Attack'} ${e.thresholdBonus!.orEqual ? `${above}+` : `above ${above}`})` : ''}`,
      type: buffType(e.value, e.type), value: v.value,
      stacks: e.counter ? 0 : e.maxStacks ? Math.min(s.stacks, e.maxStacks) : s.stacks,
      appliesTo: e.appliesTo, hitScope: e.hitScope, condition: e.condition,
      ...(e.counter ? { counter: e.counter, maxStacks: e.maxStacks } : {}), ...(e.onTarget ? { onTarget: true } : {}),
      ...(e.perCardCost ? { perCardCost: true } : {}), ...(e.sharedCap ? { sharedCap: e.sharedCap } : {}), ...(e.fixedDot ? { fixedDot: true } : {}),
      ...(e.weakness ? { weakness: true } : {}), ...(e.afterFirst ? { afterFirst: true } : {}),
      ...(e.firstOnly ? { firstOnly: true } : {}), ...(e.vsVulnerable ? { vsVulnerable: true } : {}),
      ...(e.everyNth ? { everyNth: e.everyNth } : {}), ...(e.minStacks ? { minStacks: e.minStacks } : {}) })
  }
  for (const b of build.buffs ?? []) {
    const st = switchStacks(b.on)
    if (st <= 0) continue
    out.push({ label: b.source || b.value, type: buffType(b.value, b.typeOverride), value: parseBuffValue(b.value),
      stacks: b.maxStacks ? Math.min(st, b.maxStacks) : st,
      appliesTo: b.appliesTo, hitScope: b.hitScope, condition: b.condition })
  }
  return out
}

/** A number set on each play. amount: it holds an amount the damage is worked out from (Maribell's Shield owned), typed in, not a few stacks. */
export interface PlayCounter {
  name: string
  max: number | null
  amount?: boolean
}

/** Per-play counters of the switched-on buffs, with the highest max stacks of the buffs reading each (none if one of them has no max):
 * each buff still stops at its own (Beryl's Times Retained: Charged Shot IV at 1, the others go on). A Flat buff's counter is an amount. */
export function activeCounters(buffs: ActiveBuff[]): PlayCounter[] {
  const out = new Map<string, PlayCounter>()
  for (const b of buffs) {
    if (!b.counter) continue
    const prev = out.get(b.counter)
    const own = b.maxStacks || null
    const max = !prev ? own : prev.max === null || own === null ? null : Math.max(prev.max, own)
    out.set(b.counter, { name: b.counter, max, ...(prev?.amount || b.type === 'Flat' ? { amount: true } : {}) })
  }
  return [...out.values()]
}

const norm = (s: string) => s.replace(/\s/g, '').toLowerCase()

/** One "Applies to" word: ALL, the card name, a tag, the card type (Attack / Skill / Upgrade), the element, the card kind (DoT / Extra Attack),
 * Defense-Based (DEF cards), 'N-cost', 'N+ cost' or 'N+ hits'. */
function termMatches(term: string, card: Card, tags: string[]): boolean {
  if (term === 'all' || term === norm(card.name) || tags.includes(term)) return true
  if (term === norm(card.element ?? '')) return true
  // An effect's hit (Mark, Coordinated Attack) isn't a card being played: it has no card type
  if (CARD_TYPES.some((t) => term === norm(t))) return !card.notACard && term === norm(card.cardType ?? '')
  if (card.kind !== 'Normal' && term === norm(card.kind)) return true
  if (term === 'defense-based') return card.scaling === 'DEF'
  if (term === 'single-target') return (card.targets ?? 'Single') === 'Single'
  if (term === 'aoe') return card.targets === 'All'
  if (term === 'random-target') return card.targets === 'Random'
  const cost = /^(\d+)-cost$/.exec(term)
  if (cost) return card.cost === Number(cost[1])
  const min = /^(\d+)\+(hits?|cost)$/.exec(term)
  if (!min) return false
  if (min[2] === 'cost') return card.cost !== null && card.cost >= Number(min[1])
  return card.hits >= Number(min[1])
}

/** "Applies to" (case-insensitive): words joined by '&' must all match; '/' between words means any of them. */
export function buffMatches(buff: Pick<ActiveBuff, 'appliesTo' | 'condition'>, card: Card): boolean {
  const target = norm(buff.appliesTo)
  if (!target) return false
  if (buff.condition === 'Ravaged only' && !card.targetRavaged) return false
  if (target === norm(card.name)) return true
  const tags = card.tags.split(',').map(norm).filter(Boolean)
  return target.split('&').every((all) => all.split('/').some((any) => termMatches(any, card, tags)))
}

export interface Bucket {
  value: number
  sources: Source[]
}

export interface CardBuffs {
  additive: { all: Bucket; first: Bucket }
  multiplicative: { all: Bucket; first: Bucket }
  weaknessAttack: Source[]
  /** Weakness DMG buffs (added to the Weakness DMG stat when the play hits a Weakness). */
  weaknessDmg: { all: Bucket; first: Bucket }
  /** Crit Chance / Crit DMG buffs on this card only (fractions added to the final stat). */
  critRate: { all: Bucket; first: Bucket }
  critDmg: { all: Bucket; first: Bucket }
  /** ATK % buffs: Attack % on this play only (added to the % of the Final ATK formula). */
  atkPct: { all: Bucket; first: Bucket }
  /** Card % buffs (raise the card's base %, like potentials). */
  cardPct: { all: Bucket; first: Bucket }
  /** Card + buffs (added to the card's base %, before potentials). */
  cardAdd: { all: Bucket; first: Bucket }
  /** Base % buffs (added to the card % after the potential). */
  basePct: { all: Bucket; first: Bucket }
  /** Final damage buffs (their own multiplier). */
  final: { all: Bucket; first: Bucket }
  /** Flat buffs: damage, not fractions (value x the counter's number). */
  flat: { all: Bucket; first: Bucket }
}

/** Sum the buffs that match a card into additive / multiplicative buckets (all hits vs first hit only). */
export function cardBuffs(buffs: ActiveBuff[], card: Card): CardBuffs {
  const b = (): Bucket => ({ value: 0, sources: [] })
  const out: CardBuffs = { additive: { all: b(), first: b() }, multiplicative: { all: b(), first: b() }, weaknessAttack: [], weaknessDmg: { all: b(), first: b() },
    critRate: { all: b(), first: b() }, critDmg: { all: b(), first: b() }, atkPct: { all: b(), first: b() }, cardPct: { all: b(), first: b() },
    cardAdd: { all: b(), first: b() }, basePct: { all: b(), first: b() }, final: { all: b(), first: b() }, flat: { all: b(), first: b() } }
  // sharedCap: what each group has used so far on this card
  const capUsed = new Map<string, number>()
  for (const buff of buffs) {
    if (buff.stacks <= 0 || !buffMatches(buff, card)) continue
    // perCardCost: x the played card's Cost (the play's Cost on a per-Cost card); a card without a Cost gets nothing
    const cost = buff.perCardCost ? Math.max(0, card.cost ?? 0) : 1
    if (cost <= 0) continue
    let label = `${buff.stacks !== 1 ? `${buff.label} x${buff.stacks}` : buff.label}${buff.perCardCost ? ` x Cost ${cost}` : ''}`
    if (buff.type === 'Weakness Attack') {
      out.weaknessAttack.push({ label, value: 0, unit: 'x' })
      continue
    }
    let v = buff.value * buff.stacks * cost
    if (buff.sharedCap) {
      const { group, max } = buff.sharedCap
      const used = capUsed.get(group) ?? 0
      const room = Math.max(0, max - used)
      if (v > room) {
        v = room
        label += ` (capped: ${group} max ${Math.round(max * 100)}%)`
      }
      capUsed.set(group, used + v)
      if (v <= 0) continue
    }
    const group = { Additive: out.additive, Multiplicative: out.multiplicative, 'Crit Chance': out.critRate, 'Crit DMG': out.critDmg, 'ATK %': out.atkPct,
      'Weakness DMG': out.weaknessDmg, 'Card %': out.cardPct, 'Card +': out.cardAdd, 'Base %': out.basePct, Final: out.final, Flat: out.flat }[buff.type]
    const bucket = group[buff.hitScope === 'First hit only' ? 'first' : 'all']
    bucket.value += v
    bucket.sources.push({ label: buff.hitScope === 'First hit only' ? `${label} (first hit)` : label, value: v, unit: '%',
      ...(buff.condition === 'Ravaged only' || buff.onTarget || buff.weakness || buff.vsVulnerable ? { onTarget: true } : {}), ...(buff.fixedDot ? { fixedDot: true } : {}) })
  }
  return out
}
