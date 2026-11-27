// 动作检测管线 v3 —— 纯逻辑，零 DOM 依赖
// 同一份代码服务三个场景：
//   1. motion-test.html 真机测试页（实时）
//   2. motion-test.html 回放（与实时逐样本一致）
//   3. 游戏真实模式（ sensors 事件直接喂入）
//   4. node 合成数据物理验证（tests/motionPipeline.test.js）
//
// 信号链：三轴含重力加速度 → 重力投影（带符号垂直分量）→ dt 自适应低通
//        → 峰谷对 + 回中确认 → 周期/幅度/间隔校验 → 分裂守卫 → rep 事件

export const PIPELINE_MODES = {
  squat: {
    label: '深蹲',
    minPeriod: 1600,
    maxPeriod: 4000,
    minGap: 1000,
    // 深蹲一次产生两组加速度脉冲，较大 tau 把组内脉冲合并成一个完整周期
    tau: 0.14,
    defaultThreshold: 0.8,
  },
  march: {
    label: '原地踏步',
    // minPeriod 是"单次信号越阈时长"下限而非步频下限：
    // 踏步冲击脉冲本身只有 150–300ms，350ms 会把真实步伐全部否决。
    // 步频限制由 minGap 承担。
    minPeriod: 200,
    maxPeriod: 1500,
    minGap: 280,
    tau: 0.05,
    defaultThreshold: 0.7,
  },
  still: {
    label: '静止测试',
    minPeriod: 350,
    maxPeriod: 4000,
    minGap: 280,
    tau: 0.08,
    defaultThreshold: 0.8,
  },
  punch: {
    label: '打拳干扰',
    minPeriod: 1600,
    maxPeriod: 4000,
    minGap: 1000,
    tau: 0.14,
    defaultThreshold: 1.0,
  },
};

// 分裂守卫：候选间隔小于近期间隔中位数的该比例 → 判定为一次动作被劈成两次
export const SPLIT_RATIO = 0.62;
// 回中确认：信号降到阈值该比例以下并保持 QUIET_HOLD_MS，才结算一次动作
export const QUIET_RATIO = 0.35;
export const QUIET_HOLD_MS = 80;
// 分裂守卫参考的近期间隔数量
const INTERVAL_RING = 4;

function median(values) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function createMotionPipeline() {
  const state = {
    modeKey: 'squat',
    threshold: PIPELINE_MODES.squat.defaultThreshold,
    noiseMad: 0,
    baseline: 0,

    // 重力估计（未冻结时以 tau=1s 低通持续跟踪；校准后冻结，防止运动污染零点）
    gravity: { x: 0, y: 0, z: 0 },
    gravitySeeded: false,
    gravityFrozen: false,

    signal: 0,
    lastT: 0,

    // 峰谷检测状态
    sawNeg: false,
    sawPos: false,
    negPeak: 0,
    posPeak: 0,
    repStart: 0,
    lastActive: 0,
    lastRep: 0,

    intervals: [],
  };

  function resetRepState() {
    state.sawNeg = false;
    state.sawPos = false;
    state.negPeak = 0;
    state.posPeak = 0;
    state.repStart = 0;
    state.lastActive = 0;
  }

  function reset() {
    state.gravity = { x: 0, y: 0, z: 0 };
    state.gravitySeeded = false;
    state.gravityFrozen = false;
    state.signal = 0;
    state.lastT = 0;
    state.lastRep = 0;
    state.intervals = [];
    resetRepState();
  }

  function setMode(modeKey) {
    if (!PIPELINE_MODES[modeKey]) throw new Error('未知模式: ' + modeKey);
    state.modeKey = modeKey;
    state.threshold = PIPELINE_MODES[modeKey].defaultThreshold;
    state.signal = 0;
    state.lastRep = 0;
    state.intervals = [];
    resetRepState();
  }

  function seedGravity(ax, ay, az) {
    state.gravity.x = ax;
    state.gravity.y = ay;
    state.gravity.z = az;
    state.gravitySeeded = true;
  }

  // 静止校准完成后调用：冻结重力向量，避免运动期间重力估计被污染
  // 注意：保留完整模长（≈9.81），绝不能归一化——投影时要从测量值中减去真实重力，
  // 减单位向量会留下 ≈8.8 的恒定偏置，检测器永久失效。
  function freezeGravity() {
    state.gravityFrozen = true;
  }

  function unfreezeGravity() {
    state.gravityFrozen = false;
  }

  function computeConfidence(amplitude, duration, mode) {
    const base = state.baseline || state.threshold * 2;
    const ampScore = Math.max(0, Math.min(1, amplitude / Math.max(base * 0.7, 0.001)));
    const periodScore = duration >= mode.minPeriod && duration <= mode.maxPeriod ? 1 : 0.3;
    const noiseScore = state.noiseMad > 0
      ? Math.max(0, Math.min(1, amplitude / Math.max(state.noiseMad * 6, 0.001)))
      : 0.7;
    return 0.5 * ampScore + 0.25 * periodScore + 0.25 * noiseScore;
  }

  // 喂入一个样本。ax/ay/az 为含重力三轴加速度（m/s²），t 为毫秒时间戳。
  // 返回事件数组：rep（有效动作）/ reject（被守卫拦下的候选）
  function feed(ax, ay, az, t) {
    const mode = PIPELINE_MODES[state.modeKey];
    const events = [];

    const dt = state.lastT
      ? Math.min(Math.max((t - state.lastT) / 1000, 0.001), 0.2)
      : 1 / 60;
    state.lastT = t;

    if (!state.gravitySeeded) seedGravity(ax, ay, az);

    // 重力估计：冻结后不再跟踪，防止运动本身污染重力零点
    if (!state.gravityFrozen) {
      const alphaG = 1 - Math.exp(-dt / 1.0);
      state.gravity.x += (ax - state.gravity.x) * alphaG;
      state.gravity.y += (ay - state.gravity.y) * alphaG;
      state.gravity.z += (az - state.gravity.z) * alphaG;
    }

    const gLen = Math.hypot(state.gravity.x, state.gravity.y, state.gravity.z) || 1;
    const gx = state.gravity.x / gLen;
    const gy = state.gravity.y / gLen;
    const gz = state.gravity.z / gLen;

    const lx = ax - state.gravity.x;
    const ly = ay - state.gravity.y;
    const lz = az - state.gravity.z;
    const vertical = lx * gx + ly * gy + lz * gz;

    // dt 自适应低通（design §5.5：不得写死 0.82）
    const alphaS = 1 - Math.exp(-dt / mode.tau);
    state.signal += (vertical - state.signal) * alphaS;

    // ---- 峰谷检测 ----
    const threshold = Math.max(state.threshold, 0.15);
    const quiet = threshold * QUIET_RATIO;
    const s = state.signal;

    if (s < -threshold) {
      if (!state.sawNeg) {
        state.sawNeg = true;
        if (!state.repStart) state.repStart = t;
      }
      state.negPeak = Math.min(state.negPeak, s);
      state.lastActive = t;
    }

    if (s > threshold) {
      if (!state.sawPos) {
        state.sawPos = true;
        if (!state.repStart) state.repStart = t;
      }
      state.posPeak = Math.max(state.posPeak, s);
      state.lastActive = t;
    }

    // 半周期超时：只有半个动作，超时作废
    if (state.repStart && t - state.repStart > mode.maxPeriod) {
      resetRepState();
      return events;
    }

    if (!state.sawNeg || !state.sawPos) return events;
    if (Math.abs(s) >= quiet) return events;
    if (t - state.lastActive < QUIET_HOLD_MS) return events;

    // 回中确认达成，结算一次候选动作
    const duration = t - state.repStart;
    const amplitude = Math.min(Math.abs(state.negPeak), Math.abs(state.posPeak));
    const interval = state.lastRep ? t - state.lastRep : 0;

    const valid = duration >= mode.minPeriod
      && duration <= mode.maxPeriod
      && amplitude >= threshold
      && (!state.lastRep || interval >= mode.minGap);

    if (valid) {
      // 分裂守卫：间隔显著短于近期节奏 → 一次动作被劈成两次计数
      let rejected = false;
      if (state.lastRep && state.intervals.length >= 3) {
        const med = median(state.intervals);
        if (med > 0 && interval < med * SPLIT_RATIO) {
          rejected = true;
        }
      }

      if (rejected) {
        events.push({
          type: 'reject',
          reason: 'split',
          t,
          amplitude,
          duration,
          interval,
        });
        // 分裂幻影不更新 lastRep、不进间隔环，否则会毒化节奏估计
      } else {
        if (state.lastRep) {
          state.intervals.push(interval);
          if (state.intervals.length > INTERVAL_RING) state.intervals.shift();
        }
        state.lastRep = t;
        events.push({
          type: 'rep',
          t,
          amplitude,
          duration,
          interval,
          confidence: computeConfidence(amplitude, duration, mode),
        });
      }
    } else if (amplitude >= threshold && state.lastRep && interval < mode.minGap) {
      events.push({
        type: 'reject',
        reason: 'minGap',
        t,
        amplitude,
        duration,
        interval,
      });
    }

    resetRepState();
    return events;
  }

  return {
    feed,
    setMode,
    reset,
    resetRepState,
    freezeGravity,
    unfreezeGravity,
    seedGravity,
    get signal() { return state.signal; },
    get gravity() { return { ...state.gravity }; },
    get gravityFrozen() { return state.gravityFrozen; },
    get threshold() { return state.threshold; },
    set threshold(value) { state.threshold = value; },
    get noiseMad() { return state.noiseMad; },
    set noiseMad(value) { state.noiseMad = value; },
    get baseline() { return state.baseline; },
    set baseline(value) { state.baseline = value; },
    get modeKey() { return state.modeKey; },
  };
}
