export function getMotionCapability() {
  if (typeof window === 'undefined') return { supported: false, reason: '非浏览器环境' };
  if (!window.isSecureContext && location.hostname !== 'localhost') {
    return { supported: false, reason: '真实动作需要 HTTPS，请使用部署地址打开。' };
  }
  if (typeof window.DeviceMotionEvent === 'undefined') {
    return { supported: false, reason: '这个浏览器没有 DeviceMotion。可改用自主跟练或安静跟拍。' };
  }
  return { supported: true, reason: '' };
}

export class MotionSource {
  constructor({ onSample, onRate, onStall }) {
    this.onSample = onSample;
    this.onRate = onRate;
    this.onStall = onStall;
    this.running = false;
    this.listener = (event) => this.handle(event);
    this.watchdog = null;
    this.lastSample = 0;
    this.stalled = false;
    this.count = 0;
    this.rateStart = 0;
  }

  async request() {
    const capability = getMotionCapability();
    if (!capability.supported) throw new Error(capability.reason);
    if (typeof DeviceMotionEvent.requestPermission === 'function') {
      const permission = await DeviceMotionEvent.requestPermission();
      if (permission !== 'granted') throw new Error('传感器权限未开启。可在浏览器设置中允许“运动与方向访问”，或改用其他模式。');
    }
    this.start();
  }

  start() {
    if (this.running) return;
    window.addEventListener('devicemotion', this.listener);
    this.running = true;
    this.stalled = false;
    this.lastSample = performance.now();
    this.count = 0;
    this.rateStart = this.lastSample;
    this.watchdog = window.setInterval(() => {
      if (this.running && !this.stalled && performance.now() - this.lastSample > 1800) {
        this.stalled = true;
        this.onStall?.();
      }
    }, 600);
  }

  handle(event) {
    const value = event.accelerationIncludingGravity;
    if (!value) return;
    const { x, y, z } = value;
    if (![x, y, z].every(Number.isFinite)) return;
    const now = performance.now();
    this.lastSample = now;
    this.stalled = false;
    this.count += 1;
    if (now - this.rateStart >= 1000) {
      this.onRate?.(Math.round(this.count * 1000 / (now - this.rateStart)));
      this.count = 0;
      this.rateStart = now;
    }
    this.onSample?.(x, y, z, now);
  }

  stop() {
    if (typeof window !== 'undefined') window.removeEventListener('devicemotion', this.listener);
    this.running = false;
    if (this.watchdog) clearInterval(this.watchdog);
    this.watchdog = null;
  }
}
