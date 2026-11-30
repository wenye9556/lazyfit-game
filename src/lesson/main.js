import { CANVAS_W, CANVAS_H } from '../config/constants.js';
import { LESSONS, getLesson, getNextLesson, getLessonVariant, BODY_MODE_LABELS } from './lessonData.js';
import { LessonSession } from './session.js';
import { LessonAudio } from './audio.js';
import { drawLesson, renderShareCard, particles } from './scene.js';
import { LessonInput } from './input.js';
import { loadMemory, saveReport, saveSettings, memoryIntroLine } from './memory.js';
import { MotionController } from '../core/motionController.js';
import { RingBuffer } from '../core/ringBuffer.js';

const $ = (id) => document.getElementById(id);
const canvas = $('game');
const ctx = canvas.getContext('2d');
const stage = $('stage');
const memory = loadMemory();
const settings = memory.settings;

const state = {
  screen: 'home',
  mode: 'guided',
  bodyMode: 'standing',
  graduated: false,
  lesson: getLessonVariant(LESSONS[0]),
  session: null,
  report: null,
  audio: null,
  motion: null,
  audioAvailable: true,
  muted: settings.sound === false,
  voice: settings.voice !== false,
  reducedMotion: Boolean(settings.reducedMotion),
  countdownUntil: 0,
  countdownValue: 3,
  stopHoldStart: 0,
  memoryLine: null,
  preflight: { step: 'idle', progress: 0 },
  hiddenPaused: false,
  lastCue: '',
  repPulseStarted: -1000,
};

let starting = false;
let statusTimer = null;

function currentMemoryLine() {
  return memoryIntroLine(loadMemory(), state.lesson.id);
}

function showStatus(message, duration = 3200) {
  const element = $('status');
  element.textContent = message;
  element.classList.toggle('visible', Boolean(message));
  clearTimeout(statusTimer);
  if (message && duration) statusTimer = setTimeout(() => element.classList.remove('visible'), duration);
}

function setScreen(screen) {
  state.screen = screen;
  stage.dataset.screen = screen;
  $('home-controls').hidden = screen !== 'home';
  $('training-controls').hidden = !['playing', 'countdown'].includes(screen);
  $('pause-overlay').hidden = screen !== 'paused';
  $('preflight').hidden = screen !== 'preflight';
  $('report-controls').hidden = screen !== 'report';
  updateUI();
  const focusTarget = screen === 'paused' ? $('resume')
    : screen === 'report' ? $('next-lesson')
      : screen === 'preflight' ? $('preflight-guided')
        : ['playing', 'countdown'].includes(screen) ? canvas : null;
  if (focusTarget) requestAnimationFrame(() => focusTarget.focus({ preventScroll: true }));
}

function updateUI() {
  document.body.classList.toggle('reduce-motion', state.reducedMotion);
  document.querySelectorAll('[data-lesson]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.lesson === state.lesson.id));
  });
  document.querySelectorAll('[data-mode]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.mode === state.mode));
  });
  document.querySelectorAll('[data-body]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.body === state.bodyMode));
  });
  const progress = loadMemory().completed;
  // 毕业判定：三课全部完成
  state.graduated = ['1-1', '1-2', '1-3'].every((id) => progress[id]);
  document.querySelectorAll('[data-progress]').forEach((element) => {
    if (progress[element.dataset.progress]) element.innerHTML = '<span class="done">✓ 已完成</span>';
  });
  $('start').textContent = `开始第 ${state.lesson.number} 课 · ${state.lesson.title}`;
  $('pause').textContent = '暂停';
  $('pause').disabled = state.screen !== 'playing';
  $('stop').disabled = state.screen !== 'playing';
  $('mute').textContent = state.muted ? '开声' : '静音';
  $('confirm').hidden = !(state.screen === 'playing' && state.mode === 'guided' && state.session?.phase?.type === 'set');
  $('sound-setting').textContent = `声音：${state.muted ? '关' : '开'}`;
  $('voice-setting').textContent = `语音：${state.voice ? '开' : '关'}`;
  $('motion-setting').textContent = `动效：${state.reducedMotion ? '减弱' : '标准'}`;
  $('next-lesson').textContent = getNextLesson(state.lesson.id) && !state.report?.earlyExit ? '下一课' : '回首页';
  const captions = {
    guided: '听着节拍真的做动作，做完点“完成本组”。没传感器也能玩',
    motion: state.bodyMode === 'standing' ? '实验功能：深蹲与踏步计数可能有误差；识别不清会自动改引导并标记' : '低冲击/坐姿使用自主跟练，不声称实测',
    finger: '手指跟节奏点屏幕（深蹲下滑、踏步左右点）。是"跟拍"成绩，不算训练',
  };
  $('mode-caption').textContent = captions[state.mode];
  // 累计足迹（v3）：只陈述事实的温暖计数——来过的每一次都算数
  const visits = $('visits');
  if (visits) {
    visits.hidden = !(state.totalSessions > 1);
    visits.textContent = state.totalSessions > 1 ? `你已经来过 ${state.totalSessions} 次 · 每一次都算数` : '';
  }
}

function selectLesson(id) {
  state.lesson = getLessonVariant(getLesson(id), state.bodyMode);
  state.memoryLine = currentMemoryLine();
  updateUI();
}

function selectMode(mode) {
  if (mode === 'motion' && state.bodyMode !== 'standing') {
    showStatus('低冲击和坐姿目前使用自主跟练，不假装实测。');
    return;
  }
  state.mode = mode;
  updateUI();
}

function selectBodyMode(bodyMode) {
  state.bodyMode = bodyMode;
  if (bodyMode !== 'standing' && state.mode === 'motion') state.mode = 'guided';
  state.lesson = getLessonVariant(getLesson(state.lesson.id), bodyMode);
  showStatus(bodyMode === 'standing' ? '站立课程。' : `${BODY_MODE_LABELS[bodyMode]}课程使用引导计数，按自己的能力完成。`);
  updateUI();
}

function persistSettings() {
  saveSettings({ sound: !state.muted, voice: state.voice, reducedMotion: state.reducedMotion });
}

function cleanup() {
  state.audio?.stop();
  state.motion?.stop();
  state.audio = null;
  state.motion = null;
  state.session = null;
  state.stopHoldStart = 0;
  state.lastCue = '';
  state.lowConfidence = 0;
  particles.clear();
}

async function startLesson() {
  if (starting) return;
  starting = true;
  cleanup();
  state.report = null;
  state.lesson = getLessonVariant(getLesson(state.lesson.id), state.bodyMode);
  try {
    const audio = new LessonAudio(state.lesson.bpm, { voice: state.voice, muted: state.muted, variant: state.lesson.number });
    state.audio = audio;
    await audio.start();
    state.audioAvailable = audio.available;
    if (state.mode === 'motion') await startMotionPreflight();
    else beginSession();
  } catch (error) {
    state.motion?.stop();
    setScreen('preflight');
    $('preflight-title').textContent = '真实动作暂时不可用';
    $('preflight-text').textContent = error.message || '传感器开启失败。';
    $('preflight-detail').textContent = '可以立即改用自主跟练，不影响三课故事和毕业报告。';
    showStatus(error.message || '传感器开启失败。', 5000);
  } finally {
    starting = false;
  }
}

async function startMotionPreflight() {
  setScreen('preflight');
  state.preflight = { step: 'permission', progress: 0 };
  $('preflight-title').textContent = '开启真实动作（实验）';
  $('preflight-text').textContent = '需要运动传感器权限。数据只在本机处理，不上传。计数可能有误差，识别不清会自动改引导并标记。';
  $('preflight-detail').textContent = '手机握在胸前；建议挂绳。疼痛或不适时立即停止。';
  $('preflight-progress').style.width = '0%';
  const motion = new MotionController({
    onCalibration(step, progress) {
      state.preflight = { step, progress };
      if (step === 'still') {
        $('preflight-title').textContent = '第一步 · 站好 1 秒';
        $('preflight-text').textContent = '手机握在胸前，保持不动。';
      } else if (step === 'reps') {
        $('preflight-title').textContent = '第二步 · 慢慢深蹲 2 次';
        $('preflight-text').textContent = '不用蹲深。检测到两次就开始正式课程。';
      }
      $('preflight-detail').textContent = step === 'reps' ? `预备动作 ${Math.min(2, Math.round(progress * 2))} / 2` : '正在读取本机信号';
      $('preflight-progress').style.width = `${Math.round((step === 'reps' ? 50 + progress * 50 : progress * 50))}%`;
      $('preflight-progress-track').setAttribute('aria-valuenow', String(Math.round(step === 'reps' ? 50 + progress * 50 : progress * 50)));
    },
    onReady() { beginSession(); },
    onRep(event) { handleMotionRep(event); },
    onRate(rate) {
      if (rate < 12) showStatus('当前采样率较低；识别不清时会自动改引导。');
    },
    onError(message) {
      if (state.screen === 'preflight') {
        $('preflight-title').textContent = '可以换一种方式开始';
        $('preflight-text').textContent = message;
        $('preflight-detail').textContent = '不会因为检测不到而卡住课程。';
      } else if (state.screen === 'playing') {
        state.session?.enableAssist('sensor-stall');
      }
    },
  });
  state.motion = motion;
  await motion.enable();
  motion.beginCalibration('squat');
}

function phaseSpeech(phase) {
  const session = state.session;
  if (!session || !state.audio) return;
  if (phase.type === 'intro') state.audio.say(state.lesson.lines.intro);
  if (phase.type === 'rest') state.audio.say('吸气，呼气。不用按屏幕。');
  if (phase.type === 'prep') {
    const line = state.lesson.lines[`set${session.currentSetNumber}`];
    state.audio.say(`${session.currentSet?.label}。${line || ''}`);
  }
  if (phase.type === 'set') state.audio.say('开始');
  if (phase.type === 'transform') state.audio.say(state.lesson.lines.transform);
}

function beginSession() {
  if (state.screen === 'playing') return;
  const session = new LessonSession(state.lesson, state.mode, {
    onPhase(phase) {
      state.audio?.setResting(phase.type === 'rest');
      if (phase.type === 'transform') {
        state.motion?.stop();
        state.audio?.transform();
        // 转变微光（v3）：它不再是负担，是向上飘的东西
        if (!state.reducedMotion) particles.glowRise(250, 300, 22);
      } else if (['prep', 'set'].includes(phase.type) && state.mode === 'motion') {
        const kind = session.currentSet?.kind;
        if (kind === 'squat' || kind === 'march') state.motion?.track(kind);
      }
      phaseSpeech(phase);
      updateUI();
    },
    onRep(reps, target, detail) {
      state.repPulseStarted = performance.now();
      if (detail.source !== 'guided') {
        state.audio?.rep(detail.source);
        if (navigator.vibrate) navigator.vibrate(10);
      }
      // 动作确认星光（v3）：计数环中心一小簇，颜色区分实测/引导/跟拍
      if (!state.reducedMotion) {
        const color = detail.source === 'measured' ? '#63D6A4' : detail.source === 'finger' ? '#6FCFDF' : '#FFD166';
        particles.burst(270, 500, color, detail.source === 'measured' ? 9 : 6);
      }
      showStatus(`${state.mode === 'finger' ? '跟拍' : detail.source === 'guided' ? '引导' : '数到了'} ${reps}/${target}`, 700);
      updateUI();
    },
    onAssist() {
      showStatus('已改引导计数，动作不用停；报告会分别标记。', 4000);
      state.audio?.say('改为引导计数，动作不用停。');
    },
    onSetComplete(result) {
      if (result.completed) state.audio?.addLayer(session.completedSets);
      // 组完成彩纸（v3）：完成才放，没完成不放——庆祝真实发生的事
      if (result.completed && !state.reducedMotion) particles.confetti(270, 420, session.completedSets >= 3 ? 34 : 24);
      showStatus(`${result.label}：${result.reps}/${result.target}，这组到了。`, 1600);
      updateUI();
    },
    onFinish(report) {
      state.report = report;
      saveReport(report);
      state.totalSessions = loadMemory().sessions || 0;
      state.memoryLine = currentMemoryLine();
      state.motion?.stop();
      // 正常完成时让转变解决和弦（2.3s）播完再停，不要腰斩"留一拍空白后的解决"
      if (report.earlyExit) {
        state.audio?.stop();
      } else {
        const audio = state.audio;
        window.setTimeout(() => { if (state.audio === audio) audio?.stop(); }, 2900);
      }
      setScreen('report');
      showStatus(report.earlyExit ? '今天到这里，也很好。' : '今天，一起动了。');
    },
  });
  state.session = session;
  setScreen('playing');
  session.start(performance.now());
}

function handleMotionRep(event) {
  if (state.screen !== 'playing' || state.session?.phase?.type !== 'set') return;
  if (event.confidence < 0.42) {
    state.lowConfidence = (state.lowConfidence || 0) + 1;
    if (state.lowConfidence >= 3) state.session.enableAssist('low-confidence');
  } else {
    state.lowConfidence = 0;
  }
  if (state.motion) state.motion.lastRepFlash = 1;
  state.session.completeRep(undefined, 'measured');
}

function pauseSession() {
  if (state.screen !== 'playing') return;
  state.session?.pause(performance.now());
  state.audio?.pause();
  state.motion?.pause();
  setScreen('paused');
  showStatus('已暂停。准备好再继续。', 0);
}

function beginResumeCountdown() {
  if (!state.session) return;
  state.countdownUntil = performance.now() + 3000;
  state.countdownValue = 3;
  setScreen('countdown');
  showStatus('准备——3', 900);
}

function finishResumeCountdown() {
  state.session?.resume(performance.now());
  state.audio?.resume();
  state.motion?.resume();
  setScreen('playing');
  showStatus('继续。', 800);
}

function backHome() {
  cleanup();
  state.report = null;
  state.hiddenPaused = false;
  state.lesson = getLessonVariant(getLesson(state.lesson.id), state.bodyMode);
  state.memoryLine = currentMemoryLine();
  setScreen('home');
  showStatus('一分钟正式训练。没有失败，随时可停。', 2500);
}

function fallback(mode) {
  state.motion?.stop();
  state.motion = null;
  state.mode = mode;
  startLesson();
}

function nextLesson() {
  if (!state.report?.earlyExit) {
    const next = getNextLesson(state.lesson.id);
    if (next) {
      state.lesson = getLessonVariant(next, state.bodyMode);
      startLesson();
      return;
    }
  }
  backHome();
}

function shareCard() {
  if (!state.report) return;
  const card = renderShareCard(state);
  card.toBlob((blob) => {
    if (!blob) { showStatus('保存失败，可以截图分享报告。'); return; }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `懒惰怪-${state.lesson.id}-训练卡.png`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showStatus('分享卡已生成。');
  }, 'image/png');
}

new LessonInput(canvas, {
  getSetKind() {
    if (state.screen !== 'playing' || state.session?.phase?.type !== 'set') return null;
    return state.session.currentSet?.kind || null;
  },
  onRep() {
    if (state.screen === 'playing' && state.mode === 'finger') state.session?.completeRep(undefined, 'finger');
  },
});

document.querySelectorAll('[data-lesson]').forEach((button) => button.addEventListener('click', () => selectLesson(button.dataset.lesson)));
document.querySelectorAll('[data-mode]').forEach((button) => button.addEventListener('click', () => selectMode(button.dataset.mode)));
document.querySelectorAll('[data-body]').forEach((button) => button.addEventListener('click', () => selectBodyMode(button.dataset.body)));
$('start').addEventListener('click', startLesson);
$('pause').addEventListener('click', pauseSession);
$('resume').addEventListener('click', beginResumeCountdown);
$('restart').addEventListener('click', startLesson);
$('pause-home').addEventListener('click', backHome);
$('retry').addEventListener('click', startLesson);
$('next-lesson').addEventListener('click', nextLesson);
$('report-home').addEventListener('click', backHome);
$('share').addEventListener('click', shareCard);
$('confirm').addEventListener('click', () => state.session?.completeCurrentSet());
$('preflight-guided').addEventListener('click', () => fallback('guided'));
$('preflight-finger').addEventListener('click', () => fallback('finger'));
$('preflight-cancel').addEventListener('click', backHome);
$('mute').addEventListener('click', () => {
  state.muted = state.audio ? state.audio.toggleMute() : !state.muted;
  persistSettings(); updateUI();
});
$('sound-setting').addEventListener('click', () => { state.muted = !state.muted; persistSettings(); updateUI(); });
$('voice-setting').addEventListener('click', () => { state.voice = !state.voice; persistSettings(); updateUI(); });
$('motion-setting').addEventListener('click', () => { state.reducedMotion = !state.reducedMotion; persistSettings(); updateUI(); });

function stopStart(event) {
  if (state.screen !== 'playing') return;
  event.preventDefault();
  if (state.stopHoldStart) return;
  state.stopHoldStart = performance.now();
  if (event.pointerId != null) $('stop').setPointerCapture?.(event.pointerId);
}
function stopEnd() {
  if (!state.stopHoldStart) return;
  const held = performance.now() - state.stopHoldStart;
  state.stopHoldStart = 0;
  if (held >= 600 && state.screen === 'playing') state.session?.stop();
}
$('stop').addEventListener('pointerdown', stopStart);
$('stop').addEventListener('pointerup', stopEnd);
$('stop').addEventListener('pointercancel', () => { state.stopHoldStart = 0; });
$('stop').addEventListener('pointerleave', () => { state.stopHoldStart = 0; });
$('stop').addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.code === 'Space') stopStart(event);
});
$('stop').addEventListener('keyup', (event) => {
  if (event.key === 'Enter' || event.code === 'Space') stopEnd();
});

window.addEventListener('keydown', (event) => {
  if (event.code === 'Space' && !['BUTTON', 'A'].includes(document.activeElement?.tagName)) {
    event.preventDefault();
    if (state.screen === 'home') startLesson();
    else if (state.screen === 'playing') pauseSession();
    else if (state.screen === 'paused') beginResumeCountdown();
  }
  if (event.key === 'Escape' && state.screen === 'playing') pauseSession();
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (state.screen === 'playing') { state.hiddenPaused = true; pauseSession(); }
    if (state.screen === 'countdown') {
      // 倒数期间切后台：倒数作废，退回暂停态，回来后重新 3-2-1
      state.hiddenPaused = true;
      state.session?.pause(performance.now());
      state.audio?.pause();
      state.motion?.pause();
      setScreen('paused');
      showStatus('已自动暂停。准备好再继续。', 0);
    }
    if (state.screen === 'preflight') backHome();
  } else if (state.hiddenPaused) {
    state.hiddenPaused = false;
    beginResumeCountdown();
  }
});

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = CANVAS_W * dpr;
  canvas.height = CANVAS_H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;
}
window.addEventListener('resize', resize);

let lastFrameAt = performance.now();
// 固定容量环形缓冲：真实动作信号波形不分配/不 shift。
const signalRing = new RingBuffer(96);

function frame(now, scheduleNext = true) {
  lastFrameAt = performance.now();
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
  // 每帧采样一次真实信号（约 60Hz 上限，环形写入）
  if (state.motion?.pipeline && state.screen === 'playing') {
    signalRing.push({ s: state.motion.pipeline.signal, hit: state.motion.lastRepFlash || 0 });
    if (state.motion.lastRepFlash) state.motion.lastRepFlash = 0;
  } else if (state.screen !== 'playing' && signalRing.size) {
    signalRing.clear();
  }
  drawLesson(ctx, {
    ...state,
    repPulse: now - state.repPulseStarted < 160,
    signalRing: state.mode === 'motion' ? signalRing : null,
    motionThreshold: state.motion?.pipeline?.threshold || 0,
    stopHoldProgress: state.stopHoldStart ? Math.min(1, (now - state.stopHoldStart) / 600) : 0,
  }, now);
  if (scheduleNext) requestAnimationFrame(frame);
}

state.memoryLine = currentMemoryLine();
state.totalSessions = memory.sessions || 0;
resize();
updateUI();
showStatus('');
requestAnimationFrame(frame);

// ---- reel 录屏模式（?reel=1）：手指模式自动跟拍完整一课 ----
// 用途：视频素材录制。这是游戏自身合法的手指模式（报告如实标注"跟拍"），
// 不是伪造的真实模式计数。真机实测画面永远单独录制，不可用 reel 替代。
const reelMode = new URLSearchParams(location.search).get('reel') === '1';
if (reelMode) {
  let reelDone = new Set();
  const reelTimer = setInterval(() => {
    if (state.screen === 'home' && !state.session) {
      selectMode('finger');
      startLesson();
      return;
    }
    const session = state.session;
    if (!session || state.screen !== 'playing') return;
    const phase = session.phase;
    if (phase?.type !== 'set') return;
    // 在每次动作的拍点附近各注入一次跟拍，带 ±40ms 人性化抖动
    const set = session.currentSet;
    if (!set) return;
    const repIndex = Math.floor(session.phaseElapsed / set.repMs);
    for (let i = 0; i <= repIndex && i < phase.target; i++) {
      const key = `${state.lesson.id}:${phase.setIndex}:${i}`;
      const at = i * set.repMs + set.repMs * 0.45 + ((i * 37) % 80) - 40;
      if (!reelDone.has(key) && session.phaseElapsed >= at) {
        reelDone.add(key);
        session.completeRep(undefined, 'finger');
      }
    }
    if (session.finished) {
      clearInterval(reelTimer);
    }
  }, 50);
}

// rAF 兜底：无头/受限渲染环境 rAF 可能不产帧，游戏主循环会假死。
// watchdog 发现 150ms 无帧就补算一帧；补帧不再注册新 rAF，避免慢设备上循环增殖。
setInterval(() => {
  if (performance.now() - lastFrameAt > 150) frame(performance.now(), false);
}, 50);

// 自动化验收只读句柄仅暴露给本地/显式 debug；生产环境不泄露内部状态。
if (['localhost', '127.0.0.1'].includes(location.hostname) || new URLSearchParams(location.search).has('debug')) {
  Object.defineProperty(window, '__lz', {
    get: () => ({
      screen: state.screen,
      phaseType: state.session?.phase?.type || null,
      setIndex: state.session?.phase?.setIndex ?? null,
      reps: state.session?.totalCurrentReps ?? 0,
      completedSets: state.session?.completedSets ?? 0,
      setResults: state.session?.setResults?.length ?? 0,
      finished: Boolean(state.session?.finished),
      phaseElapsed: state.session?.phaseElapsed ?? 0,
      elapsed: state.session?.elapsed ?? 0,
      paused: Boolean(state.session?.paused),
      wallAnchor: state.session?.wallAnchor ?? 0,
      lastFrameAt,
      visibility: document.visibilityState,
      mode: state.mode,
      lessonId: state.lesson.id,
    }),
  });
}
