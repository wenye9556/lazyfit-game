// 手指模式的课程输入：
// 深蹲 = 向下滑；原地踏步 = 任意点击 / 左右键
// 键盘给评委用笔记本演示时用

export class LessonInput {
  constructor(canvas, { getSetKind, onRep }) {
    this.canvas = canvas;
    this.getSetKind = getSetKind;
    this.onRep = onRep;
    this.active = new Map();
    this.bind();
  }

  bind() {
    const options = { passive: false };
    this.canvas.addEventListener('touchstart', (event) => this.onTouchStart(event), options);
    this.canvas.addEventListener('touchmove', (event) => this.onTouchMove(event), options);
    this.canvas.addEventListener('touchend', (event) => this.onTouchEnd(event), options);
    this.canvas.addEventListener('touchcancel', (event) => this.onTouchEnd(event), options);
    this.canvas.addEventListener('mousedown', (event) => this.onMouseDown(event));
    window.addEventListener('mousemove', (event) => this.onMouseMove(event));
    window.addEventListener('mouseup', () => this.end('mouse'));
    window.addEventListener('keydown', (event) => this.onKeyDown(event));
  }

  toLogical(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * 540,
      y: ((clientY - rect.top) / rect.height) * 960,
    };
  }

  start(id, clientX, clientY) {
    const kind = this.getSetKind();
    if (!kind) return;

    const point = this.toLogical(clientX, clientY);
    this.active.set(id, {
      kind,
      judged: kind === 'march',
      x0: point.x,
      y0: point.y,
    });

    if (kind === 'march') {
      this.onRep();
    }
  }

  move(id, clientX, clientY) {
    const state = this.active.get(id);
    if (!state || state.judged || state.kind !== 'squat') return;

    const point = this.toLogical(clientX, clientY);
    const dx = point.x - state.x0;
    const dy = point.y - state.y0;

    if (dy >= 36 && Math.abs(dy) > Math.abs(dx)) {
      state.judged = true;
      this.onRep();
    }
  }

  end(id) {
    this.active.delete(id);
  }

  onTouchStart(event) {
    event.preventDefault();
    for (const touch of event.changedTouches) {
      this.start(touch.identifier, touch.clientX, touch.clientY);
    }
  }

  onTouchMove(event) {
    event.preventDefault();
    for (const touch of event.changedTouches) {
      this.move(touch.identifier, touch.clientX, touch.clientY);
    }
  }

  onTouchEnd(event) {
    event.preventDefault();
    for (const touch of event.changedTouches) {
      this.end(touch.identifier);
    }
  }

  onMouseDown(event) {
    event.preventDefault();
    this.start('mouse', event.clientX, event.clientY);
  }

  onMouseMove(event) {
    this.move('mouse', event.clientX, event.clientY);
  }

  onKeyDown(event) {
    const kind = this.getSetKind();
    if (!kind) return;
    const key = event.key.toLowerCase();

    if (kind === 'squat' && (key === 'arrowdown' || key === 's')) {
      event.preventDefault();
      this.onRep();
      return;
    }

    if (kind === 'march' && (key === 'arrowleft' || key === 'arrowright' || key === 'a' || key === 'd')) {
      event.preventDefault();
      this.onRep();
    }
  }
}
