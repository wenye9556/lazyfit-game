import { nextGridTime } from './audioClock.js';

const CHORDS = [
  [146.83, 174.61, 220.0], [146.83, 174.61, 220.0],
  [116.54, 146.83, 174.61], [130.81, 164.81, 196.0],
  [146.83, 174.61, 220.0], [174.61, 220.0, 261.63],
  [130.81, 164.81, 196.0], [110.0, 138.59, 164.81],
];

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
    const beat = index % 4;
    const bar = Math.floor(index / 4) % CHORDS.length;
    if (beat === 0) {
      const chord = CHORDS[bar];
      this.chord(time, chord, 2.35, this.resting ? 0.035 : 0.052, 'sine', this.musicBus);
      if (bar % 2 === 0) this.electricPiano(time + 0.08, chord[1] * 2);
    }
    const chord = CHORDS[bar];
    if (this.variant >= 2 && beat === 2) this.electricPiano(time + 0.08, chord[2] * 2);
    if (this.variant >= 3 && beat === 2) this.hat(time + 0.3, 0.012);
    if (!this.resting) this.click(time, beat === 0 ? 1040 : 780, beat === 0 ? 0.022 : 0.012);
    if (this.layers[1] && !this.resting) {
      if (beat === 0 || beat === 2) this.kick(time);
      if (beat === 0) this.bass(time, CHORDS[bar][0] / 2, 0.5);
      if (beat === 2) this.bass(time, CHORDS[bar][0] * 0.75, 0.38);
    }
    if (this.layers[2] && !this.resting) {
      if (beat === 2) this.snare(time);
      this.hat(time, beat % 2 ? 0.024 : 0.014);
    }
    if (this.layers[3] && beat === 0) {
      this.chord(time, CHORDS[bar].map((f) => f * 2), 2.35, 0.025, 'triangle', this.musicBus);
    }
  }

  electricPiano(time, frequency) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    osc.type = 'triangle';
    osc.frequency.value = frequency;
    filter.type = 'lowpass';
    filter.frequency.value = 1200;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(0.035, time + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.8);
    osc.connect(filter).connect(gain).connect(this.musicBus);
    osc.start(time);
    osc.stop(time + 0.85);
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
    osc.type = 'triangle';
    osc.frequency.value = frequency;
    filter.type = 'lowpass';
    filter.frequency.value = 500;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(level * 0.23, time + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.32);
    osc.connect(filter).connect(gain).connect(this.musicBus);
    osc.start(time);
    osc.stop(time + 0.35);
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
