import {extract} from '../tools/balance-runtime.mjs';
import {modelFixture} from './model-fixture.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';

test('effective DPS uses real elapsed time, expires at five seconds and keeps battle totals', () => {
  const m = modelFixture();
  m.resetDamageMeter(0);
  m.gameSpeed = 100;
  m.persistentData.ascensionLevel = 5;
  m.recordDamage('zombies', 100, 1000);
  m.recordDamage('harpies', 50, 2000);
  m.recordDamage('unknown', 10, 2100);
  assert.equal(m.damageRates(5000).zombies, 20);
  assert.equal(m.damageRates(5000).harpies, 10);
  assert.equal(m.damageRates(5000).other, 2);
  assert.equal(m.damageRates(6000).zombies, 0);
  assert.equal(m.damageRates(8000).harpies, 0);
  assert.equal(m.damageTotals.zombies, 100);
  m.resetDamageMeter(9000);
  assert.equal(m.damageTotals.zombies, 0);
  assert.equal(m.damageSamples.length, 0);
});

test('damage history stays bounded, aggregates bursts and rejects invalid values', () => {
  const m = modelFixture();
  m.resetDamageMeter(0);
  for (let time = 0; time < 10000; time++) m.recordDamage('zombies', 1, time);
  for (const amount of [-1, 0, Infinity, NaN]) m.recordDamage('zombies', amount, 9999);
  assert.ok(m.damageSamples.length <= 51);
  assert.equal(m.damageTotals.zombies, 10000);
  assert.equal(m.damageRates(10000).zombies, 980);
});

test('source attribution separates elemental golems, champions and persistent effects', () => {
  const m = modelFixture();
  assert.equal(m.damageGroup({flags: {golem: true}, creatureType: 3}), 'golem3');
  assert.equal(m.damageGroup({combatGroup: 'skeleton'}), 'skeleton');
  assert.equal(m.damageGroup('burn'), 'burn');
  assert.equal(m.damageGroup('plague'), 'plague');
  assert.equal(m.damageGroup(null), 'other');
});

test('damage meter excludes overkill and dead targets without altering combat or rewards', () => {
  const m = modelFixture();
  m.resetDamageMeter();
  let blood = 0, brains = 0, xp = 0;
  m.addBlood = amount => blood += amount;
  m.addBrains = amount => brains += amount;
  const human = {gameModel: m, blood: {newSplatter() {}}, bones: {newBones() {}}, skeleton: {addXp() {xp++;}, testForLoot() {}}, army: {assaultStarted: true}};
  const victim = {health: 30, maxHealth: 30, timer: {}, flags: {}, deadTexture: []};
  const hit = extract('damageHuman(e, t, source = null) {', 'e,t,source,PartsPiles');
  hit.call(human, victim, 100, 'zombies', {instance: null});
  assert.equal(m.damageTotals.zombies, 30);
  assert.equal(victim.health, -70, 'original damage application is preserved');
  assert.equal(blood, 33);
  assert.equal(brains, 1);
  assert.equal(xp, 1);
  hit.call(human, victim, 100, 'harpies', {instance: null});
  assert.equal(m.damageTotals.harpies, 0);
  assert.equal(brains, 1);
});

test('live army rows sum actual HP, count only living visible units and estimate crit/attack-speed DPS', () => {
  const m = modelFixture();
  m.resetDamageMeter(0);
  m.runeEffects = {attackSpeed: 2, critChance: .25, critDamage: 2};
  m.ShockPCMod = 1.5;
  m.burningSpeedMod = 2;
  m.zombies.zombies = [
    {combatGroup: 'zombies', flags: {}, health: 50, maxHealth: 100, mod: 1},
    {combatGroup: 'zombies', flags: {burning: true}, health: 200, maxHealth: 200, mod: 2},
    {combatGroup: 'zombies', flags: {dead: true}, health: 0, maxHealth: 100},
    {combatGroup: 'zombies', flags: {}, visible: false, health: 100, maxHealth: 100}
  ];
  m.persistentData.harpies = 2;
  m.recordDamage('zombies', 50, 2000);
  m.updateCombatStats(5000);
  const row = m.combatRows.find(row => row.key === 'zombies');
  assert.equal(row.count, 2);
  assert.equal(row.hp, 250);
  assert.equal(row.maxHp, 300);
  assert.equal(row.attack, 15);
  assert.equal(row.meleeDps, 62.5);
  assert.equal(row.dps, 10);
  const harpies = m.combatRows.find(row => row.key === 'harpies');
  assert.equal(harpies.hp, null);
  assert.equal(harpies.attack, 20);
  assert.equal(harpies.meleeDps, null);
  m.zombieHarpies = true;
  m.updateCombatStats(5100);
  assert.equal(m.combatRows.find(row => row.key === 'harpies').attack, 0);
});

test('factory overview uses the real blueprint and distinguishes it from current army HP and DPS', () => {
  const m = modelFixture();
  m.creatureFactory.statsAtLevel = () => ({health: 1200, damage: 90});
  m.runeEffects = {attackSpeed: 2, critChance: .5, critDamage: 2};
  m.ShockPCMod = 1.5;
  m.combatRows = [{key: 'golem1', count: 2, hp: 100, maxHp: 400, dps: 33}];
  const stats = m.creatureOverview({type: 1, level: 5, speed: 30});
  assert.equal(stats.health, 1200);
  assert.equal(stats.interval, 1);
  assert.equal(stats.meleeDps, 135);
  assert.equal(stats.currentHp, 100);
  assert.equal(stats.dps, 33);
  m.runeEffects.attackSpeed = 0;
  assert.equal(m.meleeInterval(3), Infinity);
  assert.equal(m.creatureOverview({type: 1, level: 5, speed: 30}).meleeDps, 0);
});
