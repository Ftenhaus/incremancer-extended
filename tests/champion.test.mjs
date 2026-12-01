import {extract, source} from '../tools/balance-runtime.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';

function managerFixture() {
  const gameModel = {progressionLevel: 1, energy: 0, constructions: {}, persistentData: {constructions: [], upgrades: [], bones: 1e15, parts: 1e15}, hasAscensionUpgrade: () => false, saveData() {}};
  const manager = vm.runInNewContext(source.slice(0, source.indexOf('const FORK_VERSION')) +
    source.slice(source.indexOf('class UpgradeManager {'), source.indexOf('class TrophyDef {')) + '\nnew UpgradeManager()', {
      GameModel: {getInstance: () => gameModel}, SpellSystem: class {}, SkeletonChampion: class {}, se: class {}
    });
  return {manager, gameModel};
}
function championFixture() {
  const champion = {model: {level: 1000, constructions: {championCollege: 1}, persistentData: {upgrades: []}, saveData() {}, sendMessage() {}}, persistent: {skeletons: 1}};
  for (const [name, args] of [['championProgress', ''], ['selectedChampionPath', ''], ['selectChampionPath', 'id'],
    ['championProfile', 'pathId'], ['configureChampion', 'unit'], ['championTargets', 'unit,radius,limit,exclude'],
    ['championMelee', 'unit'], ['championVolley', 'unit,dt'], ['recordChampionKill', 'target,source']]) {
    const signature = source.slice(source.indexOf('    ' + name + '(')).split('\n')[0].trim();
    champion[name] = extract(signature, args);
  }
  return champion;
}
const target = (x, health = 100) => ({x, y: 0, health, maxHealth: 100, visible: true, flags: {dead: false}});

test('midgame buildings enforce frontier, every prerequisite and single ownership', () => {
  const {manager, gameModel: m} = managerFixture();
  for (const [id, gate, prerequisites] of [[309, 1000, [211]], [310, 1150, [309]], [311, 1350, [310]], [312, 1500, [311, 307]]]) {
    const building = manager.constructionUpgrades.find(row => row.id === id);
    m.persistentData.constructions = prerequisites.map(id => ({id, rank: 1}));
    m.progressionLevel = gate - 1;
    assert.equal(manager.constructionAvailable(building), false);
    m.progressionLevel = gate;
    for (const required of prerequisites) {
      m.persistentData.constructions = prerequisites.filter(id => id !== required).map(id => ({id, rank: 1}));
      assert.equal(manager.constructionAvailable(building), false);
    }
    m.persistentData.constructions = prerequisites.map(id => ({id, rank: 1}));
    assert.equal(manager.constructionAvailable(building), true);
    m.persistentData.constructions.push({id, rank: 1});
    assert.equal(manager.constructionAvailable(building), false);
  }
  assert.equal(new Set(manager.constructionUpgrades.map(row => row.id)).size, manager.constructionUpgrades.length);
  const upgrades = [...manager.upgrades, ...manager.prestigeUpgrades];
  for (const id of [124, 125, 126]) assert.equal(upgrades.filter(row => row.id === id).length, 1);
});

test('upcoming projects show all missing prerequisites and leave available projects buildable', () => {
  const {manager, gameModel: m} = managerFixture();
  const crucible = manager.constructionUpgrades.find(row => row.id === 312);
  assert.equal(manager.constructionLocks(crucible), 'Frontier 1500 · Ossified Treasury · Spirit Belfry');
  assert.ok(manager.getUpcomingConstructions().some(row => row.id === 312));
  m.progressionLevel = 1500;
  m.persistentData.constructions = [{id: 311, rank: 1}, {id: 307, rank: 1}];
  assert.equal(manager.constructionLocks(crucible), '');
  assert.ok(!manager.getUpcomingConstructions().some(row => row.id === 312));
  assert.ok(manager.getAvailableConstructions().some(row => row.id === 312));
  assert.ok(manager.constructionLeadsTo({id: 307}).includes('Soul Crucible'));
});

test('champion research uses normal prices, resource deduction, gates and caps', () => {
  const {manager, gameModel: m} = managerFixture();
  manager.applyUpgrades = () => {};
  for (const [id, building, cap, cost, currency] of [[124, 310, 5, 25e6, 'bones'], [125, 311, 3, 250e9, 'parts'], [126, 312, 1, 100e6, 'bones']]) {
    const research = manager.upgrades.find(row => row.id === id);
    m.persistentData.constructions = [];
    assert.equal(manager.purchaseUpgrade(research), false);
    m.persistentData.constructions = [{id: building, rank: 1}];
    for (let rank = 0; rank < cap; rank++) {
      const expected = cost * research.multiplier ** rank;
      assert.equal(manager.upgradePrice(research), expected);
      m.persistentData[currency] = expected - 1;
      assert.equal(manager.purchaseUpgrade(research), false);
      m.persistentData[currency] = expected;
      assert.equal(manager.purchaseUpgrade(research), true);
      assert.equal(m.persistentData[currency], 0);
    }
    m.persistentData[currency] = 1e15;
    assert.equal(manager.purchaseUpgrade(research), false);
  }
  m.bonesPCMod = m.partsPCMod = 2;
  manager.applyConstructionUpgrade({type: manager.constructionTypes.ossifiedTreasury});
  assert.equal(m.bonesPCMod, 2.5);
  assert.equal(m.partsPCMod, 2.5);
});

test('old saves default to Vanguard; path choices validate recruitment and buildings and persist', () => {
  const c = championFixture();
  assert.equal(c.championProgress().rank, 0);
  assert.equal(c.selectedChampionPath(), 'vanguard');
  assert.equal(c.selectChampionPath('invalid'), false);
  c.model.constructions = {};
  assert.equal(c.selectChampionPath('reaper'), false);
  c.model.constructions.championCollege = 1;
  c.persistent.skeletons = 0;
  assert.equal(c.selectChampionPath('reaper'), false);
  c.persistent.skeletons = 1;
  let saves = 0;
  c.model.saveData = () => saves++;
  assert.equal(c.selectChampionPath('arcanist'), true);
  c.model.persistentData = JSON.parse(JSON.stringify(c.model.persistentData));
  assert.equal(c.selectedChampionPath(), 'arcanist');
  assert.equal(saves, 1);
});

test('mastery counts each direct champion victim once, rejects low-level and slingshot kills, and caps', () => {
  const c = championFixture(), unit = {championProfile: {id: 'reaper'}};
  const dead = () => ({flags: {dead: true}});
  c.model.level = 999;
  c.recordChampionKill(dead(), unit);
  c.model.level = 1000;
  c.recordChampionKill(dead(), {...unit, netSkeleton: true});
  c.recordChampionKill(dead(), {});
  c.recordChampionKill({flags: {dead: false}}, unit);
  assert.equal(c.championProgress().kills, 0);
  c.model.persistentData.championMasteryKills = 99;
  const victim = dead();
  c.recordChampionKill(victim, unit);
  c.recordChampionKill(victim, unit);
  assert.equal(c.championProgress().kills, 100);
  assert.equal(c.championProgress().rank, 1);
  for (const [kills, rank] of [[249, 1], [250, 2], [500, 3], [1000, 4], [2000, 5], [Infinity, 0]]) {
    c.model.persistentData.championMasteryKills = kills;
    assert.equal(c.championProgress().rank, rank);
  }
  c.model.persistentData.championMasteryKills = 2000;
  c.recordChampionKill(dead(), unit);
  assert.equal(c.championProgress().kills, 2000);
});

test('champion profiles cap research, require rebuilt buildings, and cannot stack or heal on refresh', () => {
  const c = championFixture();
  c.model.zombieHealth = 100;
  c.model.zombieDamage = 10;
  c.model.persistentData.championMasteryKills = 2000;
  c.model.persistentData.upgrades = [{id: 124, rank: 100}, {id: 125, rank: 100}, {id: 126, rank: 100}];
  assert.equal(c.championProfile('reaper').damage, 1.25 * 1.25);
  Object.assign(c.model.constructions, {relicForge: 1, ossifiedTreasury: 1, soulCrucible: 1});
  const profile = c.championProfile('reaper');
  assert.equal(profile.damage, 1.25 * 1.5 * 1.25);
  assert.equal(profile.power, 1.75);
  assert.equal(profile.hits, 3);
  assert.equal(profile.seconds, 6);
  c.activeChampionProfile = profile;
  const unit = {health: 50, maxHealth: 100};
  c.configureChampion(unit);
  const health = unit.health, damage = unit.attackDamage;
  c.configureChampion(unit);
  assert.equal(unit.health, health);
  assert.equal(unit.health / unit.maxHealth, .5);
  assert.equal(unit.attackDamage, damage);
  c.selectChampionPath('vanguard');
  c.configureChampion(unit);
  assert.equal(unit.championProfile.id, 'reaper', 'selection is pending until next battle');
  c.model.constructions = {};
  assert.equal(c.championProfile('vanguard'), null);
  assert.equal(c.championProgress().rank, 5, 'mastery remains after buildings reset');
});

test('Vanguard heals at the signature threshold, limits range and targets, and never overheals', () => {
  const c = championFixture();
  const unit = target(0, 50);
  unit.championProfile = {id: 'vanguard', hits: 4, power: 1.75};
  unit.championHits = 0;
  c.aliveZombies = [unit, ...Array.from({length: 6}, (_, i) => target(i + 1, 80)), target(121, 10)];
  for (let i = 0; i < 3; i++) c.championMelee(unit);
  assert.equal(unit.health, 50);
  c.championMelee(unit);
  assert.equal(unit.health, 85);
  assert.equal(c.aliveZombies.filter(ally => ally.health === 100).length, 4);
  assert.equal(c.aliveZombies.at(-1).health, 10);
  assert.equal(unit.championHits, 0);
});

test('Reaper cleaves two other live targets and credits kills through normal handling', () => {
  const c = championFixture();
  const primary = target(1), other = target(2, 20), second = target(3), third = target(4);
  c.humans = {aliveHumans: [primary, other, second, third], damageHuman(enemy, amount) { enemy.health -= amount; enemy.flags.dead = enemy.health <= 0; }};
  const kills = [];
  c.killingBlow = (enemy, source) => kills.push({enemy, source});
  const unit = {x: 0, y: 0, target: primary, attackDamage: 100, championProfile: {id: 'reaper', hits: 3, power: 1}, championHits: 2};
  c.championMelee(unit);
  assert.equal(primary.health, 100);
  assert.equal(other.health, 0);
  assert.equal(second.health, 50);
  assert.equal(third.health, 100);
  assert.equal(kills.length, 1);
  assert.equal(kills[0].source, unit);
});

test('Arcanist volleys use real orb projectiles, range, cooldown and a three-target limit', () => {
  const c = championFixture();
  c.humans = {aliveHumans: [target(10), target(20), target(30), target(40), target(221)]};
  const shots = [];
  c.bullets = {newBullet: (...args) => shots.push(args)};
  const unit = {x: 0, y: 0, attackDamage: 100, championProfile: {id: 'arcanist', seconds: 6, power: 1.5}, championCooldown: 6};
  c.championVolley(unit, 5);
  assert.equal(shots.length, 0);
  c.championVolley(unit, 1);
  assert.equal(shots.length, 3);
  assert.ok(shots.every(shot => shot[0] === unit && shot[2] === 112.5 && shot[6] === true));
  assert.equal(unit.championCooldown, 6);
  unit.netSkeleton = true;
  c.championVolley(unit, 10);
  assert.equal(shots.length, 3);
});
