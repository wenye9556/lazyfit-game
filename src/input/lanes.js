import {
  BAND_TOP,
  BAND_BOTTOM,
  PLAYFIELD_X,
  PLAYFIELD_W,
  LANE_W,
  SWIPE_THRESHOLD,
  SWIPE_ORIGIN_MAX_Y,
} from '../config/constants.js';
import { ACTIONS_BY_LANE } from '../config/actions.js';

// 触摸 / 鼠标 → 轨道 + 手势
// 左轨只认下滑，中轨只认上滑，右轨 touchstart 即点击
export class LaneInput {
  constructor(canvas, handlers) {
    this.canvas = canvas;
    this.handlers = handlers;
    this.active = new Map();
    this.bind();
  }

  bind() {
    const options = { passive: false };
    this.canvas.addEventListener('touchstart', (e) => this.onTouchStart(e), options);
    this.canvas.addEventListener('touchmove', (e) => this.onTouchMove(e), options);
    this.canvas.addEventListener('touchend', (e) => this.onTouchEnd(e), options);
    this.canvas.addEventListener('touchcancel', (e) => this.onTouchEnd(e), options);

    // 桌面浏览器调试用
    this.canvas.addEventListener('mousedown', (e) => this.onMouseDown(e));
    window.addEventListener('mousemove', (e) => this.onMouseMove(e));
    window.addEventListener('mouseup', (e) => this.onMouseUp(e));
  }

  toLogical(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * 540,
      y: ((clientY - rect.top) / rect.height) * 960,
    };
  }

  laneFromX(x) {
    if (x < PLAYFIELD_X || x >= PLAYFIELD_X + PLAYFIELD_W) return -1;
    return Math.floor((x - PLAYFIELD_X) / LANE_W);
  }

  start(id, clientX, clientY, now) {
    const point = this.toLogical(clientX, clientY);

    // 只在操作带内起手
    if (point.y < BAND_TOP || point.y > BAND_BOTTOM) return;

    const lane = this.laneFromX(point.x);
    if (lane < 0) return;

    // 滑动起手点不能太靠下
    const gesture = ACTIONS_BY_LANE[lane].gesture;
    if ((gesture === 'up' || gesture === 'down') && point.y > SWIPE_ORIGIN_MAX_Y) return;

    const state = {
      lane,
      x0: point.x,
      y0: point.y,
      t0: now,
      judged: false,
    };
    this.active.set(id, state);

    // 点击轨在 touchstart 立即判定，保证精度
    if (gesture === 'tap') {
      state.judged = true;
      this.handlers.onTap(lane, now);
    }
  }

  move(id, clientX, clientY, now) {
    const state = this.active.get(id);
    if (!state || state.judged) return;

    const point = this.toLogical(clientX, clientY);
    const dx = point.x - state.x0;
    const dy = point.y - state.y0;
    const gesture = ACTIONS_BY_LANE[state.lane].gesture;

    if (gesture === 'down' && dy >= SWIPE_THRESHOLD && Math.abs(dy) > Math.abs(dx)) {
      state.judged = true;
      this.handlers.onSwipe(state.lane, 'down', now);
    } else if (gesture === 'up' && dy <= -SWIPE_THRESHOLD && Math.abs(dy) > Math.abs(dx)) {
      state.judged = true;
      this.handlers.onSwipe(state.lane, 'up', now);
    }
  }

  end(id) {
    this.active.delete(id);
  }

  onTouchStart(e) {
    e.preventDefault();
    for (const touch of e.changedTouches) {
      this.start(touch.identifier, touch.clientX, touch.clientY, performance.now());
    }
  }

  onTouchMove(e) {
    e.preventDefault();
    for (const touch of e.changedTouches) {
      this.move(touch.identifier, touch.clientX, touch.clientY, performance.now());
    }
  }

  onTouchEnd(e) {
    e.preventDefault();
    for (const touch of e.changedTouches) {
      this.end(touch.identifier);
    }
  }

  onMouseDown(e) {
    e.preventDefault();
    this.start('mouse', e.clientX, e.clientY, performance.now());
  }

  onMouseMove(e) {
    this.move('mouse', e.clientX, e.clientY, performance.now());
  }

  onMouseUp() {
    this.end('mouse');
  }
}
