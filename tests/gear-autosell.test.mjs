import {extract} from '../tools/balance-runtime.mjs';
import {modelFixture} from './model-fixture.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';

function championFixture(model) {
  const c = {model, persistent: {items: [], xpRate: 2}, awarded: 0, awards: 0,
    addXp(amount, equipment) {assert.equal(equipment, true); this.awarded += amount * this.persistent.xpRate; this.awards++;}};
  for (const [signature, args] of [['salvageXp(item) {', 'item'], ['canAutoSalvage(item) {', 'item'],
    ['autoSalvagePreview() {', ''], ['autoSellSelectedGear() {', '']]) {
    c[signature.slice(0, signature.indexOf('('))] = extract(signature, args);
  }
  return c;
}

test('legacy switches migrate without enabling extra rarities and cannot override an explicit new filter', () => {
  for (const [low, legendary, enabled, selected] of [
    [false, false, false, [1, 2, 3]], [true, false, true, [1, 2, 3]],
    [false, true, true, [4]], [true, true, true, [1, 2, 3, 4]]
  ]) {
    const m = modelFixture();
    Object.assign(m.persistentData, {autoSellGear: low, autoSellGearLegendary: legendary});
    m.migrateGearAutosell();
    assert.equal(m.gearAutosellSettings().enabled, enabled);
    assert.deepEqual(Array.from(m.gearAutosellSettings().rarities), selected);
    assert.equal(m.persistentData.autoSellGear, false);
    assert.equal(m.persistentData.autoSellGearLegendary, false);
  }
  const m = modelFixture();
  m.persistentData.gearAutosell = {enabled: false, rarities: []};
  m.persistentData.autoSellGear = m.persistentData.autoSellGearLegendary = true;
  m.migrateGearAutosell();
  assert.equal(m.gearAutosellSettings().enabled, false);
  assert.equal(m.gearAutosellSettings().rarities.length, 0);
});

test('all seven rarities are independently selectable; settings save and unknown IDs are rejected', () => {
  const m = modelFixture();
  m.persistentData.gearAutosell = {enabled: false, rarities: []};
  let saves = 0;
  m.saveData = () => saves++;
  for (let rarity = 1; rarity <= 7; rarity++) {
    m.toggleGearAutosellRarity(rarity);
    assert.equal(m.gearAutosellSelected(rarity), true);
    m.toggleGearAutosellRarity(rarity);
    assert.equal(m.gearAutosellSelected(rarity), false);
  }
  m.toggleGearAutosellRarity(999);
  assert.equal(saves, 14);
  m.toggleGearAutosell();
  assert.equal(m.gearAutosellSettings().enabled, true);
  assert.equal(saves, 15);
});

test('selected rarities salvage once for the quoted XP and equipped gear is always retained', () => {
  const m = modelFixture(), c = championFixture(m);
  m.persistentData.gearAutosell = {enabled: true, rarities: [2, 5, 7]};
  c.persistent.items = Array.from({length: 7}, (_, i) => ({id: i + 1, r: i + 1, l: 1}));
  const equipped = Array.from({length: 7}, (_, i) => ({id: i + 8, r: i + 1, l: 1, q: true}));
  c.persistent.items.push(...equipped);
  const preview = c.autoSalvagePreview();
  assert.equal(preview.count, 3);
  assert.equal(preview.xp, (100 + 220 + 300) * 2);
  assert.equal(c.autoSellSelectedGear(), 3);
  assert.equal(c.awarded, preview.xp);
  assert.equal(c.awards, 1);
  assert.ok(equipped.every(item => c.persistent.items.includes(item)));
  assert.deepEqual(Array.from(c.persistent.items).filter(item => !item.q).map(item => item.r), [1, 3, 4, 6]);
  assert.equal(c.autoSellSelectedGear(), 0);
  assert.equal(c.awards, 1);
});

test('paused and empty filters keep gear; preview works while paused and malformed items are protected', () => {
  const m = modelFixture(), c = championFixture(m);
  m.persistentData.gearAutosell = {enabled: false, rarities: [4]};
  const items = [{r: 4, l: 1, se: [1]}, {r: 4, l: -1}, {r: 4, l: Infinity}, {r: 99, l: 1}];
  c.persistent.items = items;
  assert.equal(c.autoSalvagePreview().count, 1, 'spells are included when their rarity is selected');
  assert.equal(c.autoSellSelectedGear(), 0);
  assert.equal(c.persistent.items.length, 4);
  m.persistentData.gearAutosell = {enabled: true, rarities: []};
  assert.equal(c.autoSellSelectedGear(), 0);
  m.persistentData.gearAutosell.rarities = [4];
  assert.equal(c.autoSellSelectedGear(), 1);
  assert.deepEqual(Array.from(c.persistent.items), items.slice(1));
});

test('filter configuration sanitizes imported values and survives reload, prestige and Ascension', () => {
  const m = modelFixture();
  m.persistentData.gearAutosell = {enabled: true, rarities: [7, 5, 5, 99, '4']};
  m.migrateGearAutosell();
  assert.deepEqual(Array.from(m.gearAutosellSettings().rarities), [5, 7]);
  m.persistentData = JSON.parse(JSON.stringify(m.persistentData));
  m.prestige();
  assert.equal(m.gearAutosellSettings().enabled, true);
  assert.deepEqual(Array.from(m.gearAutosellSettings().rarities), [5, 7]);
  m.persistentData.levelsCompleted = [2500];
  m.ascend();
  assert.equal(m.gearAutosellSettings().enabled, true);
  assert.deepEqual(Array.from(m.gearAutosellSettings().rarities), [5, 7]);
  m.persistentData.gearAutosell = {enabled: 'false', rarities: 'all'};
  m.migrateGearAutosell();
  assert.equal(m.gearAutosellSettings().enabled, false);
  assert.equal(m.gearAutosellSettings().rarities.length, 0);
});
