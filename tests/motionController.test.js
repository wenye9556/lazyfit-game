import test from 'node:test';
import assert from 'node:assert/strict';
import { MotionController } from '../src/core/motionController.js';

function calibratedController() {
  let ready = 0;
  const controller = new MotionController({ onReady: () => { ready += 1; } });
  controller.beginCalibration('squat');
  let t = 0;
  const feed = (vertical, duration) => {
    const steps = Math.ceil(duration / 50);
    for (let i = 0; i < steps; i++) {
      t += 50;
      controller.feed(0, 9.81 + vertical, 0, t);
    }
  };
  feed(0, 2000);
  assert.equal(controller.calibration?.step, 'reps');
  for (let rep = 0; rep < 2; rep++) {
    feed(-2.2, 700);
    feed(2.2, 700);
    feed(0, 450);
  }
  return { controller, ready };
}

test('真实动作控制器：静止校准 + 两次预备后进入课程', () => {
  const { controller, ready } = calibratedController();
  assert.equal(ready, 1);
  assert.equal(controller.calibration, null);
  assert.ok(controller.calibrations.squat.baseline > 0);
  assert.ok(controller.pipeline.gravityFrozen);
  controller.track('march');
  assert.equal(controller.pipeline.modeKey, 'march');
  assert.ok(controller.pipeline.gravityFrozen, '切换动作不能丢失重力校准');
  controller.stop();
});

test('校准期间静止不会被冒认为预备动作', () => {
  let ready = 0;
  const controller = new MotionController({ onReady: () => { ready += 1; } });
  controller.beginCalibration('squat');
  for (let i = 1; i <= 60; i++) controller.feed(0, 9.81, 0, i * 50);
  assert.equal(ready, 0);
  assert.equal(controller.calibration?.step, 'reps');
  assert.equal(controller.calibration.reps.length, 0);
  controller.stop();
});
