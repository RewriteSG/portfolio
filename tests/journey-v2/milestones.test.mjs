import test from 'node:test';
import assert from 'node:assert/strict';
import {milestoneFrame, parseMilestones} from '../../assets/journey-v2/milestones.js';

test('each star has a centered dwell and a caption-free handoff in either direction', () => {
  for (const i of [0,1,2,3,4,5,4,3,2,1,0]) {
    const at = fraction => milestoneFrame(.48 + .085 * (.34 + .46 * (i + fraction) / 6), 6);
    assert.equal(at(.5).index, i);
    assert.equal(at(.5).zoom, 1);
    assert.equal(at(.5).opacity, 1);
    assert.equal(at(0).opacity, 0);
    assert.equal(at(1).opacity, 0);
  }
});

test('timeline branches preserve dates, roles and descriptions', () => {
  assert.deepEqual(parseMilestones('  2018 ─┴─ 2020\n            App developer — iOS team, agency work',1),
    [{group:1,date:'2018 – 2020',title:'App developer',detail:'iOS team, agency work'}]);
  assert.equal(parseMilestones('',0).length,0);
});
