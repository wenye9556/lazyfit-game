import { nextGridTime } from './audioClock.js';
import { CHORDS, MUSIC_SPEC as SPEC, arrangeBeat } from './musicSpec.js';

export class LessonAudio {
  constructor(bpm = 100, { voice = true, muted = false, variant = 1 } = {}) {
    this.bpm = bpm;
    this.variant = variant;
    this.ctx = null;
    this.master = null;
    this.musicBus = null;
    this.sfxBus = null;
    this.noiseBuffer = null;
    this.layers = [true, false, false, false];
    this.running = false;
    this.muted = muted;
    this.voiceEnabled = voice;
    this.transforming = false;
    this.resting = false;
    this.timer = null;
    this.beatIndex = 0;
    this.nextTime = 0;
    this.startTime = 0;
    this.available = true;
  }

  async start() {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) throw new Error('Web Audio unavailable');
      this.ctx = new AudioContextClass();
      await Promise.race([
        this.ctx.resume(),
        new Promise((resolve) => setTimeout(resolve, 400)),
      ]);
      if (this.ctx.state !== 'running') throw new Error('AudioContext 未获得播放权限');
      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -12;
      compressor.knee.value = 12;
      compressor.ratio.value = 8;
      compressor.attack.value = 0.003;
      compressor.release.value = 0.2;
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0.0001 : 0.72;
      this.musicBus = this.ctx.createGain();
      this.sfxBus = this.ctx.createGain();
      this.musicBus.gain.value = 0.8;
      this.sfxBus.gain.value = 0.85;
      this.musicBus.connect(this.master);
      this.sfxBus.connect(this.master);
      this.master.connect(compressor).connect(this.ctx.destination);
      this.noiseBuffer = this.createNoise();
      this.running = true;
      this.nextTime = this.ctx.currentTime + 0.12;
      this.startTime = this.nextTime;
      this.beatIndex = 0;
      this.startVinyl();
      this.timer = setInterval(() => this.schedule(), 25);
      this.schedule();
    } catch (error) {
      this.available = false;
      this.running = false;
      console.warn('音频不可用，已切换视觉节拍。', error);
    }
  }

  createNoise() {
    const length = this.ctx.sampleRate;
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let seed = 20261127;
    for (let i = 0; i < length; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      data[i] = (seed / 0xffffffff) * 2 - 1;
    }
    return buffer;
  }

  schedule() {
    if (!this.running || !this.ctx || this.transforming || this.ctx.state !== 'running') return;
    while (this.nextTime < this.ctx.currentTime + 0.12) {
      this.scheduleBeat(this.beatIndex, this.nextTime);
      this.beatIndex += 1;
      this.nextTime += 60 / this.bpm;
    }
  }

  scheduleBeat(index, time) {
    // 编曲与离线渲染器共用 arrangeBeat（musicSpec.js），禁止两份逻辑分叉
    const layers = this.layers[3] ? 3 : this.layers[2] ? 2 : this.layers[1] ? 1 : 0;
    for (const ev of arrangeBeat(index, { resting: this.resting, layers, variant: this.variant })) {
      const t = time + (ev.delay || 0);
      if (ev.type === 'pad') this.chord(t, ev.freqs, SPEC.pad.duration, ev.level, ev.kind === 'strings' ? 'triangle' : 'sine', this.musicBus);
      else if (ev.type === 'ep') this.electricPiano(t, ev.freq);
      else if (ev.type === 'click') this.click(t, ev.freq, ev.level);
      else if (ev.type === 'kick') this.kick(t);
      else if (ev.type === 'bass') this.bass(t, ev.freq, ev.level);
      else if (ev.type === 'snare') this.snare(t);
      else if (ev.type === 'hat') this.hat(t, ev.level);
    }
  }

  electricPiano(time, frequency) {
    if (!this.ctx) return;
    // 正弦主体 + 三角波泛音的 lo-fi 电钢（musicSpec SSOT）
    for (const [type, level, decayScale] of [['sine', SPEC.ep.level, 1], ['triangle', SPEC.ep.overtoneLevel, 0.8]]) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      osc.type = type;
      osc.frequency.value = frequency;
      filter.type = 'lowpass';
      filter.frequency.value = SPEC.ep.lowpass;
      const decay = SPEC.ep.decay * decayScale;
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(level, time + SPEC.ep.attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + decay);
      osc.connect(filter).connect(gain).connect(this.musicBus);
      osc.start(time);
      osc.stop(time + decay + 0.05);
    }
  }

  // 黑胶噪循环垫：lo-fi 灵魂，极低电平持续在场
  startVinyl() {
    if (!this.ctx || !this.noiseBuffer || this.vinylSource) return;
    const source = this.ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    source.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = SPEC.vinyl.highpass;
    const gain = this.ctx.createGain();
    gain.gain.value = SPEC.vinyl.level;
    source.connect(filter).connect(gain).connect(this.musicBus);
    source.start();
    this.vinylSource = source;
  }

  chord(time, frequencies, duration, level, type, bus = this.musicBus) {
    if (!this.ctx || !bus) return;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(Math.max(level, 0.0002), time + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    gain.connect(bus);
    for (const frequency of frequencies) {
      const osc = this.ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = frequency;
      osc.detune.value = (frequency % 3 - 1) * 3;
      osc.connect(gain);
      osc.start(time);
      osc.stop(time + duration + 0.05);
    }
  }

  click(time, frequency = 880, level = 0.03) {
    if (!this.ctx || !this.sfxBus) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(frequency, time);
    osc.frequency.exponentialRampToValueAtTime(frequency * 0.72, time + 0.045);
    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.055);
    osc.connect(gain).connect(this.sfxBus);
    osc.start(time);
    osc.stop(time + 0.06);
  }

  // 量化到最近的半拍网格（design §9.3：每个有效动作一个短音，量化到拍）
  quantizeTime(subdivision = 2) {
    if (!this.ctx) return 0;
    const now = this.ctx.currentTime;
    return nextGridTime(now, this.startTime, this.bpm, subdivision);
  }

  rep(source = 'measured') {
    if (!this.ctx) return;
    this.click(this.quantizeTime(2), source === 'guided' ? 660 : 880, 0.032);
  }

  cue(up = false) {
    if (!this.ctx) return;
    this.click(this.quantizeTime(2), up ? 980 : 620, 0.025);
  }

  kick(time) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, time);
    osc.frequency.exponentialRampToValueAtTime(52, time + 0.13);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(0.23, time + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.2);
    osc.connect(gain).connect(this.musicBus);
    osc.start(time);
    osc.stop(time + 0.21);
  }

  bass(time, frequency, level) {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = SPEC.bass.type;
    osc.frequency.value = frequency;
    filter.type = 'lowpass';
    filter.frequency.value = SPEC.bass.lowpass;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(level * SPEC.bass.levelScale, time + SPEC.bass.attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + SPEC.bass.decay);
    osc.connect(filter).connect(gain).connect(this.musicBus);
    osc.start(time);
    osc.stop(time + SPEC.bass.decay + 0.03);
  }

  snare(time) {
    if (!this.noiseBuffer) return;
    const source = this.ctx.createBufferSource();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    source.buffer = this.noiseBuffer;
    filter.type = 'bandpass';
    filter.frequency.value = 1500;
    gain.gain.setValueAtTime(0.07, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.12);
    source.connect(filter).connect(gain).connect(this.musicBus);
    source.start(time);
    source.stop(time + 0.13);
  }

  hat(time, level) {
    if (!this.noiseBuffer) return;
    const source = this.ctx.createBufferSource();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    source.buffer = this.noiseBuffer;
    filter.type = 'highpass';
    filter.frequency.value = 5000;
    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);
    source.connect(filter).connect(gain).connect(this.musicBus);
    source.start(time);
    source.stop(time + 0.05);
  }

  addLayer(index) {
    if (index < 1 || index > 3) return;
    this.layers[index] = true;
    if (this.ctx) this.chord(this.ctx.currentTime + 0.02, [587.33, 880], 0.35, 0.04, 'triangle', this.sfxBus);
  }

  setResting(resting) {
    this.resting = resting;
    if (this.ctx && this.musicBus) {
      this.musicBus.gain.setTargetAtTime(resting ? 0.38 : 0.8, this.ctx.currentTime, 0.12);
    }
  }

  say(text) {
    if (!this.voiceEnabled || this.muted || !text || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'zh-CN';
    utterance.rate = 1.04;
    utterance.pitch = 1;
    utterance.volume = 0.82;
    const voice = speechSynthesis.getVoices().find((item) => item.lang?.toLowerCase().startsWith('zh'));
    if (voice) utterance.voice = voice;
    if (this.ctx && this.musicBus) {
      this.musicBus.gain.setTargetAtTime(0.35, this.ctx.currentTime, 0.03);
      utterance.onend = utterance.onerror = () => {
        if (this.ctx && this.musicBus) this.musicBus.gain.setTargetAtTime(this.resting ? 0.38 : 0.8, this.ctx.currentTime, 0.2);
      };
    }
    speechSynthesis.speak(utterance);
  }

  pause() {
    if ('speechSynthesis' in window) speechSynthesis.pause();
    if (this.ctx?.state === 'running') this.ctx.suspend().catch(() => {});
  }

  resume() {
    const ctx = this.ctx;
    if (ctx?.state === 'suspended') {
      ctx.resume().then(() => { if (this.ctx === ctx) this.nextTime = ctx.currentTime + 0.08; }).catch(() => {});
    }
    if ('speechSynthesis' in window) speechSynthesis.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted && 'speechSynthesis' in window) speechSynthesis.cancel();
    if (this.ctx && this.master) this.master.gain.setTargetAtTime(this.muted ? 0.0001 : 0.72, this.ctx.currentTime, 0.04);
    return this.muted;
  }

  transform() {
    if (!this.ctx || !this.running || this.transforming) return;
    this.transforming = true;
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    const now = this.ctx.currentTime;
    this.chord(now + 0.6, [146.83, 185, 220], 2.3, 0.075, 'sine', this.sfxBus);
    this.chord(now + 0.65, [293.66, 369.99, 440], 2.2, 0.035, 'triangle', this.sfxBus);
    this.musicBus.gain.setTargetAtTime(0.18, now, 0.2);
    // 黑胶噪随音乐层一起退出
    try { this.vinylSource?.stop(now + 0.4); } catch { /* already stopped */ }
    this.vinylSource = null;
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.running = false;
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    if (!this.ctx) return;
    const ctx = this.ctx;
    try { this.master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.04); } catch { /* closing */ }
    this.ctx = null;
    setTimeout(() => { if (ctx.state !== 'closed') ctx.close().catch(() => {}); }, 180);
  }
}
