// 粒子系统：固定容量池，零逐帧分配。
// 用途：动作确认的小星光、组完成的庆祝、转变的花瓣/微光、环境尘埃。
// 设计约束（design §6）：无高频闪白；reducedMotion 时只保留极低密度静态尘埃。
const GRAVITY = 260; // px/s² 向下

export class Particles {
  constructor(capacity = 220) {
    this.capacity = capacity;
    // 结构数组（SoA），避免对象分配
    this.x = new Float32Array(capacity);
    this.y = new Float32Array(capacity);
    this.vx = new Float32Array(capacity);
    this.vy = new Float32Array(capacity);
    this.life = new Float32Array(capacity);   // 剩余生命（s）
    this.maxLife = new Float32Array(capacity);
    this.size = new Float32Array(capacity);
    this.gravity = new Float32Array(capacity);
    this.color = new Array(capacity);
    this.shape = new Array(capacity); // 'rect' | 'circle' | 'spark'
    this.count = 0;
    this.cursor = 0; // 环形覆写游标
    this.seed = 20261130;
  }

  rand() {
    this.seed = (this.seed * 1664525 + 1013904223) >>> 0;
    return this.seed / 0xffffffff;
  }

  spawn(x, y, options = {}) {
    const i = this.cursor;
    this.cursor = (this.cursor + 1) % this.capacity;
    this.count = Math.min(this.count + 1, this.capacity);
    this.x[i] = x;
    this.y[i] = y;
    this.vx[i] = options.vx ?? 0;
    this.vy[i] = options.vy ?? 0;
    this.maxLife[i] = this.life[i] = options.life ?? 0.8;
    this.size[i] = options.size ?? 3;
    this.gravity[i] = options.gravity ?? 0;
    this.color[i] = options.color ?? '#FFD166';
    this.shape[i] = options.shape ?? 'rect';
  }

  // 动作确认：计数点一小簇星光
  burst(x, y, color = '#FFD166', n = 7, speed = 90) {
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + this.rand() * 0.5;
      const v = speed * (0.55 + this.rand() * 0.7);
      this.spawn(x, y, {
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 40,
        life: 0.5 + this.rand() * 0.35,
        size: 2 + this.rand() * 2.5,
        gravity: GRAVITY * 0.6,
        color,
        shape: 'spark',
      });
    }
  }

  // 组完成/毕业：喷泉式彩纸（暖色系，不用闪白）
  confetti(x, y, n = 26) {
    const palette = ['#FFD166', '#63D6A4', '#FF8A5B', '#B58AD9', '#6FCFDF'];
    for (let k = 0; k < n; k++) {
      const a = -Math.PI / 2 + (this.rand() - 0.5) * 1.5;
      const v = 180 + this.rand() * 190;
      this.spawn(x, y, {
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: 0.9 + this.rand() * 0.8,
        size: 2.5 + this.rand() * 3,
        gravity: GRAVITY,
        color: palette[k % palette.length],
        shape: this.rand() > 0.5 ? 'rect' : 'circle',
      });
    }
  }

  // 转变演出：紫色微光上升（它不再是负担，是向上的东西）
  glowRise(x, y, n = 18) {
    const palette = ['#B58AD9', '#FFD166', '#FFF4DE', '#8E68B4'];
    for (let k = 0; k < n; k++) {
      this.spawn(x + (this.rand() - 0.5) * 90, y + (this.rand() - 0.5) * 40, {
        vx: (this.rand() - 0.5) * 26,
        vy: -30 - this.rand() * 55,
        life: 1.2 + this.rand() * 1.1,
        size: 1.5 + this.rand() * 3,
        gravity: -14, // 缓慢向上加速
        color: palette[k % palette.length],
        shape: 'circle',
      });
    }
  }

  // 环境尘埃：常驻慢速漂浮（健身房的空气感）。由调用方节流 spawn 频率。
  dust(width, height) {
    this.spawn(this.rand() * width, height * 0.25 + this.rand() * height * 0.5, {
      vx: 4 + this.rand() * 9,
      vy: -2 - this.rand() * 5,
      life: 4 + this.rand() * 4,
      size: 1 + this.rand() * 1.6,
      gravity: 0,
      color: 'rgba(255,209,102,.5)',
      shape: 'circle',
    });
  }

  update(dt) {
    if (dt <= 0 || dt > 0.5) dt = Math.min(dt, 0.05);
    for (let i = 0; i < this.capacity; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      this.vy[i] += this.gravity[i] * dt;
      this.x[i] += this.vx[i] * dt;
      this.y[i] += this.vy[i] * dt;
    }
  }

  draw(ctx) {
    let alive = 0;
    for (let i = 0; i < this.capacity; i++) {
      if (this.life[i] <= 0) continue;
      alive++;
      const alpha = Math.min(1, this.life[i] / (this.maxLife[i] * 0.45));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = this.color[i];
      const s = this.size[i];
      if (this.shape[i] === 'circle') {
        ctx.beginPath();
        ctx.arc(this.x[i], this.y[i], s, 0, Math.PI * 2);
        ctx.fill();
      } else if (this.shape[i] === 'spark') {
        // 像素星芒：中心块 + 四向小刺
        const x = this.x[i]; const y = this.y[i];
        ctx.fillRect(x - s / 2, y - s / 2, s, s);
        ctx.fillRect(x - s, y - 0.5, s * 2, 1);
        ctx.fillRect(x - 0.5, y - s, 1, s * 2);
      } else {
        ctx.fillRect(this.x[i] - s / 2, this.y[i] - s / 2, s, s);
      }
    }
    ctx.globalAlpha = 1;
    return alive;
  }

  clear() {
    this.life.fill(0);
    this.count = 0;
    this.cursor = 0;
  }
}
