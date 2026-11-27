import {
  CANVAS_W,
  CANVAS_H,
  PLAYFIELD_X,
  PLAYFIELD_W,
  LANE_W,
  HIT_LINE_Y,
  BAND_TOP,
  BAND_BOTTOM,
  NOTE_W,
  NOTE_H,
  APPROACH_MS,
} from '../config/constants.js';
import { PALETTE } from '../config/palette.js';
import { ACTIONS_BY_LANE } from '../config/actions.js';
import { drawSprite, COACH_IDLE } from './pixel.js';

const DEBUG = new URLSearchParams(location.search).has('debug');
const FONT = '"PingFang SC", "Microsoft YaHei", system-ui, sans-serif';

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function drawScene(ctx, options) {
  const {
    notes,
    t,
    score,
    bossHp,
    bossMaxHp,
    lastJudgment,
    effects,
    hitFlash,
    phase,
    fps,
  } = options;

  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = PALETTE.bg;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  drawTopBar(ctx, bossHp, bossMaxHp, hitFlash);
  drawLanes(ctx);
  drawPads(ctx);
  drawNotes(ctx, notes, t);
  drawHitLine(ctx);
  drawCombo(ctx, score);
  drawJudgment(ctx, lastJudgment, t);
  drawEffects(ctx, effects, t);

  if (DEBUG) drawDebug(ctx, t, fps);
  if (phase === 'title') drawTitle(ctx);
  if (phase === 'clear' || phase === 'end') drawResult(ctx, score, phase);
}

function drawTopBar(ctx, hp, maxHp, hitFlash) {
  // Boss 占位
  ctx.fillStyle = PALETTE.boss;
  roundRect(ctx, 24, 12, 72, 72, 10);
  ctx.fill();

  if (hitFlash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${hitFlash * 0.65})`;
    roundRect(ctx, 24, 12, 72, 72, 10);
    ctx.fill();
  }

  // 眼睛
  ctx.fillStyle = PALETTE.white;
  ctx.beginPath(); ctx.arc(48, 42, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(72, 42, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.bg;
  ctx.beginPath(); ctx.arc(49, 43, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(73, 43, 3, 0, Math.PI * 2); ctx.fill();

  // 嘴
  ctx.strokeStyle = PALETTE.bg;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(48, 62);
  ctx.quadraticCurveTo(60, 70, 72, 62);
  ctx.stroke();

  // 血条
  ctx.fillStyle = PALETTE.floor;
  roundRect(ctx, 120, 44, 300, 18, 9);
  ctx.fill();

  const ratio = Math.max(0, hp / maxHp);
  if (ratio > 0) {
    ctx.fillStyle = PALETTE.danger;
    roundRect(ctx, 120, 44, Math.max(18, 300 * ratio), 18, 9);
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(255,255,255,0.15)';
  ctx.lineWidth = 2;
  roundRect(ctx, 120, 44, 300, 18, 9);
  ctx.stroke();

  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 14px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('懒惰怪', 120, 36);

  // 教练
  drawSprite(ctx, COACH_IDLE, 440, 16, 4);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = `12px ${FONT}`;
  ctx.fillText('教练', 440, 96);
}

function drawLanes(ctx) {
  for (let lane = 0; lane < 3; lane++) {
    const x = PLAYFIELD_X + lane * LANE_W;
    ctx.fillStyle = 'rgba(255,255,255,0.015)';
    ctx.fillRect(x, 110, LANE_W, HIT_LINE_Y - 110);
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, 110);
    ctx.lineTo(x, HIT_LINE_Y);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.beginPath();
  ctx.moveTo(PLAYFIELD_X + PLAYFIELD_W, 110);
  ctx.lineTo(PLAYFIELD_X + PLAYFIELD_W, HIT_LINE_Y);
  ctx.stroke();
}

function drawPads(ctx) {
  for (let lane = 0; lane < 3; lane++) {
    const x = PLAYFIELD_X + lane * LANE_W;
    const action = ACTIONS_BY_LANE[lane];

    ctx.fillStyle = 'rgba(255,255,255,0.02)';
    ctx.fillRect(x + 4, BAND_TOP + 4, LANE_W - 8, BAND_BOTTOM - BAND_TOP - 8);

    ctx.strokeStyle = `${action.color}66`;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 4, BAND_TOP + 4, LANE_W - 8, BAND_BOTTOM - BAND_TOP - 8);

    ctx.fillStyle = action.color;
    ctx.fillRect(x + 4, BAND_TOP + 4, LANE_W - 8, 5);

    drawActionIcon(ctx, x + LANE_W / 2, BAND_TOP + 74, action, 26);

    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 18px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(action.label, x + LANE_W / 2, BAND_TOP + 130);

    ctx.fillStyle = PALETTE.dim;
    ctx.font = `12px ${FONT}`;
    const hint = action.gesture === 'down' ? '下滑' : action.gesture === 'up' ? '上滑' : '点击';
    ctx.fillText(hint, x + LANE_W / 2, BAND_TOP + 158);
  }
  ctx.textBaseline = 'alphabetic';
}

function drawActionIcon(ctx, cx, cy, action, size) {
  ctx.fillStyle = action.color;

  if (action.gesture === 'down') {
    ctx.fillRect(cx - size * 0.1, cy - size * 0.5, size * 0.2, size * 0.45);
    ctx.beginPath();
    ctx.moveTo(cx - size * 0.4, cy - size * 0.05);
    ctx.lineTo(cx + size * 0.4, cy - size * 0.05);
    ctx.lineTo(cx, cy + size * 0.45);
    ctx.closePath();
    ctx.fill();
    return;
  }

  if (action.gesture === 'up') {
    ctx.fillRect(cx - size * 0.1, cy + size * 0.05, size * 0.2, size * 0.45);
    ctx.beginPath();
    ctx.moveTo(cx - size * 0.4, cy + size * 0.05);
    ctx.lineTo(cx + size * 0.4, cy + size * 0.05);
    ctx.lineTo(cx, cy - size * 0.45);
    ctx.closePath();
    ctx.fill();
    return;
  }

  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.bg;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.18, 0, Math.PI * 2);
  ctx.fill();
}

function drawNotes(ctx, notes, t) {
  for (const note of notes) {
    if (note.state !== 'pending') continue;

    const spawnMs = note.hitMs - APPROACH_MS;
    if (t < spawnMs) continue;

    const progress = (t - spawnMs) / APPROACH_MS;
    const y = -NOTE_H + progress * (HIT_LINE_Y + NOTE_H);
    if (y > HIT_LINE_Y + NOTE_H) continue;

    const x = PLAYFIELD_X + note.lane * LANE_W + (LANE_W - NOTE_W) / 2;
    const action = ACTIONS_BY_LANE[note.lane];

    ctx.fillStyle = action.color;
    roundRect(ctx, x, y, NOTE_W, NOTE_H, 8);
    ctx.fill();

    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, NOTE_W, NOTE_H, 8);
    ctx.stroke();

    drawActionIcon(ctx, x + NOTE_W / 2, y + NOTE_H / 2, action, 20);

    if (Math.abs(t - note.hitMs) < 120) {
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 3;
      roundRect(ctx, x - 2, y - 2, NOTE_W + 4, NOTE_H + 4, 9);
      ctx.stroke();
    }
  }
}

function drawHitLine(ctx) {
  ctx.fillStyle = 'rgba(255,212,71,0.12)';
  ctx.fillRect(PLAYFIELD_X, HIT_LINE_Y - 8, PLAYFIELD_W, 16);
  ctx.fillStyle = 'rgba(255,212,71,0.9)';
  ctx.fillRect(PLAYFIELD_X, HIT_LINE_Y - 2, PLAYFIELD_W, 4);
}

function drawCombo(ctx, score) {
  if (score.combo < 2) return;

  ctx.fillStyle = PALETTE.punch;
  ctx.font = `bold ${score.combo >= 10 ? 36 : 30}px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`×${score.combo}`, 20, 420);

  ctx.fillStyle = PALETTE.dim;
  ctx.font = `12px ${FONT}`;
  ctx.fillText('连击', 22, 448);
  ctx.textBaseline = 'alphabetic';
}

function drawJudgment(ctx, judgment, t) {
  if (!judgment) return;

  const age = t - judgment.t0;
  if (age < 0 || age > 350) return;

  ctx.globalAlpha = 1 - age / 350;
  ctx.fillStyle = judgment.color;
  ctx.font = `bold 34px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(judgment.text, 270, 680);
  ctx.globalAlpha = 1;
  ctx.textBaseline = 'alphabetic';
}

function drawEffects(ctx, effects, t) {
  for (const effect of effects) {
    const age = t - effect.t0;
    if (age < 0 || age > 450) continue;

    const cx = PLAYFIELD_X + effect.lane * LANE_W + LANE_W / 2;
    const cy = HIT_LINE_Y - 20;
    const color = effect.type === 'perfect'
      ? PALETTE.punch
      : effect.type === 'good'
        ? PALETTE.pull
        : PALETTE.danger;

    ctx.globalAlpha = 1 - age / 450;
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, 12 + age / 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function drawDebug(ctx, t, fps) {
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(8, 110, 190, 48);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '12px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(`t=${Math.round(t)}ms  fps=${fps}`, 14, 128);
  ctx.fillText('mode=prototype', 14, 146);
}

function drawTitle(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 44px ${FONT}`;
  ctx.fillText('手指健身房', 270, 270);

  ctx.fillStyle = PALETTE.dim;
  ctx.font = `16px ${FONT}`;
  ctx.fillText('Day 1 手感原型', 270, 310);

  const pulse = 0.55 + 0.45 * Math.sin(performance.now() / 350);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.punch;
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillText('点击开始', 270, 560);
  ctx.globalAlpha = 1;

  ctx.fillStyle = PALETTE.text;
  ctx.font = `17px ${FONT}`;
  ctx.fillText('左轨下滑 · 中轨上滑 · 右轨点击', 270, 620);

  ctx.fillStyle = PALETTE.dim;
  ctx.font = `13px ${FONT}`;
  ctx.fillText('娱乐向，量力而行', 270, 900);
}

function drawResult(ctx, score, phase) {
  ctx.fillStyle = 'rgba(0,0,0,0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  ctx.textAlign = 'center';
  ctx.fillStyle = phase === 'clear' ? PALETTE.punch : PALETTE.text;
  ctx.font = `bold 42px ${FONT}`;
  ctx.fillText(phase === 'clear' ? 'Boss 倒地！' : '时间到', 270, 260);

  const accuracy = score.accuracy();

  ctx.fillStyle = PALETTE.text;
  ctx.font = `20px ${FONT}`;
  ctx.fillText(`最高连击 ×${score.maxCombo}`, 270, 360);
  ctx.fillText(`完美 ${score.counts.perfect} · 不错 ${score.counts.good} · 漏 ${score.counts.miss}`, 270, 400);
  ctx.fillText(`准确率 ${accuracy.toFixed(1)}%`, 270, 440);

  ctx.fillStyle = PALETTE.punch;
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillText(`共 ${score.counts.perfect + score.counts.good + score.counts.miss} 次动作`, 270, 500);

  const pulse = 0.55 + 0.45 * Math.sin(performance.now() / 350);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.dim;
  ctx.font = `18px ${FONT}`;
  ctx.fillText('点击重新开始', 270, 640);
  ctx.globalAlpha = 1;
}
