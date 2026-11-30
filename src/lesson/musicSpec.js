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
  // 主旋律声部（design §7 的原创动机 D-F-E-C 真正落地，v3 升级）：
  // 休息段静音——安静是课程设计的一部分，旋律必须让位。
  if (!resting) {
    for (const note of melodyFor(beat, bar, layers, variant)) {
      events.push({ type: 'ep', freq: note.freq, delay: note.delay, melody: true, level: note.level });
    }
  }
  return events;
}

// 半音偏移表（相对 D 小调音阶）：motif 以 MIDI 音名书写，频率在模块加载时算好
const SEMI = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
function noteHz(name) {
  // 例：'D5' → D 在第 5 八度；A4=440 为基准
  const m = /^([A-G]#?)(\d)$/.exec(name);
  const semis = SEMI[m[1]] + (Number(m[2]) + 1) * 12; // MIDI 编号
  return 440 * 2 ** ((semis - 69) / 12);
}

// 旋律层（freq 按层启动顺序渐进进入，符合"教练带 → 音乐带 → 阿辰带"的叙事）：
//   layer 0：偶数小节后段的"回答句"两音呼应（呼应 design §2 的电钢回答句）
//   layer 1：bar4（第二段 Dm）挂完整动机 D5-F5-E5-C5——这是作品的 hook
//   layer 2：bar7（A 大调）结尾级进 A4→C#5→D5，把动机收回家
// 课程变体：1-2 起 bar4 动机提前半拍俏皮错位；1-3 动机音符加倍渐强（毕业课的"大合唱"感）
function melodyFor(beat, bar, layers, variant) {
  const out = [];
  const lvl = MUSIC_SPEC.melody.level;
  const hookUp = variant >= 3 ? 2 : 1; // 1-3 毕业课：hook 高八度
  // hook：完整动机（bar4），层 1 起
  if (bar === 4 && layers >= 1) {
    const shift = variant >= 2 && variant < 3 ? 0.3 : 0; // 1-2 错位半拍（0.3s = 100BPM 半拍）
    const hook = [
      { beat: 0, name: 'D5', delay: 0.10 },
      { beat: 1, name: 'F5', delay: 0.06 },
      { beat: 2, name: 'E5', delay: 0.06 },
      { beat: 3, name: 'C5', delay: 0.04 },
    ];
    for (const n of hook) {
      if (n.beat === beat) out.push({ freq: noteHz(n.name) * hookUp, delay: n.delay + shift, level: lvl });
    }
    // 1-3 渐强：动机前置半拍回声（卡农感，"它也跟着唱"）
    if (variant >= 3 && beat === 1) out.push({ freq: noteHz('D5'), delay: 0.36, level: lvl * 0.55 });
  }
  // 回答句：偶数小节后段两音（bar0/2/6），从 layer 0 就在——它是"音乐陪你"的第一声音
  if ((bar === 0 || bar === 2 || bar === 6) && beat >= 2) {
    const answer = bar === 2
      ? [{ beat: 2, name: 'D5' }, { beat: 3, name: 'F5' }]        // B♭ 上：D-F 呼应
      : bar === 6
        ? [{ beat: 2, name: 'E5' }, { beat: 3, name: 'D5' }]      // C 上：E-D 回落
        : [{ beat: 2, name: 'A4' }, { beat: 3, name: 'C5' }];     // Dm 上：A-C 上扬
    for (const n of answer) {
      if (n.beat === beat) out.push({ freq: noteHz(n.name), delay: 0.12, level: lvl * 0.72 });
    }
  }
  // 结尾级进（bar7，A 大调→回家）：层 2 起
  if (bar === 7 && layers >= 2) {
    const cadence = [
      { beat: 0, name: 'A4', delay: 0.10 },
      { beat: 1, name: 'C#5', delay: 0.06 },
      { beat: 2, name: 'D5', delay: 0.06 },
    ];
    for (const n of cadence) {
      if (n.beat === beat) out.push({ freq: noteHz(n.name) * hookUp, delay: n.delay, level: lvl });
    }
  }
  return out;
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
  melody: {
    // 主旋律声部电平（相对 ep.level）：旋律要"浮"在和弦上，但 lo-fi 不许刺耳
    level: 0.036,
    decay: 1.15,    // 旋律音符比伴奏电钢延音更长，钩住动机线条
    lowpass: 2200,  // 旋律滤波稍开，比伴奏亮一点点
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
    gapSeconds: 0.6, // 留一拍空白后解决（神圣不可侵犯：任何增强只能加在解决之后）
    pad: { freqs: [146.83, 185, 220], duration: 2.3, level: 0.075, type: 'sine' },
    resolve: { freqs: [293.66, 369.99, 440], duration: 2.2, level: 0.035, type: 'triangle', delay: 0.05 },
    // v3 增强（全部在空白拍之后，不碰 gap）：
    arpeggioSpread: 0.06, // 解决和弦分解进入：头带是一格一格戴好的，和弦也是
    sub: { freq: 73.42, duration: 2.4, level: 0.05, attack: 0.35, delay: 0.1 },   // D2 暖底：落地的重量感
    shimmer: { freq: 1174.66, duration: 1.7, level: 0.018, attack: 0.5, delay: 1.05 }, // D6 微光：它睁开眼的那一下
  },
};
