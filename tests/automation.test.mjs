import {extract} from '../tools/balance-runtime.mjs';
import {modelFixture} from './model-fixture.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';

test('old Ascensions credit points automatically; purchases validate budget, ID and ownership', () => {
  const m = modelFixture();
  assert.equal(m.ascensionPoints(), 0);
  assert.equal(m.buyAscension('autoShop'), false);
  m.persistentData.ascensionLevel = 3;
  assert.equal(m.ascensionPoints(), 3);
  assert.equal(m.buyAscension('unknown'), false);
  for (const id of ['autoShop', 'autoConstruction', 'autoFactory']) assert.equal(m.buyAscension(id), true);
  assert.equal(m.ascensionPoints(), 0);
  assert.equal(m.buyAscension('autoShop'), false);
  assert.equal(m.autoUpgrades, true);
  assert.equal(m.autoconstructionUnlocked, true);
  assert.equal(m.autoconstruction, false, 'unlocking must not turn automation on');
  assert.equal(m.persistentData.upgrades.length, 0, 'no purchased ranks are granted');
  m.persistentData = JSON.parse(JSON.stringify(m.persistentData));
  m.upgrades.applyUpgrades();
  assert.equal(m.hasAscensionUpgrade('autoFactory'), true);
  assert.equal(m.ascensionPoints(), 0);
});

test('Factory automation unlocks independently from Auto Shop', () => {
  const m = modelFixture();
  m.persistentData.ascensionLevel = 1;
  assert.equal(m.buyAscension('autoFactory'), true);
  assert.equal(m.factoryAutomationEnabled(), true);
  assert.equal(m.autoUpgrades, false);
  let factoryPurchases = 0;
  const manager = {gameModel: m, partFactory: {generators: [{auto: true}], purchaseGenerator() {factoryPurchases++;}},
    buySelectedUpgrades() {assert.fail('shop was not purchased');}};
  m.constructions.factory = true;
  extract('updateAutoUpgrades() {', '').call(manager);
  assert.equal(factoryPurchases, 1);
});

test('shop/Prestige ID lists stay separate and all purchased preferences survive a real reset', () => {
  const m = modelFixture();
  m.persistentData.ascensionLevel = 3;
  m.persistentData.ascensionUpgrades = {autoShop: true, autoConstruction: true, autoFactory: true};
  m.upgrades.upgrades = [{id: 101, auto: true}, {id: 52, auto: false}];
  m.upgrades.prestigeUpgrades = [{id: 101, auto: false}, {id: 111, auto: true}];
  m.partFactory.generators = [{id: 1, auto: true}, {id: 2, auto: false}];
  m.creatureFactory.creatures = [{id: 1, autoLevel: true, autobuild: 7}, {id: 2, autoLevel: false, autobuild: 0}];
  m.creatureLimit = 8;
  m.autoconstruction = true;
  m.persistentData.levelsCompleted = [2500];
  m.ascend();
  assert.equal(m.persistentData.ascensionLevel, 4);
  assert.equal(m.ascensionPoints(), 1);
  assert.equal(m.autoconstruction, true);
  assert.equal(m.upgrades.upgrades[0].auto, true);
  assert.equal(m.upgrades.upgrades[1].auto, false);
  assert.equal(m.upgrades.prestigeUpgrades[0].auto, false);
  assert.equal(m.upgrades.prestigeUpgrades[1].auto, true);
  assert.equal(m.partFactory.generators[0].auto, true);
  assert.equal(m.creatureFactory.creatures[0].autoLevel, true);
  assert.equal(m.creatureFactory.creatures[0].autobuild, 1, 'target clamps to the fresh run limit');
  assert.equal(m.creatureFactory.creatures[1].autobuild, 0);
  assert.equal(m.persistentData.upgrades.length, 0);
  assert.equal(m.persistentData.constructions.length, 0);
  m.upgrades.applyUpgrades();
  assert.equal(m.autoUpgrades, true);
  assert.equal(m.autoconstructionUnlocked, true);
});

test('disabled automation remains disabled after capture, reload and prestige', () => {
  const m = modelFixture();
  m.persistentData.ascensionUpgrades = {autoShop: true, autoConstruction: true};
  m.upgrades.upgrades = [{id: 1, auto: false}];
  m.upgrades.prestigeUpgrades = [];
  m.autoconstruction = false;
  m.captureAscensionAutomation();
  m.persistentData = JSON.parse(JSON.stringify(m.persistentData));
  m.upgrades.upgrades[0].auto = true;
  m.autoconstruction = true;
  m.restoreAscensionAutomation();
  assert.equal(m.upgrades.upgrades[0].auto, false);
  assert.equal(m.autoconstruction, false);
  m.prestige();
  assert.equal(m.autoconstruction, false);
  assert.equal(m.upgrades.upgrades[0].auto, false);
});

test('capped selections remain selected only for permanently owned Auto Shop', () => {
  const check = extract('canAffordUpgrade(e) {', 'e');
  const m = modelFixture();
  const manager = {gameModel: m, types: {}, currentRank: () => 1};
  const upgrade = {type: 'health', cap: 1, auto: true};
  assert.equal(check.call(manager, upgrade), false);
  assert.equal(upgrade.auto, false);
  m.persistentData.ascensionUpgrades = {autoShop: true};
  upgrade.auto = true;
  assert.equal(check.call(manager, upgrade), false);
  assert.equal(upgrade.auto, true);
});

test('permanent construction waits for future projects without losing the enabled preference', () => {
  const m = modelFixture();
  m.autoconstruction = true;
  m.persistentData.currentConstruction = false;
  const manager = {gameModel: m, constructionStates: {paused: 'paused'}, getAvailableConstructions: () => []};
  const update = extract('updateConstruction(e) {', 'e');
  m.persistentData.ascensionUpgrades = {autoConstruction: true};
  update.call(manager, 1);
  assert.equal(m.autoconstruction, true);
  m.persistentData.ascensionUpgrades = {};
  update.call(manager, 1);
  assert.equal(m.autoconstruction, false);
});

test('retained auto-build targets cannot create creatures before their factory is rebuilt', () => {
  const update = extract('update(e) {\n      if (!this.gameModel.constructions.monsterFactory)', 'e,Ue');
  const m = modelFixture();
  m.creatures.creatureCount = [0, 0];
  m.persistentData.creatureLevels = [];
  let built = 0;
  const factory = {gameModel: m, creatures: [{id: 1, type: 1, autobuild: 1, building: true}], startBuilding() {built++;}};
  const Units = class {creatureCount = [0, 0];};
  update.call(factory, 1, Units);
  assert.equal(built, 0);
  assert.equal(factory.creatures[0].building, false);
  m.constructions.monsterFactory = true;
  update.call(factory, 1, Units);
  assert.equal(built, 1);
});

test('permanent unlocks cannot spend prestige points buying the same automation again', () => {
  const m = modelFixture();
  m.persistentData.ascensionUpgrades = {autoShop: true, autoConstruction: true};
  const manager = {gameModel: m, types: {autoshop: 'autoshop', autoconstruction: 'autoconstruction'},
    upgradePrice() {assert.fail('covered unlock must not be quoted for purchase');}};
  const check = extract('canAffordUpgrade(e) {', 'e');
  assert.equal(check.call(manager, {type: 'autoshop', auto: true}), false);
  assert.equal(check.call(manager, {type: 'autoconstruction', auto: true}), false);
});
