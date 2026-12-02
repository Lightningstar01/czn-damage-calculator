import type { PartnerAdditions } from '../../engine/types'

// Marianne's passive, Eyes on the Target (read with the owner, 2026-10-27; the values at each passive level are the game's text,
// 2026-12-02). Part 1's Attack line is read by the importer (id 'atk').
export default {
  effects: [
    // Part 2: "... and +5% Weakness Damage Amount" (level 1; +25% at level 5)
    {
      kind: 'Stat', id: 'weak', name: 'Weakness Damage Amount', category: 'Partner', stat: 'Weakness DMG', value: '5%',
      levels: ['5%', '10%', '15%', '20%', '25%'], classLimited: true,
    },
    // Part 1: "Increase Damage Amount dealt by the assigned Combatant to targets in a Ravage state by 15%.": no '+', so
    // multiplicative (owner's rule)
    {
      kind: 'Buff', id: 'ravaged', name: 'Damage Amount to targets in a Ravage state', category: 'Partner', value: '15%',
      levels: ['15%', '19%', '23%', '27%', '30%'], appliesTo: 'ALL', hitScope: 'All hits', condition: 'Ravaged only', classLimited: true,
    },
    // Part 2: "Always apply the assigned Combatant's Basic Cards as Weakness Damage": Weakness DMG applies to Basic
    // Attack cards even when the target isn't weak
    {
      kind: 'Buff', id: 'basic-weak', name: 'Basic Cards always apply as Weakness Damage', category: 'Partner',
      value: 'Weakness Attack', appliesTo: 'Basic Attack', hitScope: 'All hits', condition: 'Always', classLimited: true,
    },
  ],
} satisfies PartnerAdditions
