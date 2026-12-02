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
one per Deep Realm clear, plus challenge and Abyss rewards and the best prestige record.
Past Deep Realm clears therefore credit old saves automatically. Prestiging
after a current-run cleared frontier L records max(0, floor(L/500) - 1) shards.
Only improvement beyond the previous prestige record earns new shards; repeated
quick resets do not farm them. Preview the award before choosing Prestige.
Prestige and Ascension never clear Legacy Shards, purchases or challenge tiers.

| Permanent unlock | Cost | Requirement | Effect |
| --- | ---: | --- | --- |
| Twin Command | 6 | One challenge tier | A second ordinary champion after recruitment; equipment and paths apply to both |
| Living Archive | 8 | Three realm seals | All unlocked Soul Archive memories active together |
| Battle Memory | 10 | Champion mastery rank one | Preserve Martial Drills, Soul Resonance and Swift Rituals through prestige; rebuild their buildings to activate them; Ascension clears research unless Immortal Knowledge is owned |
| Rift Heart | 12 | Three Deep Realm clears | Double the per-clear Deep Realm bonus from 10% to 20% |

These are bounded starting values, not measured campaign completion times.
Validate save/reload and reset boundaries, exact-once rewards, abandoned trials,
all challenge modifiers, percentage bonuses, unlock requirements, shard budgets
and actual gameplay/UI integration before release.

## Abyss Expeditions (1.11.0)

Abyss is visible from lifetime frontier 3000; actual entry requires the current
frontier battle. There are three worlds with five tiers each (tier t = 0–4):

| World | Required frontier | World rule | Sovereign pulse every 8 game seconds |
| --- | --- | --- | --- |
| Ashen Forge | 3500 + 500t | Zombie/golem health ×0.7 | Cinder Colossus heals itself for 5% max HP |
| Starless Sea | 4000 + 500t | Energy regeneration ×0.5; summon cost ×1.5 | Drowned Oracle drains 25% current energy |
| Glass Citadel | 4500 + 500t | Zombie/golem damage ×0.65 | Mirror Regent heals living defenders for 5% max HP |

Three battles replay the entry level, with stage s = 0–2. Human base health
(and the derived police, army, tank health and attack values) is multiplied by
(1.5 + 0.75s) × (1 + 0.3t). A non-VIP, non-doctor defender becomes the final
sovereign, with another ×(8 + 2t) maximum HP, a distinctive tint and name. VIP
escape cannot substitute for killing the sovereign. Pulse catch-up is bounded
to 100 pulses per update; healing caps at maximum HP and drains never go below
zero. Boss actors, labels and timers are transient and rebuilt on retry/load.

After stages 0 and 1 choose a boon: War Banner multiplies zombie/golem HP and
damage by 1.35, Borrowed Sun doubles energy regeneration/capacity, and Ember
Pact multiplies bone/parts income by 1.5 and adds 2 final Embers. Identical boons
stack multiplicatively; two Ember Pacts add 4 Embers. World penalties and boons
apply once per stat rebuild and disappear when the expedition ends.

Final victory grants 8 + 4t + 2×PactCount Embers, 3 + 2t Legacy Shards, and
round(L×(L+1)/2 × 0.5 × (1+0.25t)) spendable prestige points. At L=3500, tier
one gives 3,063,375 points. Legacy Shards derive from cleared-tier records, using
sum(tiers×(tiers+2)) across worlds. All 15 clears give 105 shards and 240 base
Embers, or up to 300 Embers with two Pacts on every route. Ordinary first-clear
campaign rewards still occur at most once for the battle level. No partial
route or repeated claim pays expedition rewards.

Each world's first clear unlocks one relic, with ranks 1–5 costing 8, 12, 16,
20 and 24 Embers (80 total per relic). One relic may be equipped: Crown of Ruin
adds 20% zombie/golem HP and damage per rank; Soul Engine adds 25% bone/parts
income per rank; Everlight Lantern adds 20% energy regeneration/capacity per
rank. These coefficients add within the relic and multiply ordinary bonuses.
The engine applies to offline factory income through the final parts modifier.
Changes to surviving army actors apply at their next battle stat refresh.

Entry, between-battle choice and victory use a persisted phase. Auto-advance,
automatic replay and milestone dialogs are held while choices/victory/failure
need input. Failed battles require explicit retry. Reload/import resumes the
stored entry level even when the campaign unlock advanced after stage one;
ongoing combat restarts and completed phases remain held. Manual level changes,
prestige and Ascension remove unfinished attempts, while cleared tiers, currency
and relics persist. Overlapping Realm/challenge attempts and malformed route
states are rejected. Relic purchases/equipment are locked during expeditions.

These are initial endgame tuning values, not measured campaign completion
times. Regression checks cover all 15 tier budgets, three live routes, boss
abilities and actual death, reward idempotency, save import/reload, failure and
reset boundaries, modifier refresh and relic costs/caps.
