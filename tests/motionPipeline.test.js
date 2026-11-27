// 检测管线物理验证：合成传感器数据，不依赖真机
// 目的：在真机测试之前，用运动学模型回答三个生死问题——
//   1. 慢速深蹲会不会被劈成两次计数？（p'' 的 +−−+ 四脉冲结构）
//   2. 静止噪声会不会误计？
//   3. 踏步冲击会不会漏计/多计？
// 模型：深蹲用位置曲线的数值二阶导（下降/底部停留/上升三段余弦缓动），
//       含手机缓慢倾斜（重力泄漏）与传感器白噪声，采样率可降采样。

import test from 'node:test';
import assert from 'node:assert/strict';
import { createMotionPipeline } from '../src/core/motionPipeline.js';

// 可复现随机数（LCG）
function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

function gaussian(rng) {
  const u = Math.max(rng(), 1e-9);
  const v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

// 生成一次深蹲的胸口高度位置曲线（向下为正，米）
// 结构：下降（cosine 缓动）→ 底部停留 → 上升（cosine 缓动）
function squatPosition(tSec, repDuration, depth, bottomHoldRatio) {
  const hold = repDuration * bottomHoldRatio;
  const move = (repDuration - hold) / 2;
  if (tSec < move) {
    // 下降段：0 → depth
    return (depth / 2) * (1 - Math.cos((Math.PI * tSec) / move));
  }
  if (tSec < move + hold) return depth;
  const t2 = tSec - move - hold;
  if (t2 < move) {
    // 上升段：depth → 0
    return (depth / 2) * (1 + Math.cos((Math.PI * t2) / move));
  }
  return 0;
}

// 数值二阶导求加速度（1kHz 密集采样后差分）
function verticalAccelSeries(repDuration, depth, bottomHoldRatio, totalSec, sampleHz) {
  const dense = 1000;
  const n = Math.floor(totalSec * dense);
  const pos = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    pos[i] = squatPosition((i / dense) % repDuration, repDuration, depth, bottomHoldRatio);
  }
  const acc = new Float64Array(n);
  const dt = 1 / dense;
  for (let i = 1; i < n - 1; i++) {
    acc[i] = (pos[i + 1] - 2 * pos[i] + pos[i - 1]) / (dt * dt);
  }
  acc[0] = acc[1];
  acc[n - 1] = acc[n - 2];
  // 重采样到目标采样率
  const out = [];
  const step = dense / sampleHz;
  for (let t = 0; t < totalSec; t += 1 / sampleHz) {
    const idx = Math.min(n - 1, Math.round(t * dense));
    out.push(acc[idx]);
  }
  return out;
}

// 把垂直加速度装到"含重力三轴"里，含手机缓慢倾斜造成的重力泄漏
// 简化二维模型：手机竖直握持，绕 x 轴缓慢俯仰 tiltAmp 弧度
function feedSeries(pipeline, accSeries, sampleHz, { noiseSigma = 0, tiltAmp = 0, seed = 42, startMs = 100000 } = {}) {
  const rng = makeRng(seed);
  const g = 9.81;
  const events = [];
  const dtMs = 1000 / sampleHz;

  accSeries.forEach((acc, i) => {
    const tSec = i / sampleHz;
    // 缓慢倾斜：周期约 7 秒，模拟握持不稳定
    const theta = tiltAmp * Math.sin((2 * Math.PI * tSec) / 7);
    // 世界系：垂直加速度 acc（向下为正）− 重力（向下 +g）
    // 加速计测量的是 proper acceleration = a − g_world
    // 静止时 acc=0 → 测量值垂直分量 +g（向上）
    const properWorldY = -(acc) + g; // 向上为正
    // 转到手机系（绕 x 旋转 theta）：y/z 分量
    const ay = properWorldY * Math.cos(theta);
    const az = properWorldY * Math.sin(theta);
    const nx = noiseSigma ? gaussian(rng) * noiseSigma : 0;
    const ny = noiseSigma ? gaussian(rng) * noiseSigma : 0;
    const nz = noiseSigma ? gaussian(rng) * noiseSigma : 0;
    const t = startMs + i * dtMs;
    for (const ev of pipeline.feed(nx, ay + ny, az + nz, t)) {
      events.push({ ...ev, tSec });
    }
  });
  return events;
}

function calibratedPipeline(modeKey, noiseSigma = 0) {
  const pipeline = createMotionPipeline();
  pipeline.setMode(modeKey);
  // 模拟真实使用：先静止校准冻结重力
  const g = 9.81;
  for (let i = 0; i < 120; i++) {
    pipeline.feed(0, g, 0, i * (1000 / 60));
  }
  pipeline.noiseMad = noiseSigma * 0.675; // 正态噪声 MAD ≈ 0.675σ
  pipeline.freezeGravity();
  return pipeline;
}

function countReps(events) {
  return events.filter((e) => e.type === 'rep').length;
}

// ---------- 静止测试 ----------

test('静止 30 秒（σ=0.12 噪声 + 轻微倾斜）：0 次误计', () => {
  const pipeline = calibratedPipeline('still', 0.12);
  const silent = new Array(30 * 60).fill(0);
  const events = feedSeries(pipeline, silent, 60, { noiseSigma: 0.12, tiltAmp: 0.05, seed: 7 });
  assert.equal(countReps(events), 0);
});

test('静止 30 秒（大噪声 σ=0.3）：0 次误计', () => {
  const pipeline = calibratedPipeline('still', 0.3);
  const silent = new Array(30 * 60).fill(0);
  const events = feedSeries(pipeline, silent, 60, { noiseSigma: 0.3, tiltAmp: 0.04, seed: 11 });
  assert.equal(countReps(events), 0);
});

// ---------- 深蹲双计风险（核心生死问题） ----------

const SQUAT_GRID = [
  { name: '标准 2.4s', repDuration: 2.4, bottomHoldRatio: 0.08 },
  { name: '慢速 3.4s 长底部停留', repDuration: 3.4, bottomHoldRatio: 0.2 },
  { name: '慢速 3.0s', repDuration: 3.0, bottomHoldRatio: 0.12 },
  { name: '最快 1.7s', repDuration: 1.7, bottomHoldRatio: 0.05 },
];

for (const cfg of SQUAT_GRID) {
  test(`深蹲 10 次（${cfg.name}，60Hz 含噪声倾斜）：计数 9–10，严禁双计`, () => {
    const pipeline = calibratedPipeline('squat', 0.1);
    const reps = 10;
    const totalSec = reps * cfg.repDuration + 1;
    const acc = verticalAccelSeries(cfg.repDuration, 0.45, cfg.bottomHoldRatio, totalSec, 60);
    const events = feedSeries(pipeline, acc, 60, { noiseSigma: 0.1, tiltAmp: 0.12, seed: 3 });
    const count = countReps(events);
    const rejects = events.filter((e) => e.type === 'reject').length;
    assert.ok(count <= reps, `双计！${cfg.name} 数出 ${count}/${reps}（reject ${rejects}）`);
    assert.ok(count >= reps - 1, `漏计！${cfg.name} 数出 ${count}/${reps}`);
  });
}

test('深蹲 10 次（2.4s，降采样 20Hz）：计数 9–10', () => {
  const pipeline = calibratedPipeline('squat', 0.1);
  const acc = verticalAccelSeries(2.4, 0.45, 0.08, 10 * 2.4 + 1, 20);
  const events = feedSeries(pipeline, acc, 20, { noiseSigma: 0.1, tiltAmp: 0.1, seed: 5 });
  const count = countReps(events);
  assert.ok(count >= 9 && count <= 10, `20Hz 数出 ${count}/10`);
});

test('深蹲浅蹲（depth 0.2m）10 次：允许漏计但严禁双计', () => {
  const pipeline = calibratedPipeline('squat', 0.1);
  const acc = verticalAccelSeries(2.4, 0.2, 0.08, 10 * 2.4 + 1, 60);
  const events = feedSeries(pipeline, acc, 60, { noiseSigma: 0.1, tiltAmp: 0.1, seed: 9 });
  const count = countReps(events);
  assert.ok(count <= 10, `浅蹲双计！数出 ${count}/10`);
});

// ---------- 原地踏步 ----------
// 踏步模型：每步一个短促冲击脉冲对（脚跟着地冲击经身体传导），步频 0.6s

function marchAccelSeries(stepInterval, totalSteps, sampleHz) {
  const totalSec = stepInterval * totalSteps + 1;
  const n = Math.floor(totalSec * sampleHz);
  const out = new Array(n).fill(0);
  for (let step = 0; step < totalSteps; step++) {
    const t0 = step * stepInterval;
    for (let i = 0; i < n; i++) {
      const t = i / sampleHz;
      const local = t - t0;
      if (local >= 0 && local < 0.16) {
        // 冲击脉冲：先负后正的半正弦对，峰值 ±2.5
        const phase = local / 0.16;
        out[i] += (phase < 0.5 ? -1 : 1) * 2.5 * Math.sin(Math.PI * (phase < 0.5 ? phase * 2 : (phase - 0.5) * 2));
      }
    }
  }
  return out;
}

test('原地踏步 20 步（0.6s/步，60Hz）：计数 18–20', () => {
  const pipeline = calibratedPipeline('march', 0.1);
  const acc = marchAccelSeries(0.6, 20, 60);
  const events = feedSeries(pipeline, acc, 60, { noiseSigma: 0.12, tiltAmp: 0.1, seed: 13 });
  const count = countReps(events);
  assert.ok(count >= 18 && count <= 20, `踏步数出 ${count}/20`);
});

test('原地踏步 20 步（0.6s/步，降采样 30Hz）：计数 18–20', () => {
  const pipeline = calibratedPipeline('march', 0.1);
  const acc = marchAccelSeries(0.6, 20, 30);
  const events = feedSeries(pipeline, acc, 30, { noiseSigma: 0.12, tiltAmp: 0.1, seed: 17 });
  const count = countReps(events);
  assert.ok(count >= 18 && count <= 20, `30Hz 踏步数出 ${count}/20`);
});

// ---------- 打拳干扰 ----------
// 另一只手无负重出拳：握机手只有小幅伴随抖动，低于动作幅度

test('打拳干扰 10 次（小幅抖动 0.4 幅值）：0 次误计', () => {
  const pipeline = calibratedPipeline('punch', 0.1);
  // 小幅脉冲对，幅度仅为深蹲的零头
  const totalSec = 20;
  const n = Math.floor(totalSec * 60);
  const acc = new Array(n).fill(0);
  for (let punch = 0; punch < 10; punch++) {
    const t0 = punch * 2 + 0.5;
    for (let i = 0; i < n; i++) {
      const local = i / 60 - t0;
      if (local >= 0 && local < 0.12) {
        const phase = local / 0.12;
        acc[i] += (phase < 0.5 ? -1 : 1) * 0.4 * Math.sin(Math.PI * (phase < 0.5 ? phase * 2 : (phase - 0.5) * 2));
      }
    }
  }
  const events = feedSeries(pipeline, acc, 60, { noiseSigma: 0.12, tiltAmp: 0.06, seed: 19 });
  assert.equal(countReps(events), 0);
});
