// Setup > Partner: the build's partner, picked from a searchable list with icons (50+ names), and its passive level (1-5), which sets
// each passive effect's value. The passive is shown as the game words it at that level, with what of it is counted.
import { useState } from 'react'
import { PRESETS } from '../data/presets'
import { findCharacter, findPartner, partnerLevel } from '../engine/buffs'
import { PARTNER_LEVELS, type CharClass, type PartnerPreset } from '../engine/types'
import { useCharacter } from '../store/store'
import { Icon } from './EquipmentSection'
import { Section, Sheet } from './inputs'

const LEVELS = Array.from({ length: PARTNER_LEVELS }, (_, i) => i + 1)

/** The passive at a level: both parts, as the game words them. */
export const passiveText = (p: PartnerPreset, level: number) => (p.passive?.parts ?? []).map((part) => part[partnerLevel(level) - 1] ?? '').filter(Boolean).join('\n')

/** What a partner's passive does for the numbers: counted (its effects are preset switches), partly, or not at all. */
function Counted({ p }: { p: PartnerPreset }) {
  const counted = p.effects.length > 0
  if (counted && !p.notCounted) return <span className="tag counted">counted</span>
  return <span className="tag">{counted ? `partly counted: ${p.notCounted}` : `not counted${p.notCounted ? `: ${p.notCounted}` : ''}`}</span>
}

export function PartnerSection() {
  const { name, cs, build, updateCs, updateBuild } = useCharacter()!
  const [open, setOpen] = useState(false)
  const ch = findCharacter(PRESETS, name)
  const p = findPartner(PRESETS, build.partner)
  const level = partnerLevel(build.partnerLevel)
  const title = p?.name ?? (build.partner ? `${build.partner} (not in the presets)` : 'None')
  return (
    <Section title="Partner" help="The partner's Attack, Defense and Health are already in the stats screen numbers, so they aren't added again. Its passive's effects that change damage show under Stat boosts from presets and on the Buffs tab, with a switch each, at the passive level picked here. A part of the passive marked not counted is shown as text only.">
      <ul className="rows equip-slots">
        <li className="row col">
          <button type="button" className="equip-slot" aria-label={`Partner: ${title}`} onClick={() => setOpen(true)}>
            <Icon image={p?.image} />
            <span className="row-main">
              <span className="row-title">{title}</span>
              {p && <span className="row-sub">{[p.rarity, p.class].filter(Boolean).join(' · ')}</span>}
            </span>
            <span className="equip-change">{p ? 'Change' : 'Pick'}</span>
          </button>
          {p && (
            <>
              <div className="partner-level">
                <span className="muted">Passive level</span>
                <div className="btn-row tight" role="group" aria-label="Passive level">
                  {LEVELS.map((n) => (
                    <button key={n} type="button" className={`btn small ${level === n ? 'primary' : ''}`} aria-pressed={level === n}
                      onClick={() => updateBuild((b) => { b.partnerLevel = n })}>{n}</button>
                  ))}
                </div>
              </div>
              {p.passive && <p className="equip-text pre-line"><b>{p.passive.name}</b>{'\n'}{passiveText(p, level)} <Counted p={p} /></p>}
              <p className="muted small">
                HP {p.baseHp} / DEF {p.baseDef} / ATK {p.baseAtk} (already in the stats screen)
                {ch && p.class !== ch.class && <span className="warn"> · Class mismatch: class-limited effects are off</span>}
              </p>
            </>
          )}
        </li>
      </ul>
      {open && (
        <PartnerSheet charClass={ch?.class} level={level} current={build.partner} showAll={cs.showAllPartners}
          onShowAll={(v) => updateCs((c) => { c.showAllPartners = v })} onClose={() => setOpen(false)}
          onPick={(n) => { updateBuild((b) => { b.partner = n }); setOpen(false) }} />
      )}
    </Section>
  )
}

/** Every word typed must be in the partner's name, class, rarity or passive (at the level shown). */
function matches(p: PartnerPreset, level: number, query: string): boolean {
  const hay = `${p.name} ${p.class} ${p.rarity ?? ''} ${p.passive?.name ?? ''} ${passiveText(p, level)}`.toLowerCase()
  return query.toLowerCase().split(/\s+/).filter(Boolean).every((w) => hay.includes(w))
}

function PartnerSheet({ charClass, level, current, showAll, onShowAll, onPick, onClose }: {
  charClass: CharClass | undefined; level: number; current: string; showAll: boolean
  onShowAll: (v: boolean) => void; onPick: (name: string) => void; onClose: () => void
}) {
  const [query, setQuery] = useState('')
  const all = PRESETS.partners.filter((p) => showAll || !charClass || p.class === charClass)
    .sort((a, b) => a.class.localeCompare(b.class) || a.name.localeCompare(b.name))
  const shown = all.filter((p) => matches(p, level, query))
  return (
    <Sheet title="Partner" onClose={onClose}>
      <div className="equip-filter">
        <input type="search" aria-label="Search partners" placeholder={`Search ${all.length}: name, passive`} value={query}
          onChange={(e) => setQuery(e.target.value)} />
        <label className="check">
          <input type="checkbox" checked={showAll} onChange={(e) => onShowAll(e.target.checked)} />
          Show partners of every class
        </label>
      </div>
      {!query && (
        <div className="equip-plain btn-row tight">
          <button type="button" className={`btn small ${!current ? 'primary' : ''}`} onClick={() => onPick('')}>No partner</button>
        </div>
      )}
      <p className="muted small" role="status">{shown.length === all.length ? `${all.length} partners` : `${shown.length} of ${all.length} partners`}</p>
      <ul className="rows equip-list">
        {shown.map((p) => (
          <li key={p.name}>
            <button type="button" className={`equip-row ${current === p.name ? 'sel' : ''}`} aria-pressed={current === p.name} onClick={() => onPick(p.name)}>
              <Icon image={p.image} />
              <span className="row-main">
                <span className="row-title">{p.name}{p.rarity && <span className="tag">{p.rarity}</span>}{(showAll || !charClass) && <span className="tag">{p.class}</span>}</span>
                <span className="row-sub">{passiveText(p, level)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {!shown.length && <p className="muted">Nothing matches. Try fewer words{showAll ? '' : ', or show every class'}.</p>}
    </Sheet>
  )
}
