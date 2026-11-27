import test from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS, getLessonVariant, getNextLesson } from '../src/lesson/lessonData.js';
import { buildPhases } from '../src/lesson/session.js';

test('提交版包含阿辰三课与下一课顺序', () => {
  assert.equal(LESSONS.length, 3);
  assert.deepEqual(LESSONS.map((lesson) => lesson.id), ['1-1', '1-2', '1-3']);
  assert.equal(getNextLesson('1-1').id, '1-2');
  assert.equal(getNextLesson('1-3'), null);
  assert.equal(LESSONS[2].customerLeadAll, true);
});

test('三课均为三组，完整目标时长在 50–70 秒', () => {
  for (const lesson of LESSONS) {
    assert.equal(lesson.sets.filter((set) => set.type !== 'rest').length, 3);
    const totalMs = buildPhases(lesson).reduce((sum, phase) => sum + phase.ms, 0);
    assert.ok(totalMs >= 50000 && totalMs <= 70000, `${lesson.id}: ${totalMs}ms`);
  }
});

test('低冲击版本放慢动作，坐姿版本明确使用独立动作类型', () => {
  const low = getLessonVariant(LESSONS[0], 'lowImpact');
  assert.equal(low.sets[0].label, '扶椅起立');
  assert.ok(low.sets[0].repMs > LESSONS[0].sets[0].repMs);
  const seated = getLessonVariant(LESSONS[0], 'seated');
  assert.equal(seated.sets[0].kind, 'seated');
  assert.ok(seated.lowImpactOnly);
});
