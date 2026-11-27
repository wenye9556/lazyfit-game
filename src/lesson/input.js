export class LessonInput {
  constructor(canvas, { getSetKind, onRep }) {
    this.canvas = canvas;
    this.getSetKind = getSetKind;
    this.onRep = onRep;
    this.active = new Map();
    this.lastKeyAt = 0;
    this.bind();
  }

  bind() {
    const options = { passive: false };
    this.canvas.addEventListener('touchstart', (e) => this.onTouchStart(e), options);
    this.canvas.addEventListener('touchmove', (e) => this.onTouchMove(e), options);
    this.canvas.addEventListener('touchend', (e) => this.onTouchEnd(e), options);
    this.canvas.addEventListener('touchcancel', (e) => this.onTouchEnd(e), options);
    this.canvas.addEventListener('mousedown', (e) => this.onMouseDown(e));
    window.addEventListener('mousemove', (e) => this.onMouseMove(e));
    window.addEventListener('mouseup', () => this.end('mouse'));
    window.addEventListener('keydown', (e) => this.onKeyDown(e));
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
    const tap = kind === 'march' || kind === 'seated';
    this.active.set(id, { kind, judged: tap, x0: point.x, y0: point.y });
    if (tap) this.onRep(point.x < 270 ? 'left' : 'right');
  }

  move(id, clientX, clientY) {
    const state = this.active.get(id);
    if (!state || state.judged || state.kind !== 'squat') return;
    const point = this.toLogical(clientX, clientY);
    const dx = point.x - state.x0;
    const dy = point.y - state.y0;
    if (dy >= 42 && Math.abs(dy) > Math.abs(dx) * 1.15) {
      state.judged = true;
      this.onRep('down');
    }
  }

  end(id) { this.active.delete(id); }

  onTouchStart(event) {
    event.preventDefault();
    for (const touch of event.changedTouches) this.start(touch.identifier, touch.clientX, touch.clientY);
  }

  onTouchMove(event) {
    event.preventDefault();
    for (const touch of event.changedTouches) this.move(touch.identifier, touch.clientX, touch.clientY);
  }

  onTouchEnd(event) {
    event.preventDefault();
    for (const touch of event.changedTouches) this.end(touch.identifier);
  }

  onMouseDown(event) {
    event.preventDefault();
    this.start('mouse', event.clientX, event.clientY);
  }

  onMouseMove(event) { this.move('mouse', event.clientX, event.clientY); }

  onKeyDown(event) {
    if (event.repeat) return;
    const kind = this.getSetKind();
    if (!kind) return;
    const key = event.key.toLowerCase();
    if (kind === 'squat' && (key === 'arrowdown' || key === 's')) {
      event.preventDefault();
      this.onRep('down');
    } else if ((kind === 'march' || kind === 'seated')
      && ['arrowleft', 'arrowright', 'a', 'd'].includes(key)) {
      event.preventDefault();
      this.onRep(key === 'arrowleft' || key === 'a' ? 'left' : 'right');
    }
  }
}
