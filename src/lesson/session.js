// 一节课的状态机：纯逻辑，不依赖 DOM / 音频 / 传感器
// 阶段：intro → prep → set → setEnd → rest → … → transform → report

export function buildPhases(lesson) {
  const phases = [{ type: 'intro', ms: lesson.intro.ms }];

  lesson.sets.forEach((set, index) => {
    if (set.type === 'rest') {
      phases.push({ type: 'rest', ms: set.ms, setIndex: index });
      return;
    }
    phases.push({ type: 'prep', ms: 1000, setIndex: index });
    phases.push({
      type: 'set',
      ms: set.target * set.repMs,
      setIndex: index,
      target: set.target,
    });
    phases.push({ type: 'setEnd', ms: 1500, setIndex: index });
  });

  phases.push({ type: 'transform', ms: lesson.transform.ms });
  phases.push({ type: 'report', ms: 0 });
  return phases;
}

export class LessonSession {
  constructor(lesson, mode = 'guided', handlers = {}) {
    this.lesson = lesson;
    this.mode = mode;
    this.handlers = handlers;
    this.phases = buildPhases(lesson);
    this.phaseIndex = 0;
    this.phaseElapsed = 0;
    this.elapsed = 0;
    this.paused = false;
    this.finished = false;
    this.reps = 0;
    this.repTimes = [];
    this.completedSets = 0;
    this.setResults = [];
    this.earlyExit = false;
  }

  get phase() {
    return this.phases[this.phaseIndex];
  }

  get currentSet() {
    const phase = this.phase;
    if (!phase || phase.setIndex == null) return null;
    const set = this.lesson.sets[phase.setIndex];
    return set && set.type !== 'rest' ? set : null;
  }

  start() {
    this.phaseIndex = 0;
    this.phaseElapsed = 0;
    this.elapsed = 0;
    this.paused = false;
    this.finished = false;
    this.reps = 0;
    this.repTimes = [];
    this.completedSets = 0;
    this.setResults = [];
    this.earlyExit = false;
    this.enterPhase();
  }

  update(dt) {
    if (this.paused || this.finished) return;
    const phase = this.phase;
    if (!phase) return;

    this.phaseElapsed += dt;
    this.elapsed += dt;

    if (phase.type === 'set' && this.phaseElapsed >= phase.ms) {
      // 时间到：引导模式算完成；手指/实测按实际次数记录
      this.recordCurrentSet(this.mode === 'guided');
      this.advance();
      return;
    }

    if (phase.ms > 0 && this.phaseElapsed >= phase.ms) {
      this.advance();
    }
  }

  completeRep(tMs) {
    if (this.paused || this.finished) return;
    const phase = this.phase;
    if (!phase || phase.type !== 'set') return;
    if (this.mode === 'guided') return;

    this.reps += 1;
    this.repTimes.push(tMs ?? this.elapsed);
    this.handlers.onRep?.(this.reps, phase.target);

    if (this.reps >= phase.target) {
      this.recordCurrentSet(true);
      this.advance();
    }
  }

  completeCurrentSet() {
    if (this.paused || this.finished) return;
    if (this.phase?.type !== 'set') return;
    this.recordCurrentSet(true);
    this.advance();
  }

  recordCurrentSet(completed) {
    const phase = this.phase;
    if (!phase || phase.type !== 'set') return;

    const set = this.lesson.sets[phase.setIndex];
    const reps = this.mode === 'guided'
      ? phase.target
      : Math.min(this.reps, phase.target);

    const result = {
      id: set.id,
      label: set.label,
      kind: set.kind,
      target: phase.target,
      reps,
      repTimes: [...this.repTimes],
      mode: this.mode,
      completed,
    };

    this.setResults.push(result);
    if (completed) this.completedSets += 1;
    this.handlers.onSetComplete?.(result);
    this.reps = 0;
    this.repTimes = [];
  }

  advance() {
    this.phaseIndex += 1;
    this.phaseElapsed = 0;

    if (this.phaseIndex >= this.phases.length) {
      this.finished = true;
      this.handlers.onFinish?.(this.getReport());
      return;
    }

    const phase = this.phase;
    this.handlers.onPhase?.(phase);

    if (phase.type === 'report') {
      this.finished = true;
      this.handlers.onFinish?.(this.getReport());
    }
  }

  enterPhase() {
    const phase = this.phase;
    if (phase) this.handlers.onPhase?.(phase);
    if (phase && phase.type === 'report') {
      this.finished = true;
      this.handlers.onFinish?.(this.getReport());
    }
  }

  pause() {
    this.paused = true;
  }

  resume() {
    this.paused = false;
  }

  stop() {
    if (this.finished) return;
    if (this.phase?.type === 'set') {
      this.recordCurrentSet(false);
    }
    this.earlyExit = true;
    this.finished = true;
    this.handlers.onFinish?.(this.getReport());
  }

  getReport() {
    // 按输入模式分别汇总（design §10.4：实测/引导/跟拍不许混写）
    const counted = { measured: {}, guided: {}, finger: {} };
    const bucket = this.mode === 'motion' ? 'measured' : this.mode === 'guided' ? 'guided' : 'finger';
    for (const set of this.setResults) {
      counted[bucket][set.kind] = (counted[bucket][set.kind] || 0) + set.reps;
    }
    const totalReps = this.setResults.reduce((sum, set) => sum + set.reps, 0);

    // 节奏一致性：逐组 CV 的有效平均；样本 <5 的组不评价
    let cvSum = 0;
    let cvWeight = 0;
    for (const set of this.setResults) {
      const times = set.repTimes || [];
      if (times.length < 5) continue;
      const intervals = [];
      for (let i = 1; i < times.length; i++) intervals.push(times[i] - times[i - 1]);
      const mean = intervals.reduce((a, b) => a + b, 0) / intervals.length;
      if (mean <= 0) continue;
      const variance = intervals.reduce((a, b) => a + (b - mean) ** 2, 0) / intervals.length;
      cvSum += (Math.sqrt(variance) / mean) * times.length;
      cvWeight += times.length;
    }
    const rhythmCv = cvWeight >= 5 ? cvSum / cvWeight : null;

    return {
      lessonId: this.lesson.id,
      customer: this.lesson.customer,
      title: this.lesson.title,
      trackTitle: this.lesson.trackTitle,
      mode: this.mode,
      completedSets: this.completedSets,
      totalReps,
      measuredReps: counted.measured,
      guidedReps: counted.guided,
      fingerReps: counted.finger,
      rhythmCv,
      sets: this.setResults,
      earlyExit: this.earlyExit,
      customerLine: this.lesson.lines.customer,
      coachLine: this.lesson.lines.coach,
    };
  }
}
