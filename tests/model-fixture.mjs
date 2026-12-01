import {source} from '../tools/balance-runtime.mjs';
import vm from 'node:vm';

const Model = vm.runInNewContext(source.slice(0, source.indexOf('const FORK_VERSION')) +
  source.slice(source.indexOf('class GameModel {'), source.indexOf('class UpgradeManager {')) + '\nGameModel',
  {SpellSystem: class {spells = [];}});

export function modelFixture() {
  const m = Object.create(Model.prototype);
  Object.assign(m, {
    level: 1, currentState: 'playing', states: {playingLevel: 'playing', levelCompleted: 'complete', prestiged: 'prestiged'},
    persistentData: {levelUnlocked: 1, levelsCompleted: [], upgrades: [], constructions: [], prestigePointsEarned: 1,
      prestigePointsToSpend: 0, bonesTotal: 0, creatureAutobuild: []},
    baseStats: {energyRate: 1, brainsRate: 0, bonesRate: 0, energyMax: 10, bloodMax: 1000, brainsMax: 50,
      zombieHealth: 100, zombieDamage: 10, zombieCost: 10, zombieSpeed: 10, construction: 0, boneCollectorCapacity: 10},
    runicSyphon: {}, skeleton: {persistent: {skeletons: 1}, skeletons: []}, zombies: {zombies: []}, creatures: {creatures: []},
    boneCollectors: {update() {}}, partFactory: {generatorsApplied: [], generators: []},
    creatureFactory: {creatures: [], updateAutoBuild() {for (const row of this.creatures) row.autobuild = m.persistentData.creatureAutobuild[row.id] || 0;}, resetLevels() {}},
    upgrades: {costs: {prestigePoints: 'prestigePoints'}, upgrades: [], prestigeUpgrades: [], applyUpgrades() {m.resetToBaseStats(); m.applyEndgameBonuses();}},
    saveData() {}, sendMessage() {}, setupLevel() {m.resetMilestonePrompt(); m.creatureLimit = 1; m.restoreAscensionAutomation();}
  });
  m.upgrades.applyUpgrades();
  return m;
}
