import test from 'node:test';
import assert from 'node:assert/strict';
import { ScoreState } from '../src/core/score.js';

test('连击倍率分档', () => {
  const score = new ScoreState();
  score.combo = 0;
  assert.equal(score.multiplier(), 1);
  score.combo = 9;
  assert.equal(score.multiplier(), 1);
  score.combo = 10;
  assert.equal(score.multiplier(), 1.1);
  score.combo = 49;
  assert.equal(score.multiplier(), 1.4);
  score.combo = 50;
  assert.equal(score.multiplier(), 1.5);
  score.combo = 999;
  assert.equal(score.multiplier(), 1.5);
});

test('命中累加连击、伤害、能量', () => {
  const score = new ScoreState();
  const damage = score.hit('perfect', 0);

  assert.equal(damage, 10);
  assert.equal(score.combo, 1);
  assert.equal(score.counts.perfect, 1);
  assert.equal(score.energy, 5);
});

test('Miss 断连击', () => {
  const score = new ScoreState();
  score.hit('perfect', 0);
  score.hit('good', 100);
  score.miss();

  assert.equal(score.combo, 0);
  assert.equal(score.counts.miss, 1);
});

test('能量满触发暴汗，持续 8 秒', () => {
  const score = new ScoreState();
  for (let i = 0; i < 20; i++) {
    score.hit('perfect', i * 100);
  }

  assert.equal(score.energy, 0);
  assert.equal(score.feverUntil, 1900 + 8000);
});

test('准确率按完美 1.0、不错 0.6 计算', () => {
  const score = new ScoreState();
  score.hit('perfect', 0);
  score.hit('good', 100);
  score.miss();

  assert.ok(Math.abs(score.accuracy() - 53.3333) < 0.01);
});

test('虚拟卡路里 = 伤害 × 0.25', () => {
  const score = new ScoreState();
  score.damage = 400;

  assert.equal(score.virtualCals(), 100);
});
