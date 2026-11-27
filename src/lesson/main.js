import { CANVAS_W, CANVAS_H } from '../config/constants.js';
import { LESSON_1_1 } from './lessonData.js';
import { LessonSession } from './session.js';
import { LessonAudio } from './audio.js';
import { drawLesson } from './scene.js';
import { LessonInput } from './input.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const stage = document.getElementById('stage');
const statusEl = document.getElementById('status');
const startBtn = document.getElementById('start');
const pauseBtn = document.getElementById('pause');
const stopBtn = document.getElementById('stop');
const confirmBtn = document.getElementById('confirm');
const muteBtn = document.getElementById('mute');
const modeButtons = [...document.querySelectorAll('[data-mode]')];

const state = {
  phase: 'title',
  mode: 'guided',
  session: null,
  report: null,
  audio: null,
  audioAvailable: true,
  muted: false,
};

let starting = false;

function setStatus(text) {
  statusEl.textContent = text;
}

function resizeBacking() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = CANVAS_W * dpr;
  canvas.height = CANVAS_H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;
}

function fitCanvas() {
  const rect = stage.getBoundingClientRect();
  const scale = Math.min(rect.width / CANVAS_W, rect.height / CANVAS_H);
  canvas.style.width = Math.max(1, Math.floor(CANVAS_W * scale)) + 'px';
  canvas.style.height = Math.max(1, Math.floor(CANVAS_H * scale)) + 'px';
}

function resize() {
  resizeBacking();
  fitCanvas();
}

window.addEventListener('resize', resize);

function updateButtons() {
  const isPlaying = state.phase === 'playing';
  const isPaused = state.phase === 'paused';
  const isReport = state.phase === 'report';

  startBtn.textContent = isReport ? '再练一次' : (isPlaying || isPaused ? '重新开始' : '开始');
  pauseBtn.textContent = isPaused ? '继续' : '暂停';
  pauseBtn.disabled = !(isPlaying || isPaused);

  stopBtn.textContent = isReport ? '回首页' : '停止';
  stopBtn.disabled = state.phase === 'title';

  const canConfirm = isPlaying
    && state.mode === 'guided'
    && state.session?.phase?.type === 'set';
  confirmBtn.disabled = !canConfirm;
  confirmBtn.setAttribute('aria-disabled', String(!canConfirm));

  muteBtn.textContent = state.muted ? '开声' : '静音';

  modeButtons.forEach((button) => {
    button.disabled = isPlaying || isPaused;
    button.setAttribute('aria-pressed', String(button.dataset.mode === state.mode));
  });
}

function selectMode(mode) {
  if (state.phase === 'playing' || state.phase === 'paused') return;
  if (mode === 'motion') {
    setStatus('真实模式要等传感器测试通过；先用引导或手指。');
    return;
  }

  state.mode = mode;
  updateButtons();

  if (mode === 'guided') {
    setStatus('引导模式：跟着音频做，做完点“完成本组”。');
  } else {
    setStatus('手指模式：深蹲下滑，原地踏步左右交替点击。');
  }
}

async function startLesson() {
  if (starting) return;
  starting = true;

  try {
    state.audio?.stop();
    state.session = null;
    state.report = null;
    state.phase = 'title';
    updateButtons();

    const audio = new LessonAudio(LESSON_1_1.bpm);
    state.audio = audio;
    await audio.start();
    state.audioAvailable = audio.available;
    state.muted = audio.muted;

    const session = new LessonSession(LESSON_1_1, state.mode, {
      onPhase() {
        updateButtons();
      },
      onRep(reps, target) {
        setStatus(`${state.mode === 'finger' ? '跟拍' : '实测'} ${reps}/${target}`);
      },
      onSetComplete(result) {
        if (result.completed && state.audio) {
          state.audio.addLayer(state.session.completedSets);
        }
        setStatus(`${result.label}：${result.reps}/${result.target}${result.completed ? ' 完成' : ' 到这里'}`);
        updateButtons();
      },
      onFinish(report) {
        state.report = report;
        state.phase = 'report';
        if (report.earlyExit) {
          state.audio?.stop();
        } else {
          state.audio?.transform();
        }
        updateButtons();
        setStatus('训练结束。今天，一起动了。');
      },
    });

    state.session = session;
    state.session.start();
    state.phase = 'playing';
    updateButtons();
    setStatus(audio.available ? '开始。手机握在胸前。' : '音频不可用，已切换视觉节拍。');
  } finally {
    starting = false;
  }
}

function pauseToggle() {
  if (state.phase === 'playing') {
    state.session?.pause();
    state.audio?.pause();
    state.phase = 'paused';
    setStatus('已暂停。点继续。');
  } else if (state.phase === 'paused') {
    state.session?.resume();
    state.audio?.resume();
    state.phase = 'playing';
    setStatus('继续。');
  }
  updateButtons();
}

function stopLesson() {
  if (state.phase === 'report') {
    state.audio?.stop();
    state.audio = null;
    state.session = null;
    state.report = null;
    state.phase = 'title';
    setStatus('回到首页。选择模式，点开始。');
    updateButtons();
    return;
  }

  if (state.phase === 'playing' || state.phase === 'paused') {
    state.session?.stop();
    state.audio?.stop();
    state.phase = 'report';
    updateButtons();
  }
}

function restart() {
  state.audio?.stop();
  state.audio = null;
  state.session = null;
  state.report = null;
  state.phase = 'title';
  updateButtons();
  startLesson();
}

function muteToggle() {
  if (state.audio) {
    state.muted = state.audio.toggleMute();
  } else {
    state.muted = !state.muted;
  }
  updateButtons();
}

function confirmSet() {
  if (state.phase !== 'playing' || state.mode !== 'guided') return;
  state.session?.completeCurrentSet();
  updateButtons();
}

new LessonInput(canvas, {
  getSetKind() {
    if (state.phase !== 'playing' || !state.session) return null;
    if (state.session.phase?.type !== 'set') return null;
    return state.session.currentSet?.kind || null;
  },
  onRep() {
    if (state.phase === 'playing' && state.mode === 'finger') {
      state.session?.completeRep();
    }
  },
});

modeButtons.forEach((button) => {
  button.addEventListener('click', () => selectMode(button.dataset.mode));
});

startBtn.addEventListener('click', () => {
  if (state.phase === 'playing' || state.phase === 'paused') {
    restart();
  } else {
    startLesson();
  }
});

pauseBtn.addEventListener('click', pauseToggle);
stopBtn.addEventListener('click', stopLesson);
confirmBtn.addEventListener('click', confirmSet);
muteBtn.addEventListener('click', muteToggle);

window.addEventListener('keydown', (event) => {
  if (event.code === 'Space') {
    event.preventDefault();
    if (state.phase === 'title' || state.phase === 'report') {
      startLesson();
    } else {
      pauseToggle();
    }
    return;
  }

  const key = event.key.toLowerCase();
  if (key === 'r') {
    event.preventDefault();
    restart();
    return;
  }
  if (key === 'm') {
    event.preventDefault();
    muteToggle();
    return;
  }
  if (state.phase === 'title' && ['1', '2', '3'].includes(key)) {
    const modes = ['guided', 'finger', 'motion'];
    selectMode(modes[Number(key) - 1]);
  }
});

let last = performance.now();

function frame(now) {
  const dt = Math.min(now - last, 100);
  last = now;

  if (state.phase === 'playing' && state.session) {
    state.session.update(dt);
  }

  drawLesson(ctx, {
    phase: state.phase,
    mode: state.mode,
    session: state.session,
    report: state.report,
    lesson: LESSON_1_1,
    audioAvailable: state.audioAvailable,
    muted: state.muted,
  });

  requestAnimationFrame(frame);
}

resize();
updateButtons();
requestAnimationFrame(frame);
