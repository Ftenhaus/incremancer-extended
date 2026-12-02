import {extract} from '../tools/balance-runtime.mjs';
import {modelFixture} from './model-fixture.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';

test('new purchases charge exact costs once, reject insufficient points and persist after serialization', () => {
  const m = modelFixture();
  m.persistentData.ascensionLevel = 9;
  for (const [id, cost] of [['eternalChampion', 1], ['eternalArsenal', 3], ['eternalResearch', 2],
    ['swiftConstruction', 1], ['necroticIndustry', 2]]) {
    const before = m.ascensionPoints();
    assert.equal(m.buyAscension(id), true);
    assert.equal(m.ascensionPoints(), before - cost);
    assert.equal(m.buyAscension(id), false);
  }
  assert.equal(m.buyAscension('autoShop'), false);
  m.persistentData = JSON.parse(JSON.stringify(m.persistentData));
  assert.equal(m.ascensionPoints(), 0);
  assert.equal(m.hasAscensionUpgrade('eternalArsenal'), true);
  const poor = modelFixture();
  poor.persistentData.ascensionLevel = 2;
  assert.equal(poor.buyAscension('eternalArsenal'), false);
  assert.equal(poor.ascensionPoints(), 2);
});

test('Undying Companion recruits without trophies and resets only Ascension XP improvements', () => {
  const m = modelFixture(), c = m.skeleton.persistent;
  c.skeletons = 0; c.level = 1; c.xp = 0;
  m.persistentData.ascensionLevel = 1;
  m.persistentData.trophies = [1, 2, 3];
  assert.equal(m.buyAscension('eternalChampion'), true);
  assert.equal(c.skeletons, 1);
  assert.equal(c.xpRate, 1);
  assert.deepEqual(m.persistentData.trophies, [1, 2, 3]);
  c.xpRate = 16; c.level = 30; c.xp = 90;
  m.ensureAscensionChampion();
  assert.equal(c.xpRate, 16, 'stat refresh or loading must not overwrite earned offers');
  m.prestige();
  assert.equal(c.level, 30);
  assert.equal(c.xpRate, 16);
  m.persistentData.levelsCompleted = [2500];
  m.ascend();
  assert.equal(c.skeletons, 1);
  assert.equal(c.xpRate, 1);
  assert.equal(c.level, 1);
  assert.equal(c.xp, 0);
  assert.equal(m.persistentData.trophies.length, 0);
});

test('Soulbound Arsenal keeps item identities and gear sets while Ascension resets level and talents', () => {
  for (const owned of [false, true]) {
    const m = modelFixture(), c = m.skeleton.persistent;
    m.persistentData.ascensionUpgrades = {eternalArsenal: owned};
    const items = [{id: 40, s: 1, r: 7, l: 200, q: true}, {id: 41, s: 2, r: 4, l: 150}];
    const sets = [{name: 'Chaos', slots: [{s: 1, id: 40}]}];
    Object.assign(c, {items, gearSets: sets, gearSetEquipped: 0, currItemId: 42, level: 50, xp: 500, xpRate: 16, talentPoints: 5});
    m.skeleton.talents = [{id: 1, rank: 2}];
    m.persistentData.levelsCompleted = [2500];
    m.ascend();
    assert.equal(c.items.length, owned ? 2 : 0);
    assert.equal(c.gearSets.length, owned ? 1 : 0);
    assert.equal(c.currItemId, owned ? 42 : 0);
    assert.equal(c.gearSetEquipped, owned ? 0 : -1);
    if (owned) { assert.equal(c.items, items); assert.equal(c.gearSets, sets); }
    assert.equal(c.level, 1);
    assert.equal(c.xp, 0);
    assert.equal(c.skeletons, 0, 'arsenal alone does not recruit a champion');
    assert.equal(c.talentPoints, 0);
    assert.equal(m.skeleton.talents.length, 0);
  }
});

test('Immortal Knowledge retains only three research ranks through both resets and clears buildings', () => {
  const m = modelFixture();
  m.persistentData.ascensionUpgrades = {eternalResearch: true};
  m.persistentData.legacyUpgrades = {battleMemory: true};
  m.persistentData.upgrades = [{id: 124, rank: 4}, {id: 125, rank: 2}, {id: 126, rank: 1},
    {id: 99, rank: 7, costType: 'blood'}, {id: 100, rank: 3, costType: 'prestigePoints'}];
  m.persistentData.constructions = [309, 310, 311, 312];
  m.prestige();
  assert.deepEqual(Array.from(m.persistentData.upgrades, r => r.id), [124, 125, 126, 100]);
  m.persistentData.levelsCompleted = [2500];
  m.ascend();
  assert.deepEqual(Array.from(m.persistentData.upgrades, r => [r.id, r.rank]), [[124, 4], [125, 2], [126, 1]]);
  assert.equal(m.persistentData.constructions.length, 0);
  const profile = extract('championProfile(pathId) {', 'pathId');
  const champion = {model: m, championProgress: () => ({rank: 0})};
  assert.equal(profile.call(champion, 'reaper'), null);
  m.constructions = {championCollege: true};
  assert.equal(profile.call(champion, 'reaper').damage, 1.25, 'research waits for buildings');
  m.constructions = {championCollege: true, relicForge: true, ossifiedTreasury: true, soulCrucible: true};
  assert.equal(profile.call(champion, 'reaper').damage, 1.75);
  assert.equal(profile.call(champion, 'reaper').power, 1.5);
  assert.equal(profile.call(champion, 'reaper').hits, 3);
});

test('Necrotic Industry multiplies final income without compounding and survives resets', () => {
  const m = modelFixture();
  m.persistentData.deepRealmClears = 4;
  m.upgrades.applyUpgrades();
  const before = m.partsPCMod;
  m.persistentData.ascensionLevel = 2;
  assert.equal(m.buyAscension('necroticIndustry'), true);
  assert.equal(m.partsPCMod, before * 1.5);
  assert.equal(m.bonesPCMod, before * 1.5);
  for (let i = 0; i < 10; i++) m.upgrades.applyUpgrades();
  assert.equal(m.partsPCMod, before * 1.5);
  m.persistentData.levelsCompleted = [2500]; m.ascend(); m.upgrades.applyUpgrades();
  assert.equal(m.partsPCMod, before * 1.5);
});

test('Grave Architects doubles ticks without reducing total resource costs or bypassing pause/starvation', () => {
  const tick = extract('updateConstruction(e) {', 'e');
  for (const owned of [false, true]) {
    const m = modelFixture();
    m.persistentData.ascensionUpgrades = {swiftConstruction: owned};
    const project = {state: 'building', timeRemaining: 4, costPerTick: {bones: 10}};
    m.persistentData.currentConstruction = project;
    let paid = 0, completed = 0, canPay = true;
    const u = {gameModel: m, constructionTickTimer: 0,
      constructionStates: {paused: 'paused', building: 'building', autoPaused: 'autoPaused'},
      consumeResources(cost) {if (!canPay) return false; paid += cost.bones; return true;},
      completeConstruction() {completed++;}};
    tick.call(u, .01);
    assert.ok(Math.abs(u.constructionTickTimer - (owned ? .98 : .99)) < 1e-9);
    tick.call(u, .6);
    assert.equal(project.timeRemaining, owned ? 2 : 3);
    project.state = 'paused'; tick.call(u, 5);
    assert.equal(project.timeRemaining, owned ? 2 : 3);
    project.state = 'building'; canPay = false; tick.call(u, 2);
    assert.equal(project.state, 'autoPaused');
    canPay = true;
    while (!completed) tick.call(u, 2);
    assert.equal(paid, 40);
    assert.equal(completed, 1);
  }
});

test('construction catches up at high game speeds and charges the final project tick only once', () => {
  const tick = extract('updateConstruction(e) {', 'e');
  for (const owned of [false, true]) {
    const m = modelFixture();
    m.persistentData.ascensionUpgrades = {swiftConstruction: owned};
    const project = {state: 'building', timeRemaining: 100, costPerTick: {bones: 10}};
    m.persistentData.currentConstruction = project;
    let paid = 0, completed = 0;
    const u = {gameModel: m, constructionTickTimer: 1,
      constructionStates: {paused: 'paused', building: 'building'},
      consumeResources(cost) {paid += cost.bones; return true;},
      completeConstruction() {completed++; m.persistentData.currentConstruction = false;}};
    tick.call(u, 10.01);
    assert.equal(project.timeRemaining, owned ? 80 : 90);
    tick.call(u, 100000);
    assert.equal(completed, 1);
    assert.equal(u.constructionTickTimer, 1, 'elapsed time must not carry into a future project');
    assert.equal(paid, 1000);
    tick.call(u, 100000);
    assert.equal(paid, 1000);
  }
});
