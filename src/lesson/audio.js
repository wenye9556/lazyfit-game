// 一节课的程序化音乐：100 BPM，D 小调
// 层：0 底噪/pad + 拍子；1 鼓+贝斯；2 军鼓+踩镲；3 弦乐+合唱
// 全部用 Web Audio 合成，无外部音频文件

export class LessonAudio {
  constructor(bpm = 100) {
    this.bpm = bpm;
    this.ctx = null;
    this.master = null;
    this.noiseBuffer = null;
    this.layers = [true, false, false, false];
    this.running = false;
    this.muted = false;
    this.transforming = false;
    this.timer = null;
    this.beat = 0;
    this.nextTime = 0;
    this.available = true;
  }

  async start() {
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      await this.ctx.resume();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.7;
      this.master.connect(this.ctx.destination);
      this.noiseBuffer = this.createNoise();
      this.running = true;
      this.nextTime = this.ctx.currentTime + 0.1;
      this.beat = 0;
      this.timer = setInterval(() => this.schedule(), 40);
      this.schedule();
    } catch (error) {
      this.available = false;
      this.running = false;
      console.warn('音频不可用，使用视觉节拍', error);
    }
  }

  createNoise() {
    const length = Math.floor(this.ctx.sampleRate * 1);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  schedule() {
    if (!this.running || !this.ctx || this.transforming) return;
    while (this.nextTime < this.ctx.currentTime + 0.2) {
      this.scheduleBeat(this.beat, this.nextTime);
      this.beat = (this.beat + 1) % 16;
      this.nextTime += 60 / this.bpm;
    }
  }

  scheduleBeat(beat, time) {
    if (beat % 4 === 0) {
      this.chord(time, [146.83, 174.61, 220.0], 2.6, 0.05, 'sine');
    }
    this.click(time, beat % 4 === 0 ? 1320 : 880, 0.015);

    if (this.layers[1]) {
      this.kick(time);
      if (beat % 4 === 0) this.bass(time, 73.42, 0.6);
      if (beat % 4 === 2) this.bass(time, 87.31, 0.5);
    }

    if (this.layers[2]) {
      if (beat % 4 === 2) this.snare(time);
      if (beat % 2 === 1) this.hat(time);
    }

    if (this.layers[3] && beat % 4 === 0) {
      this.chord(time, [293.66, 349.23, 440.0], 2.6, 0.04, 'sawtooth');
      this.chord(time, [293.66, 349.23, 440.0], 2.6, 0.022, 'triangle');
    }
  }

  chord(time, frequencies, duration, level, type) {
    if (!this.ctx || !this.master) return;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(Math.max(level, 0.0002), time + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    gain.connect(this.master);

    for (const frequency of frequencies) {
      const osc = this.ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = frequency;
      osc.connect(gain);
      osc.start(time);
      osc.stop(time + duration + 0.1);
    }
  }

  click(time, frequency, level) {
    if (!this.ctx || !this.master) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(level, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.04);
    osc.connect(gain).connect(this.master);
    osc.start(time);
    osc.stop(time + 0.05);
  }

  kick(time) {
    if (!this.ctx || !this.master) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, time);
    osc.frequency.exponentialRampToValueAtTime(50, time + 0.12);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(0.26, time + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.18);
    osc.connect(gain).connect(this.master);
    osc.start(time);
    osc.stop(time + 0.2);
  }

  bass(time, frequency, level) {
    if (!this.ctx || !this.master) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = frequency;
    filter.type = 'lowpass';
    filter.frequency.value = 500;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.exponentialRampToValueAtTime(level * 0.25, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.3);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    osc.start(time);
    osc.stop(time + 0.34);
  }

  snare(time) {
    if (!this.ctx || !this.master || !this.noiseBuffer) return;
    const source = this.ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1500;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.1, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.12);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(time);
    source.stop(time + 0.14);
  }

  hat(time) {
    if (!this.ctx || !this.master || !this.noiseBuffer) return;
    const source = this.ctx.createBufferSource();
    source.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 5000;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.025, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.05);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(time);
    source.stop(time + 0.06);
  }

  addLayer(index) {
    if (index < 1 || index > 3) return;
    this.layers[index] = true;
    if (!this.ctx) return;
    this.chord(this.ctx.currentTime + 0.02, [587.33, 880.0], 0.35, 0.045, 'triangle');
  }

  pause() {
    if (this.ctx && this.ctx.state === 'running') this.ctx.suspend();
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.ctx && this.master) {
      this.master.gain.setTargetAtTime(this.muted ? 0.0001 : 0.7, this.ctx.currentTime, 0.05);
    }
    return this.muted;
  }

  transform() {
    if (!this.ctx || !this.running) return;
    this.transforming = true;
    const now = this.ctx.currentTime;
    this.chord(now + 0.05, [146.83, 185.0, 220.0], 2.6, 0.08, 'sine');
    this.chord(now + 0.05, [293.66, 369.99, 440.0], 2.6, 0.035, 'triangle');
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(0.0001, now + 2.2, 0.25);
    // 不用 wall-clock setTimeout 自动 stop：
    // 暂停期间定时器照走会提前关闭 AudioContext，恢复后无声。
    // 由调用方在转变演出结束后显式调用 stop()。
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.running = false;
    if (!this.ctx) return;
    const ctx = this.ctx;
    try {
      this.master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05);
    } catch (error) {
      // 忽略关闭阶段的增益错误
    }
    this.ctx = null;
    window.setTimeout(() => {
      if (ctx.state !== 'closed') ctx.close().catch(() => {});
    }, 200);
  }
}
