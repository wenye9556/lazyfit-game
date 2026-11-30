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

// ---- 在线鲁棒层（算法升级，参数冻结纪律依然成立：以下常量不属于可调检测参数，
//      而是结构性常数，合成测试逐条验证） ----
// 静止判定：原始加速度模长相对其短时均值的波动小于 STILL_MOVE_TOL，
// 持续 STILL_NEED_MS 才算"确认静止"。判据用原始模长而非线性残差——
// 翻转重握后线性残差高达 2g，用残差判静止会把最需要重锚定的场景永远排除。
const STILL_MOVE_TOL = 0.22;
const STILL_NEED_MS = 500;
// 重锚定可行性带：测量模长必须落在冻结模长的 ±25% 内（合理的"重力+微小
// 残余"区间）。持续加速运动（电梯/挥舞）模长显著偏离，直接跳过——
// 重力永远朝着重力的方向学，不朝外力学。
const REANCHOR_PLAUSIBLE_LO = 0.85;
const REANCHOR_PLAUSIBLE_HI = 1.25;
// 静止重锚定：重力冻结后用户可能翻转/重握手机（残差可达 ±2g），
// 真机首轮 16 次数出 10 次的主因。重锚定是离散事件不是连续跟踪——
// 曾尝试连续混合 + 模长归一，数学上失败：抗平行（180°翻转）时混合向量
// 始终共线，归一化把收缩抵消掉，方向永远转不过去。正确做法：
// 在确认静止的窗口内对测量向量做 EMA 去噪，大残差持续 REANCHOR_CONFIRM_MS
// 后一次性快拍换向。训练中凑不满连续静止窗，永远触发不到这里。
const REANCHOR_CONFIRM_MS = 1500;
const REANCHOR_VEC_TAU = 0.6;
// 触发重锚定的最小残差（线性加速度模长）：正确重力下 ≈0，翻转后 ≈2g。
const REANCHOR_RESIDUAL = 1.4;
// 噪声地板跟踪时间常数（秒）：只读导出供诊断/未来扩展，不参与检测决策。
// 注意：曾尝试用它做自适应阈值，合成验证证明因果管线无法把动作变化率与
// 噪声分离（慢速深蹲被膨胀的阈值吞掉），已放弃——噪声防线走校准 noiseMad
// + 低置信度降级引导的诚实路径，不在线猜。
const NOISE_TAU = 1.5;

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

    // 在线鲁棒层状态
    noiseFloor: 0,        // 高频偏差遥测（只读，不参与检测决策）
    noiseSeeded: false,
    stillSince: 0,        // 当前连续静止段的起点（0 = 非静止）
    magEma: 0,            // 原始加速度模长的指数均值（静止判据）
    magSeeded: false,
    reanchorVec: { x: 0, y: 0, z: 0 },  // 静止窗内测量向量的 EMA（去噪）
    reanchorMs: 0,        // 大残差连续持续的毫秒数
    reanchors: 0,         // 重锚定发生次数（遥测/诊断页可见）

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
    state.noiseFloor = 0;
    state.noiseSeeded = false;
    state.stillSince = 0;
    state.magEma = 0;
    state.magSeeded = false;
    state.reanchorVec = { x: 0, y: 0, z: 0 };
    state.reanchorMs = 0;
    state.reanchors = 0;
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

    // ---- 在线鲁棒层 ----
    // 1) 真静止检测：原始加速度模长"几乎恒定"就是静止。不能要求模长贴近
    //    冻结重力模长——翻转重握后残差 2g 恰恰意味着 |lin| 很大，用线性
    //    残差判静止会把最需要重锚定的场景永远排除（首版就栽在这里）。
    //    匀速外力（举/甩）下模长也很稳，但那只是让重力偏向均值方向，
    //    一旦真正静止立刻自我纠正——无害收敛。
    const linMag = Math.hypot(lx, ly, lz);
    const accMag = Math.hypot(ax, ay, az);
    if (!state.magSeeded) {
      state.magEma = accMag;
      state.magSeeded = true;
    }
    const alphaL = 1 - Math.exp(-dt / 0.15);
    const dev = Math.abs(accMag - state.magEma);
    state.magEma += (accMag - state.magEma) * alphaL;
    const looksStill = dev < STILL_MOVE_TOL;
    if (looksStill) {
      if (!state.stillSince) state.stillSince = t;
    } else {
      state.stillSince = 0;
    }
    const stillMs = state.stillSince ? t - state.stillSince : 0;

    // 2) 噪声地板（只读遥测，不参与检测决策）：跟踪原始垂直分量相对低通
    //    结果的高频偏差 |vertical − signal|，供诊断页观察与置信度评估参考。
    {
      const alphaN = 1 - Math.exp(-dt / NOISE_TAU);
      const hf = Math.abs(vertical - state.signal);
      if (!state.noiseSeeded) {
        state.noiseFloor = hf;
        state.noiseSeeded = true;
      } else {
        state.noiseFloor += (hf - state.noiseFloor) * alphaN;
      }
    }
    const threshold = Math.max(state.threshold, 0.15);

    // 3) 重力重锚定：冻结后用户翻转/重握手机会让冻结重力方向错误（重力残差
    //    可达 ±2g），真机首轮 16 次数出 10 次的主因。确认静止期间对测量向量
    //    做 EMA 去噪，大残差持续 1.5 秒后一次性快拍换向；换向后残差归零，
    //    计数器自动清零，同一静止段不会反复快拍。
    if (state.gravityFrozen) {
      if (stillMs >= STILL_NEED_MS) {
        const alphaV = 1 - Math.exp(-dt / REANCHOR_VEC_TAU);
        state.reanchorVec.x += (ax - state.reanchorVec.x) * alphaV;
        state.reanchorVec.y += (ay - state.reanchorVec.y) * alphaV;
        state.reanchorVec.z += (az - state.reanchorVec.z) * alphaV;
        const plausible = accMag > gLen * REANCHOR_PLAUSIBLE_LO && accMag < gLen * REANCHOR_PLAUSIBLE_HI;
        // 残差 = 线性加速度模长：正确重力下 ≈0，翻转后可到 2g。不能用
        // |accMag − gLen| 当残差——翻转后模长恰好还是 9.81，那种量法永远是 0。
        if (plausible && linMag > REANCHOR_RESIDUAL) {
          state.reanchorMs += dt * 1000;
          if (state.reanchorMs >= REANCHOR_CONFIRM_MS) {
            const nl = Math.hypot(state.reanchorVec.x, state.reanchorVec.y, state.reanchorVec.z);
            if (nl > gLen * 0.5) {
              const k = gLen / nl;
              state.gravity.x = state.reanchorVec.x * k;
              state.gravity.y = state.reanchorVec.y * k;
              state.gravity.z = state.reanchorVec.z * k;
              state.reanchorMs = 0;
              state.reanchors = (state.reanchors || 0) + 1;
            }
          }
        } else {
          state.reanchorMs = 0;
        }
      } else {
        // 非确认静止：重置确认计数，并把 EMA 种子对齐到当前测量，
        // 这样下一个静止窗从帧一起就在收敛。
        state.reanchorMs = 0;
        state.reanchorVec.x = ax;
        state.reanchorVec.y = ay;
        state.reanchorVec.z = az;
      }
    }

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
    // 在线鲁棒层只读导出：诊断页/调试可见，不参与可调参数体系
    get noiseFloor() { return state.noiseFloor; },
    get stillMs() { return state.stillSince ? state.lastT - state.stillSince : 0; },
    get reanchors() { return state.reanchors; },
    get baseline() { return state.baseline; },
    set baseline(value) { state.baseline = value; },
    get modeKey() { return state.modeKey; },
  };
}
