// 抖音小游戏入口：共享课程/会话/绘制/音频源码，替换 DOM 为 Canvas UI。
import { bootstrapPlatform, isDouyin } from './platform.js';
import { CANVAS_W, CANVAS_H } from '../config/constants.js';
import { LESSONS, getLesson, getNextLesson, getLessonVariant } from '../lesson/lessonData.js';
import { LessonSession } from '../lesson/session.js';
import { LessonAudio } from '../lesson/audio.js';
import { drawLesson, particles } from '../lesson/scene.js';
import { loadMemory, saveReport, saveSettings, memoryIntroLine } from '../lesson/memory.js';
import { drawUI, buttonsFor, hitButton } from './ui.js';

bootstrapPlatform();

const canvas = isDouyin ? tt.createCanvas() : null;
if (!canvas) throw new Error('抖音小游戏运行时未找到 tt.createCanvas');
const ctx = canvas.getContext('2d');

let pixelRatio = 1;
let scale = 1;
let offsetX = 0;
let offsetY = 0;

const memory = loadMemory();
const settings = memory.settings || {};

const state = {
  screen: 'home',
  mode: 'guided',
  bodyMode: 'standing',
  lessons: LESSONS,
  lesson: getLessonVariant(LESSONS[0]),
  session: null,
  report: null,
  audio: null,
  muted: settings.sound === false,
  voice: false,
  reducedMotion: Boolean(settings.reducedMotion),
  countdownUntil: 0,
  countdownValue: 3,
  stopHoldStart: 0,
  lastCue: '',
  repPulseStarted: -1000,
  statusMessage: '',
  statusUntil: 0,
  pressedId: null,
  hiddenPaused: false,
  completed: {},
  graduated: false,
  totalSessions: memory.sessions || 0,
  modeCaption: '',
  memoryLine: null,
  nextLessonAvailable: false,
  audioAvailable: true,
  lastFrameNow: undefined,
};

let starting = false;
let lastFrameAt = nowMs();
let particleClock;

function nowMs() {
  return typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now();
}

function showStatus(message, duration = 3200) {
  state.statusMessage = message;
  state.statusUntil = duration === 0 ? Infinity : nowMs() + duration;
}

// 小游戏 Canvas 没有元素树；用稳定的 console 事件作为运行时状态探针，
// 供抖音开发者工具做「截图 + console 增量」证据链。
function probe(event, extra = {}) {
  try {
    console.log('[LZ]' + JSON.stringify({
      event, screen: state.screen, mode: state.mode, lessonId: state.lesson.id, ...extra,
    }));
  } catch { /* console 不可用时不阻塞游戏 */ }
}

function refreshDerived() {
  const saved = loadMemory();
  state.completed = saved.completed || {};
  state.graduated = ['1-1', '1-2', '1-3'].every((id) => state.completed[id]);
  state.totalSessions = saved.sessions || 0;
  state.memoryLine = memoryIntroLine(saved, state.lesson.id);
  state.nextLessonAvailable = Boolean(getNextLesson(state.lesson.id));
  const captions = {
    guided: '听着节拍真的做动作，做完点“完成本组”。没传感器也能玩',
    finger: '手指跟节奏点屏幕（深蹲下滑、踏步左右点）。是"跟拍"成绩，不算训练',
    motion: '真实动作检测只在网页版实验开放；小游戏版请用自主跟练或安静跟拍',
  };
  state.modeCaption = captions[state.mode];
}

function setScreen(screen) {
  state.screen = screen;
}

function selectLesson(id) {
  state.lesson = getLessonVariant(getLesson(id), state.bodyMode);
  refreshDerived();
}

function selectMode(mode) {
  if (mode === 'motion') {
    showStatus('真实动作检测只在网页版实验开放。小游戏版请用自主跟练或安静跟拍。', 4200);
    return;
  }
  state.mode = mode;
  refreshDerived();
}

function selectBodyMode(bodyMode) {
  state.bodyMode = bodyMode;
  if (bodyMode !== 'standing' && state.mode === 'motion') state.mode = 'guided';
  state.lesson = getLessonVariant(getLesson(state.lesson.id), bodyMode);
  refreshDerived();
  showStatus(bodyMode === 'standing' ? '站立课程。' : '低冲击/坐姿课程使用引导计数，按自己的能力完成。');
}

function persistSettings() {
  saveSettings({ sound: !state.muted, voice: false, reducedMotion: state.reducedMotion });
}

function cleanup() {
  state.audio?.stop();
  state.audio = null;
  state.session = null;
  state.stopHoldStart = 0;
  state.lastCue = '';
  state.pressedId = null;
  particles.clear();
}

async function startLesson() {
  if (starting) return;
  starting = true;
  probe('start-lesson', { bodyMode: state.bodyMode });
  cleanup();
  state.report = null;
  state.lesson = getLessonVariant(getLesson(state.lesson.id), state.bodyMode);
  refreshDerived();
  try {
    const audio = new LessonAudio(state.lesson.bpm, { voice: false, muted: state.muted, variant: state.lesson.number });
    state.audio = audio;
    await audio.start();
    state.audioAvailable = audio.available;
    probe('audio', { available: state.audioAvailable });
  } catch {
    state.audioAvailable = false;
    probe('audio', { available: false });
  }
  beginSession();
  starting = false;
}

function beginSession() {
  if (state.screen === 'playing') return;
  const session = new LessonSession(state.lesson, state.mode, {
    onPhase(phase) {
      state.audio?.setResting(phase.type === 'rest');
      probe('phase', { type: phase.type, setIndex: phase.setIndex ?? null });
      if (phase.type === 'transform') {
        state.audio?.transform();
        if (!state.reducedMotion) particles.glowRise(250, 300, 22);
      }
      updateUI();
    },
    onRep(reps, target, detail) {
      state.repPulseStarted = nowMs();
      probe('rep', { reps, target, source: detail.source });
      if (detail.source !== 'guided') {
        state.audio?.rep(detail.source);
        try { tt.vibrateShort?.({ type: 'light' }); } catch { /* 震动可选 */ }
      }
      if (!state.reducedMotion) {
        const color = detail.source === 'measured' ? '#63D6A4' : detail.source === 'finger' ? '#6FCFDF' : '#FFD166';
        particles.burst(270, 500, color, detail.source === 'measured' ? 9 : 6);
      }
      showStatus(`${state.mode === 'finger' ? '跟拍' : detail.source === 'guided' ? '引导' : '数到了'} ${reps}/${target}`, 700);
    },
    onAssist() {
      showStatus('已改引导计数，动作不用停；报告会分别标记。', 4000);
    },
    onSetComplete(result) {
      probe('set-complete', { label: result.label, reps: result.reps, target: result.target, completed: result.completed });
      if (result.completed) state.audio?.addLayer(session.completedSets);
      if (result.completed && !state.reducedMotion) particles.confetti(270, 420, session.completedSets >= 3 ? 34 : 24);
      showStatus(`${result.label}：${result.reps}/${result.target}，这组到了。`, 1600);
    },
    onFinish(report) {
      state.report = report;
      probe('finish', { completedSets: report.completedSets, totalSets: report.totalSets, earlyExit: report.earlyExit });
      saveReport(report);
      refreshDerived();
      state.memoryLine = memoryIntroLine(loadMemory(), state.lesson.id);
      if (report.earlyExit) {
        state.audio?.stop();
      } else {
        const audio = state.audio;
        setTimeout(() => { if (state.audio === audio) audio?.stop(); }, 2900);
      }
      setScreen('report');
      showStatus(report.earlyExit ? '今天到这里，也很好。' : '今天，一起动了。');
    },
  });
  state.session = session;
  setScreen('playing');
  probe('session-start');
  session.start(nowMs());
}

function updateUI() {
  // Canvas UI 每帧重绘，这里只保留需要在状态变化时同步的轻量字段。
  state.muted = state.audio ? state.audio.muted : state.muted;
}

function pauseSession() {
  if (state.screen !== 'playing') return;
  state.session?.pause(nowMs());
  state.audio?.pause();
  setScreen('paused');
  probe('pause');
  showStatus('已暂停。准备好再继续。', 0);
}

function beginResumeCountdown() {
  if (!state.session) return;
  state.countdownUntil = nowMs() + 3000;
  state.countdownValue = 3;
  setScreen('countdown');
  showStatus('准备——3', 900);
}

function finishResumeCountdown() {
  state.session?.resume(nowMs());
  state.audio?.resume();
  setScreen('playing');
  probe('resume');
  showStatus('继续。', 800);
}

function backHome() {
  cleanup();
  state.report = null;
  state.hiddenPaused = false;
  state.lesson = getLessonVariant(getLesson(state.lesson.id), state.bodyMode);
  refreshDerived();
  setScreen('home');
  showStatus('一分钟正式训练。没有失败，随时可停。', 2500);
}

function nextLesson() {
  if (!state.report?.earlyExit) {
    const next = getNextLesson(state.lesson.id);
    if (next) {
      state.lesson = getLessonVariant(next, state.bodyMode);
      refreshDerived();
      startLesson();
      return;
    }
  }
  backHome();
}

function toggleMute() {
  state.muted = state.audio ? state.audio.toggleMute() : !state.muted;
  persistSettings();
}

function share() {
  if (isDouyin && typeof tt.shareAppMessage === 'function') {
    tt.shareAppMessage({
      title: '动起来！懒惰怪 · 一分钟，带“算了吧”一起练',
      query: '',
    });
  } else {
    showStatus('长按屏幕截图即可分享。', 3000);
  }
}

function activate(id) {
  probe('action', { id });
  if (id.startsWith('lesson:')) { selectLesson(id.slice(7)); return; }
  if (id.startsWith('mode:')) { selectMode(id.slice(5)); return; }
  if (id.startsWith('body:')) { selectBodyMode(id.slice(5)); return; }
  if (id === 'start') { startLesson(); return; }
  if (id === 'pause') { pauseSession(); return; }
  if (id === 'mute') { toggleMute(); return; }
  if (id === 'confirm') { state.session?.completeCurrentSet(); return; }
  if (id === 'resume') { beginResumeCountdown(); return; }
  if (id === 'restart') { startLesson(); return; }
  if (id === 'home' || id === 'report-home') { backHome(); return; }
  if (id === 'next') { nextLesson(); return; }
  if (id === 'retry') { startLesson(); return; }
  if (id === 'share') { share(); return; }
  if (id === 'setting:sound') { toggleMute(); return; }
  if (id === 'setting:voice') { showStatus('小游戏版没有语音合成；原创音乐与动作音效正常。', 3600); return; }
  if (id === 'setting:motion') {
    state.reducedMotion = !state.reducedMotion;
    persistSettings();
    showStatus(state.reducedMotion ? '动效已减弱。' : '动效恢复标准。', 1600);
    return;
  }
  if (id === 'setting:about') {
    showStatus('《动起来！懒惰怪》· 娱乐向运动体验，不评价姿势，不计算卡路里。', 4200);
  }
}

function resize() {
  const info = tt.getSystemInfoSync();
  pixelRatio = Math.min(info.pixelRatio || 1, 2);
  const width = info.windowWidth || CANVAS_W;
  const height = info.windowHeight || CANVAS_H;
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  scale = Math.min(width / CANVAS_W, height / CANVAS_H);
  offsetX = (width - CANVAS_W * scale) / 2;
  offsetY = (height - CANVAS_H * scale) / 2;
  if ('imageSmoothingEnabled' in ctx) ctx.imageSmoothingEnabled = false;
}

function toLogical(clientX, clientY) {
  return {
    x: (clientX - offsetX) / scale,
    y: (clientY - offsetY) / scale,
  };
}

function drawFrame(now) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0F111C';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const k = pixelRatio * scale;
  ctx.setTransform(k, 0, 0, k, pixelRatio * offsetX, pixelRatio * offsetY);
  drawLesson(ctx, {
    ...state,
    lastFrameNow: particleClock,
    repPulse: now - state.repPulseStarted < 160,
    signalRing: null,
    motionThreshold: 0,
    stopHoldProgress: state.stopHoldStart ? Math.min(1, (now - state.stopHoldStart) / 600) : 0,
  }, now);
  particleClock = now;
  drawUI(ctx, state, now, state.pressedId);
}

function frame(now, scheduleNext = true) {
  lastFrameAt = nowMs();
  if (state.screen === 'countdown') {
    const remain = state.countdownUntil - now;
    const value = Math.max(1, Math.ceil(remain / 1000));
    if (value !== state.countdownValue && remain > 0) {
      state.countdownValue = value;
      showStatus(`准备——${value}`, 900);
    }
    if (remain <= 0) finishResumeCountdown();
  }
  if (state.screen === 'playing' && state.session) {
    state.session.tick(now);
    const phase = state.session.phase;
    const set = state.session.currentSet;
    if (phase?.type === 'set' && set && !state.session.paused) {
      const divisions = set.kind === 'squat' ? 2 : 1;
      const cueIndex = Math.floor(state.session.phaseElapsed / (set.repMs / divisions));
      const key = `${state.lesson.id}:${state.session.phaseIndex}:${cueIndex}`;
      if (cueIndex > 0 && key !== state.lastCue) {
        state.lastCue = key;
        state.audio?.cue(cueIndex % 2 === 1);
      }
    }
  }
  drawFrame(now);
  if (scheduleNext) requestAnimationFrame(frame);
}

// ---- 触摸：UI 命中优先；训练中的空白区域才交给跟拍手势 ----
const touches = new Map();

function touchXY(touch) {
  const x = touch.clientX ?? touch.pageX ?? touch.x ?? 0;
  const y = touch.clientY ?? touch.pageY ?? touch.y ?? 0;
  return { x, y };
}

function onTouchStart(event) {
  const list = event.changedTouches || event.touches || [];
  for (const touch of list) {
    const id = touch.identifier ?? 0;
    const raw = touchXY(touch);
    const point = toLogical(raw.x, raw.y);
    const buttons = buttonsFor(state);
    const button = hitButton(buttons, point);
    if (!button && state.screen === 'playing' && state.mode === 'finger'
      && state.session?.phase?.type === 'set') {
      const kind = state.session.currentSet?.kind;
      const tap = kind === 'march' || kind === 'seated';
      touches.set(id, { kind, judged: tap, x0: point.x, y0: point.y, button: null, stopped: false });
      if (tap) state.session.completeRep(undefined, 'finger');
      continue;
    }
    if (!button) continue;
    state.pressedId = button.id;
    if (button.id === 'stop') state.stopHoldStart = nowMs();
    touches.set(id, {
      button: button.id, x0: point.x, y0: point.y, stopped: false,
    });
  }
}

function onTouchMove(event) {
  const list = event.changedTouches || event.touches || [];
  for (const touch of list) {
    const id = touch.identifier ?? 0;
    const active = touches.get(id);
    if (!active) continue;
    const raw = touchXY(touch);
    const point = toLogical(raw.x, raw.y);
    if (active.button === 'stop') {
      const dx = point.x - active.x0;
      const dy = point.y - active.y0;
      if (Math.hypot(dx, dy) > 24) {
        active.stopped = true;
        state.stopHoldStart = 0;
      }
      continue;
    }
    if (active.button || active.judged || active.kind !== 'squat') continue;
    const dx = point.x - active.x0;
    const dy = point.y - active.y0;
    if (dy >= 42 && Math.abs(dy) > Math.abs(dx) * 1.15) {
      active.judged = true;
      state.session?.completeRep(undefined, 'finger');
    }
  }
}

function onTouchEnd(event) {
  const list = event.changedTouches || event.touches || [];
  for (const touch of list) {
    const id = touch.identifier ?? 0;
    const active = touches.get(id);
    if (!active) continue;
    const raw = touchXY(touch);
    const point = toLogical(raw.x, raw.y);
    if (active.button === 'stop') {
      const held = nowMs() - state.stopHoldStart;
      state.stopHoldStart = 0;
      state.pressedId = null;
      if (!active.stopped && held >= 600 && state.screen === 'playing') state.session?.stop();
      touches.delete(id);
      continue;
    }
    if (active.button) {
      state.pressedId = null;
      const button = buttonsFor(state).find((item) => item.id === active.button);
      if (button && hitButton([button], point)) activate(button.id);
    }
    touches.delete(id);
  }
}

function onTouchCancel() {
  touches.clear();
  state.pressedId = null;
  state.stopHoldStart = 0;
}

if (isDouyin) {
  tt.onTouchStart(onTouchStart);
  tt.onTouchMove(onTouchMove);
  tt.onTouchEnd(onTouchEnd);
  tt.onTouchCancel(onTouchCancel);
  tt.onWindowResize?.(() => resize());
  tt.onHide?.(() => {
    if (state.screen === 'playing') {
      state.hiddenPaused = true;
      pauseSession();
    } else if (state.screen === 'countdown') {
      state.hiddenPaused = true;
      state.session?.pause(nowMs());
      state.audio?.pause();
      setScreen('paused');
      showStatus('已自动暂停。准备好再继续。', 0);
    }
  });
  tt.onShow?.(() => {
    if (state.hiddenPaused) {
      state.hiddenPaused = false;
      beginResumeCountdown();
    }
  });
  try { tt.showShareMenu?.({ withShareTicket: true }); } catch { /* 分享菜单可选 */ }
  try { tt.onShareAppMessage?.(() => ({ title: '动起来！懒惰怪 · 一分钟，带“算了吧”一起练', query: '' })); } catch { /* 旧版本不支持 */ }
}

resize();
refreshDerived();
setScreen('home');
showStatus('一分钟正式训练。没有失败，随时可停。', 2500);
requestAnimationFrame(frame);

// rAF 兜底：模拟器/低帧率设备不产帧时补算，不让课程假死。
setInterval(() => {
  if (nowMs() - lastFrameAt > 150) frame(nowMs(), false);
}, 50);

// 只读状态探针：给抖音开发者工具/模拟器做「截图 + 状态」证据链。
Object.defineProperty(globalThis, '__lz', {
  configurable: true,
  get: () => ({
    version: 'douyin-1.0',
    screen: state.screen,
    mode: state.mode,
    bodyMode: state.bodyMode,
    lessonId: state.lesson.id,
    phaseType: state.session?.phase?.type || null,
    reps: state.session?.totalCurrentReps ?? 0,
    completedSets: state.session?.completedSets ?? 0,
    finished: Boolean(state.session?.finished),
    paused: Boolean(state.session?.paused),
    audioAvailable: state.audioAvailable,
    muted: state.muted,
    totalSessions: state.totalSessions,
    lastFrameAt,
    press: (id) => { activate(id); return true; },
  }),
});
