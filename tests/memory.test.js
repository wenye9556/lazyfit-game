import test from 'node:test';
import assert from 'node:assert/strict';
import { loadMemory, saveReport, memoryIntroLine } from '../src/lesson/memory.js';

function makeStorage() {
  const data = new Map();
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, v),
  };
}

function makeReport(overrides = {}) {
  return {
    lessonId: '1-1',
    mode: 'motion',
    completedSets: 3,
    totalReps: 35,
    totalSets: 3,
    earlyExit: false,
    rhythmCv: 0.14,
    sets: [{ label: '深蹲' }],
    ...overrides,
  };
}

test('无记录时开场台词为 null', () => {
  assert.equal(memoryIntroLine({ lessons: {} }, '1-1'), null);
});

test('提前结束：引用停止的组名', () => {
  const storage = makeStorage();
  saveReport(makeReport({
    earlyExit: true,
    completedSets: 1,
    sets: [{ label: '深蹲' }, { label: '原地踏步' }],
  }), storage);
  const line = memoryIntroLine(loadMemory(storage), '1-1');
  assert.ok(line.includes('原地踏步'), line);
  assert.ok(line.includes('能从哪里开始'), line);
});

test('引导/手指模式：称为安静/跟拍模式', () => {
  const storage = makeStorage();
  saveReport(makeReport({ mode: 'guided' }), storage);
  assert.ok(memoryIntroLine(loadMemory(storage), '1-1').includes('安静模式'));
});

test('三组全完成且节奏稳：按你的速度', () => {
  const storage = makeStorage();
  saveReport(makeReport({ rhythmCv: 0.14 }), storage);
  assert.ok(memoryIntroLine(loadMemory(storage), '1-1').includes('按你的速度'));
});

test('节奏 CV 偏高：不用追拍', () => {
  const storage = makeStorage();
  saveReport(makeReport({ rhythmCv: 0.35 }), storage);
  assert.ok(memoryIntroLine(loadMemory(storage), '1-1').includes('不用追拍'));
});

test('有效动作过少：不评价（design §7.3 禁令）', () => {
  const storage = makeStorage();
  saveReport(makeReport({ completedSets: 0, totalReps: 3 }), storage);
  assert.equal(memoryIntroLine(loadMemory(storage), '1-1'), null);
});

test('存档损坏不崩溃', () => {
  const storage = makeStorage();
  storage.setItem('lazyfit.memory.v1', '{broken json');
  const memory = loadMemory(storage);
  assert.deepEqual(memory.lessons, {});
  assert.deepEqual(memory.completed, {});
});

test('完整课程写入毕业进度，提前结束不写完成标记', () => {
  const storage = makeStorage();
  saveReport(makeReport(), storage);
  assert.equal(loadMemory(storage).completed['1-1'], true);
  const earlyStorage = makeStorage();
  saveReport(makeReport({ earlyExit: true, completedSets: 1 }), earlyStorage);
  assert.equal(loadMemory(earlyStorage).completed['1-1'], undefined);
});

test('累计会话计数只增不减，提前结束也算数（没有失败原则）', () => {
  const storage = makeStorage();
  saveReport(makeReport(), storage);
  saveReport(makeReport({ earlyExit: true, completedSets: 1, totalReps: 6 }), storage);
  const memory = loadMemory(storage);
  assert.equal(memory.sessions, 2, '两次训练（含提前结束）都应计数');
  assert.equal(memory.totalRepsAll, 35 + 6);
  // 旧版存档没有 sessions 字段：读取不崩溃、从 0 起算
  const legacy = makeStorage();
  legacy.setItem('lazyfit.memory.v2', JSON.stringify({ lessons: {}, completed: {}, settings: {} }));
  assert.equal(loadMemory(legacy).sessions, 0);
});

test('台词不含违禁评价（姿势/体力/卡路里/蹲了一半）', () => {
  const storage = makeStorage();
  saveReport(makeReport({ rhythmCv: 0.14 }), storage);
  const line = memoryIntroLine(loadMemory(storage), '1-1') || '';
  for (const banned of ['姿势', '体力', '卡路里', '蹲了一半', '标准']) {
    assert.ok(!line.includes(banned), `台词含违禁词: ${banned}`);
  }
});
