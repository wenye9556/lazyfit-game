// 音乐离线渲染器：把第一课完整时间轴渲染为 WAV，可听、可分析。
// 合成配方与浏览器端共享 src/lesson/musicSpec.js（SSOT），
// 但为忠实复现 Web Audio 行为，本文件独立实现 RBJ biquad 与指数包络——
// 它复刻的是 audio.js 的声音，不是另一首曲子。
//
// 用法：node scripts/render-music.mjs [输出.wav]
// 产物：wav 文件 + 结构分析（层进入点、动态、解决和弦频率核对）

import { writeFileSync, mkdirSync } from 'node:fs';
import { CHORDS, MUSIC_SPEC as S, arrangeBeat } from '../src/lesson/musicSpec.js';
import { LESSONS } from '../src/lesson/lessonData.js';

const SR = 44100;
const OUT = process.argv[2] || 'renders/lesson-1-1.wav';

// ---------- DSP 基础 ----------

function makeNoise(len, seed = S.noiseSeed) {
  const out = new Float32Array(len);
  let s = seed >>> 0;
  for (let i = 0; i < len; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    out[i] = (s / 0xffffffff) * 2 - 1;
  }
  return out;
}
const NOISE = makeNoise(SR);

function osc(type, phase) {
  switch (type) {
    case 'sine': return Math.sin(phase);
    case 'triangle': return (2 / Math.PI) * Math.asin(Math.sin(phase));
    case 'square': return Math.sign(Math.sin(phase));
    case 'sawtooth': return 2 * ((phase / (2 * Math.PI)) % 1) - 1;
    default: return Math.sin(phase);
  }
}

// RBJ biquad（近似 Web Audio 默认 Q=1 的单级滤波，逐样本处理）
function makeBiquad(type, freq, q = 1) {
  const w0 = (2 * Math.PI * freq) / SR;
  const alpha = Math.sin(w0) / (2 * q);
  const cosw = Math.cos(w0);
  let b0; let b1; let b2; let a0; let a1; let a2;
  if (type === 'lowpass') {
    b0 = (1 - cosw) / 2; b1 = 1 - cosw; b2 = b0;
  } else if (type === 'highpass') {
    b0 = (1 + cosw) / 2; b1 = -(1 + cosw); b2 = b0;
  } else { // bandpass（恒定峰值增益）
    b0 = alpha; b1 = 0; b2 = -alpha;
  }
  a0 = 1 + alpha; a1 = -2 * cosw; a2 = 1 - alpha;
  return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: a1 / a0, a2: a2 / a0 };
}

function applyBiquad(state, coef, x) {
  const y = coef.b0 * x + coef.b1 * state.x1 + coef.b2 * state.x2 - coef.a1 * state.y1 - coef.a2 * state.y2;
  state.x2 = state.x1; state.x1 = x;
  state.y2 = state.y1; state.y1 = y;
  return y;
}

// 指数包络分段 [t0,v0]→[t1,v1]（Web Audio exponentialRamp 语义）
function expSegment(from, to, t0, t1, t) {
  if (t <= t0) return from;
  if (t >= t1) return to;
  return from * ((to / from) ** ((t - t0) / (t1 - t0)));
}

// ---------- 混音器 ----------

const seconds = 58;
const mix = new Float32Array(SR * seconds);
const musicMix = new Float32Array(SR * seconds); // 仅 musicBus，用于层分析

function addVoice({ start, dur, type = 'sine', freq = 440, freqEnd = null, freqEndTime = null, peak = 0.1, attack = 0.01, decay = null, filter = null, noise = false, detuneCents = 0, bus = 'music' }) {
  const target = bus === 'sfx' ? mix : musicMix;
  const startIdx = Math.max(0, Math.floor(start * SR));
  const endIdx = Math.min(target.length, Math.ceil((start + dur + 0.1) * SR));
  const decayEnd = decay ?? dur;
  const bq = filter ? makeBiquad(filter.type, filter.freq) : null;
  const st = { x1: 0, x2: 0, y1: 0, y2: 0 };
  const ratio = 2 ** (detuneCents / 1200);

  for (let i = startIdx; i < endIdx; i++) {
    const t = i / SR - start;
    if (t < 0) continue;
    // 包络：0.0001 → peak(attack) → 0.0001(decayEnd)
    let env;
    if (t < attack) env = expSegment(0.0001, peak, 0, attack, t);
    else env = expSegment(peak, 0.0001, attack, decayEnd, t);
    let sample;
    if (noise) {
      sample = NOISE[Math.floor(i % SR)];
    } else {
      const f = freqEnd ? freq * ((freqEnd / freq) ** Math.min(1, t / (freqEndTime || dur))) : freq;
      sample = osc(type, 2 * Math.PI * f * ratio * t);
    }
    if (bq) sample = applyBiquad(st, bq, sample);
    target[i] += sample * env;
  }
}

function addNoiseHit({ start, peak, decay, filter }) {
  const startIdx = Math.floor(start * SR);
  const endIdx = Math.min(musicMix.length, Math.ceil((start + decay + 0.05) * SR));
  const bq = makeBiquad(filter.type, filter.freq);
  const st = { x1: 0, x2: 0, y1: 0, y2: 0 };
  for (let i = startIdx; i < endIdx; i++) {
    const t = i / SR - start;
    const env = expSegment(peak, 0.0001, 0, decay, t);
    let sample = applyBiquad(st, bq, NOISE[Math.floor(i % SR)]);
    musicMix[i] += sample * env;
  }
}

// ---------- 音色配方（镜像 audio.js） ----------

function padChord(time, freqs, level, type = 'sine') {
  for (const f of freqs) {
    addVoice({
      start: time, dur: S.pad.duration, type, freq: f,
      peak: Math.max(level, 0.0002), attack: S.pad.attack, decay: S.pad.duration,
      detuneCents: (f % 3 - 1) * S.pad.detuneSpread,
    });
  }
}

function electricPiano(time, freq, voice = null, levelOverride = null) {
  // 镜像 audio.js electricPiano：voice=SPEC.melody 时主旋律声部
  // （更长延音/稍亮滤波/独立电平），让动机浮在伴奏电钢上。
  const base = levelOverride ?? S.ep.level;
  const decay0 = voice ? voice.decay : S.ep.decay;
  const lp = voice ? voice.lowpass : S.ep.lowpass;
  addVoice({
    start: time, dur: decay0, type: S.ep.type, freq,
    peak: base, attack: S.ep.attack, decay: decay0,
    filter: { type: 'lowpass', freq: lp },
  });
  // 三角波泛音给电钢一点"毛边"，不至于太干
  addVoice({
    start: time, dur: decay0 * 0.8, type: 'triangle', freq,
    peak: base * 0.36, attack: S.ep.attack, decay: decay0 * 0.8,
    filter: { type: 'lowpass', freq: lp },
  });
}

function clickVoice(time, freq, level) {
  addVoice({
    start: time, dur: 0.06, type: S.click.type, freq, freqEnd: freq * S.click.freqDrop,
    freqEndTime: S.click.freqDropTime, peak: level, attack: 0.001, decay: S.click.decay, bus: 'sfx',
  });
}

function kick(time) {
  addVoice({
    start: time, dur: 0.21, type: 'sine', freq: S.kick.startFreq, freqEnd: S.kick.endFreq,
    freqEndTime: S.kick.sweepTime, peak: S.kick.peak, attack: S.kick.attack, decay: S.kick.decay,
  });
}

function bass(time, freq, level) {
  addVoice({
    start: time, dur: 0.35, type: S.bass.type, freq,
    peak: level * S.bass.levelScale, attack: S.bass.attack, decay: S.bass.decay,
    filter: { type: 'lowpass', freq: S.bass.lowpass },
  });
}

function snare(time) {
  addNoiseHit({ start: time, peak: S.snare.peak, decay: S.snare.decay, filter: { type: 'bandpass', freq: S.snare.bandpass } });
}

function hat(time, level) {
  addNoiseHit({ start: time, peak: level, decay: S.hat.decay, filter: { type: 'highpass', freq: S.hat.highpass } });
}

// ---------- 课程时间轴编排（对齐 lessonData 1-1 的真实结构） ----------

const lesson = LESSONS[0];
const beatDur = 60 / S.bpm;

// 从 lessonData 推导真实相位表（与 buildPhases 同逻辑）
function buildTimeline(ls) {
  const phases = [{ type: 'intro', ms: ls.introMs ?? 3000 }];
  ls.sets.forEach((set, i) => {
    if (set.type === 'rest') phases.push({ type: 'rest', ms: set.ms, setIndex: i });
    else {
      phases.push({ type: 'prep', ms: 1000, setIndex: i });
      phases.push({ type: 'set', ms: set.target * set.repMs, setIndex: i, target: set.target, repMs: set.repMs, kind: set.kind });
      phases.push({ type: 'setEnd', ms: 1500, setIndex: i });
    }
  });
  phases.push({ type: 'transform', ms: ls.transformMs ?? 3000 });
  let cursor = 0;
  return phases.map((p) => {
    const out = { ...p, startMs: cursor };
    cursor += p.ms;
    out.endMs = cursor;
    return out;
  });
}

const timeline = buildTimeline(lesson);
const events = { layers: [], rests: [], reps: [], transformAt: 0 };
let setsCompleted = 0;
for (const phase of timeline) {
  const t0 = phase.startMs / 1000;
  if (phase.type === 'rest') events.rests.push([t0, phase.endMs / 1000]);
  if (phase.type === 'setEnd') {
    setsCompleted += 1;
    // 前两组：完成时加层；第三层（弦乐/合唱）在最后一组开始时就进入（design §9.3"Final 弦乐进入"）
    if (setsCompleted <= 2) events.layers.push({ at: t0, layer: setsCompleted });
  }
  if (phase.type === 'set') {
    const isFinalSet = setsCompleted === 2;
    if (isFinalSet) events.layers.push({ at: t0, layer: 3 });
    for (let r = 1; r <= phase.target; r++) {
      events.reps.push(t0 + (phase.repMs / 1000) * r);
    }
  }
  if (phase.type === 'transform') events.transformAt = t0;
}

const totalMusic = events.transformAt + 3.2; // 转变 + 尾音
const restingAt = (t) => events.rests.some(([a, b]) => t >= a && t < b);
const layerCountAt = (t) => events.layers.reduce((max, l) => (t >= l.at ? Math.max(max, l.layer) : max), 0);

// 逐拍调度（与浏览器共用 arrangeBeat 编曲 SSOT），只渲染到 transform 开始
const totalBeats = Math.ceil(totalMusic / beatDur);
for (let index = 0; index < totalBeats; index++) {
  const time = index * beatDur;
  if (time >= events.transformAt) break;
  const resting = restingAt(time);
  const layers = layerCountAt(time);

  for (const ev of arrangeBeat(index, { resting, layers, variant: lesson.number })) {
    const t = time + (ev.delay || 0);
    if (ev.type === 'pad') padChord(t, ev.freqs, ev.level, ev.kind === 'strings' ? 'triangle' : 'sine');
    else if (ev.type === 'ep') electricPiano(t, ev.freq, ev.melody ? S.melody : null, ev.level);
    else if (ev.type === 'click') clickVoice(t, ev.freq, ev.level);
    else if (ev.type === 'kick') kick(t);
    else if (ev.type === 'bass') bass(t, ev.freq, ev.level);
    else if (ev.type === 'snare') snare(t);
    else if (ev.type === 'hat') hat(t, ev.level);
  }
}

// 黑胶噪循环垫：lo-fi 灵魂，极低电平持续在场（开头到转变）
{
  const endT = events.transformAt;
  const bq = makeBiquad('highpass', S.vinyl.highpass);
  const st = { x1: 0, x2: 0, y1: 0, y2: 0 };
  const endIdx = Math.floor(endT * SR);
  for (let i = 0; i < endIdx && i < musicMix.length; i++) {
    musicMix[i] += applyBiquad(st, bq, NOISE[i % SR]) * S.vinyl.level;
  }
}

// 动作反馈音（量化到半拍网格，镜像 quantizeTime）
function quantize(t) {
  const grid = beatDur / 2;
  return Math.ceil((t + 0.012) / grid) * grid;
}
for (const repT of events.reps) {
  if (repT >= events.transformAt) break;
  clickVoice(quantize(repT), S.rep.measuredFreq, S.rep.level);
}

// 组完成提示和弦
for (const layer of events.layers) {
  for (const f of S.layerChord.freqs) {
    addVoice({
      start: layer.at + 0.02, dur: S.layerChord.duration, type: S.layerChord.type, freq: f,
      peak: S.layerChord.level, attack: 0.01, decay: S.layerChord.duration, bus: 'sfx',
    });
  }
}

// 转变：留一拍空白 → 解决到 D 大调（分解进入 + 暖底 + 微光，镜像 audio.js）
{
  const t = events.transformAt;
  for (const f of S.transform.pad.freqs) {
    addVoice({
      start: t + S.transform.gapSeconds, dur: S.transform.pad.duration, type: S.transform.pad.type, freq: f,
      peak: S.transform.pad.level, attack: 0.1, decay: S.transform.pad.duration, bus: 'sfx',
    });
  }
  S.transform.resolve.freqs.forEach((f, i) => {
    addVoice({
      start: t + S.transform.gapSeconds + S.transform.resolve.delay + i * (S.transform.arpeggioSpread || 0),
      dur: S.transform.resolve.duration,
      type: S.transform.resolve.type, freq: f, peak: S.transform.resolve.level, attack: 0.1,
      decay: S.transform.resolve.duration, bus: 'sfx',
    });
  });
  if (S.transform.sub) {
    addVoice({
      start: t + S.transform.gapSeconds + S.transform.sub.delay, dur: S.transform.sub.duration,
      type: 'sine', freq: S.transform.sub.freq, peak: S.transform.sub.level,
      attack: S.transform.sub.attack, decay: S.transform.sub.duration, bus: 'sfx',
    });
  }
  if (S.transform.shimmer) {
    addVoice({
      start: t + S.transform.gapSeconds + S.transform.shimmer.delay, dur: S.transform.shimmer.duration,
      type: 'sine', freq: S.transform.shimmer.freq, peak: S.transform.shimmer.level,
      attack: S.transform.shimmer.attack, decay: S.transform.shimmer.duration, bus: 'sfx',
    });
  }
}

// ---------- 总线合并 + 母线增益 + 软压缩近似 ----------

const out = new Float32Array(mix.length);
let peak = 0;
for (let i = 0; i < mix.length; i++) {
  // 休息时 musicBus 降到 0.38（镜像 setResting 的目标电平，简化：瞬时切换）
  const t = i / SR;
  const resting = restingAt(t);
  const inTransform = t >= events.transformAt;
  let musicGain = S.musicBusGain;
  if (resting) musicGain = S.restMusicGain;
  if (inTransform) musicGain = S.transformMusicGain;
  let sample = (musicMix[i] * musicGain + mix[i] * S.sfxBusGain) * S.masterGain;
  // 软压缩近似（compressor ratio 8 / threshold -12dB 的粗模型）
  const th = 0.25;
  if (Math.abs(sample) > th) sample = Math.sign(sample) * (th + (Math.abs(sample) - th) / 4);
  out[i] = sample;
  peak = Math.max(peak, Math.abs(sample));
}

// 归一化到 -1.5dBFS：耳机/外放都可直接参考的真实响度（浏览器端另有压缩器保护）
const normTarget = 0.84;
if (peak > 0.001) {
  const gain = normTarget / peak;
  for (let i = 0; i < out.length; i++) out[i] *= gain;
  peak = normTarget;
}

// ---------- 写 WAV ----------

function writeWav(path, samples, sampleRate) {
  mkdirSync(path.split('/').slice(0, -1).join('/') || '.', { recursive: true });
  const buf = Buffer.alloc(44 + samples.length * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + samples.length * 2, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sampleRate, 24); buf.writeUInt32LE(sampleRate * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) {
    const v = Math.max(-1, Math.min(1, samples[i]));
    buf.writeInt16LE(Math.round(v * 32767), 44 + i * 2);
  }
  writeFileSync(path, buf);
}
writeWav(OUT, out, SR);

// ---------- 结构分析 ----------

function rms(samples, t0, t1) {
  const a = Math.floor(t0 * SR); const b = Math.floor(t1 * SR);
  let sum = 0;
  for (let i = a; i < b && i < samples.length; i++) sum += samples[i] * samples[i];
  return Math.sqrt(sum / Math.max(1, b - a));
}

function goertzel(samples, freq, t0, dur = 0.5) {
  const a = Math.floor(t0 * SR);
  const n = Math.floor(dur * SR);
  const k = Math.round((n * freq) / SR);
  const w = (2 * Math.PI * k) / n;
  const coeff = 2 * Math.cos(w);
  let s0 = 0; let s1 = 0; let s2 = 0;
  for (let i = 0; i < n && a + i < samples.length; i++) {
    s0 = samples[a + i] + coeff * s1 - s2;
    s2 = s1; s1 = s0;
  }
  return Math.sqrt(s1 * s1 + s2 * s2 - coeff * s1 * s2) / n;
}

console.log('=== 渲染完成 ===');
console.log(`文件: ${OUT} (${(out.length / SR).toFixed(1)}s, 峰值 ${peak.toFixed(3)})`);
console.log('');
console.log('=== 结构验证 ===');

const checks = [];
// 1. 层递进：用层进入点前后紧邻窗口测量（隔离和声进行差异）
function aroundLayer(layerNum) {
  const entry = events.layers.find((l) => l.layer === layerNum);
  if (!entry) return null;
  const before = rms(musicMix, entry.at - 2.0, entry.at - 0.3);
  const after = rms(musicMix, entry.at + 0.4, entry.at + 2.2);
  return { before, after, at: entry.at };
}
const l2 = aroundLayer(2);
const l3 = aroundLayer(3);
// 层2 用军鼓瞬态检测验证（backbeat 2/4 拍）：进入后 4 秒内应至少 2 个带通瞬态峰值
function snareHits(t0, t1) {
  const bp = makeBiquad('bandpass', S.snare.bandpass);
  const st = { x1: 0, x2: 0, y1: 0, y2: 0 };
  const env = [];
  const a = Math.floor(t0 * SR); const b = Math.floor(t1 * SR);
  for (let i = a; i < b; i++) env.push(Math.abs(applyBiquad(st, bp, musicMix[i] || 0)));
  let hits = 0; let cooldown = 0;
  for (const v of env) {
    if (v > 0.02 && cooldown <= 0) { hits += 1; cooldown = Math.floor(0.25 * SR); }
    cooldown -= 1;
  }
  return hits;
}
const snareBefore = snareHits((l2?.at ?? 0) - 4, (l2?.at ?? 0) - 0.2);
const snareAfter = snareHits((l2?.at ?? 0) + 0.2, (l2?.at ?? 0) + 4);
// 更硬的判据：军鼓应打在 backbeat（beat%2==1，即每小节第 2/4 拍 → 距小节起点 0.6s/1.8s）
// 验证进入后相邻军鼓间隔 ≈ 1.2s 的倍数（0.6s 步进网格对齐）
function snareTimes(t0, t1) {
  const bp = makeBiquad('bandpass', S.snare.bandpass);
  const st = { x1: 0, x2: 0, y1: 0, y2: 0 };
  const out2 = [];
  const a = Math.floor(t0 * SR); const b = Math.floor(t1 * SR);
  let cooldown = 0;
  for (let i = a; i < b; i++) {
    const v = Math.abs(applyBiquad(st, bp, musicMix[i] || 0));
    if (v > 0.02 && cooldown <= 0) { out2.push((i - a) / SR + t0); cooldown = Math.floor(0.3 * SR); }
    cooldown -= 1;
  }
  return out2;
}
// 网格点能量对比：层2进入后 beat-2（军鼓拍点）的 1.5kHz 带通能量
// 应显著高于进入前同一拍位——不依赖瞬态检测器精度
function bandEnvAt(t, freq, winMs = 30) {
  const bp = makeBiquad('bandpass', freq);
  const st = { x1: 0, x2: 0, y1: 0, y2: 0 };
  const a = Math.floor(t * SR);
  const n = Math.floor((winMs / 1000) * SR);
  let sum = 0;
  for (let i = 0; i < n && a + i < musicMix.length; i++) {
    const v = applyBiquad(st, bp, musicMix[a + i] || 0);
    sum += v * v;
  }
  return Math.sqrt(sum / n);
}
function beat2Times(t0, t1) {
  const times = [];
  for (let index = Math.ceil(t0 / beatDur); index * beatDur < t1; index++) {
    if (index % 4 === 2) times.push(index * beatDur);
  }
  return times;
}
// 军鼓存在性：频段瀑布图判据。层2进入后 beat-2 时刻的 1-2kHz 峰值，
// 相对同小节 beat-1/3 必须有突出瞬态（用 musicMix 原始数据，不吃归一化/压缩影响）
function bandPeakRaw(t, fLo, fHi, winMs = 45) {
  // 简易双带通近似：测 win 内 bandpass(fMid) 峰值，Q 高些抑制宽频串扰
  const bp = makeBiquad('bandpass', (fLo + fHi) / 2, 2.5);
  const st = { x1: 0, x2: 0, y1: 0, y2: 0 };
  const a = Math.floor(t * SR);
  const n = Math.floor((winMs / 1000) * SR);
  let max = 0;
  for (let i = 0; i < n && a + i < musicMix.length; i++) {
    max = Math.max(max, Math.abs(applyBiquad(st, bp, musicMix[a + i] || 0)));
  }
  return max;
}
// 选层2进入后第一个非休息的小节起点（休息段设计上静默鼓组，不能用作验证样本）
let barStart = Math.ceil(((l2?.at ?? 0) + 1) / (beatDur * 4)) * beatDur * 4;
while (restingAt(barStart + 0.1) && barStart < events.transformAt) barStart += beatDur * 4;
const snareT = barStart + beatDur * 2;
const snarePeak = bandPeakRaw(snareT + 0.02, 1200, 1800);
const controlPeak = Math.max(
  bandPeakRaw(barStart + beatDur + 0.02, 1200, 1800),
  bandPeakRaw(barStart + beatDur * 3 + 0.02, 1200, 1800),
);
console.log(`  [debug] barStart=${barStart.toFixed(1)} snareT=${snareT.toFixed(1)} snare=${snarePeak.toFixed(4)} control=${controlPeak.toFixed(4)}`);
checks.push(['层2军鼓可听（beat-2 峰值 > 相邻拍 2×）', l2 && snarePeak > controlPeak * 2 && snarePeak > 0.004, `snare=${snarePeak.toFixed(4)} control=${controlPeak.toFixed(4)}`]);
checks.push(['层3（弦乐/合唱）进入后能量提升', l3 && l3.after > l3.before, `before=${l3?.before.toFixed(4)} after=${l3?.after.toFixed(4)} @${l3?.at.toFixed(1)}s`]);

// 2. 休息段动态下降（musicBus 增益 + 鼓组静默）
const rmsRest = rms(musicMix, 19, 23);
const rmsSet = rms(musicMix, 26, 30);
checks.push(['休息段比训练段安静', rmsRest < rmsSet, `rest=${rmsRest.toFixed(4)} vs set=${rmsSet.toFixed(4)}`]);

// 3. 转变解决和弦：D 大调三音在场（D4 293.66 / F#4 369.99 / A4 440）
const t = events.transformAt + S.transform.gapSeconds + 0.3;
const dAmp = goertzel(out, 293.66, t);
const fsAmp = goertzel(out, 369.99, t);
const aAmp = goertzel(out, 440, t);
checks.push(['转变解决到 D 大调（D/F#/A 三音在场）', dAmp > 0.005 && fsAmp > 0.003 && aAmp > 0.003, `D=${dAmp.toFixed(4)} F#=${fsAmp.toFixed(4)} A=${aAmp.toFixed(4)}`]);

// 4. 空白拍：transform 开始后的前 0.5s 应接近静默
const rmsGap = rms(mix, events.transformAt + 0.05, events.transformAt + 0.5);
const rmsBefore = rms(musicMix, events.transformAt - 3, events.transformAt - 0.5);
checks.push(['转变留一拍空白（前 0.5s 显著静默）', rmsGap < rmsBefore * 0.5, `gap=${rmsGap.toFixed(4)} before=${rmsBefore.toFixed(4)}`]);

// 5. 峰值不过载
checks.push(['峰值安全（< 0.95）', peak < 0.95, `peak=${peak.toFixed(3)}`]);

// 6. 底鼓存在（层1后低频能量）
const kickLow = goertzel(out, 60, 17.0, 0.3);
const kickLowBefore = goertzel(out, 60, 6.0, 0.3);
checks.push(['第一组完成后低频鼓进入', kickLow > kickLowBefore * 1.5, `after=${kickLow.toFixed(4)} before=${kickLowBefore.toFixed(4)}`]);

// 7. 主旋律动机在场（v3）：D5 587.33Hz 必须在 hook 小节（bar4，层1后）的
//    频谱里可测。layer1 在第一组完成后进入（16.2s 后），之后第一个 bar4
//    边界从节拍网格推：bar 起点 = index*0.6 且 index%32==16（bar4 = 第 16 拍起）
let hookBarStart = 0;
for (let i = 0; i * beatDur < events.transformAt; i++) {
  if (i % 32 === 16 && i * beatDur > 17) { hookBarStart = i * beatDur; break; }
}
if (!hookBarStart) hookBarStart = 9.6 + Math.ceil((17 - 9.6) / 19.2) * 19.2;
const d5Amp = goertzel(out, 587.33, hookBarStart + 0.08, 0.4);
const c5Amp = goertzel(out, 523.25, hookBarStart + 1.85, 0.4); // 动机第 4 音 C5（beat3）
checks.push(['主旋律动机在场（bar4 hook 的 D5/C5 可测）', d5Amp > 0.004 && c5Amp > 0.003, `D5=${d5Amp.toFixed(4)} C5=${c5Amp.toFixed(4)} @${hookBarStart.toFixed(1)}s`]);

let allPass = true;
for (const [name, pass, detail] of checks) {
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}  [${detail}]`);
  if (!pass) allPass = false;
}
console.log('');
console.log(allPass ? '>>> 全部结构检查通过' : '>>> 存在问题，需要修音乐配方');
process.exitCode = allPass ? 0 : 1;
