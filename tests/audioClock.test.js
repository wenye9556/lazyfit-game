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
  // v3 起该拍同时有旋律声部的回答音（5.12），不变量是：编曲回答句仍在 5.08 触发
  assert.ok(calls.some((c) => Math.abs(c.time - 5.08) < 1e-9), `应有 5.08 的回答句，实际 ${JSON.stringify(calls)}`);
});

test('v3 主旋律：hook 在 bar4 层1后出现，休息段旋律静音', async () => {
  const { arrangeBeat } = await import('../src/lesson/musicSpec.js');
  // bar4 beat0 = index 16：层 0 无 hook，层 1 有 D5 hook
  const layer0 = arrangeBeat(16, { layers: 0, variant: 1 }).filter((e) => e.melody);
  const layer1 = arrangeBeat(16, { layers: 1, variant: 1 }).filter((e) => e.melody);
  assert.equal(layer0.length, 0, '层 0 不应有 hook（音乐随组数渐进）');
  assert.ok(layer1.length >= 1, '层 1 起 bar4 应有 hook 动机');
  // D5 = 587.33Hz
  assert.ok(layer1.some((e) => Math.abs(e.freq - 587.33) < 1), `hook 应以 D5 开头，实际 ${JSON.stringify(layer1)}`);
  // 休息段：任何旋律音都必须静音（安静是课程设计的一部分）
  for (let i = 0; i < 32; i++) {
    const resting = arrangeBeat(i, { layers: 3, variant: 3, resting: true }).filter((e) => e.melody);
    assert.equal(resting.length, 0, `休息段 index${i} 不应有旋律`);
  }
  // 动机完整性：bar4 层3 的 4 拍应有 D-F-E-C 完整四音（v1 不变体错位）
  const notes = [0, 1, 2, 3].map((b) => arrangeBeat(16 + b, { layers: 3, variant: 1 }).filter((e) => e.melody).map((e) => Math.round(e.freq)));
  const hook = notes.flat();
  for (const freq of [587, 698, 659, 523]) { // D5 F5 E5 C5
    assert.ok(hook.some((f) => Math.abs(f - freq) <= 1), `动机缺音 ${freq}Hz，实际 ${JSON.stringify(notes)}`);
  }
});
