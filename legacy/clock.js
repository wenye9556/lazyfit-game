// 时钟：用 performance.now() 作为主时间轴
// 生成式音乐没有速度漂移，单调时钟 + 校准偏移足够；
// 后续接入抖音时再通过 adapter 替换实现。

export class Clock {
  constructor() {
    this.startPerf = 0;
    this.offsetMs = 0;
    this.running = false;
  }

  // 预留 100ms 起播，和音频预排程对齐
  start() {
    this.startPerf = performance.now() + 100;
    this.running = true;
    return this.startPerf;
  }

  msAt(perfNow) {
    if (!this.running) return 0;
    return perfNow - this.startPerf - this.offsetMs;
  }

  nowMs() {
    return this.msAt(performance.now());
  }
}
