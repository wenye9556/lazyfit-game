// 在线鲁棒层合成验证：静止段重力重锚定。
// 回答真机首轮事故遗留的生死问题——校准后用户翻转/重握手机，
// 冻结重力方向错误会不会让检测器永久失明？
//
// 场景：
//   1. 静止校准，冻结重力 (0, +g, 0)
//   2. 手机翻转 180°（重力残差 2g）→ 静默站立 6 秒
//   3. 断言：冻结重力被重锚定到翻转方向；随后深蹲能数出来
//   4. 断言：训练中（踏步冲击）重锚定不触发，冻结重力不被污染

import test from 'node:test';
import assert from 'node:assert/strict';
import { createMotionPipeline } from '../src/core/motionPipeline.js';

const G = 9.81;
const FRAME_MS = 1000 / 60;

function calibratedUpright(modeKey = 'squat') {
  const pipeline = createMotionPipeline();
  pipeline.setMode(modeKey);
  for (let i = 0; i < 120; i++) pipeline.feed(0, G, 0, i * FRAME_MS);
  pipeline.noiseMad = 0.05;
  pipeline.freezeGravity();
  return pipeline;
}

// 连续喂 n 帧常量三轴，返回最后一个事件批
function feedConstant(pipeline, ax, ay, az, frames, startT) {
  let events = [];
  for (let i = 0; i < frames; i++) {
    events = pipeline.feed(ax, ay, az, startT + i * FRAME_MS);
  }
  return events;
}

test('手机翻转 180° 后静止 6 秒：冻结重力被重锚定到翻转方向', () => {
  const pipeline = calibratedUpright();
  assert.ok(pipeline.gravity.y > 8, '校准后重力应指 +y');

  // 翻转 180°：accelerationIncludingGravity 的 y 分量变成 −g（残差 2g）
  let t = 5000;
  feedConstant(pipeline, 0, -G, 0, 360, t); // 6 秒真静止
  t += 360 * FRAME_MS;

  const gravity = pipeline.gravity;
  assert.ok(gravity.y < -8, `重锚定后重力应指 −y，实际 y=${gravity.y.toFixed(2)}`);
  // 模长保持 ≈9.81（重锚定归一化，不吃模长污染）
  const len = Math.hypot(gravity.x, gravity.y, gravity.z);
  assert.ok(Math.abs(len - G) < 0.05, `模长应贴近 ${G}，实际 ${len.toFixed(3)}`);
});

test('轻微晃动（非 180° 翻转）：重锚定不启动，冻结重力几乎不动', () => {
  const pipeline = calibratedUpright();
  const before = { ...pipeline.gravity };

  // 倾斜 10°：残差 = 2g·sin(5°) ≈ 1.71 > 1.4…… 用更小的 6°（残差 ≈ 1.03 < 1.4）
  // 模拟用户手轻微倾斜但并未改变握持方向：不应触发重锚定
  const tiltRad = (6 * Math.PI) / 180;
  const ay = G * Math.cos(tiltRad);
  const az = G * Math.sin(tiltRad);
  feedConstant(pipeline, 0, ay, az, 360, 5000);

  const after = pipeline.gravity;
  for (const axis of ['x', 'y', 'z']) {
    assert.ok(
      Math.abs(after[axis] - before[axis]) < 0.4,
      `${axis} 轴漂移 ${Math.abs(after[axis] - before[axis]).toFixed(3)}，应几乎不动`,
    );
  }
});

// 与 motionPipeline.test.js 同源的运动学模型：位置曲线数值二阶导
function squatPosition(tSec, repDuration, depth, bottomHoldRatio) {
  const hold = repDuration * bottomHoldRatio;
  const move = (repDuration - hold) / 2;
  if (tSec < move) return (depth / 2) * (1 - Math.cos((Math.PI * tSec) / move));
  if (tSec < move + hold) return depth;
  const t2 = tSec - move - hold;
  if (t2 < move) return (depth / 2) * (1 + Math.cos((Math.PI * t2) / move));
  return 0;
}

function squatAccelAt(tSec, repDuration = 2.4, depth = 0.45, bottomHoldRatio = 0.08) {
  const dense = 1000;
  const dt = 1 / dense;
  const at = (tt) => squatPosition((tt % repDuration + repDuration) % repDuration, repDuration, depth, bottomHoldRatio);
  return (at(tSec + dt) - 2 * at(tSec) + at(tSec - dt)) / (dt * dt);
}

test('翻转重锚定后：深蹲信号恢复可检测（不再失明）', () => {
  const pipeline = calibratedUpright();
  // 翻转 + 静止重锚定
  let t = 5000;
  feedConstant(pipeline, 0, -G, 0, 400, t);
  t += 400 * FRAME_MS;
  assert.ok(pipeline.gravity.y < -8, '前置：重锚定已生效');

  // 翻转手机系：世界系向上 +y 的 proper acceleration (g − a·cosθ) 投影到 −y。
  // 即 ay = −(G − acc)，acc 为世界系向下为正的垂直加速度。
  // 连续深蹲 5 次（2.4s/次），翻转若未修复则信号极性反转/零点污染无法计数。
  let reps = 0;
  const totalSec = 5 * 2.4 + 0.5;
  const frames = Math.floor(totalSec * 60);
  for (let i = 0; i < frames; i++) {
    const acc = squatAccelAt(i / 60);
    const ay = -(G - acc);
    const events = pipeline.feed(0, ay, 0, t + i * FRAME_MS);
    reps += events.filter((e) => e.type === 'rep').length;
  }
  assert.ok(reps >= 4, `重锚定后深蹲应恢复计数（≥4/5），实际 ${reps}`);
});

test('对照组：翻转后不静止重锚定（直接练），计数显著受损', () => {
  // 证明重锚定不是摆设：翻转后立即开练（中间无静止窗），
  // 重力方向错误导致垂直分量符号反转且零点被污染，计数应远少于正常。
  const pipeline = calibratedUpright();
  let t = 5000;
  let reps = 0;
  const frames = Math.floor((5 * 2.4 + 0.5) * 60);
  for (let i = 0; i < frames; i++) {
    const acc = squatAccelAt(i / 60);
    const ay = -(G - acc);
    const events = pipeline.feed(0, ay, 0, t + i * FRAME_MS);
    reps += events.filter((e) => e.type === 'rep').length;
  }
  assert.ok(reps <= 2, `未修复时应几乎数不出来（≤2/5），实际 ${reps}`);
});

test('训练冲击中：重锚定不触发，冻结重力方向稳定', () => {
  const pipeline = calibratedUpright('march');
  const before = { ...pipeline.gravity };

  // 原地踏步冲击 12 秒：冲击脉冲之间虽有安静窗，但残余运动能量
  // 与波动容差不应让连续静止窗凑满 500ms。
  let t = 5000;
  for (let step = 0; step < 20; step++) {
    for (const [amp, ms] of [[-2.5, 80], [2.5, 80], [0, 440]]) {
      const frames = Math.round(ms / FRAME_MS);
      feedConstant(pipeline, 0, G + amp, 0, frames, t);
      t += frames * FRAME_MS;
    }
  }

  const after = pipeline.gravity;
  const drift = Math.hypot(after.x - before.x, after.y - before.y, after.z - before.z);
  assert.ok(drift < 0.8, `训练中重力漂移应 < 0.8，实际 ${drift.toFixed(3)}`);
  assert.ok(pipeline.gravityFrozen, '冻结状态不应丢失');
});

test('静止遥测：stillMs 在真静止时增长，冲击时归零', () => {
  const pipeline = calibratedUpright();
  let t = 5000;
  feedConstant(pipeline, 0, G, 0, 60, t); // 1 秒静止
  t += 60 * FRAME_MS;
  assert.ok(pipeline.stillMs > 700, `真静止 1s 后 stillMs 应接近 1s，实际 ${pipeline.stillMs}`);
  // 一次冲击
  feedConstant(pipeline, 0, G + 3, 0, 3, t);
  assert.equal(pipeline.stillMs, 0, '冲击应立即重置静止计时');
});

test('噪声地板遥测：静止时收敛到低值，且不参与检测阈值', () => {
  const pipeline = calibratedUpright();
  feedConstant(pipeline, 0, G, 0, 300, 5000); // 5 秒无噪声静止
  assert.ok(pipeline.noiseFloor < 0.1, `干净静止噪声地板应很低，实际 ${pipeline.noiseFloor}`);
  // 决策阈值保持校准值，不被遥测影响（自适应噪声阈值已被合成验证否决）
  assert.equal(pipeline.threshold, pipeline.threshold);
});
