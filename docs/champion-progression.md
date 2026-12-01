# Champion progression: initial balance

## Goals and gates

Give frontiers 1000–1500 a goal every 100–150 levels, alongside the existing
Shepherd at 1250. Use the existing construction slot and resource economy.
Buildings and shop research are rebuilt after prestige and ascension.
Construction gates recognize the highest frontier previously reached.

| Frontier | Building | Requires | Bones | Parts | Build seconds | Unlock |
| --- | --- | --- | ---: | ---: | ---: | --- |
| 1000 | Champion War College | Bone Citadel | 5M | 2B | 90 | Three champion paths and mastery |
| 1150 | Relic Forge | War College | 15M | 20B | 120 | Martial Drills: five ranks, 25M bones × 2^rank |
| 1350 | Ossified Treasury | Relic Forge | 50M | 100B | 150 | +25% bones and parts; Soul Resonance: three ranks, 250B parts × 2^rank |
| 1500 | Soul Crucible | Treasury, Spirit Belfry | 150M | 500B | 180 | Swift Rituals: one rank, 100M bones |

Research prices use the existing ascension discount and bulk-purchase rules.
Martial Drills adds 10% champion health and damage per rank (additive, max 50%).
Soul Resonance adds 25% signature strength per rank (additive, max 75%).
Swift Rituals changes melee signatures from four hits to three and the Arcanist
volley from eight game seconds to six. Bonuses apply to ordinary champions;
slingshot skeletons retain their existing behavior.

## Paths

Selection is free, saved and applied at the next battle, including to surviving
champions. It cannot heal existing units or stack stat multipliers.

- Vanguard: +50% champion health. Every fourth successful melee attack heals up
  to five wounded friendly units within 120 pixels for 20% of maximum health.
- Reaper: +25% champion damage. Every fourth successful melee attack cleaves up
  to two other enemies within 100 pixels for 50% of champion attack damage.
- Arcanist: every eight game seconds fires up to three dark orbs at enemies
  within 220 pixels, each dealing 75% of champion attack damage.

The college activates paths; research requires its corresponding building.
Each unit owns its charge/cooldown; it resets on the next battle. Existing
equipment and talents continue to work. All skill kills use ordinary combat
damage/reward handling; no additional loot rolls or prestige award loops.

## Mastery and old saves

Direct champion melee/orb and cleave kills at actual combat level 1000+ count
while the college is built. Each enemy counts once. Kills by summoned slingshot
skeletons and lower-level farming do not count. Thresholds are 100, 250, 500,
1000 and 2000 kills, capped at five mastery ranks. Each rank adds 5% champion
health and damage. Mastery and the selected path survive reload, prestige and
ascension, in optional game-save fields; buildings must be rebuilt to use them.
Old saves start with zero mastery and Vanguard selected. No items are removed
and no existing currency or XP is converted.

These are bounded starting values, not a measured real-time campaign balance.
Regression cases cover gates, combat effects, non-stacking stats, persistence
and resource calculations. A browser playtest covers controls and reload.
