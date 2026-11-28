// 音乐规格 SSOT：浏览器实时合成（audio.js）与离线渲染（scripts/render-music.mjs）
// 共用同一份参数。修改音乐配方只能改这里，禁止两处分叉。

export const CHORDS = [
  [146.83, 174.61, 220.0], [146.83, 174.61, 220.0],
  [116.54, 146.83, 174.61], [130.81, 164.81, 196.0],
  [146.83, 174.61, 220.0], [174.61, 220.0, 261.63],
  [130.81, 164.81, 196.0], [110.0, 138.59, 164.81],
];

// 每拍编曲 SSOT：浏览器实时调度与离线渲染共用同一个函数，禁止两份编曲逻辑分叉。
// 返回该拍需要触发的事件列表；音色如何合成由两端各自的引擎决定。
export function arrangeBeat(index, { resting = false, layers = 0, variant = 1 } = {}) {
  const beat = index % 4;
  const bar = Math.floor(index / 4) % CHORDS.length;
  const chord = CHORDS[bar];
  const events = [];

  if (beat === 0) {
    events.push({ type: 'pad', freqs: chord, level: resting ? MUSIC_SPEC.pad.restLevel : MUSIC_SPEC.pad.level });
    if (bar % 2 === 0) events.push({ type: 'ep', freq: chord[1] * 2, delay: 0.08 });
    if (layers >= 3) events.push({ type: 'pad', freqs: chord.map((f) => f * 2), level: MUSIC_SPEC.pad.layer3Level, kind: 'strings' });
  }
  if (variant >= 2 && beat === 2) events.push({ type: 'ep', freq: chord[2] * 2, delay: 0.08 });
  if (!resting) {
    events.push({ type: 'click', freq: beat === 0 ? MUSIC_SPEC.click.beat0Freq : MUSIC_SPEC.click.otherFreq, level: beat === 0 ? MUSIC_SPEC.click.beat0Level : MUSIC_SPEC.click.otherLevel });
    if (layers >= 1) {
      if (beat === 0 || beat === 2) events.push({ type: 'kick' });
      if (beat === 0) events.push({ type: 'bass', freq: chord[0] / 2, level: 0.5 });
      if (beat === 2) events.push({ type: 'bass', freq: chord[0] * 0.75, level: 0.38 });
    }
    if (layers >= 2) {
      // lo-fi 惯用型：慵懒单点 backbeat，每小节只打第 3 拍（不是 2/4 拍连击）
      if (beat === 2) events.push({ type: 'snare' });
      events.push({ type: 'hat', level: beat % 2 ? MUSIC_SPEC.hat.offLevel : MUSIC_SPEC.hat.onLevel });
    }
  }
  return events;
}

export const MUSIC_SPEC = {
  bpm: 100,
  noiseSeed: 20261127,
  masterGain: 0.72,
  musicBusGain: 0.8,
  sfxBusGain: 0.85,
  restMusicGain: 0.38,
  transformMusicGain: 0.18,

  pad: {
    level: 0.052,
    restLevel: 0.035,
    duration: 2.35,
    attack: 0.1,
    type: 'sine',
    layer3Level: 0.025,
    layer3Type: 'triangle',
    detuneSpread: 3,
  },
  ep: {
    // lo-fi 电钢：正弦主体 + 三角波泛音的柔润质感（修正：纯三角波太单薄）
    level: 0.045,
    overtoneLevel: 0.016,
    attack: 0.012,
    decay: 0.9,
    lowpass: 1600,
    type: 'sine',
  },
  vinyl: {
    // lo-fi 的灵魂：黑胶噪（高通白噪声循环垫，极低电平持续在场）
    level: 0.008,
    highpass: 1000,
  },
  click: {
    attackLevel: 1, // level 参数直接为峰值
    decay: 0.055,
    freqDrop: 0.72,
    freqDropTime: 0.045,
    type: 'triangle',
    beat0Freq: 1040,
    otherFreq: 780,
    beat0Level: 0.022,
    otherLevel: 0.012,
  },
  kick: {
    startFreq: 150,
    endFreq: 52,
    sweepTime: 0.13,
    peak: 0.23,
    attack: 0.005,
    decay: 0.2,
  },
  bass: {
    lowpass: 500,
    attack: 0.015,
    decay: 0.5,      // 修正：0.32s 太短，贝斯在节拍间断气，律动撑不起来
    levelScale: 0.3,
    type: 'triangle',
  },
  snare: {
    bandpass: 1500,
    peak: 0.16,      // 升压：单级带通对白噪声衰减大，0.07 在完整混音里听不见
    decay: 0.14,
  },
  hat: {
    highpass: 5000,
    decay: 0.045,
    offLevel: 0.024,
    onLevel: 0.014,
  },
  rep: {
    measuredFreq: 880,
    guidedFreq: 660,
    level: 0.032,
  },
  cue: {
    upFreq: 980,
    downFreq: 620,
    level: 0.025,
  },
  layerChord: {
    freqs: [587.33, 880],
    duration: 0.35,
    level: 0.04,
    type: 'triangle',
  },
  transform: {
    gapSeconds: 0.6, // 留一拍空白后解决
    pad: { freqs: [146.83, 185, 220], duration: 2.3, level: 0.075, type: 'sine' },
    resolve: { freqs: [293.66, 369.99, 440], duration: 2.2, level: 0.035, type: 'triangle', delay: 0.05 },
  },
};
