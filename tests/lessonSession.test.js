import test from 'node:test';
import assert from 'node:assert/strict';
import { LessonSession } from '../src/lesson/session.js';
import { LESSON_1_1 } from '../src/lesson/lessonData.js';

const GUIDED_STEPS = [
  3000, 1000, 12000, 1500, 6000,
  1000, 12000, 1500, 6000,
  1000, 6000, 1500, 3000,
];

function completeCurrentSet(session) {
  const target = session.phase.target;
  for (let i = 0; i < target; i++) {
    session.completeRep();
  }
  const last = session.setResults[session.setResults.length - 1];
  assert.equal(last.completed, true);
  assert.equal(last.reps, target);
}

function advanceToNextSet(session) {
  let guard = 0;
  while (!session.finished && session.phase.type !== 'set' && guard < 20) {
    session.update(session.phase.ms + 1);
    guard += 1;
  }
}

test('引导模式：按时间走完三组，共 35 次', () => {
  const session = new LessonSession(LESSON_1_1, 'guided');
  session.start();

  for (const step of GUIDED_STEPS) {
    session.update(step);
  }

  assert.equal(session.finished, true);
  const report = session.getReport();
  assert.equal(report.completedSets, 3);
  assert.equal(report.totalReps, 35);
  assert.equal(report.mode, 'guided');
  assert.equal(report.earlyExit, false);
  assert.equal(report.sets.length, 3);
});

test('手指模式：完成三次动作，进入报告', () => {
  const session = new LessonSession(LESSON_1_1, 'finger');
  session.start();
  session.update(3000);
  session.update(1000);
  assert.equal(session.phase.type, 'set');

  completeCurrentSet(session);
  advanceToNextSet(session);
  completeCurrentSet(session);
  advanceToNextSet(session);
  completeCurrentSet(session);

  session.update(1500);
  session.update(3000);

  assert.equal(session.finished, true);
  const report = session.getReport();
  assert.equal(report.completedSets, 3);
  assert.equal(report.totalReps, 35);
  assert.equal(report.mode, 'finger');
});

test('暂停不推进时间轴', () => {
  const session = new LessonSession(LESSON_1_1, 'guided');
  session.start();
  session.update(1000);
  const before = session.phaseElapsed;

  session.pause();
  session.update(5000);
  assert.equal(session.phaseElapsed, before);

  session.resume();
  session.update(1000);
  assert.ok(session.phaseElapsed > before);
});

test('墙钟暂停恢复：后台时长不计入，非单调时间不会倒退锚点', () => {
  const session = new LessonSession(LESSON_1_1, 'guided');
  session.start(1000);
  session.tick(4000);
  session.tick(5000);
  assert.equal(session.phase.type, 'set');
  session.tick(5100);
  session.pause(5200);
  session.tick(9000);
  assert.equal(session.phaseElapsed, 100);
  session.resume(9600);
  session.tick(9700);
  assert.equal(session.phaseElapsed, 300);
  session.tick(9000);
  session.tick(9800);
  assert.equal(session.phaseElapsed, 400);
});

test('提前停止：记录当前组，报告标记早退', () => {
  const session = new LessonSession(LESSON_1_1, 'finger');
  session.start();
  session.update(3000);
  session.update(1000);
  session.completeRep();
  session.completeRep();
  session.stop();

  const report = session.getReport();
  assert.equal(report.earlyExit, true);
  assert.equal(report.completedSets, 0);
  assert.equal(report.sets[0].reps, 2);
  assert.equal(report.sets[0].completed, false);
});

test('真实模式混合计数：实测与引导分别记录，不冒充实测', () => {
  const session = new LessonSession(LESSON_1_1, 'motion');
  session.start();
  session.update(3000);
  session.update(1000);
  session.completeRep(undefined, 'measured');
  session.completeRep(undefined, 'measured');
  session.enableAssist('test');
  session.update(session.phase.ms + 1);
  const result = session.setResults[0];
  assert.equal(result.measuredReps, 2);
  assert.equal(result.guidedReps, 3);
  assert.equal(result.reps, 5);
  const report = session.getReport();
  assert.equal(report.measuredReps.squat, 2);
  assert.equal(report.guidedReps.squat, 3);
  assert.equal(report.assisted, true);
});

test('真实模式连续无信号会改引导，不卡死课程', () => {
  const session = new LessonSession(LESSON_1_1, 'motion');
  session.start();
  session.update(3000);
  session.update(1000);
  session.update(4801);
  assert.equal(session.assisted, true);
  assert.equal(session.totalCurrentReps, 2);
  assert.equal(session.setResults.length, 0);
});

test('手指模式超时：记录实际次数，不冒充完成', () => {
  const session = new LessonSession(LESSON_1_1, 'finger');
  session.start();
  session.update(3000);
  session.update(1000);
  session.completeRep();
  session.completeRep();
  session.update(session.phase.ms + 1);

  const result = session.setResults[0];
  assert.equal(result.reps, 2);
  assert.equal(result.completed, false);
  assert.equal(session.completedSets, 0);
});
