import { CANVAS_W, CANVAS_H } from '../config/constants.js';
import { drawSprite, COACH_IDLE } from '../render/pixel.js';
import {
  CUSTOMER,
  CUSTOMER_COLORS,
  LAZY,
  LAZY_COLORS,
  COACH_COLORS,
} from './sprites.js';

const FONT = '"PingFang SC", "Microsoft YaHei", system-ui, sans-serif';

const COLORS = {
  bg: '#151726',
  panel: '#24283F',
  floor: '#1D2033',
  line: '#373C57',
  text: '#FFF4DE',
  dim: '#B8BDD3',
  yellow: '#FFD166',
  green: '#63D6A4',
  purple: '#B58AD9',
  purpleDark: '#76549A',
  red: '#E47A86',
};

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

function drawText(ctx, text, x, y, size, color, weight = 'normal', align = 'center') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
  ctx.textBaseline = 'alphabetic';
}

export function drawLesson(ctx, state) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  drawBackground(ctx);
  drawTopBar(ctx, state);

  if (state.phase === 'title') {
    drawCharacters(ctx, state);
    drawTitle(ctx, state);
    return;
  }

  if (state.phase === 'report' && state.report) {
    drawReport(ctx, state);
    return;
  }

  drawCharacters(ctx, state);
  drawCenter(ctx, state);
  drawBottom(ctx, state);

  if (state.stopHoldProgress > 0) drawStopHold(ctx, state.stopHoldProgress);
  if (state.phase === 'paused') drawPause(ctx);
  if (state.phase === 'countdown') drawCountdown(ctx, state.countdownValue);
}

function drawCountdown(ctx, value) {
  ctx.fillStyle = 'rgba(10,12,20,0.62)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  drawText(ctx, String(value), 270, 430, 120, COLORS.yellow, 'bold');
  drawText(ctx, '准备继续', 270, 520, 22, COLORS.dim);
}

function drawStopHold(ctx, progress) {
  const w = 300;
  const x = (CANVAS_W - w) / 2;
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, x, 868, w, 10, 5);
  ctx.fill();
  ctx.fillStyle = COLORS.yellow;
  roundRect(ctx, x, 868, w * progress, 10, 5);
  ctx.fill();
  drawText(ctx, '松手取消', 270, 850, 14, COLORS.dim);
}

function drawBackground(ctx) {
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  const glow = ctx.createRadialGradient(96, 140, 10, 96, 140, 280);
  glow.addColorStop(0, 'rgba(255,209,102,0.18)');
  glow.addColorStop(1, 'rgba(255,209,102,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, CANVAS_W, 560);

  ctx.fillStyle = COLORS.floor;
  ctx.fillRect(0, 640, CANVAS_W, 320);
  ctx.fillStyle = COLORS.line;
  ctx.fillRect(0, 640, CANVAS_W, 6);

  ctx.fillStyle = '#20243a';
  roundRect(ctx, 442, 520, 60, 104, 8);
  ctx.fill();
  ctx.fillStyle = COLORS.line;
  ctx.beginPath();
  ctx.arc(472, 550, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(472, 592, 10, 0, Math.PI * 2);
  ctx.fill();
}

function drawTopBar(ctx, state) {
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.text;
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillText(`${state.lesson.customer} · 第 1 课`, 24, 44);

  ctx.fillStyle = COLORS.dim;
  ctx.font = `16px ${FONT}`;
  ctx.fillText(state.lesson.title, 24, 70);

  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(240 + i * 30, 56, 8, 0, Math.PI * 2);
    ctx.fillStyle = i < (state.session?.completedSets || 0) ? COLORS.green : COLORS.line;
    ctx.fill();
  }

  const modeText = state.mode === 'guided' ? '引导' : state.mode === 'finger' ? '手指' : '真实';
  drawText(ctx, modeText, 516, 44, 14, COLORS.dim, 'normal', 'right');

  if (!state.audioAvailable) {
    drawText(ctx, '视觉节拍', 516, 68, 12, COLORS.red, 'normal', 'right');
  }
}

function drawCharacters(ctx, state) {
  const isTransform = state.session?.phase?.type === 'transform';

  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(150, 290, 50, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(426, 278, 34, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  drawSprite(ctx, CUSTOMER, 110, 204, 5, CUSTOMER_COLORS);

  const lazyX = 170;
  const lazyY = isTransform ? 172 : 166;
  drawSprite(ctx, LAZY, lazyX, lazyY, 4, LAZY_COLORS);

  if (isTransform) {
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = COLORS.yellow;
    ctx.beginPath();
    ctx.arc(lazyX + 32, lazyY + 30, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.fillStyle = COLORS.yellow;
    ctx.fillRect(lazyX + 32, lazyY + 8, 48, 12);
  }

  drawSprite(ctx, COACH_IDLE, 394, 204, 4, COACH_COLORS);
}

function drawCenter(ctx, state) {
  const session = state.session;
  if (!session) return;
  const phase = session.phase;
  if (!phase) return;
  const set = session.currentSet;

  if (phase.type === 'intro') {
    drawText(ctx, `第 1 课 · ${state.lesson.title}`, 270, 380, 20, COLORS.dim);
    drawText(ctx, state.lesson.lines.intro, 270, 430, 34, COLORS.text, 'bold');
    drawText(ctx, '准备好，就跟着我。', 270, 480, 18, COLORS.dim);
    return;
  }

  if (phase.type === 'prep' && set) {
    drawText(ctx, '准备', 270, 420, 48, COLORS.yellow, 'bold');
    drawText(ctx, set.label, 270, 480, 30, COLORS.text);
    drawText(ctx, '手机握在胸前', 270, 530, 18, COLORS.dim);
    return;
  }

  if (phase.type === 'set' && set) {
    drawText(ctx, set.label, 270, 380, 36, COLORS.text, 'bold');
    drawRing(ctx, state, phase);

    if (state.mode === 'guided') {
      drawText(ctx, `${phase.target} 次`, 270, 500, 104, COLORS.yellow, 'bold');
      drawText(ctx, '引导计数', 270, 590, 16, COLORS.dim);
    } else {
      drawText(ctx, `${session.reps} / ${phase.target}`, 270, 500, 96, COLORS.yellow, 'bold');
    }
    return;
  }

  if (phase.type === 'setEnd' && set) {
    drawText(ctx, '这组到了', 270, 430, 40, COLORS.green, 'bold');
    drawText(ctx, `${set.label} · ${phase.target} 次`, 270, 490, 24, COLORS.text);
    return;
  }

  if (phase.type === 'rest') {
    drawBreathing(ctx, state);
    return;
  }

  if (phase.type === 'transform') {
    drawText(ctx, '它捡起了头带', 270, 420, 34, COLORS.yellow, 'bold');
    drawText(ctx, '不是被打败，是愿意一起练', 270, 470, 18, COLORS.dim);
  }
}

function drawRing(ctx, state, phase) {
  const centerY = 500;
  const radius = 150;

  ctx.strokeStyle = 'rgba(255,209,102,0.18)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(270, centerY, radius, 0, Math.PI * 2);
  ctx.stroke();

  if (state.mode === 'guided') {
    const progress = Math.min(1, state.session.phaseElapsed / phase.ms);
    ctx.strokeStyle = COLORS.green;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(270, centerY, radius, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
    ctx.stroke();
  } else {
    const beatMs = 60000 / state.lesson.bpm;
    const beatPhase = (((state.session.elapsed % beatMs) + beatMs) % beatMs) / beatMs;
    const angle = -Math.PI / 2 + beatPhase * Math.PI * 2;
    ctx.fillStyle = COLORS.yellow;
    ctx.beginPath();
    ctx.arc(270 + Math.cos(angle) * radius, centerY + Math.sin(angle) * radius, 7, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBreathing(ctx, state) {
  const elapsed = state.session.phaseElapsed;
  const cycle = 6000;
  const t = elapsed % cycle;
  const inhale = t < 2000;
  const phase01 = inhale ? t / 2000 : 1 - (t - 2000) / 4000;
  const radius = 70 + Math.max(0, Math.min(1, phase01)) * 30;

  drawText(ctx, '休息 · 呼吸', 270, 360, 22, COLORS.dim);

  ctx.strokeStyle = 'rgba(99,214,164,0.25)';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(270, 480, radius + 14, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = COLORS.green;
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(270, 480, radius, 0, Math.PI * 2);
  ctx.stroke();

  drawText(ctx, inhale ? '吸气' : '呼气', 270, 480, 48, COLORS.text, 'bold');
  drawText(ctx, '不用按屏幕', 270, 590, 18, COLORS.dim);
}

function drawBottom(ctx, state) {
  const session = state.session;
  const phase = session?.phase;
  const completed = session?.completedSets || 0;

  let progressText = `第 ${Math.min(completed + 1, 3)} 组 / 共 3 组`;
  if (phase?.type === 'rest') progressText = '休息 · 呼吸';
  if (phase?.type === 'transform') progressText = '转变';
  if (phase?.type === 'intro') progressText = '准备开始';

  drawText(ctx, progressText, 270, 760, 20, COLORS.dim);

  let hint = '';
  if (state.mode === 'guided') {
    hint = '手机握在胸前，跟着音频做';
  } else if (state.mode === 'finger') {
    const kind = session?.currentSet?.kind;
    hint = kind === 'squat' ? '下滑深蹲' : kind === 'march' ? '左右交替点击' : '准备';
  } else {
    hint = '真实模式：待传感器验证';
  }

  drawText(ctx, hint, 270, 800, 22, COLORS.text);
  drawText(ctx, '娱乐向运动体验，量力而行；如有不适立即停止', 270, 930, 12, COLORS.dim);
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(10,12,20,0.82)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  drawText(ctx, '动起来！懒惰怪', 270, 210, 44, COLORS.text, 'bold');
  drawText(ctx, '第 1 课 · 敢动', 270, 258, 22, COLORS.yellow);

  drawText(ctx, '阿辰：我毛巾还没拆……要不下次？', 270, 330, 18, COLORS.dim);
  drawText(ctx, '教练：不用准备好。先做五个。', 270, 362, 18, COLORS.text);

  // 教练"记得你"：只引用真实记录（design §7.3）
  if (state.memoryLine) {
    drawText(ctx, `教练记得：${state.memoryLine}`, 270, 398, 16, COLORS.green);
  }

  drawText(ctx, '引导：跟着音频做，做完点“完成本组”', 270, 450, 16, COLORS.dim);
  drawText(ctx, '手指：下滑深蹲，左右交替点击', 270, 482, 16, COLORS.dim);
  drawText(ctx, '真实：待传感器测试通过', 270, 514, 16, COLORS.dim);

  const modeText = state.mode === 'guided' ? '引导' : state.mode === 'finger' ? '手指' : '真实';
  drawText(ctx, `当前模式：${modeText}`, 270, 570, 20, COLORS.green);

  const pulse = 0.55 + 0.45 * Math.sin(performance.now() / 350);
  ctx.globalAlpha = pulse;
  drawText(ctx, '选择模式，点开始', 270, 640, 28, COLORS.yellow, 'bold');
  ctx.globalAlpha = 1;

  drawText(ctx, '娱乐向运动体验，量力而行；如有不适立即停止', 270, 900, 12, COLORS.dim);
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(10,12,20,0.62)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  drawText(ctx, '暂停', 270, 440, 52, COLORS.text, 'bold');
  drawText(ctx, '点继续', 270, 500, 20, COLORS.dim);
}

function drawReport(ctx, state) {
  const report = state.report;

  ctx.fillStyle = 'rgba(10,12,20,0.8)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, 30, 100, 480, 760, 18);
  ctx.fill();
  ctx.strokeStyle = COLORS.yellow;
  ctx.lineWidth = 3;
  roundRect(ctx, 30, 100, 480, 760, 18);
  ctx.stroke();

  const gradient = ctx.createLinearGradient(56, 124, 484, 304);
  gradient.addColorStop(0, '#3a2a55');
  gradient.addColorStop(0.5, COLORS.purpleDark);
  gradient.addColorStop(1, COLORS.yellow);
  ctx.fillStyle = gradient;
  roundRect(ctx, 56, 124, 428, 180, 12);
  ctx.fill();

  drawSprite(ctx, CUSTOMER, 170, 164, 3, CUSTOMER_COLORS);
  drawSprite(ctx, LAZY, 218, 156, 3, LAZY_COLORS);
  drawSprite(ctx, COACH_IDLE, 284, 164, 3, COACH_COLORS);

  ctx.fillStyle = 'rgba(255,244,222,0.55)';
  for (let i = 0; i < 24; i++) {
    const barHeight = 6 + 18 * Math.abs(Math.sin(i * 0.7));
    ctx.fillRect(96 + i * 14, 284 - barHeight, 6, barHeight);
  }

  drawText(ctx, `《${report.trackTitle}》`, 270, 340, 34, COLORS.yellow, 'bold');
  drawText(ctx, '今天，一起动了', 270, 400, 40, COLORS.text, 'bold');

  const squat = report.sets
    .filter((set) => set.kind === 'squat')
    .reduce((sum, set) => sum + set.reps, 0);
  const march = report.sets
    .filter((set) => set.kind === 'march')
    .reduce((sum, set) => sum + set.reps, 0);
  const modeText = report.mode === 'guided'
    ? '引导完成'
    : report.mode === 'finger'
      ? '跟拍完成'
      : '实测完成';

  drawText(ctx, `${squat} 次深蹲 · ${march} 步（${modeText}）`, 270, 460, 24, COLORS.text);

  // 节奏摘要：样本不足明说，不评价（design §5.5）
  let summaryLine = `完成 ${report.completedSets} / 3 组`;
  if (report.rhythmCv != null) {
    summaryLine += report.rhythmCv <= 0.2 ? ' · 这组节奏稳' : ' · 结尾有点急，没关系';
  } else if (report.mode !== 'guided' && report.totalReps > 0) {
    summaryLine += ' · 样本不足，不评价节奏';
  }
  drawText(ctx, summaryLine, 270, 500, 18, COLORS.dim);

  drawText(ctx, `${report.customer}：${report.customerLine}`, 270, 570, 22, COLORS.text);
  drawText(ctx, `教练：${report.coachLine}`, 270, 620, 18, COLORS.dim);

  if (report.earlyExit) {
    drawText(ctx, '今天到这里，也很好。', 270, 670, 18, COLORS.green);
  }

  drawText(ctx, '用下方按钮再练一次', 270, 720, 16, COLORS.dim);
  drawText(ctx, '单曲封面 · 娱乐向运动体验', 270, 820, 13, COLORS.dim);
}
