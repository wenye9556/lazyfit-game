import test from 'node:test';
import assert from 'node:assert/strict';
import { nextGridTime } from '../src/lesson/audioClock.js';
import { LessonAudio } from '../src/lesson/audio.js';

test('音频反馈量化到固定起点的下一半拍，不受 scheduler 游标影响', () => {
  const start = 10;
  const time = nextGridTime(10.4, start, 100, 2);
  assert.ok(Math.abs(time - 10.6) < 1e-9);
  assert.ok(time - 10.4 <= 0.3);
  assert.equal(nextGridTime(9.9, start, 100, 2), start);
});

test('LessonAudio 即使 nextTime 已排程到很远，也不会延迟动作反馈', () => {
  const audio = new LessonAudio(100);
  audio.ctx = { currentTime: 20.4 };
  audio.startTime = 10;
  audio.nextTime = 99;
  assert.ok(Math.abs(audio.quantizeTime(2) - 20.5) < 1e-9);
  audio.ctx = null;
});

test('第 2/3 课的编曲回答句真实在第 3 拍触发', () => {
  const audio = new LessonAudio(100, { variant: 2 });
  const calls = [];
  audio.electricPiano = (time, frequency) => calls.push({ time, frequency });
  audio.scheduleBeat(2, 5);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].time, 5.08);
});
