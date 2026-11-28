export function buildPhases(lesson) {
  const phases = [{ type: 'intro', ms: lesson.introMs ?? lesson.intro?.ms ?? 3000 }];
  lesson.sets.forEach((set, setIndex) => {
    if (set.type === 'rest') {
      phases.push({ type: 'rest', ms: set.ms, setIndex });
    } else {
      phases.push({ type: 'prep', ms: 1000, setIndex });
      phases.push({ type: 'set', ms: set.target * set.repMs, setIndex, target: set.target });
      phases.push({ type: 'setEnd', ms: 1500, setIndex, target: set.target });
    }
  });
  phases.push({ type: 'transform', ms: lesson.transformMs ?? lesson.transform?.ms ?? 3000 });
  phases.push({ type: 'report', ms: 0 });
  return phases;
}

const bucketForMode = (mode) => mode === 'motion' ? 'measured' : mode === 'finger' ? 'finger' : 'guided';

export class LessonSession {
  constructor(lesson, mode = 'guided', handlers = {}) {
    this.lesson = lesson;
    this.mode = mode;
    this.handlers = handlers;
    this.phases = buildPhases(lesson);
    this.totalSets = lesson.sets.filter((set) => set.type !== 'rest').length;
    this.phaseIndex = 0;
  }

  get phase() { return this.phases[this.phaseIndex]; }

  get currentSet() {
    const index = this.phase?.setIndex;
    if (index == null) return null;
    const set = this.lesson.sets[index];
    return set?.type === 'rest' ? null : set;
  }

  get currentSetNumber() {
    const index = this.phase?.setIndex;
    if (index == null) return 0;
    return this.lesson.sets.slice(0, index + 1).filter((set) => set.type !== 'rest').length;
  }

  get totalCurrentReps() {
    return this.repCounts.measured + this.repCounts.guided + this.repCounts.finger;
  }

  start(now = 0) {
    this.phaseIndex = 0;
    this.phaseElapsed = 0;
    this.elapsed = 0;
    this.paused = false;
    this.finished = false;
    this.repCounts = { measured: 0, guided: 0, finger: 0 };
    this.repTimes = [];
    this.completedSets = 0;
    this.setResults = [];
    this.earlyExit = false;
    this.assisted = false;
    this.currentAssisted = false;
    // 墙钟驱动：时间轴跟随真实时间而非帧数。
    // 后台节流/无头渲染/低帧率设备上，训练节奏都不会失真；
    // 暂停时墙钟冻结（pause 记录时刻，resume 平移锚点）。
    this.wallAnchor = now;
    this.enterPhase();
  }

  // 由调用方以墙钟驱动（performance.now()）
  tick(now) {
    if (this.paused || this.finished || !Number.isFinite(now)) return;
    const dt = now - this.wallAnchor;
    if (dt <= 0) return;
    this.wallAnchor = now;
    this.phaseElapsed += dt;
    this.elapsed += dt;
    this.applyTime();
  }

  // 兼容旧接口：测试与回退路径仍可注入 dt
  update(dt) {
    if (this.paused || this.finished || !Number.isFinite(dt) || dt <= 0) return;
    this.phaseElapsed += dt;
    this.elapsed += dt;
    this.applyTime();
  }

  applyTime() {
    if (this.finished) return;
    const phase = this.phase;
    if (!phase) return;

    if (phase.type === 'set') {
      const set = this.currentSet;
      if (this.mode === 'motion' && !this.currentAssisted && this.phaseElapsed >= set.repMs * 2
        && this.totalCurrentReps === 0) {
        this.enableAssist('no-signal');
      }
      if ((this.mode === 'guided' || this.currentAssisted) && set) {
        const expected = Math.min(phase.target, Math.floor(this.phaseElapsed / set.repMs));
        while (this.totalCurrentReps < expected && this.phase?.type === 'set') this.addRep('guided');
        if (this.finished || this.phase !== phase) return;
      }

      if (this.phaseElapsed >= phase.ms) {
        if (this.mode === 'motion' && !this.currentAssisted) this.enableAssist('set-end');
        if (this.mode === 'guided' || this.currentAssisted) this.fillCurrentSetGuided();
        if (this.phase !== phase || this.finished) return;
        this.recordCurrentSet(this.mode !== 'finger' || this.totalCurrentReps >= phase.target);
        this.advance();
      }
      return;
    }

    if (phase.ms > 0 && this.phaseElapsed >= phase.ms) this.advance();
  }

  addRep(source, tMs) {
    const phase = this.phase;
    if (!phase || phase.type !== 'set' || this.totalCurrentReps >= phase.target) return;
    const bucket = ['measured', 'guided', 'finger'].includes(source) ? source : bucketForMode(this.mode);
    this.repCounts[bucket] += 1;
    if (bucket !== 'guided') this.repTimes.push(tMs ?? this.elapsed);
    this.handlers.onRep?.(this.totalCurrentReps, phase.target, { source: bucket, assisted: this.currentAssisted });
    if (this.totalCurrentReps >= phase.target) {
      this.recordCurrentSet(true);
      this.advance();
    }
  }

  completeRep(tMs, source) {
    if (this.paused || this.finished || this.mode === 'guided' || this.phase?.type !== 'set') return;
    this.addRep(source || bucketForMode(this.mode), tMs);
  }

  enableAssist(reason = 'low-confidence') {
    if (this.mode !== 'motion' || this.currentAssisted) return;
    this.assisted = true;
    this.currentAssisted = true;
    this.handlers.onAssist?.(reason);
  }

  fillCurrentSetGuided() {
    const target = this.phase?.target || 0;
    while (this.totalCurrentReps < target && this.phase?.type === 'set') this.addRep('guided');
  }

  completeCurrentSet() {
    if (this.paused || this.finished || this.phase?.type !== 'set' || this.mode !== 'guided') return;
    this.fillCurrentSetGuided();
  }

  recordCurrentSet(completed) {
    const phase = this.phase;
    if (!phase || phase.type !== 'set') return;
    const set = this.currentSet;
    const result = {
      id: set.id, label: set.label, kind: set.kind, target: phase.target,
      reps: this.totalCurrentReps,
      measuredReps: this.repCounts.measured,
      guidedReps: this.repCounts.guided,
      fingerReps: this.repCounts.finger,
      repTimes: [...this.repTimes], mode: this.mode,
      assisted: this.currentAssisted, completed,
    };
    this.setResults.push(result);
    if (completed) this.completedSets += 1;
    this.handlers.onSetComplete?.(result);
    this.repCounts = { measured: 0, guided: 0, finger: 0 };
    this.repTimes = [];
    this.currentAssisted = false;
  }

  advance() {
    this.phaseIndex += 1;
    this.phaseElapsed = 0;
    if (this.phaseIndex >= this.phases.length) {
      this.finish();
      return;
    }
    this.handlers.onPhase?.(this.phase);
    if (this.phase.type === 'report') this.finish();
  }

  enterPhase() {
    if (this.phase) this.handlers.onPhase?.(this.phase);
    if (this.phase?.type === 'report') this.finish();
  }

  pause(now) {
    if (this.paused) return;
    this.paused = true;
    if (Number.isFinite(now)) this.pausedAt = now;
  }

  // 恢复时平移墙钟锚点：暂停期间不累计任何时间（design：冻结语义）
  resume(now) {
    if (!this.paused) return;
    this.paused = false;
    if (Number.isFinite(now) && Number.isFinite(this.pausedAt)) {
      this.wallAnchor += now - this.pausedAt;
      this.pausedAt = undefined;
    } else if (Number.isFinite(now)) {
      this.wallAnchor = now;
    }
  }

  stop() {
    if (this.finished) return;
    if (this.phase?.type === 'set') this.recordCurrentSet(false);
    this.earlyExit = true;
    this.finish();
  }

  finish() {
    if (this.finished) return;
    this.finished = true;
    this.handlers.onFinish?.(this.getReport());
  }

  getReport() {
    const measuredReps = {};
    const guidedReps = {};
    const fingerReps = {};
    for (const set of this.setResults) {
      measuredReps[set.kind] = (measuredReps[set.kind] || 0) + set.measuredReps;
      guidedReps[set.kind] = (guidedReps[set.kind] || 0) + set.guidedReps;
      fingerReps[set.kind] = (fingerReps[set.kind] || 0) + set.fingerReps;
    }

    let cvSum = 0;
    let cvWeight = 0;
    for (const set of this.setResults) {
      if (set.repTimes.length < 5) continue;
      const intervals = [];
      for (let i = 1; i < set.repTimes.length; i++) intervals.push(set.repTimes[i] - set.repTimes[i - 1]);
      const mean = intervals.reduce((a, b) => a + b, 0) / intervals.length;
      if (mean <= 0) continue;
      const variance = intervals.reduce((a, b) => a + (b - mean) ** 2, 0) / intervals.length;
      cvSum += Math.sqrt(variance) / mean * set.repTimes.length;
      cvWeight += set.repTimes.length;
    }

    return {
      lessonId: this.lesson.id, customer: this.lesson.customer,
      lessonNumber: this.lesson.number || 1, title: this.lesson.title,
      trackTitle: this.lesson.trackTitle, bodyMode: this.lesson.bodyMode || 'standing',
      mode: this.mode, assisted: this.assisted,
      completedSets: this.completedSets, totalSets: this.totalSets,
      totalReps: this.setResults.reduce((sum, set) => sum + set.reps, 0),
      measuredReps, guidedReps, fingerReps,
      rhythmCv: cvWeight >= 5 ? cvSum / cvWeight : null,
      sets: this.setResults.map((set) => ({ ...set, repTimes: [...set.repTimes] })),
      earlyExit: this.earlyExit,
      customerLine: this.lesson.lines.customer,
      coachLine: this.earlyExit ? '今天到这里，也很好。下次不用补，直接再来。' : this.lesson.lines.coach,
      createdAt: new Date().toISOString(),
    };
  }
}
