# Combat visibility and permanent automation

## Combat statistics

Factory → Creatures always shows the blueprint's current HP, attack damage,
movement speed, unburned melee attack interval and expected melee DPS per game
second. These use the actual factory stat calculation, including evolution,
research/realm/challenge modifiers and expected critical damage. Special
abilities, fire and movement downtime are excluded from the estimate.

Stats → Army shows live counts and summed current/maximum HP for zombies,
champions and each golem type. Harpies show assigned count, bombing damage per
target and flight speed; they have no ordinary HP or fixed attack interval.
Zombie transport mode has zero bombing damage. Harpy DPS depends on flight
distance, target density and the actual bomb impacts.

The effective damage meter measures enemy HP removed per real second over the
last five seconds (shorter elapsed time at battle start, minimum denominator
0.1 seconds), including game-speed and Ascension acceleration. Damage samples
aggregate in 100 ms buckets, bounded to 51 buckets, and reset per battle. Dead
targets, invalid damage and overkill do not count. Measurements do not change
combat damage, currency drops or kill rewards. Burning and plague are separate
effect rows, rather than incorrectly assigning stacked effects to a single
unit. Unattributed damage and spells have their own row. Damage/projectile sources
are explicitly attributed for melee units, champions, golems, harpy bomb AoE,
Shepherd and slingshots. Only bounded transient telemetry is added, never save
history. Show battle-total damage alongside the live DPS reading.

## Ascension Shop

One point is earned per completed Ascension; existing ascensionLevel credits
old saves automatically. Balance is rank less the cost of owned shop upgrades.
Each of the three upgrades costs one point, validates affordability and can
only be bought once. Purchases survive prestige, Ascension and reload.

- Eternal Auto Shop permanently unlocks shop automation and remembers selected
  normal/prestige upgrade IDs, including selected upgrades that reached cap.
- Eternal Construction permanently unlocks construction automation and remembers
  its on/off preference. If no building is currently available, enabled permanent
  construction waits for future unlocks instead of silently turning off.
- Eternal Factory independently unlocks factory automation and remembers selected
  generators, creature auto-level flags and auto-build targets. Buildings and
  resources must still be earned; creatures cannot auto-build before the factory
  exists. Targets are clamped to the current creature limit on restore.

No shop upgrade grants purchased ranks, buildings, materials or minions. Settings
remain opt-in. Factory automation does not silently unlock shop automation.
Capture owned preferences before a reset and save; restore after load/battle
setup. Auto Shop retains cap selections without retrying invalid purchases.
Keep shop and prestige ID lists separate because the baseline has reused IDs.
Covered Auto Shop/Auto Construction prestige unlocks are hidden and cannot be
repurchased automatically. Full resets clear saved golems and ongoing creature
builds, and remove ordinary champion sprites until the champion is recruited
again; restoring automation never carries paid units across a full reset.
