import {
  CANVAS_W,
  CANVAS_H,
  BEAT_MS,
  TAP_WINDOWS,
  SWIPE_WINDOWS,
  GHOST_MS,
  TEST_CHART_BEATS,
} from './config/constants.js';
import { PALETTE } from './config/palette.js';
import { ACTIONS_BY_LANE } from './config/actions.js';
import { Clock } from './core/clock.js';
import { buildTestChart } from './core/chart.js';
import { judgeNote, findNearest } from './core/judge.js';
import { ScoreState } from './core/score.js';
import { LaneInput } from './input/lanes.js';
import { drawScene } from './render/scene.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const BOSS_MAX_HP = 260;

const state = {
  phase: 'title',
  notes: [],
  score: new ScoreState(),
  bossHp: BOSS_MAX_HP,
  bossMaxHp: BOSS_MAX_HP,
  lastJudgment: null,
  effects: [],
  hitFlash: 0,
  fps: 0,
};

const clock = new Clock();
let audioCtx = null;
let starting = false;

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  canvas.width = CANVAS_W * dpr;
  canvas.height = CANVAS_H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;
}

window.addEventListener('resize', resize);
resize();

// 代码生成节拍器 + 底鼓，零音频文件
function scheduleMusic(context, startAt) {
  const beats = 100;

  for (let i = 0; i < beats; i++) {
    const when = startAt + i * (BEAT_MS / 1000);
    const isKick = i % 4 === 0;

    const osc = context.createOscillator();
    const gain = context.createGain();

    osc.type = isKick ? 'sine' : 'square';
    osc.frequency.setValueAtTime(isKick ? 140 : 980, when);
    if (isKick) {
      osc.frequency.exponentialRampToValueAtTime(60, when + 0.08);
    }

    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(isKick ? 0.35 : 0.07, when + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + (isKick ? 0.18 : 0.08));

    osc.connect(gain).connect(context.destination);
    osc.start(when);
    osc.stop(when + 0.2);
  }
}

async function startGame() {
  if (state.phase !== 'title' || starting) return;
  starting = true;

  try {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    await audioCtx.resume();

    const audioStart = audioCtx.currentTime + 0.1;
    scheduleMusic(audioCtx, audioStart);
    clock.start();

    state.notes = buildTestChart();
    state.phase = 'playing';
  } catch (error) {
    console.error(error);
    // 不阻塞：用单调时钟继续，画面保留视觉节拍
    clock.start();
    state.notes = buildTestChart();
    state.phase = 'playing';
  } finally {
    starting = false;
  }
}

const input = new LaneInput(canvas, {
  onTap(lane, perfNow) {
    if (state.phase !== 'playing') return;
    handleInput(lane, 'tap', perfNow);
  },
  onSwipe(lane, direction, perfNow) {
    if (state.phase !== 'playing') return;
    handleInput(lane, direction, perfNow);
  },
});

function handleInput(lane, gesture, perfNow) {
  const expected = ACTIONS_BY_LANE[lane].gesture;
  if (gesture !== expected) return;

  const t = clock.msAt(perfNow);
  const note = findNearest(state.notes, lane, t, GHOST_MS);
  if (!note) return;

  const windows = expected === 'tap' ? TAP_WINDOWS : SWIPE_WINDOWS;
  const judged = judgeNote(note, t, windows);
  if (!judged) return;

  if (judged.result === 'miss') {
    note.state = 'missed';
    note.judgment = 'miss';
    state.score.miss();
    state.lastJudgment = { text: '漏了', color: PALETTE.danger, t0: t };
    state.effects.push({ lane, type: 'miss', t0: t });
    return;
  }

  note.state = 'hit';
  note.judgment = judged.result;

  const damage = state.score.hit(judged.result, t);
  state.bossHp = Math.max(0, state.bossHp - damage);

  state.lastJudgment = {
    text: judged.result === 'perfect' ? '完美' : '不错',
    color: judged.result === 'perfect' ? PALETTE.punch : PALETTE.pull,
    t0: t,
  };
  state.effects.push({ lane, type: judged.result, t0: t });
  state.hitFlash = 1;
}

function update(t) {
  for (const note of state.notes) {
    if (note.state !== 'pending') continue;
    const windows = ACTIONS_BY_LANE[note.lane].gesture === 'tap' ? TAP_WINDOWS : SWIPE_WINDOWS;
    if (t > note.hitMs + windows.autoMiss) {
      note.state = 'missed';
      note.judgment = 'miss';
      state.score.miss();
      state.lastJudgment = { text: '漏了', color: PALETTE.danger, t0: t };
      state.effects.push({ lane: note.lane, type: 'miss', t0: t });
    }
  }

  if (state.bossHp <= 0 && state.phase === 'playing') {
    state.phase = 'clear';
  }

  if (t > TEST_CHART_BEATS * BEAT_MS + 2500 && state.phase === 'playing') {
    state.phase = 'end';
  }

  state.hitFlash = Math.max(0, state.hitFlash - 0.08);
  state.effects = state.effects.filter((effect) => t - effect.t0 < 500);

  if (state.lastJudgment && t - state.lastJudgment.t0 > 500) {
    state.lastJudgment = null;
  }
}

let lastFrame = performance.now();
let fpsAcc = 0;
let fpsCount = 0;

function frame(now) {
  const dt = now - lastFrame;
  lastFrame = now;

  fpsAcc += 1000 / Math.max(dt, 1);
  fpsCount += 1;
  if (fpsCount >= 20) {
    state.fps = Math.round(fpsAcc / fpsCount);
    fpsAcc = 0;
    fpsCount = 0;
  }

  const t = clock.nowMs();
  if (state.phase === 'playing') update(t);

  drawScene(ctx, {
    notes: state.notes,
    t,
    score: state.score,
    bossHp: state.bossHp,
    bossMaxHp: state.bossMaxHp,
    lastJudgment: state.lastJudgment,
    effects: state.effects,
    hitFlash: state.hitFlash,
    phase: state.phase,
    fps: state.fps,
  });

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

canvas.addEventListener('touchstart', (event) => {
  if (state.phase === 'title') {
    event.preventDefault();
    startGame();
  } else if (state.phase === 'clear' || state.phase === 'end') {
    event.preventDefault();
    location.reload();
  }
}, { passive: false });

canvas.addEventListener('mousedown', () => {
  if (state.phase === 'title') startGame();
  else if (state.phase === 'clear' || state.phase === 'end') location.reload();
});
