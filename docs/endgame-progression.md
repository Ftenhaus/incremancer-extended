# Endgame progression: initial balance

## Realm rewards

Realm prestige rewards scale with the triangular level budget, L × (L + 1) / 2,
independent of whether ordinary prestige points for that level were already
claimed. A realm pays 5% of that budget, multiplied by 1 + 0.1 × min(20, previous
Deep Realm clears), with a minimum of 25. At level 2500 without previous deep
clears this is 156,313 spendable prestige points, rather than 25.

Each Deep Realm clear permanently adds 10% combat health/damage, bone/parts
income and energy capacity, additive up to 20 clears. Rift Heart doubles that
coefficient. Existing clears qualify automatically. The original first-clear
10 energy remains, in addition to the new percentage capacity multiplier.

Soul memories retain their existing flat bonuses and abilities, and gain
bonuses to final stats: First Spark +15% energy capacity, Lost Scholar +25%
brain capacity and Last Hunter +15% zombie damage. Living Archive activates all
unlocked memories together. Every five Deep Realm clears grants another First
Spark twin per proc, capped at three twins per third paid summon; the scholar
conversion divisor improves from 10 to a minimum of 2. Hunter execution stays
at 20%; combat percentage bonuses also strengthen its regular bolts.

## Challenge ladder

Challenges restart the current frontier battle, never a whole run. They cannot
overlap Realm trials. Leaving their level abandons the attempt without a
completion or reward; a failed battle can be retried. Each of three ladders has
five tiers. The next tier requires 500 more frontier levels. Difficulty and
rewards use the tier recorded at entry, and completion must match the next
unclaimed tier. Progress survives prestige and ascension.

Current-run frontier is the maximum of the stored unlock and one above the
highest completed level in that run, so replaying a lower level cannot lower a
trial's entry requirement. Surviving golems and champions refresh combat stats
at battle setup while retaining their health fraction. Fading Sun does not
automatically remove assigned harpies, collectors or spiders; energy clamps at
zero if their upkeep exhausts the reduced regeneration.

| Challenge | First frontier | Modifier, tier t starting at zero |
| --- | ---: | --- |
| Hollow Legion | 2500 | Zombie and golem health × 0.4 × 0.85^t |
| Fading Sun | 2750 | Energy regeneration × 0.4 × 0.85^t; summoning cost × (2 + 0.5t) |
| Iron Dominion | 3000 | Zombie and golem damage × 0.4 × 0.85^t |

Completion pays 20% × (1 + 0.25t) of the triangular level budget in spendable
prestige points and 3 + 2t Legacy Shards. Every completed challenge tier also
adds a permanent 5% zombie/golem health and damage bonus (additive, max 75%).
It is a new reward per tier, never a repeatable reward for the same tier.

## Prestige and Legacy Shards

Legacy Shards are calculated from permanent achievements, less shards spent:
one per Deep Realm clear, plus challenge rewards and the best prestige record.
Past Deep Realm clears therefore credit old saves automatically. Prestiging
after a current-run cleared frontier L records max(0, floor(L/500) - 1) shards.
Only improvement beyond the previous prestige record earns new shards; repeated
quick resets do not farm them. Preview the award before choosing Prestige.
Prestige and Ascension never clear Legacy Shards, purchases or challenge tiers.

| Permanent unlock | Cost | Requirement | Effect |
| --- | ---: | --- | --- |
| Twin Command | 6 | One challenge tier | A second ordinary champion after recruitment; equipment and paths apply to both |
| Living Archive | 8 | Three realm seals | All unlocked Soul Archive memories active together |
| Battle Memory | 10 | Champion mastery rank one | Preserve Martial Drills, Soul Resonance and Swift Rituals through prestige; rebuild their buildings to activate them; Ascension still clears research |
| Rift Heart | 12 | Three Deep Realm clears | Double the per-clear Deep Realm bonus from 10% to 20% |

These are bounded starting values, not measured campaign completion times.
Validate save/reload and reset boundaries, exact-once rewards, abandoned trials,
all challenge modifiers, percentage bonuses, unlock requirements, shard budgets
and actual gameplay/UI integration before release.
