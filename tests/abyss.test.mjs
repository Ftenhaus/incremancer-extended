import {extract} from '../tools/balance-runtime.mjs';
import {modelFixture} from './model-fixture.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';

function fixture(level = 3500) {
  const m = modelFixture();
  m.level = m.persistentData.levelUnlocked = level;
  m.startLevel = level => {m.level = level; m.currentState = m.states.playingLevel; m.upgrades.applyUpgrades();};
  return m;
}
function win(m) {
  if (m.persistentData.abyssRun?.stage === 2) m.abyssBoss = {flags: {dead: true}, health: 0};
  m.currentState = m.states.levelCompleted; return m.finishAbyssStage();
}

test('Abyss entry enforces world, tier, frontier, state and trial exclusivity in both directions', () => {
  const m = fixture();
  assert.equal(m.enterAbyss('unknown'), false);
  assert.equal(m.enterAbyss('sea'), false);
  m.level = 3499; assert.equal(m.enterAbyss('forge'), false); m.level = 3500;
  m.persistentData.levelsCompleted = [3600]; assert.equal(m.enterAbyss('forge'), false);
  m.persistentData.levelsCompleted = [];
  m.persistentData.realmTrial = 3500; assert.equal(m.enterAbyss('forge'), false); delete m.persistentData.realmTrial;
  m.persistentData.challengeRun = {id: 'hollow'}; assert.equal(m.enterAbyss('forge'), false); delete m.persistentData.challengeRun;
  assert.equal(m.enterAbyss('forge'), true);
  assert.equal(m.enterChallenge('hollow'), false);
  m.enterDarkRealm(); assert.equal(m.persistentData.realmTrial, undefined);
  assert.equal(m.enterAbyss('forge'), false);
  assert.equal(m.chooseAbyssBoon('war'), false);
  m.currentState = m.states.failed;
  assert.equal(m.retryAbyss(), true);
  assert.equal(m.persistentData.abyssRun.stage, 0);
});

test('three stages require two choices, pay exact-once rewards and grant the next tier only after the sovereign', () => {
  const m = fixture();
  m.enterAbyss('forge');
  assert.equal(m.finishAbyssStage(), false);
  assert.equal(win(m), true);
  assert.equal(m.persistentData.abyssRun.phase, 'choice');
  assert.equal(win(m), false);
  assert.equal(m.abyssTier('forge'), 0);
  assert.equal(m.persistentData.abyssEmbers, undefined);
  assert.equal(m.chooseAbyssBoon('invalid'), false);
  assert.equal(m.chooseAbyssBoon('spoils'), true);
  assert.equal(m.chooseAbyssBoon('war'), false);
  win(m); m.chooseAbyssBoon('spoils');
  const quote = m.abyssReward('forge');
  assert.equal(quote.embers, 12);
  assert.equal(quote.points, 3063375);
  assert.equal(win(m), true);
  assert.equal(m.persistentData.abyssRun.phase, 'victory');
  assert.equal(m.abyssTier('forge'), 1);
  assert.equal(m.legacyShards(), 3);
  assert.equal(m.persistentData.abyssEmbers, 12);
  assert.equal(m.persistentData.prestigePointsToSpend, quote.points);
  m.currentState = m.states.levelCompleted;
  assert.equal(m.finishAbyssStage(), false);
  assert.equal(m.persistentData.abyssEmbers, 12);
  assert.equal(m.leaveAbyss(), true);
  assert.equal(m.level, 3501);
  assert.equal(m.abyssLevel('forge'), 4000);
  assert.equal(m.enterAbyss('forge'), false);
});

test('every world has five escalating tiers with a finite complete reward budget', () => {
  const m = fixture();
  for (const world of m.abyssWorlds) {
    for (let tier = 0; tier < 5; tier++) {
      m.level = m.persistentData.levelUnlocked = world.frontier + tier * 500;
      m.currentState = m.states.playingLevel;
      assert.equal(m.enterAbyss(world.id), true);
      win(m); m.chooseAbyssBoon('war'); win(m); m.chooseAbyssBoon('spark'); win(m);
      assert.equal(m.abyssTier(world.id), tier + 1);
      m.leaveAbyss();
    }
    assert.equal(m.enterAbyss(world.id), false);
    assert.equal(m.abyssReward(world.id).embers, 0);
  }
  assert.equal(m.persistentData.abyssEmbers, 240);
  assert.equal(m.legacyShards(), 105);
});

test('reload restores choice/victory at the expedition level and discards malformed or conflicting attempts', () => {
  const m = fixture(); m.enterAbyss('forge'); win(m);
  m.persistentData = JSON.parse(JSON.stringify(m.persistentData));
  m.level = m.persistentData.levelUnlocked = 3501;
  m.restoreAbyssRun();
  assert.equal(m.level, 3500);
  assert.equal(m.persistentData.abyssRun.phase, 'choice');
  m.chooseAbyssBoon('war'); win(m); m.chooseAbyssBoon('spark'); win(m);
  m.level = 3501; m.restoreAbyssRun();
  assert.equal(m.activeAbyss.id, 'forge');
  assert.equal(m.finishAbyssStage(), false);
  const valid = JSON.parse(JSON.stringify(m.persistentData.abyssRun));
  for (const bad of [{...valid, level: 1}, {...valid, tier: 6}, {...valid, stage: 9}, {...valid, boons: ['bad', 'war']},
    {...valid, boons: []}, {...valid, phase: 'choice'}, {...valid, id: 'unknown'}]) {
    m.persistentData.abyssRun = bad; m.level = 3501; m.restoreAbyssRun();
    assert.equal(m.persistentData.abyssRun, undefined);
    assert.equal(m.level, 3501);
  }
  m.persistentData.abyssRun = valid; m.persistentData.realmTrial = 3501; m.restoreAbyssRun();
  assert.equal(m.persistentData.abyssRun, undefined);
});

test('abandonment and both resets remove attempts but retain Embers, relics and cleared tiers', () => {
  const m = fixture();
  m.persistentData.abyssEmbers = 50;
  m.persistentData.abyssClears = {sea: 1};
  m.persistentData.abyssRelics = {engine: 2}; m.persistentData.abyssRelic = 'engine';
  for (const action of ['leaveAbyss', 'prestige', 'ascend']) {
    m.level = m.persistentData.levelUnlocked = 3500;
    m.currentState = m.states.playingLevel;
    m.enterAbyss('forge'); win(m);
    m.persistentData.prestigePointsEarned = 1;
    m.persistentData.levelsCompleted = [2500];
    m[action]();
    assert.equal(m.persistentData.abyssRun, undefined);
    assert.equal(m.persistentData.abyssEmbers, 50);
    assert.equal(m.relicRank('engine'), 2);
    assert.equal(m.abyssTier('forge'), 0);
    assert.equal(m.abyssTier('sea'), 1);
  }
});

test('relic forge enforces unlocks, exact costs, five-rank caps and one equipped relic', () => {
  const m = fixture(); m.persistentData.abyssEmbers = 240;
  assert.equal(m.upgradeRelic('crown'), false);
  m.persistentData.abyssClears = {forge: 1, sea: 1, citadel: 1};
  assert.equal(m.upgradeRelic('bad'), false);
  for (const relic of m.abyssRelics) {
    for (let rank = 0; rank < 5; rank++) {
      const before = m.persistentData.abyssEmbers;
      assert.equal(m.upgradeRelic(relic.id), true);
      assert.equal(m.persistentData.abyssEmbers, before - (8 + 4 * rank));
    }
    assert.equal(m.upgradeRelic(relic.id), false);
  }
  assert.equal(m.persistentData.abyssEmbers, 0);
  assert.equal(m.equipRelic('engine'), true);
  assert.equal(m.persistentData.abyssRelic, 'engine');
  assert.equal(m.equipRelic('unknown'), false);
  m.level = m.persistentData.levelUnlocked = 4000;
  assert.equal(m.enterAbyss('forge'), true);
  assert.equal(m.equipRelic('crown'), false);
  assert.equal(m.upgradeRelic('lantern'), false);
});

test('world penalties, stacking boons, relics and existing bonuses refresh without compounding', () => {
  for (const world of ['forge', 'sea', 'citadel']) {
    const m = fixture(4500); m.enterAbyss(world);
    win(m); m.chooseAbyssBoon('war'); win(m); m.chooseAbyssBoon('war');
    m.persistentData.abyssRelics = {crown: 5}; m.persistentData.abyssRelic = 'crown';
    m.upgrades.applyUpgrades();
    const health = 2 * 1.35 ** 2 * (world === 'forge' ? .7 : 1);
    const damage = 2 * 1.35 ** 2 * (world === 'citadel' ? .65 : 1);
    assert.ok(Math.abs(m.zombieHealthPCMod - health) < 1e-9);
    assert.ok(Math.abs(m.golemDamagePCMod - damage) < 1e-9);
    const hp = extract('getMaxHealth(e) {', 'e');
    assert.equal(hp.call({gameModel: m}, 4500) / hp(4500), 3);
    for (let i = 0; i < 10; i++) m.upgrades.applyUpgrades();
    assert.ok(Math.abs(m.zombieHealthPCMod - health) < 1e-9);
    assert.equal(m.energyRate, world === 'sea' ? .5 : 1);
    m.leaveAbyss();
    assert.equal(m.zombieHealthPCMod, 2);
    assert.equal(m.zombieDamagePCMod, 2);
  }
  const m = fixture(4500); m.persistentData.abyssRelics = {engine: 5, lantern: 5};
  m.equipRelic('engine'); assert.equal(m.partsPCMod, 2.25);
  m.equipRelic('lantern'); assert.equal(m.partsPCMod, 1); assert.equal(m.energyRate, 2); assert.equal(m.energyMax, 20);
  m.enterAbyss('sea'); win(m); m.chooseAbyssBoon('spark');
  assert.equal(m.energyRate, 2); assert.equal(m.energyMax, 40);
});

test('sovereigns have extra HP, capped healing/drains, reset tints and stop abilities after death', () => {
  for (const world of ['forge', 'sea', 'citadel']) {
    const m = fixture(4500); m.enterAbyss(world);
    win(m); m.chooseAbyssBoon('war'); win(m); m.chooseAbyssBoon('war');
    const boss = {flags: {vip: false, dead: false}, visible: true, tint: 0xffffff, health: 100, maxHealth: 100};
    const ally = {flags: {dead: false}, health: 20, maxHealth: 100};
    m.humans = {humans: [boss], police: {police: []}, army: {armymen: []}, tanks: {tanks: []}, aliveHumans: [boss, ally]};
    m.resetAbyssBoss(); m.setupAbyssBoss();
    assert.equal(boss.maxHealth, 800); assert.equal(boss.health, 800);
    boss.health = 400; m.energy = 100;
    m.updateAbyssBoss(8);
    assert.equal(boss.health, world === 'sea' ? 400 : 440);
    assert.equal(ally.health, world === 'citadel' ? 25 : 20);
    assert.equal(m.energy, world === 'sea' ? 75 : 100);
    m.updateAbyssBoss(100000);
    assert.ok(boss.health <= boss.maxHealth); assert.ok(m.energy >= 0);
    const before = boss.health; boss.flags.dead = true; m.updateAbyssBoss(8);
    assert.equal(boss.health, before);
    m.resetAbyssBoss(); assert.equal(boss.tint, 0xffffff); assert.equal(m.abyssBoss, null);
  }
});

test('a sovereign must actually die before rewards can be claimed', () => {
  const m = fixture(); m.enterAbyss('forge');
  win(m); m.chooseAbyssBoon('war'); win(m); m.chooseAbyssBoon('war');
  m.abyssBoss = {flags: {dead: true}, health: 100};
  m.currentState = m.states.levelCompleted;
  assert.equal(m.finishAbyssStage(), false);
  assert.equal(m.currentState, m.states.failed);
  assert.equal(m.abyssTier('forge'), 0);
  assert.equal(m.persistentData.abyssEmbers, undefined);
  assert.equal(m.retryAbyss(), true);
  assert.equal(win(m), true);
  assert.equal(m.abyssTier('forge'), 1);
});
