import type { PartnerAdditions } from '../../engine/types'

// Marianne's passive, Eyes on the Target (read with the owner, 2026-10-27; the values at each passive level are the game's text,
// 2026-12-02). Part 1 (Attack, and Damage Amount to targets in a Ravage state: ids 'atk', 'ravaged') is read by the importer.
export default {
  effects: [
    // Part 2: "... and +5% Weakness Damage Amount" (level 1; +25% at level 5)
    {
      kind: 'Stat', id: 'weak', name: 'Weakness Damage Amount', category: 'Partner', stat: 'Weakness DMG', value: '5%',
      levels: ['5%', '10%', '15%', '20%', '25%'], classLimited: true,
    },
    // Part 2: "Always apply the assigned Combatant's Basic Cards as Weakness Damage": Weakness DMG applies to Basic
    // Attack cards even when the target isn't weak
    {
      kind: 'Buff', id: 'basic-weak', name: 'Basic Cards always apply as Weakness Damage', category: 'Partner',
      value: 'Weakness Attack', appliesTo: 'Basic Attack', hitScope: 'All hits', condition: 'Always', classLimited: true,
    },
  ],
} satisfies PartnerAdditions
