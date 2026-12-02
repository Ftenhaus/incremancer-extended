import {extract, source} from '../tools/balance-runtime.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';

const Model = vm.runInNewContext(source.slice(0, source.indexOf('const FORK_VERSION')) +
  source.slice(source.indexOf('class GameModel {'), source.indexOf('class UpgradeManager {')) + '\nGameModel',
  {SpellSystem: class {spells = [];}});
function fixture() {
  const m = Object.create(Model.prototype);
  Object.assign(m, {
    level: 2500, currentState: 'playing', states: {playingLevel: 'playing', levelCompleted: 'complete', prestiged: 'prestiged'},
    persistentData: {levelUnlocked: 2500, levelsCompleted: [], upgrades: [], constructions: [], prestigePointsEarned: 1, prestigePointsToSpend: 0, bonesTotal: 0},
    baseStats: {energyRate: 1, brainsRate: 0, bonesRate: 0, energyMax: 10, bloodMax: 1000, brainsMax: 50, zombieHealth: 100, zombieDamage: 10, zombieCost: 10, zombieSpeed: 10, construction: 0, boneCollectorCapacity: 10},
    runicSyphon: {}, skeleton: {persistent: {skeletons: 1}, skeletons: []}, boneCollectors: {update() {}}, partFactory: {generatorsApplied: []},
    creatureFactory: {updateAutoBuild() {}, resetLevels() {}},
    upgrades: {costs: {prestigePoints: 'prestigePoints'}, applyUpgrades() {m.resetToBaseStats(); m.applyEndgameBonuses();}},
    saveData() {}, sendMessage() {}, setupLevel() {m.resetMilestonePrompt();},
    startLevel(level) {m.level = level; if (m.persistentData.challengeRun?.level !== level) delete m.persistentData.challengeRun; m.upgrades.applyUpgrades();}
  });
  m.upgrades.applyUpgrades();
  return m;
}
function close(actual, expected) {assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} != ${expected}`);}

test('Realm rewards scale with the level budget and Deep Realm history, even on an already-cleared level', () => {
  const m = fixture();
  assert.equal(m.realmReward(500), 6263);
  assert.equal(m.realmReward(2500), 156313);
  m.persistentData.levelsCompleted = [2500];
  assert.equal(m.realmReward(), 156313);
  m.persistentData.deepRealmClears = 10;
  assert.equal(m.realmReward(), 312625);
  m.persistentData.realmTrial = 2500;
  m.persistentData.realmRule = 3;
  m.finishDarkRealm();
  m.finishDarkRealm();
  assert.equal(m.persistentData.prestigePointsToSpend, 312625);
  assert.equal(m.persistentData.deepRealmClears, 11);
  assert.equal(m.legacyShards(), 11, 'old Deep Realm clears credit shards without a migration grant');
});

test('challenge entry requires the next tier and true current-run frontier; Realms cannot overlap', () => {
  const m = fixture();
  assert.equal(m.canEnterChallenge('unknown'), false);
  m.level = m.persistentData.levelUnlocked = 2499;
  assert.equal(m.canEnterChallenge('hollow'), false);
  m.level = m.persistentData.levelUnlocked = 2500;
  m.persistentData.levelsCompleted = [3000];
  assert.equal(m.runFrontier(), 3001);
  assert.equal(m.canEnterChallenge('hollow'), false, 'replaying old levels must not lower the frontier');
  m.persistentData.levelsCompleted = [];
  m.persistentData.realmTrial = 2500;
  assert.equal(m.enterChallenge('hollow'), false);
  delete m.persistentData.realmTrial;
  assert.equal(m.enterChallenge('hollow'), true);
  assert.equal(m.activeChallenge.id, 'hollow');
  assert.equal(m.enterChallenge('iron'), false);
  m.enterDarkRealm();
  assert.equal(m.persistentData.realmTrial, undefined);
});

test('challenge tiers pay exact-once rewards, increase requirements and survive serialization', () => {
  const m = fixture();
  m.enterChallenge('hollow');
  m.finishChallenge();
  assert.equal(m.challengeTier('hollow'), 0, 'unfinished battles do not pay');
  m.currentState = 'complete';
  m.persistentData.levelUnlocked = 2501;
  m.persistentData.levelsCompleted = [2500];
  m.finishChallenge();
  m.finishChallenge();
  assert.equal(m.persistentData.prestigePointsToSpend, 625250);
  assert.equal(m.legacyShards(), 3);
  assert.equal(m.challengeLevel('hollow'), 3000);
  m.persistentData = JSON.parse(JSON.stringify(m.persistentData));
  assert.equal(m.challengeTier('hollow'), 1);
  m.currentState = 'playing';
  m.level = m.persistentData.levelUnlocked = 3000;
  assert.equal(m.enterChallenge('hollow'), true);
  close(m.zombieHealthPCMod, 1.05 * .34);
  m.currentState = 'complete';
  m.finishChallenge();
  assert.equal(m.legacyShards(), 8);
  assert.equal(m.persistentData.prestigePointsToSpend, 625250 + 1125375);
  m.persistentData.challengeClears.hollow = 5;
  assert.equal(m.canEnterChallenge('hollow'), false);
  assert.equal(m.challengeReward('hollow').shards, 0);
});

test('challenge modifiers affect the intended stats and are removed without stacking', () => {
  const m = fixture();
  const baseline = {health: m.zombieHealthPCMod, damage: m.zombieDamagePCMod, energy: m.energyRate, cost: m.zombieCost};
  for (const [id, field, expected] of [['hollow', 'zombieHealthPCMod', .4], ['iron', 'golemDamagePCMod', .4], ['fading', 'energyRate', .4]]) {
    m.persistentData.challengeRun = {id, level: 2500, tier: 0};
    m.upgrades.applyUpgrades();
    close(m[field], expected);
    m.upgrades.applyUpgrades();
    close(m[field], expected);
    if (id === 'fading') assert.equal(m.zombieCost, 20);
    assert.equal(m.abandonChallenge(), true);
    assert.equal(m.legacyShards(), 0);
    assert.equal(m.challengeTiers(), 0);
    assert.equal(m.zombieHealthPCMod, baseline.health);
    assert.equal(m.zombieDamagePCMod, baseline.damage);
    assert.equal(m.energyRate, baseline.energy);
    assert.equal(m.zombieCost, baseline.cost);
  }
  assert.equal(m.abandonChallenge(), false);
});

test('Deep Realm and challenge bonuses scale final stats, respect caps and do not compound on refresh', () => {
  const m = fixture();
  m.persistentData.deepRealmClears = 3;
  m.persistentData.challengeClears = {hollow: 2};
  m.upgrades.applyUpgrades();
  close(m.zombieHealthPCMod, 1.3 * 1.1);
  close(m.golemDamagePCMod, 1.3 * 1.1);
  close(m.partsPCMod, 1.3);
  close(m.energyMax, 20 * 1.3);
  m.persistentData.legacyUpgrades = {riftHeart: true};
  m.upgrades.applyUpgrades();
  close(m.zombieHealthPCMod, 1.6 * 1.1);
  assert.equal(m.deepRealmBonus(), 60);
  m.upgrades.applyUpgrades();
  close(m.zombieHealthPCMod, 1.6 * 1.1);
  m.persistentData.deepRealmClears = 2000;
  m.upgrades.applyUpgrades();
  assert.equal(m.deepRealmBonus(), 400);
  close(m.zombieHealthPCMod, 5 * 1.1);
});

test('Living Archive activates unlocked memories with final percentage bonuses', () => {
  const m = fixture();
  m.persistentData.realmSeals = 2;
  m.persistentData.legacyUpgrades = {livingArchive: true};
  m.upgrades.applyUpgrades();
  assert.equal(m.hasSoulMemory('spark'), true);
  assert.equal(m.hasSoulMemory('scholar'), true);
  assert.equal(m.hasSoulMemory('hunter'), false);
  close(m.energyMax, 15 * 1.15);
  close(m.brainsMax, 100 * 1.25);
  m.persistentData.realmSeals = 3;
  m.upgrades.applyUpgrades();
  close(m.zombieDamage, 11);
  close(m.zombieDamagePCMod, 1.15);
  delete m.persistentData.legacyUpgrades;
  m.persistentData.soulMemory = 'hunter';
  m.upgrades.applyUpgrades();
  assert.equal(m.hasSoulMemory('spark'), false);
});

test('Legacy purchases enforce achievements, shard budgets, valid IDs and one-time ownership', () => {
  const m = fixture();
  m.persistentData.deepRealmClears = 3;
  m.persistentData.legacyPrestigeRecord = 4;
  assert.equal(m.legacyShards(), 7);
  assert.equal(m.canBuyLegacy('twinCommand'), false);
  m.persistentData.challengeClears = {hollow: 1};
  assert.equal(m.legacyShards(), 10);
  assert.equal(m.buyLegacy('unknown'), false);
  assert.equal(m.buyLegacy('twinCommand'), true);
  assert.equal(m.legacyShards(), 4);
  assert.equal(m.buyLegacy('twinCommand'), false);
  assert.equal(m.buyLegacy('livingArchive'), false);
  const count = extract('championCount() {', '');
  assert.equal(count.call({model: m, persistent: {skeletons: 1}}), 2);
  assert.equal(count.call({model: m, persistent: {skeletons: 0}}), 0);
  m.persistentData.legacyPrestigeRecord = 100;
  assert.ok(m.legacyRequirements('livingArchive'));
  m.persistentData.realmSeals = 3;
  assert.equal(m.buyLegacy('livingArchive'), true);
  assert.ok(m.legacyRequirements('battleMemory'));
  m.persistentData.championMasteryKills = 100;
  assert.equal(m.buyLegacy('battleMemory'), true);
  assert.equal(m.buyLegacy('riftHeart'), true);
});

test('prestige records award only new milestones; Battle Memory retains research through prestige, not Ascension', () => {
  const m = fixture();
  m.persistentData.levelsCompleted = [1000, 2500];
  m.persistentData.challengeClears = {hollow: 1};
  m.persistentData.legacyUpgrades = {battleMemory: true};
  m.persistentData.upgrades = [{id: 124, rank: 2}, {id: 125, rank: 1}, {id: 52, rank: 1}, {id: 111, rank: 1, costType: 'prestigePoints'}];
  assert.equal(m.prestigeLegacyPreview(), 4);
  m.prestige();
  assert.equal(m.persistentData.legacyPrestigeRecord, 4);
  assert.equal(m.legacyShards(), 7);
  assert.deepEqual(m.persistentData.upgrades.map(row => row.id), [124, 125, 111]);
  assert.equal(m.challengeTier('hollow'), 1);
  m.persistentData.levelsCompleted = [2500];
  assert.equal(m.prestigeLegacyPreview(), 0);
  m.persistentData.levelsCompleted = [3000];
  assert.equal(m.prestigeLegacyPreview(), 1);
  m.ascend();
  assert.equal(m.persistentData.upgrades.length, 0);
  assert.equal(m.hasLegacyUpgrade('battleMemory'), true);
  assert.equal(m.challengeTier('hollow'), 1);
  assert.equal(m.legacyShards(), 7);
});

test('deep clears strengthen archive twin and overflow abilities with bounded rates', () => {
  const m = fixture();
  m.persistentData.realmSeals = 2;
  m.persistentData.soulMemory = 'spark';
  m.persistentData.deepRealmClears = 10;
  m.energy = 30; m.zombieCost = 10;
  let summons = 0;
  const zombies = {model: m, createZombie() {summons++;}};
  const spawn = extract('spawnZombie(e, t) {', 'e,t');
  for (let i = 0; i < 3; i++) spawn.call(zombies, 0, 0);
  assert.equal(summons, 6);
  m.persistentData.soulMemory = 'scholar';
  m.brainsMax = m.persistentData.brains = 100;
  m.brainsPCMod = m.bonesPCMod = 1;
  m.persistentData.bones = 0;
  m.addBrains(10);
  assert.equal(m.persistentData.bones, 2);
});

test('Fading Sun keeps support assignments and energy cannot drain below zero', () => {
  const m = fixture();
  m.persistentData.harpies = 10;
  m.persistentData.boneCollectors = 5;
  m.persistentData.spiders = 2;
  m.persistentData.challengeRun = {id: 'fading', level: 2500, tier: 0};
  m.autoRemoveCollectorsHarpies();
  assert.equal(m.persistentData.harpies, 10);
  assert.equal(m.persistentData.boneCollectors, 5);
  assert.equal(m.persistentData.spiders, 2);
  m.energy = 5; m.energyMax = 20;
  m.addEnergy(-100);
  assert.equal(m.energy, 0);
  m.addEnergy(100);
  assert.equal(m.energy, 20);
});

test('surviving golems receive battle modifiers once while preserving their health fraction and refund price', () => {
  const refresh = extract('refreshCreatureStats(unit) {', 'unit');
  const manager = {creatureFactory: {creatures: [{type: 1}], statsAtLevel: () => ({health: 40, damage: 80})}};
  const unit = {creatureType: 1, level: 5, maxHealth: 100, health: 50, attackDamage: 200, price: 123};
  refresh.call(manager, unit);
  assert.equal(unit.maxHealth, 40);
  assert.equal(unit.health, 20);
  assert.equal(unit.attackDamage, 80);
  assert.equal(unit.price, 123);
  refresh.call(manager, unit);
  assert.equal(unit.health, 20);
});
