import { createMotionPipeline, PIPELINE_MODES } from './motionPipeline.js';
import { MotionSource } from '../platform/motionSource.js';

function median(values) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

export class MotionController {
  constructor(handlers = {}) {
    this.handlers = handlers;
    this.pipeline = createMotionPipeline();
    this.source = new MotionSource({
      onSample: (x, y, z, t) => this.feed(x, y, z, t),
      onRate: (rate) => this.handlers.onRate?.(rate),
      onStall: () => this.handlers.onError?.('暂时没有收到传感器数据。请检查权限，或改用其他模式。'),
    });
    this.calibration = null;
    this.calibrationTimer = null;
    this.tracking = false;
    this.calibrations = {};
  }

  async enable() { await this.source.request(); }

  beginCalibration(kind = 'squat') {
    this.pipeline.reset();
    this.pipeline.setMode(kind);
    this.calibration = { kind, step: 'still', startedAt: 0, still: [], reps: [] };
    this.handlers.onCalibration?.('still', 0);
    clearTimeout(this.calibrationTimer);
    this.calibrationTimer = setTimeout(() => {
      if (this.calibration) this.handlers.onError?.('校准还没有完成。可以减少动作幅度，或改用自主跟练。');
    }, 15000);
  }

  feed(ax, ay, az, t) {
    const events = this.pipeline.feed(ax, ay, az, t);
    const calibration = this.calibration;
    if (!calibration) {
      if (this.tracking) {
        for (const event of events) if (event.type === 'rep') this.handlers.onRep?.(event);
      }
      return;
    }

    if (!calibration.startedAt) calibration.startedAt = t;
    if (calibration.step === 'still') {
      calibration.still.push(this.pipeline.signal);
      const elapsed = t - calibration.startedAt;
      this.handlers.onCalibration?.('still', Math.min(1, elapsed / 1200));
      if (elapsed < 1200) return;
      if (calibration.still.length < 8) {
        this.handlers.onError?.('静止样本太少，请换用支持传感器的手机浏览器。');
        return;
      }
      const center = median(calibration.still);
      this.pipeline.noiseMad = median(calibration.still.map((value) => Math.abs(value - center)));
      this.pipeline.threshold = Math.max(0.5, this.pipeline.noiseMad * 6);
      this.pipeline.freezeGravity();
      this.pipeline.resetRepState();
      calibration.step = 'reps';
      calibration.startedAt = t;
      this.handlers.onCalibration?.('reps', 0);
      return;
    }

    for (const event of events) {
      if (event.type !== 'rep') continue;
      calibration.reps.push(event.amplitude);
      this.handlers.onCalibration?.('reps', calibration.reps.length / 2);
      if (calibration.reps.length >= 2) {
        const baseline = median(calibration.reps);
        this.pipeline.baseline = baseline;
        this.pipeline.threshold = Math.max(0.4, this.pipeline.noiseMad * 6, baseline * 0.35);
        this.calibrations[calibration.kind] = {
          baseline, threshold: this.pipeline.threshold, calibratedAt: Date.now(),
        };
        this.calibration = null;
        clearTimeout(this.calibrationTimer);
        this.pipeline.resetRepState();
        this.handlers.onCalibration?.('done', 1);
        this.handlers.onReady?.();
        return;
      }
    }
  }

  track(kind) {
    if (!PIPELINE_MODES[kind]) return;
    const noise = this.pipeline.noiseMad;
    this.pipeline.setMode(kind);
    this.pipeline.noiseMad = noise;
    const saved = this.calibrations[kind];
    this.pipeline.baseline = saved?.baseline || 0;
    this.pipeline.threshold = Math.max(saved?.threshold || PIPELINE_MODES[kind].defaultThreshold, noise * 6);
    this.pipeline.resetRepState();
    this.tracking = true;
  }

  pause() {
    this.tracking = false;
    this.pipeline.resetRepState();
    this.source.stop();
  }

  resume() {
    this.tracking = true;
    this.source.start();
  }
  stop() {
    this.tracking = false;
    this.calibration = null;
    clearTimeout(this.calibrationTimer);
    this.source.stop();
  }
}
