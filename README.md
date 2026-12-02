# Incremancer Extended

Raise zombies, collect resources from fallen enemies and decide when to prestige for a stronger run. Extended builds on the unified Incremancer fork with permanent buildings, evolving golems and optional combat trials that stretch into the late game.

**[Play in your browser](https://ftenhaus.github.io/incremancer-extended/)** · [Release history](CHANGELOG.md) · [Roadmap](ROADMAP.md)

## Your first run

Choose **Start Level**, then click or tap the town to summon a zombie. Summoning uses energy, which regenerates over time. Spend your first blood and brains in the **Shop**. Clearing a town unlocks the next level. Prestige later converts earned points into spendable points and starts a new run.

Open **Stats** to see your highest cleared level and automatic purchases. **Options → Changelog** lists the changes in each Extended version.

## What unlocks when?

Your frontier is the highest level available in the current run. The Necropolis and factory evolution also recognize the highest frontier you reached in previous runs. Dark Realm trials take place at your current frontier and unlock in order.

| Frontier | What to look for |
| --- | --- |
| 150 | Build the **Ossuary** in the Prestige menu for 50 points to gain 2 base zombie health. |
| 200 | Build the **Spirit Well** for 100 points to gain 1 base energy per second. Factory golems can evolve at creature level 10. Earth and Water gain 50% health. Air and Fire gain 50% damage. |
| 350 | Add a **Marrow Mill** to the Part Factory for 25% more parts. |
| 500 | Enter the first **Dark Realm** from Level Select with half base zombie damage. A clear earns a seal and level-scaled spendable prestige points. Attune **First Spark** for 5 base and 15% final energy capacity, plus free twins on every third paid summon. |
| 900 | The second trial doubles base zombie summoning cost. Its seal unlocks **Lost Scholar** for 50 base and 25% final brain storage, plus bones from overflow brains. |
| 1,000 | Build the **Champion War College** after the Bone Citadel. Open Skeleton Champion → **Paths** to choose Vanguard, Reaper or Arcanist. Direct champion kills at combat level 1000+ earn permanent mastery. |
| 1,150 | Add a **Relic Forge** and buy up to five ranks of **Martial Drills** with bones to train champion health and damage. |
| 1,250 | The **Soul Shepherd** joins your horde. A **Spirit Belfry** built after the Spell Tower shortens recovery after its empowered volley. Five kills charge its next volley, and seals increase its target count. The third trial halves base zombie health and unlocks **Last Hunter** for 1 extra base zombie damage and executions on weakened enemies hit by empowered Shepherd bolts. |
| 1,350 | Build the **Ossified Treasury** after the forge for 25% more bones and parts. Research **Soul Resonance** with parts to strengthen champion signatures. |
| 1,500 | The treasury and belfry unlock the **Soul Crucible**. Research **Swift Rituals** to trigger champion signatures more frequently. |
| 1,750 | Death rites turn 20 kills into five zombies or healing for the wounded horde. Open **Rites** during battle. Add a **Funerary Urn** after the belfry to begin with five souls. |
| 2,000 | Choose a rite to cast automatically when ready. |
| 2,250 | Bank a second charge and optionally reserve the first for manual use. |
| 2,500+ | **Deep Realms** grant permanent percentage bonuses to combat, production and energy, plus Legacy Shards. **Hollow Legion** opens the challenge ladder. **Prestige → Legacy** offers permanent changes to champions, memories and prestige resets. |
| 2,750+ | **Fading Sun** challenges your energy economy. Each challenge has five tiers, with requirements rising by 500 levels per tier. Deep Realm requirements rise by 250 per clear. |
| 3,000+ | **Iron Dominion** challenges your army's damage. Challenge tiers award large prestige payouts, shards and permanent combat power. |
| 3,500+ | Enter **Ashen Forge**, a three-battle Abyss Expedition with route boons, a regenerating sovereign and the **Crown of Ruin** relic. |
| 4,000+ | Explore **Starless Sea** under energy restrictions. Defeat its energy-draining sovereign to unlock **Soul Engine**. |
| 4,500–6,500 | **Glass Citadel** and its healing sovereign unlock **Everlight Lantern**. All three Abyss worlds have five tiers, each requiring 500 more frontier levels. |

Necropolis buildings survive prestige and ascension. You can switch freely between unlocked archive memories, with one active at a time.

Unholy Construction → **Upcoming** previews future building goals. Champion paths are
free to switch and take effect at the next battle. Mastery grants 5% champion health
and damage at 100, 250, 500, 1000 and 2000 direct champion kills at combat level
1000 or higher, while the college is built. Mastery and the selected path survive
prestige and ascension; the college and its research must be rebuilt. Slingshot
skeletons do not earn mastery or use path abilities. See the [champion balance
notes](docs/champion-progression.md) for costs and ability details.

## Challenges and Legacy

Open **Challenges** for three five-tier battle trials. Enter at your current-run
frontier; an attempt cannot overlap a Realm trial. Clear the battle to claim the
next tier once. Abandoning or leaving its level pays nothing. Progress survives
prestige and Ascension. Level-scaled rewards make later tiers worth more.

Every Deep Realm clear grants one **Legacy Shard**, including clears from older
saves. Challenge tiers grant 3, 5, 7, 9 and 11 shards. Prestiging after a new
cleared block of 500 levels from level 1000 improves your lifetime prestige
record and earns additional shards; the menu previews the award.

Spend shards in **Prestige → Legacy** on **Twin Command** (second champion),
**Living Archive** (all unlocked memories active together), **Battle Memory**
(keep champion research after prestige), or **Rift Heart** (double Deep Realm
bonuses). These purchases survive Ascension. Battle Memory does not preserve
research through Ascension unless you also own Immortal Knowledge, and research
still requires its buildings.

Realm rewards now scale with the triangular level budget. At level 2500 with no
previous Deep Realm clears a trial pays **156,313 prestige points**, rather than
25. Each Deep Realm clear grants 10% additive combat, bone/parts income and energy
capacity bonuses, capped at 20 power ranks; Rift Heart doubles the coefficient.
See the [endgame balance notes](docs/endgame-progression.md) for formulas.

## Abyss Expeditions and relics

Open **Abyss** (preview from frontier 3000) and enter a world from its required
current-run frontier battle. An expedition restarts that level for three battles.
Choose a temporary boon after each of the first two victories: **War Banner**
for combat power, **Borrowed Sun** for energy, or **Ember Pact** for production
and extra final Embers. Repeated choices stack. The final battle has a sovereign
with extra HP and a world-specific ability.

Each world's five tiers award **Abyss Embers**, **Legacy Shards** and substantial
prestige points once per tier. A first-tier Ashen Forge victory at level 3500
pays **3,063,375 prestige points**, 3 Legacy Shards and 8 Embers before Ember
Pacts. Partial routes do not pay these expedition rewards.

The first victory in each world unlocks a relic. Spend Embers on up to five
permanent ranks, and equip one relic at a time outside expeditions:

- **Crown of Ruin:** +20% zombie/golem health and damage per rank.
- **Soul Engine:** +25% bone and parts income per rank, including offline factory production.
- **Everlight Lantern:** +20% energy regeneration and capacity per rank.

Embers, relics and cleared tiers survive prestige and Ascension. Auto Start
waits for boon choices, explicit failed-battle retries and the final victory
screen. Reload/import preserves the route and restarts its current battle;
choice and victory phases remain paused. Leaving the level or resetting
abandons the attempt. Relics cannot be changed or upgraded during a route.
See the [endgame balance notes](docs/endgame-progression.md).

## Unit stats and damage

**Factory → Creatures** shows HP, attack damage, movement speed, attack interval
and estimated melee DPS for the next spawn. Current golems also show their
summed remaining HP and measured damage output. Open **Stats** for live army
counts and damage from zombies, champions, each golem type, harpies and the
Shepherd. Scroll the table horizontally on small screens.

Estimated melee DPS is per game second, with average crits, without abilities
or downtime. Actual DPS measures enemy HP removed over the last five real
seconds, so speed bonuses are included and overkill is excluded. Burning and
plague appear separately. Battle totals and DPS reset when a battle starts.

## Ascension Shop

Each completed Ascension earns **one Ascension Point**. Existing Ascensions
already count. Open **Ascension** in the right-hand menu to buy permanent
upgrades. The three automation unlocks each cost one point:

- **Eternal Auto Shop:** keep shop automation and selected shop/prestige upgrades.
- **Eternal Construction:** keep construction automation and its on/off setting.
- **Eternal Factory:** keep generator, creature leveling and auto-build selections.

Purchases and settings survive prestige, Ascension and reload. Abilities stay
unlocked, but ranks, buildings, materials and minions must still be earned
again. Settings remain opt-in. Factory automation does not require Eternal Auto
Shop and cannot build creatures before the Creature Factory is rebuilt.
See the [combat and automation notes](docs/combat-stats-automation.md).

Five more permanent upgrades give you choices beyond automation:

| Upgrade | Ascension Points | Effect |
| --- | --- | --- |
| Undying Companion | 1 | Recruit the Skeleton Champion immediately and after Ascension, without spending trophies. Normal trophy offers can still improve XP gain. |
| Soulbound Arsenal | 3 | Retain all gear, equipped items and saved gear sets through Ascension. Champion level, XP and talents reset; recruitment is still required. |
| Immortal Knowledge | 2 | Retain all three champion research ranks through prestige and Ascension. Their buildings must be rebuilt. Does not stack with Battle Memory. |
| Grave Architects | 1 | Double construction speed, including current projects. Total material costs are unchanged; resource consumption is faster. |
| Necrotic Industry | 2 | Multiply bone collection and parts income by 1.5, including offline factory production. Stacks multiplicatively with other income bonuses. |

Undying Companion returns at level 1 with normal XP gain after Ascension.
Soulbound Arsenal does not disable your saved autosell filter; unequipped
items of selected rarities can still be salvaged when the champion is alive.

## Gear autosell

Open **Options → Gear Autosell Filter**, or **Autosell filter** in the Skeleton
Champion inventory. Select any combination of Common, Rare, Epic, Legendary,
Ancient, Divine and Chaos. **Autosell On/Off** pauses the filter without clearing
your selection. Selecting no rarity keeps all gear.

While a champion is alive, matching unequipped items are salvaged for champion
XP, including items with spells. Equipped items are always kept. The menu shows
the matching item count and XP before you enable it. Changes apply immediately
while enabled. Settings survive reload, prestige and Ascension; old autosell
settings migrate without adding higher rarities.

## Saves and offline production

The game saves to local browser storage. To back up a run or move it to another browser, open **Options → Manage Save → Download Save File**. Choose **Import Save** on the destination. Import replaces that browser’s current progress, so export it first if you want to keep it.

Extended uses separate storage keys. File import includes migration logic for Chalice12, CirusDane and FrAmed46 saves. Keep your original export for use with its original fork. Once built, the parts factory can credit production when you return after an absence.

## Run locally

Clone the development branch and start a static server:

```sh
git clone --branch develop --single-branch https://github.com/Ftenhaus/incremancer-extended.git
cd incremancer-extended
python3 -m http.server 8000
```

Open `http://localhost:8000`. The shipped bundle runs directly in the browser.

## Development checks

| Command | Coverage |
| --- | --- |
| `node --test tests/*.test.mjs` | Balance formulas, upgrade costs, progression gates, champion abilities and rewards |
| `node tools/simulate-economy.mjs` | Prestige income at different budgets and ascension levels |
| `python3 tests/release_browser.py` | Chromium playtest with prepared saves, combat, file import/export and reload |
| `python3 tests/champion_browser.py` | Champion paths, construction, research, mastery, prestige and reload |
| `python3 tests/ascension_browser.py` | Milestone replay, deferred Ascension, cancel, reload and queued dialogs |
| `python3 tests/endgame_browser.py` | Real challenge victory, Legacy purchases, old-save credit and reset boundaries |
| `python3 tests/combat_automation_browser.py` | Live damage attribution, stats layout, Ascension Shop and permanent automation |
| `python3 tests/gear_autosell_browser.py` | Rarity filters, old-save migration, equipped protection, salvage XP and reset persistence |
| `python3 tests/ascension_shop_browser.py` | New Ascension purchases, retained gear/research, high-speed construction, income and reload |
| `python3 tests/abyss_browser.py` | Three complete expedition routes, sovereign abilities, relics, save import, retries and reset persistence |

The browser test requires Python Playwright and Chromium. CI uses Node.js 22 for the regression suite. Balance assumptions and formulas are recorded in the [balance audit](docs/balance-audit.md).
Set `PLAYWRIGHT_CHANNEL=msedge` to run browser checks with an installed Microsoft Edge instead of Playwright Chromium.

## Credits

- **Chalice12** created the original Incremancer.
- **CirusDane** contributed Danemancer features including chaos gear, gear sets, inventory filters and spell icons.
- **FrAmed46** contributed ring and armband slots, the champion XP curve, loot changes and other balance adjustments.
- **smuenkel** brought the community features and balance changes together in the unified fork on which Extended is based.
