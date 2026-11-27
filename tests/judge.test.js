import test from 'node:test';
import assert from 'node:assert/strict';
import { judgeNote, findNearest } from '../src/core/judge.js';
import { TAP_WINDOWS, SWIPE_WINDOWS } from '../src/config/constants.js';

function makeNote(overrides = {}) {
  return {
    id: 0,
    lane: 0,
    hitMs: 4000,
    state: 'pending',
    judgment: null,
    ...overrides,
  };
}

test('点击判定：完美 / 不错 / 漏 / 超出幽灵窗口', () => {
  assert.equal(judgeNote(makeNote(), 4000, TAP_WINDOWS).result, 'perfect');
  assert.equal(judgeNote(makeNote(), 4059, TAP_WINDOWS).result, 'perfect');
  assert.equal(judgeNote(makeNote(), 4061, TAP_WINDOWS).result, 'good');
  assert.equal(judgeNote(makeNote(), 4119, TAP_WINDOWS).result, 'good');
  assert.equal(judgeNote(makeNote(), 4121, TAP_WINDOWS).result, 'miss');
  assert.equal(judgeNote(makeNote(), 4300, TAP_WINDOWS), null);
});

test('滑动判定窗口更宽', () => {
  assert.equal(judgeNote(makeNote(), 4079, SWIPE_WINDOWS).result, 'perfect');
  assert.equal(judgeNote(makeNote(), 4081, SWIPE_WINDOWS).result, 'good');
  assert.equal(judgeNote(makeNote(), 4149, SWIPE_WINDOWS).result, 'good');
  assert.equal(judgeNote(makeNote(), 4151, SWIPE_WINDOWS).result, 'miss');
});

test('findNearest 只找同轨、未判定、幽灵窗口内最近的音符', () => {
  const notes = [
    makeNote({ id: 1, lane: 0, hitMs: 4000 }),
    makeNote({ id: 2, lane: 0, hitMs: 4100 }),
    makeNote({ id: 3, lane: 1, hitMs: 4050 }),
    makeNote({ id: 4, lane: 0, hitMs: 3950, state: 'hit' }),
  ];

  assert.equal(findNearest(notes, 0, 4020, 200).id, 1);
  assert.equal(findNearest(notes, 0, 4090, 200).id, 2);
  assert.equal(findNearest(notes, 1, 4050, 200).id, 3);
  assert.equal(findNearest(notes, 2, 4050, 200), null);
  assert.equal(findNearest(notes, 0, 5000, 200), null);
});
