// 抖音小游戏 Canvas UI：把浏览器版首页/训练/暂停/报告控件重画到同一个 540×960 舞台上。
// 所有坐标与 scene.js 共用逻辑画布；触摸命中也在同一坐标系。
const FONT = '"PingFang SC","Microsoft YaHei",system-ui,sans-serif';

export const C = {
  bg: '#151726', panel: '#24283F', floor: '#1D2033', line: '#373C57',
  text: '#FFF4DE', dim: '#B8BDD3', yellow: '#FFD166', green: '#63D6A4',
  cyan: '#6FCFDF', orange: '#FF8A5B', red: '#E47A86', dark: '#151726',
};

export function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function text(ctx, value, x, y, size = 20, color = C.text, weight = 'normal', align = 'center', maxWidth) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (maxWidth) ctx.fillText(String(value), x, y, maxWidth);
  else ctx.fillText(String(value), x, y);
  ctx.textBaseline = 'alphabetic';
}

export function wrapped(ctx, value, x, y, maxWidth, lineHeight, size = 20, color = C.text, weight = 'normal', maxLines = 3) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  const lines = [];
  let line = '';
  for (const char of String(value)) {
    if (ctx.measureText(line + char).width > maxWidth && line) {
      lines.push(line);
      line = char;
    } else {
      line += char;
    }
  }
  if (line) lines.push(line);
  lines.slice(0, maxLines).forEach((item, index) => text(ctx, item, x, y + index * lineHeight, size, color, weight));
  return lines.length;
}

function buttonBox(ctx, button, pressedId) {
  const { x, y, w, h, variant = 'normal', selected = false, disabled = false, softDisabled = false } = button;
  const pressed = pressedId === button.id;
  const dy = pressed ? 1 : 0;
  ctx.save();
  if (disabled) ctx.globalAlpha = 0.42;
  else if (softDisabled) ctx.globalAlpha = 0.55;

  let fill = C.panel;
  let border = C.line;
  let color = C.text;
  let weight = 'normal';
  let lineWidth = 1;

  if (variant === 'primary') {
    fill = C.yellow;
    border = C.yellow;
    color = C.dark;
    weight = 'bold';
  } else if (variant === 'lesson') {
    if (selected) {
      fill = '#3B3742';
      border = C.yellow;
      lineWidth = 2;
      weight = 'bold';
    }
  } else if (variant === 'mode') {
    if (selected) {
      fill = C.yellow;
      border = C.yellow;
      color = C.dark;
      weight = 'bold';
    }
  } else if (variant === 'body') {
    if (selected) {
      fill = C.green;
      border = C.green;
      color = C.dark;
      weight = 'bold';
    }
  } else if (variant === 'settings') {
    fill = 'rgba(36,40,63,.72)';
    color = C.dim;
  } else if (variant === 'stop') {
    border = '#8A626F';
  }

  ctx.fillStyle = fill;
  roundRect(ctx, x, y + dy, w, h, variant === 'lesson' ? 10 : 12);
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = lineWidth;
  ctx.stroke();

  if (variant === 'lesson' && selected) {
    ctx.fillStyle = C.yellow;
    ctx.fillRect(x + 2, y + dy + h - 3, w - 4, 3);
  }

  const cx = x + w / 2;
  const cy = y + dy + h / 2;
  if (variant === 'lesson') {
    text(ctx, button.label, cx, cy - 9, 14, color, weight, 'center', w - 10);
    text(ctx, button.sub || '', cx, cy + 13, 11, selected ? C.green : C.dim, 'normal', 'center', w - 10);
  } else if (variant === 'mode') {
    text(ctx, button.label, cx, cy - (button.sub ? 7 : 0), 13, color, weight, 'center', w - 8);
    if (button.sub) text(ctx, button.sub, cx, cy + 11, 10, selected ? 'rgba(21,23,38,.72)' : C.dim, 'normal', 'center', w - 8);
  } else if (variant === 'primary') {
    text(ctx, button.label, cx, cy, 18, color, weight, 'center', w - 16);
  } else if (variant === 'settings') {
    text(ctx, button.label, cx, cy, 12, color, weight, 'center', w - 8);
  } else if (variant === 'stop') {
    text(ctx, button.label, cx, cy, 14, color, weight, 'center', w - 10);
  } else {
    text(ctx, button.label, cx, cy, 14, color, weight, 'center', w - 10);
  }
  ctx.restore();
}

function labelText(ctx, value, x, y) {
  text(ctx, value, x, y, 10, C.dim, 'normal', 'left');
}

const LESSON_SUBS = { '1-1': '先动一下', '1-2': '按你的速度', '1-3': '毕业课' };

export function homeButtons(state) {
  const completed = state.completed || {};
  const lessons = ['1-1', '1-2', '1-3'].map((id, index) => {
    const lesson = state.lessons.find((item) => item.id === id);
    return {
      id: `lesson:${id}`,
      variant: 'lesson',
      x: 24 + index * 166,
      y: 463,
      w: 160,
      h: 66,
      selected: state.lesson.id === id,
      label: `0${lesson.number} ${lesson.title}`,
      sub: completed[id] ? '✓ 已完成' : LESSON_SUBS[id],
    };
  });
  const modes = [
    { id: 'mode:guided', label: '自主跟练', sub: '' },
    { id: 'mode:motion', label: '真实动作', sub: '小游戏版未开放', softDisabled: true },
    { id: 'mode:finger', label: '安静跟拍', sub: '' },
  ].map((item, index) => ({
    ...item,
    variant: 'mode',
    x: 24 + index * 166,
    y: 553,
    w: 160,
    h: 48,
    selected: state.mode === item.id.slice(5),
  }));
  const bodies = [
    { id: 'body:standing', label: '站立' },
    { id: 'body:lowImpact', label: '低冲击' },
    { id: 'body:seated', label: '坐姿' },
  ].map((item, index) => ({
    ...item,
    variant: 'body',
    x: 24 + index * 166,
    y: 624,
    w: 160,
    h: 40,
    selected: state.bodyMode === item.id.slice(5),
  }));
  const settings = [
    { id: 'setting:sound', label: `声音：${state.muted ? '关' : '开'}` },
    { id: 'setting:voice', label: '语音：无', softDisabled: true },
    { id: 'setting:motion', label: `动效：${state.reducedMotion ? '减弱' : '标准'}` },
    { id: 'setting:about', label: '关于' },
  ].map((item, index) => ({
    ...item,
    variant: 'settings',
    x: 24 + index * 125,
    y: 802,
    w: 117,
    h: 38,
  }));
  return {
    lessons,
    modes,
    bodies,
    settings,
    start: {
      id: 'start',
      variant: 'primary',
      x: 24,
      y: 732,
      w: 492,
      h: 54,
      label: `开始第 ${state.lesson.number} 课 · ${state.lesson.title}`,
    },
    captionY: 674,
    visitsY: 704,
    labels: [
      ['课程', 26, 453],
      ['输入', 26, 543],
      ['活动方式', 26, 614],
    ],
  };
}

export function trainingButtons(state) {
  const active = state.screen === 'playing';
  const buttons = [
    { id: 'pause', variant: 'normal', x: 24, y: 902, w: 120, h: 44, label: '暂停', disabled: !active },
    { id: 'mute', variant: 'normal', x: 152, y: 902, w: 120, h: 44, label: state.muted ? '开声' : '静音' },
    { id: 'stop', variant: 'stop', x: 280, y: 902, w: 236, h: 44, label: '按住停止', disabled: !active },
  ];
  const session = state.session;
  const showConfirm = active && state.mode === 'guided' && session?.phase?.type === 'set';
  if (showConfirm) {
    buttons.push({
      id: 'confirm', variant: 'primary', x: 24, y: 810, w: 492, h: 48,
      label: '完成本组（自我记录）',
    });
  }
  return { buttons, showConfirm };
}

export function pauseButtons() {
  return [
    { id: 'resume', variant: 'primary', x: 110, y: 360, w: 320, h: 56, label: '准备好，继续' },
    { id: 'restart', variant: 'normal', x: 110, y: 428, w: 320, h: 50, label: '重新开始本课' },
    { id: 'home', variant: 'normal', x: 110, y: 490, w: 320, h: 48, label: '回首页' },
  ];
}

export function reportButtons(state) {
  const hasNext = state.nextLessonAvailable && !state.report?.earlyExit;
  return [
    {
      id: 'next', variant: 'primary', x: 24, y: 782, w: 492, h: 50,
      label: hasNext ? '下一课' : '回首页',
    },
    { id: 'retry', variant: 'normal', x: 24, y: 842, w: 240, h: 44, label: '再练一次' },
    { id: 'share', variant: 'normal', x: 276, y: 842, w: 240, h: 44, label: '分享给朋友' },
    { id: 'report-home', variant: 'settings', x: 24, y: 896, w: 492, h: 44, label: '回首页' },
  ];
}

export function buttonsFor(state) {
  if (state.screen === 'home') {
    const layout = homeButtons(state);
    return [...layout.lessons, ...layout.modes, ...layout.bodies, ...layout.settings, layout.start];
  }
  if (state.screen === 'playing' || state.screen === 'countdown') return trainingButtons(state).buttons;
  if (state.screen === 'paused') return pauseButtons();
  if (state.screen === 'report') return reportButtons(state);
  return [];
}

export function hitButton(buttons, point) {
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h) return b;
  }
  return null;
}

export function drawHomeUI(ctx, state, pressedId) {
  const layout = homeButtons(state);
  for (const [label, x, y] of layout.labels) labelText(ctx, label, x, y);
  for (const b of [...layout.lessons, ...layout.modes, ...layout.bodies, ...layout.settings, layout.start]) {
    buttonBox(ctx, b, pressedId);
  }
  wrapped(ctx, state.modeCaption, 270, layout.captionY, 480, 16, 12, C.dim, 'normal', 2);
  if (state.totalSessions > 1) {
    text(ctx, `你已经来过 ${state.totalSessions} 次 · 每一次都算数`, 270, layout.visitsY, 12, C.green);
  }
}

export function drawTrainingUI(ctx, state, pressedId) {
  for (const b of trainingButtons(state).buttons) buttonBox(ctx, b, pressedId);
}

export function drawPauseUI(ctx, state, pressedId) {
  ctx.fillStyle = 'rgba(15,17,28,.84)';
  ctx.fillRect(0, 0, 540, 960);
  text(ctx, '先歇一下', 270, 300, 40, C.text, 'bold');
  text(ctx, '已暂停。准备好再继续。', 270, 336, 14, C.dim);
  for (const b of pauseButtons()) buttonBox(ctx, b, pressedId);
}

export function drawReportUI(ctx, state, pressedId) {
  // 报告卡由 scene.js 绘制；底部控制区用深色 dock 盖住卡片下沿，保证按钮可读。
  ctx.fillStyle = 'rgba(15,17,28,.94)';
  ctx.fillRect(0, 770, 540, 190);
  for (const b of reportButtons(state)) buttonBox(ctx, b, pressedId);
}

export function drawStatus(ctx, state, now) {
  if (!state.statusMessage) return;
  if (state.statusUntil !== Infinity && now >= state.statusUntil) return;
  if (state.screen === 'home') {
    wrapped(ctx, state.statusMessage, 270, 858, 480, 16, 12, C.dim, 'normal', 2);
    return;
  }
  ctx.font = `normal 13px ${FONT}`;
  const lines = [];
  let line = '';
  for (const char of state.statusMessage) {
    if (ctx.measureText(line + char).width > 420 && line) {
      lines.push(line);
      line = char;
    } else {
      line += char;
    }
  }
  if (line) lines.push(line);
  const height = 20 + lines.length * 18;
  ctx.fillStyle = 'rgba(21,23,38,.94)';
  roundRect(ctx, 40, 84, 460, height, 12);
  ctx.fill();
  ctx.strokeStyle = C.line;
  ctx.lineWidth = 1;
  ctx.stroke();
  lines.slice(0, 2).forEach((item, index) => {
    text(ctx, item, 270, 84 + 14 + index * 18, 13, C.text);
  });
}

export function drawUI(ctx, state, now, pressedId) {
  if (state.screen === 'home') drawHomeUI(ctx, state, pressedId);
  else if (state.screen === 'playing' || state.screen === 'countdown') drawTrainingUI(ctx, state, pressedId);
  else if (state.screen === 'paused') drawPauseUI(ctx, state, pressedId);
  else if (state.screen === 'report') drawReportUI(ctx, state, pressedId);
  drawStatus(ctx, state, now);
}
