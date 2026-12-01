import {extract} from '../tools/balance-runtime.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';

function modelFixture() {
  return {
    level: 2500, persistentData: {levelsCompleted: [2500]},
    currentState: 'completed', states: {levelCompleted: 'completed'},
    isMilestoneStage: extract('isMilestoneStage(e) {', 'e'),
    canAscend: extract('canAscend() {', ''),
    requestMilestone: extract('requestMilestone() {', ''),
    resetMilestonePrompt: extract('resetMilestonePrompt() {', '')
  };
}

test('Ascension eligibility requires a milestone cleared in the current run', () => {
  const m = modelFixture();
  for (const [levels, eligible] of [[[], false], [[2499], false], [[2500], true], [[3000], true], [[2501], false]]) {
    m.persistentData.levelsCompleted = levels;
    m.persistentData.allTimeHighestLevel = 5000;
    assert.equal(m.canAscend(), eligible);
  }
});

test('an open milestone cannot reassert its trigger; starting another battle clears every transient flag', () => {
  const m = modelFixture();
  m.requestMilestone();
  assert.equal(m._milestonePending, true);
  m._milestonePending = false;
  m._milestoneDialogOpen = true;
  for (let frame = 0; frame < 10; frame++) m.requestMilestone();
  assert.equal(m._milestonePending, false);
  m._milestoneHandled = true;
  m.resetMilestonePrompt();
  assert.equal(m._milestonePending, false);
  assert.equal(m._milestoneDialogOpen, false);
  assert.equal(m._milestoneHandled, false);
  m.requestMilestone();
  assert.equal(m._milestonePending, true);
  m.resetMilestonePrompt();
  m.level = 2501;
  m.requestMilestone();
  assert.equal(m._milestonePending, false);
});

test('a deferred Ascension dialog can be cancelled without advancing or resetting', () => {
  const m = modelFixture();
  const c = {model: m};
  m.nextLevel = () => assert.fail('cancel must not advance');
  m.ascend = () => assert.fail('cancel must not ascend');
  const show = extract('c.showAscensionPrompt = function(fromMilestone)', 'c,fromMilestone');
  show(c, false);
  assert.equal(c.confirmLabel, 'Cancel');
  assert.equal(c.confirmLabel2, 'Ascend');
  c.confirmCallback();
  assert.equal(c.confirmCallback, false);
  assert.equal(c.confirmCallback2, false);
  assert.equal(m.canAscend(), true);
});

test('Resume advances once and Ascend only calls the reset after explicit selection', () => {
  const m = modelFixture();
  const c = {model: m};
  let next = 0, ascended = 0;
  m.nextLevel = () => { next++; m.resetMilestonePrompt(); };
  m.ascend = () => { ascended++; m.resetMilestonePrompt(); };
  const show = extract('c.showAscensionPrompt = function(fromMilestone)', 'c,fromMilestone');
  show(c, true);
  assert.equal(m._milestoneDialogOpen, true);
  assert.equal(c.confirmLabel, 'Resume');
  assert.equal(ascended, 0);
  c.confirmCallback();
  assert.equal(next, 1);
  show(c, false);
  assert.equal(ascended, 0);
  c.confirmCallback2();
  assert.equal(ascended, 1);
  assert.equal(next, 1);
  m.persistentData.levelsCompleted = [];
  show(c, false);
  assert.equal(c.confirmCallback, false);
});
