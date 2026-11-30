(() => {
  // src/minigame/platform.js
  var isDouyin = typeof tt !== "undefined";
  function bootstrapPlatform() {
    if (!isDouyin) return;
    const g = globalThis;
    if (!g.window) g.window = g;
    if (!g.performance) g.performance = { now: () => Date.now() };
    if (!g.navigator) g.navigator = {};
    if (!g.localStorage) {
      g.localStorage = {
        getItem(key) {
          try {
            const value = tt.getStorageSync(key);
            return value === "" || value == null ? null : value;
          } catch {
            return null;
          }
        },
        setItem(key, value) {
          try {
            tt.setStorageSync(key, value);
          } catch {
          }
        }
      };
    }
    if (!g.AudioContext && typeof tt.getAudioContext === "function") {
      g.AudioContext = function DouyinAudioContext() {
        return tt.getAudioContext();
      };
    }
    if (!g.document) {
      g.document = {
        createElement(tag) {
          if (String(tag).toLowerCase() === "canvas") return tt.createCanvas();
          return {};
        }
      };
    }
  }

  // src/config/constants.js
  var CANVAS_W = 540;
  var CANVAS_H = 960;

  // src/lesson/lessonData.js
  var REST_1 = { type: "rest", id: "rest-1", ms: 6e3, inhaleMs: 2e3, exhaleMs: 4e3 };
  var REST_2 = { type: "rest", id: "rest-2", ms: 6e3, inhaleMs: 2e3, exhaleMs: 4e3 };
  function lesson(config) {
    return {
      customer: "\u963F\u8FB0",
      bpm: 100,
      introMs: 3e3,
      transformMs: 3e3,
      lowImpactOnly: false,
      ...config
    };
  }
  var LESSONS = [
    lesson({
      id: "1-1",
      number: 1,
      title: "\u6562\u52A8",
      trackTitle: "\u5148\u52A8\u4E00\u4E0B",
      lazyStage: 1,
      introCustomer: "\u6211\u6BDB\u5DFE\u8FD8\u6CA1\u62C6\u2026\u2026\u8981\u4E0D\u4E0B\u6B21\uFF1F",
      introCoach: "\u4E0D\u7528\u51C6\u5907\u597D\u3002\u5148\u505A\u4E94\u4E2A\u3002",
      sets: [
        { id: "squat", label: "\u6DF1\u8E72", kind: "squat", target: 5, repMs: 2400 },
        REST_1,
        { id: "march", label: "\u539F\u5730\u8E0F\u6B65", kind: "march", target: 20, repMs: 600 },
        REST_2,
        { id: "march-final", label: "\u4E00\u8D77\u8E0F\u6B65", kind: "march", target: 10, repMs: 600, customerLead: true }
      ],
      lines: {
        intro: "\u4E94\u4E2A\uFF0C\u8DDF\u7740\u6211\u5C31\u884C\u3002",
        set1: "\u8E72\u4E0B\u53BB\uFF0C\u6162\u4E00\u70B9\u3002",
        set2: "\u539F\u5730\u8E0F\u6B65\uFF0C\u6309\u6211\u7684\u62CD\u5B50\u3002",
        set3: "\u6700\u540E\u5341\u6B65\uFF0C\u8BA9\u5B83\u4E5F\u6765\u3002",
        rest: "\u5438\u6C14\uFF0C\u547C\u6C14\u3002",
        transform: "\u5B83\u6361\u8D77\u4E86\u5934\u5E26\u3002",
        customer: "\u4ECA\u5929\u4E0D\u7B97\u5389\u5BB3\uFF0C\u4F46\u6211\u6765\u4E86\u3002",
        coach: "\u4E0B\u6B21\u8FD8\u6309\u4F60\u7684\u901F\u5EA6\u3002"
      }
    }),
    lesson({
      id: "1-2",
      number: 2,
      title: "\u4E0D\u7528\u6807\u51C6",
      trackTitle: "\u4E0D\u7528\u6807\u51C6",
      lazyStage: 2,
      introCustomer: "\u6211\u8FD8\u662F\u6015\u505A\u5F97\u4E0D\u597D\u770B\u3002",
      introCoach: "\u8FD9\u91CC\u4E0D\u8BC4\u59FF\u52BF\u3002\u6309\u4F60\u7684\u901F\u5EA6\u6765\u3002",
      sets: [
        { id: "squat", label: "\u6DF1\u8E72", kind: "squat", target: 6, repMs: 2400 },
        REST_1,
        { id: "march", label: "\u539F\u5730\u8E0F\u6B65", kind: "march", target: 24, repMs: 600 },
        REST_2,
        { id: "march-final", label: "\u4E00\u8D77\u8E0F\u6B65", kind: "march", target: 12, repMs: 600, customerLead: true }
      ],
      lines: {
        intro: "\u4E0D\u7528\u6807\u51C6\uFF0C\u5148\u6765\u5C31\u597D\u3002",
        set1: "\u516D\u4E2A\uFF0C\u81EA\u5DF1\u7684\u901F\u5EA6\u3002",
        set2: "\u6F0F\u4E00\u62CD\u4E0D\u7528\u8865\uFF0C\u4E0B\u4E00\u62CD\u89C1\u3002",
        set3: "\u6700\u540E\u4E00\u6BB5\uFF0C\u963F\u8FB0\u63A5\u62CD\u3002",
        rest: "\u505C\u4E0B\u6765\uFF0C\u4E5F\u662F\u8BFE\u7A0B\u7684\u4E00\u90E8\u5206\u3002",
        transform: "\u5B83\u628A\u5934\u5E26\u62FF\u5728\u4E86\u624B\u91CC\u3002",
        customer: "\u6211\u6CA1\u7B49\u4E0D\u7D27\u5F20\uFF0C\u5C31\u5148\u52A8\u4E86\u3002",
        coach: "\u4F60\u4E0D\u9700\u8981\u51C6\u5907\u597D\uFF0C\u624D\u914D\u5F00\u59CB\u3002"
      }
    }),
    lesson({
      id: "1-3",
      number: 3,
      title: "\u6211\u4E5F\u80FD\u5F00\u59CB",
      trackTitle: "\u6211\u4E5F\u80FD\u5F00\u59CB",
      lazyStage: 3,
      introCustomer: "\u4ECA\u5929\u6700\u540E\u4E00\u6BB5\uFF0C\u6211\u6765\u558A\u6162\u4E00\u70B9\u3002",
      introCoach: "\u597D\u3002\u8FD9\u6B21\u4F60\u5E26\uFF0C\u6211\u4EEC\u4E00\u8D77\u3002",
      customerLeadAll: true,
      sets: [
        { id: "squat", label: "\u6DF1\u8E72", kind: "squat", target: 5, repMs: 2400 },
        REST_1,
        { id: "march", label: "\u539F\u5730\u8E0F\u6B65", kind: "march", target: 20, repMs: 600 },
        REST_2,
        { id: "march-final", label: "\u963F\u8FB0\u5E26\u62CD", kind: "march", target: 10, repMs: 600, customerLead: true }
      ],
      lines: {
        intro: "\u4ECA\u5929\uFF0C\u4F60\u5E26\u6700\u540E\u4E00\u7EC4\u3002",
        set1: "\u4E94\u4E2A\uFF0C\u8FD8\u662F\u4F60\u7684\u901F\u5EA6\u3002",
        set2: "\u542C\u81EA\u5DF1\u7684\u6B65\u5B50\u3002",
        set3: "\u963F\u8FB0\u5E26\u62CD\uFF0C\u6211\u4EEC\u4E00\u8D77\u3002",
        rest: "\u4F1A\u505C\uFF0C\u624D\u4F1A\u518D\u6765\u3002",
        transform: "\u5B83\u6234\u597D\u5934\u5E26\uFF0C\u7AD9\u5230\u4E86\u963F\u8FB0\u65C1\u8FB9\u3002",
        customer: "\u539F\u6765\u4E0D\u662F\u6211\u4E0D\u61D2\uFF0C\u662F\u6211\u4E5F\u80FD\u5F00\u59CB\u3002",
        coach: "\u4E09\u8282\u8BFE\u3002\u4EE5\u540E\uFF0C\u4F60\u4E5F\u53EF\u4EE5\u5E26\u81EA\u5DF1\u3002"
      }
    })
  ];
  var LESSON_1_1 = LESSONS[0];
  var MODE_LABELS = { guided: "\u81EA\u4E3B\u8DDF\u7EC3", finger: "\u5B89\u9759\u8DDF\u62CD", motion: "\u771F\u5B9E\u52A8\u4F5C\xB7\u5B9E\u9A8C" };
  function getLesson(id) {
    return LESSONS.find((item) => item.id === id) || LESSONS[0];
  }
  function getNextLesson(id) {
    const index = LESSONS.findIndex((item) => item.id === id);
    return index >= 0 && index < LESSONS.length - 1 ? LESSONS[index + 1] : null;
  }
  function getLessonVariant(source, bodyMode = "standing") {
    const base = getLesson(source == null ? void 0 : source.id);
    if (bodyMode === "standing") return { ...base, bodyMode, sets: base.sets.map((set) => ({ ...set })) };
    const sets = base.sets.map((set) => {
      if (set.type === "rest") return { ...set };
      if (bodyMode === "seated") {
        return { ...set, label: set.kind === "squat" ? "\u5750\u59FF\u4EA4\u66FF\u62AC\u819D" : "\u5750\u59FF\u8E0F\u6B65", kind: "seated" };
      }
      return {
        ...set,
        label: set.kind === "squat" ? "\u6276\u6905\u8D77\u7ACB" : "\u7F13\u6162\u8E0F\u6B65",
        repMs: set.kind === "squat" ? 2800 : 750
      };
    });
    return { ...base, bodyMode, sets, lowImpactOnly: true };
  }

  // src/lesson/session.js
  function buildPhases(lesson2) {
    var _a2, _b2, _c2, _d2, _e2, _f;
    const phases = [{ type: "intro", ms: (_c2 = (_b2 = lesson2.introMs) != null ? _b2 : (_a2 = lesson2.intro) == null ? void 0 : _a2.ms) != null ? _c2 : 3e3 }];
    lesson2.sets.forEach((set, setIndex) => {
      if (set.type === "rest") {
        phases.push({ type: "rest", ms: set.ms, setIndex });
      } else {
        phases.push({ type: "prep", ms: 1e3, setIndex });
        phases.push({ type: "set", ms: set.target * set.repMs, setIndex, target: set.target });
        phases.push({ type: "setEnd", ms: 1500, setIndex, target: set.target });
      }
    });
    phases.push({ type: "transform", ms: (_f = (_e2 = lesson2.transformMs) != null ? _e2 : (_d2 = lesson2.transform) == null ? void 0 : _d2.ms) != null ? _f : 3e3 });
    phases.push({ type: "report", ms: 0 });
    return phases;
  }
  var bucketForMode = (mode) => mode === "motion" ? "measured" : mode === "finger" ? "finger" : "guided";
  var LessonSession = class {
    constructor(lesson2, mode = "guided", handlers = {}) {
      this.lesson = lesson2;
      this.mode = mode;
      this.handlers = handlers;
      this.phases = buildPhases(lesson2);
      this.totalSets = lesson2.sets.filter((set) => set.type !== "rest").length;
      this.phaseIndex = 0;
    }
    get phase() {
      return this.phases[this.phaseIndex];
    }
    get currentSet() {
      var _a2;
      const index = (_a2 = this.phase) == null ? void 0 : _a2.setIndex;
      if (index == null) return null;
      const set = this.lesson.sets[index];
      return (set == null ? void 0 : set.type) === "rest" ? null : set;
    }
    get currentSetNumber() {
      var _a2;
      const index = (_a2 = this.phase) == null ? void 0 : _a2.setIndex;
      if (index == null) return 0;
      return this.lesson.sets.slice(0, index + 1).filter((set) => set.type !== "rest").length;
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
      var _a2;
      if (this.finished) return;
      const phase = this.phase;
      if (!phase) return;
      if (phase.type === "set") {
        const set = this.currentSet;
        if (this.mode === "motion" && !this.currentAssisted && this.phaseElapsed >= set.repMs * 2 && this.totalCurrentReps === 0) {
          this.enableAssist("no-signal");
        }
        if ((this.mode === "guided" || this.currentAssisted) && set) {
          const expected = Math.min(phase.target, Math.floor(this.phaseElapsed / set.repMs));
          while (this.totalCurrentReps < expected && ((_a2 = this.phase) == null ? void 0 : _a2.type) === "set") this.addRep("guided");
          if (this.finished || this.phase !== phase) return;
        }
        if (this.phaseElapsed >= phase.ms) {
          if (this.mode === "motion" && !this.currentAssisted) this.enableAssist("set-end");
          if (this.mode === "guided" || this.currentAssisted) this.fillCurrentSetGuided();
          if (this.phase !== phase || this.finished) return;
          this.recordCurrentSet(this.mode !== "finger" || this.totalCurrentReps >= phase.target);
          this.advance();
        }
        return;
      }
      if (phase.ms > 0 && this.phaseElapsed >= phase.ms) this.advance();
    }
    addRep(source, tMs) {
      var _a2, _b2;
      const phase = this.phase;
      if (!phase || phase.type !== "set" || this.totalCurrentReps >= phase.target) return;
      const bucket = ["measured", "guided", "finger"].includes(source) ? source : bucketForMode(this.mode);
      this.repCounts[bucket] += 1;
      if (bucket !== "guided") this.repTimes.push(tMs != null ? tMs : this.elapsed);
      (_b2 = (_a2 = this.handlers).onRep) == null ? void 0 : _b2.call(_a2, this.totalCurrentReps, phase.target, { source: bucket, assisted: this.currentAssisted });
      if (this.totalCurrentReps >= phase.target) {
        this.recordCurrentSet(true);
        this.advance();
      }
    }
    completeRep(tMs, source) {
      var _a2;
      if (this.paused || this.finished || this.mode === "guided" || ((_a2 = this.phase) == null ? void 0 : _a2.type) !== "set") return;
      this.addRep(source || bucketForMode(this.mode), tMs);
    }
    enableAssist(reason = "low-confidence") {
      var _a2, _b2;
      if (this.mode !== "motion" || this.currentAssisted) return;
      this.assisted = true;
      this.currentAssisted = true;
      (_b2 = (_a2 = this.handlers).onAssist) == null ? void 0 : _b2.call(_a2, reason);
    }
    fillCurrentSetGuided() {
      var _a2, _b2;
      const target = ((_a2 = this.phase) == null ? void 0 : _a2.target) || 0;
      while (this.totalCurrentReps < target && ((_b2 = this.phase) == null ? void 0 : _b2.type) === "set") this.addRep("guided");
    }
    completeCurrentSet() {
      var _a2;
      if (this.paused || this.finished || ((_a2 = this.phase) == null ? void 0 : _a2.type) !== "set" || this.mode !== "guided") return;
      this.fillCurrentSetGuided();
    }
    recordCurrentSet(completed) {
      var _a2, _b2;
      const phase = this.phase;
      if (!phase || phase.type !== "set") return;
      const set = this.currentSet;
      const result = {
        id: set.id,
        label: set.label,
        kind: set.kind,
        target: phase.target,
        reps: this.totalCurrentReps,
        measuredReps: this.repCounts.measured,
        guidedReps: this.repCounts.guided,
        fingerReps: this.repCounts.finger,
        repTimes: [...this.repTimes],
        mode: this.mode,
        assisted: this.currentAssisted,
        completed
      };
      this.setResults.push(result);
      if (completed) this.completedSets += 1;
      (_b2 = (_a2 = this.handlers).onSetComplete) == null ? void 0 : _b2.call(_a2, result);
      this.repCounts = { measured: 0, guided: 0, finger: 0 };
      this.repTimes = [];
      this.currentAssisted = false;
    }
    advance() {
      var _a2, _b2;
      this.phaseIndex += 1;
      this.phaseElapsed = 0;
      if (this.phaseIndex >= this.phases.length) {
        this.finish();
        return;
      }
      (_b2 = (_a2 = this.handlers).onPhase) == null ? void 0 : _b2.call(_a2, this.phase);
      if (this.phase.type === "report") this.finish();
    }
    enterPhase() {
      var _a2, _b2, _c2;
      if (this.phase) (_b2 = (_a2 = this.handlers).onPhase) == null ? void 0 : _b2.call(_a2, this.phase);
      if (((_c2 = this.phase) == null ? void 0 : _c2.type) === "report") this.finish();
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
        this.pausedAt = void 0;
      } else if (Number.isFinite(now)) {
        this.wallAnchor = now;
      }
    }
    stop() {
      var _a2;
      if (this.finished) return;
      if (((_a2 = this.phase) == null ? void 0 : _a2.type) === "set") this.recordCurrentSet(false);
      this.earlyExit = true;
      this.finish();
    }
    finish() {
      var _a2, _b2;
      if (this.finished) return;
      this.finished = true;
      (_b2 = (_a2 = this.handlers).onFinish) == null ? void 0 : _b2.call(_a2, this.getReport());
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
        lessonId: this.lesson.id,
        customer: this.lesson.customer,
        lessonNumber: this.lesson.number || 1,
        title: this.lesson.title,
        trackTitle: this.lesson.trackTitle,
        bodyMode: this.lesson.bodyMode || "standing",
        mode: this.mode,
        assisted: this.assisted,
        completedSets: this.completedSets,
        totalSets: this.totalSets,
        totalReps: this.setResults.reduce((sum, set) => sum + set.reps, 0),
        measuredReps,
        guidedReps,
        fingerReps,
        rhythmCv: cvWeight >= 5 ? cvSum / cvWeight : null,
        sets: this.setResults.map((set) => ({ ...set, repTimes: [...set.repTimes] })),
        earlyExit: this.earlyExit,
        customerLine: this.lesson.lines.customer,
        coachLine: this.earlyExit ? "\u4ECA\u5929\u5230\u8FD9\u91CC\uFF0C\u4E5F\u5F88\u597D\u3002\u4E0B\u6B21\u4E0D\u7528\u8865\uFF0C\u76F4\u63A5\u518D\u6765\u3002" : this.lesson.lines.coach,
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      };
    }
  };

  // src/lesson/audioClock.js
  function nextGridTime(now, startTime, bpm = 100, subdivision = 2, minLead = 0.012) {
    if (![now, startTime, bpm, subdivision].every(Number.isFinite) || bpm <= 0 || subdivision <= 0) return now;
    const grid = 60 / bpm / subdivision;
    const index = Math.max(0, Math.ceil((now + minLead - startTime) / grid));
    return startTime + index * grid;
  }

  // src/lesson/musicSpec.js
  var CHORDS = [
    [146.83, 174.61, 220],
    [146.83, 174.61, 220],
    [116.54, 146.83, 174.61],
    [130.81, 164.81, 196],
    [146.83, 174.61, 220],
    [174.61, 220, 261.63],
    [130.81, 164.81, 196],
    [110, 138.59, 164.81]
  ];
  function arrangeBeat(index, { resting = false, layers = 0, variant = 1 } = {}) {
    const beat = index % 4;
    const bar = Math.floor(index / 4) % CHORDS.length;
    const chord = CHORDS[bar];
    const events = [];
    if (beat === 0) {
      events.push({ type: "pad", freqs: chord, level: resting ? MUSIC_SPEC.pad.restLevel : MUSIC_SPEC.pad.level });
      if (bar % 2 === 0) events.push({ type: "ep", freq: chord[1] * 2, delay: 0.08 });
      if (layers >= 3) events.push({ type: "pad", freqs: chord.map((f) => f * 2), level: MUSIC_SPEC.pad.layer3Level, kind: "strings" });
    }
    if (variant >= 2 && beat === 2) events.push({ type: "ep", freq: chord[2] * 2, delay: 0.08 });
    if (!resting) {
      events.push({ type: "click", freq: beat === 0 ? MUSIC_SPEC.click.beat0Freq : MUSIC_SPEC.click.otherFreq, level: beat === 0 ? MUSIC_SPEC.click.beat0Level : MUSIC_SPEC.click.otherLevel });
      if (layers >= 1) {
        if (beat === 0 || beat === 2) events.push({ type: "kick" });
        if (beat === 0) events.push({ type: "bass", freq: chord[0] / 2, level: 0.5 });
        if (beat === 2) events.push({ type: "bass", freq: chord[0] * 0.75, level: 0.38 });
      }
      if (layers >= 2) {
        if (beat === 2) events.push({ type: "snare" });
        events.push({ type: "hat", level: beat % 2 ? MUSIC_SPEC.hat.offLevel : MUSIC_SPEC.hat.onLevel });
      }
    }
    if (!resting) {
      for (const note of melodyFor(beat, bar, layers, variant)) {
        events.push({ type: "ep", freq: note.freq, delay: note.delay, melody: true, level: note.level });
      }
    }
    return events;
  }
  var SEMI = { C: 0, "C#": 1, D: 2, "D#": 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, "A#": 10, B: 11 };
  function noteHz(name) {
    const m = /^([A-G]#?)(\d)$/.exec(name);
    const semis = SEMI[m[1]] + (Number(m[2]) + 1) * 12;
    return 440 * 2 ** ((semis - 69) / 12);
  }
  function melodyFor(beat, bar, layers, variant) {
    const out = [];
    const lvl = MUSIC_SPEC.melody.level;
    const hookUp = variant >= 3 ? 2 : 1;
    if (bar === 4 && layers >= 1) {
      const shift = variant >= 2 && variant < 3 ? 0.3 : 0;
      const hook = [
        { beat: 0, name: "D5", delay: 0.1 },
        { beat: 1, name: "F5", delay: 0.06 },
        { beat: 2, name: "E5", delay: 0.06 },
        { beat: 3, name: "C5", delay: 0.04 }
      ];
      for (const n of hook) {
        if (n.beat === beat) out.push({ freq: noteHz(n.name) * hookUp, delay: n.delay + shift, level: lvl });
      }
      if (variant >= 3 && beat === 1) out.push({ freq: noteHz("D5"), delay: 0.36, level: lvl * 0.55 });
    }
    if ((bar === 0 || bar === 2 || bar === 6) && beat >= 2) {
      const answer = bar === 2 ? [{ beat: 2, name: "D5" }, { beat: 3, name: "F5" }] : bar === 6 ? [{ beat: 2, name: "E5" }, { beat: 3, name: "D5" }] : [{ beat: 2, name: "A4" }, { beat: 3, name: "C5" }];
      for (const n of answer) {
        if (n.beat === beat) out.push({ freq: noteHz(n.name), delay: 0.12, level: lvl * 0.72 });
      }
    }
    if (bar === 7 && layers >= 2) {
      const cadence = [
        { beat: 0, name: "A4", delay: 0.1 },
        { beat: 1, name: "C#5", delay: 0.06 },
        { beat: 2, name: "D5", delay: 0.06 }
      ];
      for (const n of cadence) {
        if (n.beat === beat) out.push({ freq: noteHz(n.name) * hookUp, delay: n.delay, level: lvl });
      }
    }
    return out;
  }
  var MUSIC_SPEC = {
    bpm: 100,
    noiseSeed: 20261127,
    masterGain: 0.72,
    musicBusGain: 0.8,
    sfxBusGain: 0.85,
    restMusicGain: 0.38,
    transformMusicGain: 0.18,
    pad: {
      level: 0.052,
      restLevel: 0.035,
      duration: 2.35,
      attack: 0.1,
      type: "sine",
      layer3Level: 0.025,
      layer3Type: "triangle",
      detuneSpread: 3
    },
    ep: {
      // lo-fi 电钢：正弦主体 + 三角波泛音的柔润质感（修正：纯三角波太单薄）
      level: 0.045,
      overtoneLevel: 0.016,
      attack: 0.012,
      decay: 0.9,
      lowpass: 1600,
      type: "sine"
    },
    melody: {
      // 主旋律声部电平（相对 ep.level）：旋律要"浮"在和弦上，但 lo-fi 不许刺耳
      level: 0.036,
      decay: 1.15,
      // 旋律音符比伴奏电钢延音更长，钩住动机线条
      lowpass: 2200
      // 旋律滤波稍开，比伴奏亮一点点
    },
    vinyl: {
      // lo-fi 的灵魂：黑胶噪（高通白噪声循环垫，极低电平持续在场）
      level: 8e-3,
      highpass: 1e3
    },
    click: {
      attackLevel: 1,
      // level 参数直接为峰值
      decay: 0.055,
      freqDrop: 0.72,
      freqDropTime: 0.045,
      type: "triangle",
      beat0Freq: 1040,
      otherFreq: 780,
      beat0Level: 0.022,
      otherLevel: 0.012
    },
    kick: {
      startFreq: 150,
      endFreq: 52,
      sweepTime: 0.13,
      peak: 0.23,
      attack: 5e-3,
      decay: 0.2
    },
    bass: {
      lowpass: 500,
      attack: 0.015,
      decay: 0.5,
      // 修正：0.32s 太短，贝斯在节拍间断气，律动撑不起来
      levelScale: 0.3,
      type: "triangle"
    },
    snare: {
      bandpass: 1500,
      peak: 0.16,
      // 升压：单级带通对白噪声衰减大，0.07 在完整混音里听不见
      decay: 0.14
    },
    hat: {
      highpass: 5e3,
      decay: 0.045,
      offLevel: 0.024,
      onLevel: 0.014
    },
    rep: {
      measuredFreq: 880,
      guidedFreq: 660,
      level: 0.032
    },
    cue: {
      upFreq: 980,
      downFreq: 620,
      level: 0.025
    },
    layerChord: {
      freqs: [587.33, 880],
      duration: 0.35,
      level: 0.04,
      type: "triangle"
    },
    transform: {
      gapSeconds: 0.6,
      // 留一拍空白后解决（神圣不可侵犯：任何增强只能加在解决之后）
      pad: { freqs: [146.83, 185, 220], duration: 2.3, level: 0.075, type: "sine" },
      resolve: { freqs: [293.66, 369.99, 440], duration: 2.2, level: 0.035, type: "triangle", delay: 0.05 },
      // v3 增强（全部在空白拍之后，不碰 gap）：
      arpeggioSpread: 0.06,
      // 解决和弦分解进入：头带是一格一格戴好的，和弦也是
      sub: { freq: 73.42, duration: 2.4, level: 0.05, attack: 0.35, delay: 0.1 },
      // D2 暖底：落地的重量感
      shimmer: { freq: 1174.66, duration: 1.7, level: 0.018, attack: 0.5, delay: 1.05 }
      // D6 微光：它睁开眼的那一下
    }
  };

  // src/lesson/audio.js
  var LessonAudio = class {
    constructor(bpm = 100, { voice = true, muted = false, variant = 1 } = {}) {
      this.bpm = bpm;
      this.variant = variant;
      this.ctx = null;
      this.master = null;
      this.musicBus = null;
      this.sfxBus = null;
      this.noiseBuffer = null;
      this.layers = [true, false, false, false];
      this.running = false;
      this.muted = muted;
      this.voiceEnabled = voice;
      this.transforming = false;
      this.resting = false;
      this.timer = null;
      this.beatIndex = 0;
      this.nextTime = 0;
      this.startTime = 0;
      this.available = true;
    }
    async start() {
      try {
        const miniGame = typeof tt !== "undefined" && typeof tt.getAudioContext === "function";
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!miniGame && !AudioContextClass) throw new Error("Web Audio unavailable");
        this.ctx = miniGame ? tt.getAudioContext() : new AudioContextClass();
        await Promise.race([
          Promise.resolve(this.ctx.resume ? this.ctx.resume() : null),
          new Promise((resolve) => setTimeout(resolve, 400))
        ]);
        if (this.ctx.state && this.ctx.state !== "running") throw new Error("AudioContext \u672A\u83B7\u5F97\u64AD\u653E\u6743\u9650");
        const compressor = this.ctx.createDynamicsCompressor ? this.ctx.createDynamicsCompressor() : null;
        if (compressor) {
          compressor.threshold.value = -12;
          compressor.knee.value = 12;
          compressor.ratio.value = 8;
          compressor.attack.value = 3e-3;
          compressor.release.value = 0.2;
        }
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 1e-4 : 0.72;
        this.musicBus = this.ctx.createGain();
        this.sfxBus = this.ctx.createGain();
        this.musicBus.gain.value = 0.8;
        this.sfxBus.gain.value = 0.85;
        this.musicBus.connect(this.master);
        this.sfxBus.connect(this.master);
        if (compressor) this.master.connect(compressor).connect(this.ctx.destination);
        else this.master.connect(this.ctx.destination);
        this.noiseBuffer = this.createNoise();
        this.running = true;
        this.nextTime = this.ctx.currentTime + 0.12;
        this.startTime = this.nextTime;
        this.beatIndex = 0;
        this.startVinyl();
        this.timer = setInterval(() => this.schedule(), 25);
        this.schedule();
      } catch (error) {
        this.available = false;
        this.running = false;
        console.warn("\u97F3\u9891\u4E0D\u53EF\u7528\uFF0C\u5DF2\u5207\u6362\u89C6\u89C9\u8282\u62CD\u3002", error);
      }
    }
    createNoise() {
      const length = this.ctx.sampleRate;
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let seed = 20261127;
      for (let i = 0; i < length; i++) {
        seed = seed * 1664525 + 1013904223 >>> 0;
        data[i] = seed / 4294967295 * 2 - 1;
      }
      return buffer;
    }
    schedule() {
      if (!this.running || !this.ctx || this.transforming) return;
      if (this.ctx.state && this.ctx.state !== "running") return;
      while (this.nextTime < this.ctx.currentTime + 0.12) {
        this.scheduleBeat(this.beatIndex, this.nextTime);
        this.beatIndex += 1;
        this.nextTime += 60 / this.bpm;
      }
    }
    scheduleBeat(index, time) {
      const layers = this.layers[3] ? 3 : this.layers[2] ? 2 : this.layers[1] ? 1 : 0;
      for (const ev of arrangeBeat(index, { resting: this.resting, layers, variant: this.variant })) {
        const t = time + (ev.delay || 0);
        if (ev.type === "pad") this.chord(t, ev.freqs, MUSIC_SPEC.pad.duration, ev.level, ev.kind === "strings" ? "triangle" : "sine", this.musicBus);
        else if (ev.type === "ep") this.electricPiano(t, ev.freq, ev.melody ? MUSIC_SPEC.melody : null, ev.level);
        else if (ev.type === "click") this.click(t, ev.freq, ev.level);
        else if (ev.type === "kick") this.kick(t);
        else if (ev.type === "bass") this.bass(t, ev.freq, ev.level);
        else if (ev.type === "snare") this.snare(t);
        else if (ev.type === "hat") this.hat(t, ev.level);
      }
    }
    electricPiano(time, frequency, voice = null, levelOverride = null) {
      if (!this.ctx) return;
      const base = levelOverride != null ? levelOverride : MUSIC_SPEC.ep.level;
      const decay0 = voice ? voice.decay : MUSIC_SPEC.ep.decay;
      const lp = voice ? voice.lowpass : MUSIC_SPEC.ep.lowpass;
      for (const [type, level, decayScale] of [["sine", base, 1], ["triangle", base * 0.36, 0.8]]) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();
        osc.type = type;
        osc.frequency.value = frequency;
        filter.type = "lowpass";
        filter.frequency.value = lp;
        const decay = decay0 * decayScale;
        gain.gain.setValueAtTime(1e-4, time);
        gain.gain.exponentialRampToValueAtTime(level, time + MUSIC_SPEC.ep.attack);
        gain.gain.exponentialRampToValueAtTime(1e-4, time + decay);
        osc.connect(filter).connect(gain).connect(this.musicBus);
        osc.start(time);
        osc.stop(time + decay + 0.05);
      }
    }
    // 黑胶噪循环垫：lo-fi 灵魂，极低电平持续在场
    startVinyl() {
      if (!this.ctx || !this.noiseBuffer || this.vinylSource) return;
      const source = this.ctx.createBufferSource();
      source.buffer = this.noiseBuffer;
      source.loop = true;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.value = MUSIC_SPEC.vinyl.highpass;
      const gain = this.ctx.createGain();
      gain.gain.value = MUSIC_SPEC.vinyl.level;
      source.connect(filter).connect(gain).connect(this.musicBus);
      source.start();
      this.vinylSource = source;
    }
    chord(time, frequencies, duration, level, type, bus = this.musicBus, attack = 0.1) {
      if (!this.ctx || !bus) return;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(1e-4, time);
      gain.gain.exponentialRampToValueAtTime(Math.max(level, 2e-4), time + attack);
      gain.gain.exponentialRampToValueAtTime(1e-4, time + duration);
      gain.connect(bus);
      for (const frequency of frequencies) {
        const osc = this.ctx.createOscillator();
        osc.type = type;
        osc.frequency.value = frequency;
        osc.detune.value = (frequency % 3 - 1) * 3;
        osc.connect(gain);
        osc.start(time);
        osc.stop(time + duration + 0.05);
      }
    }
    click(time, frequency = 880, level = 0.03) {
      if (!this.ctx || !this.sfxBus) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(frequency, time);
      osc.frequency.exponentialRampToValueAtTime(frequency * 0.72, time + 0.045);
      gain.gain.setValueAtTime(level, time);
      gain.gain.exponentialRampToValueAtTime(1e-4, time + 0.055);
      osc.connect(gain).connect(this.sfxBus);
      osc.start(time);
      osc.stop(time + 0.06);
    }
    // 量化到最近的半拍网格（design §9.3：每个有效动作一个短音，量化到拍）
    quantizeTime(subdivision = 2) {
      if (!this.ctx) return 0;
      const now = this.ctx.currentTime;
      return nextGridTime(now, this.startTime, this.bpm, subdivision);
    }
    rep(source = "measured") {
      if (!this.ctx) return;
      this.click(this.quantizeTime(2), source === "guided" ? 660 : 880, 0.032);
    }
    cue(up = false) {
      if (!this.ctx) return;
      this.click(this.quantizeTime(2), up ? 980 : 620, 0.025);
    }
    kick(time) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(150, time);
      osc.frequency.exponentialRampToValueAtTime(52, time + 0.13);
      gain.gain.setValueAtTime(1e-4, time);
      gain.gain.exponentialRampToValueAtTime(0.23, time + 5e-3);
      gain.gain.exponentialRampToValueAtTime(1e-4, time + 0.2);
      osc.connect(gain).connect(this.musicBus);
      osc.start(time);
      osc.stop(time + 0.21);
    }
    bass(time, frequency, level) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = MUSIC_SPEC.bass.type;
      osc.frequency.value = frequency;
      filter.type = "lowpass";
      filter.frequency.value = MUSIC_SPEC.bass.lowpass;
      gain.gain.setValueAtTime(1e-4, time);
      gain.gain.exponentialRampToValueAtTime(level * MUSIC_SPEC.bass.levelScale, time + MUSIC_SPEC.bass.attack);
      gain.gain.exponentialRampToValueAtTime(1e-4, time + MUSIC_SPEC.bass.decay);
      osc.connect(filter).connect(gain).connect(this.musicBus);
      osc.start(time);
      osc.stop(time + MUSIC_SPEC.bass.decay + 0.03);
    }
    snare(time) {
      if (!this.noiseBuffer) return;
      const source = this.ctx.createBufferSource();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      source.buffer = this.noiseBuffer;
      filter.type = "bandpass";
      filter.frequency.value = 1500;
      gain.gain.setValueAtTime(0.07, time);
      gain.gain.exponentialRampToValueAtTime(1e-4, time + 0.12);
      source.connect(filter).connect(gain).connect(this.musicBus);
      source.start(time);
      source.stop(time + 0.13);
    }
    hat(time, level) {
      if (!this.noiseBuffer) return;
      const source = this.ctx.createBufferSource();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      source.buffer = this.noiseBuffer;
      filter.type = "highpass";
      filter.frequency.value = 5e3;
      gain.gain.setValueAtTime(level, time);
      gain.gain.exponentialRampToValueAtTime(1e-4, time + 0.045);
      source.connect(filter).connect(gain).connect(this.musicBus);
      source.start(time);
      source.stop(time + 0.05);
    }
    addLayer(index) {
      if (index < 1 || index > 3) return;
      this.layers[index] = true;
      if (this.ctx) this.chord(this.ctx.currentTime + 0.02, [587.33, 880], 0.35, 0.04, "triangle", this.sfxBus);
    }
    setResting(resting) {
      this.resting = resting;
      if (this.ctx && this.musicBus) {
        this.musicBus.gain.setTargetAtTime(resting ? 0.38 : 0.8, this.ctx.currentTime, 0.12);
      }
    }
    say(text3) {
      if (!this.voiceEnabled || this.muted || !text3 || !("speechSynthesis" in window)) return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text3);
      utterance.lang = "zh-CN";
      utterance.rate = 1.04;
      utterance.pitch = 1;
      utterance.volume = 0.82;
      const voice = speechSynthesis.getVoices().find((item) => {
        var _a2;
        return (_a2 = item.lang) == null ? void 0 : _a2.toLowerCase().startsWith("zh");
      });
      if (voice) utterance.voice = voice;
      if (this.ctx && this.musicBus) {
        this.musicBus.gain.setTargetAtTime(0.35, this.ctx.currentTime, 0.03);
        utterance.onend = utterance.onerror = () => {
          if (this.ctx && this.musicBus) this.musicBus.gain.setTargetAtTime(this.resting ? 0.38 : 0.8, this.ctx.currentTime, 0.2);
        };
      }
      speechSynthesis.speak(utterance);
    }
    pause() {
      var _a2, _b2;
      if ("speechSynthesis" in window) speechSynthesis.pause();
      try {
        (_b2 = (_a2 = this.ctx) == null ? void 0 : _a2.suspend) == null ? void 0 : _b2.call(_a2);
      } catch {
      }
    }
    resume() {
      const ctx2 = this.ctx;
      if (ctx2 == null ? void 0 : ctx2.resume) {
        Promise.resolve(ctx2.resume()).then(() => {
          if (this.ctx === ctx2) this.nextTime = ctx2.currentTime + 0.08;
        }).catch(() => {
        });
      }
      if ("speechSynthesis" in window) speechSynthesis.resume();
    }
    toggleMute() {
      this.muted = !this.muted;
      if (this.muted && "speechSynthesis" in window) speechSynthesis.cancel();
      if (this.ctx && this.master) this.master.gain.setTargetAtTime(this.muted ? 1e-4 : 0.72, this.ctx.currentTime, 0.04);
      return this.muted;
    }
    transform() {
      var _a2;
      if (!this.ctx || !this.running || this.transforming) return;
      this.transforming = true;
      if ("speechSynthesis" in window) speechSynthesis.cancel();
      const now = this.ctx.currentTime;
      const T = MUSIC_SPEC.transform;
      this.chord(now + T.gapSeconds, T.pad.freqs, T.pad.duration, T.pad.level, T.pad.type, this.sfxBus);
      T.resolve.freqs.forEach((freq, i) => {
        this.chord(
          now + T.gapSeconds + T.resolve.delay + i * (T.arpeggioSpread || 0),
          [freq],
          T.resolve.duration,
          T.resolve.level,
          T.resolve.type,
          this.sfxBus
        );
      });
      if (T.sub) this.chord(now + T.gapSeconds + T.sub.delay, [T.sub.freq], T.sub.duration, T.sub.level, "sine", this.sfxBus, T.sub.attack);
      if (T.shimmer) this.chord(now + T.gapSeconds + T.shimmer.delay, [T.shimmer.freq], T.shimmer.duration, T.shimmer.level, "sine", this.sfxBus, T.shimmer.attack);
      this.musicBus.gain.setTargetAtTime(0.18, now, 0.2);
      try {
        (_a2 = this.vinylSource) == null ? void 0 : _a2.stop(now + 0.4);
      } catch {
      }
      this.vinylSource = null;
    }
    stop() {
      if (this.timer) clearInterval(this.timer);
      this.timer = null;
      this.running = false;
      if ("speechSynthesis" in window) speechSynthesis.cancel();
      if (!this.ctx) return;
      const ctx2 = this.ctx;
      try {
        this.master.gain.setTargetAtTime(1e-4, ctx2.currentTime, 0.04);
      } catch {
      }
      this.ctx = null;
      if (typeof tt !== "undefined" && typeof tt.getAudioContext === "function") return;
      setTimeout(() => {
        if (ctx2.state !== "closed") ctx2.close().catch(() => {
        });
      }, 180);
    }
  };

  // src/render/pixel.js
  var DEFAULT_COLORS = { 1: "#1A1F33", 2: "#FFD9B8", 3: "#FF7A45", 4: "#10131F" };
  var cache = /* @__PURE__ */ new Map();
  function drawSprite(ctx2, sprite, x, y, scale2, colors = DEFAULT_COLORS) {
    for (let row = 0; row < sprite.length; row++) {
      for (let col = 0; col < sprite[row].length; col++) {
        const color = colors[sprite[row][col]];
        if (color) {
          ctx2.fillStyle = color;
          ctx2.fillRect(Math.round(x + col * scale2), Math.round(y + row * scale2), Math.ceil(scale2), Math.ceil(scale2));
        }
      }
    }
  }
  function drawSpriteCached(ctx2, sprite, x, y, scale2, colors = DEFAULT_COLORS, key = "", opts = null) {
    var _a2, _b2;
    if (typeof document === "undefined") {
      drawSprite(ctx2, sprite, x, y, scale2, colors);
      return;
    }
    const cacheKey = `${key}:${scale2}:${Object.values(colors).join(",")}`;
    let image = cache.get(cacheKey);
    if (image === void 0) {
      try {
        image = document.createElement("canvas");
        image.width = Math.ceil(Math.max(...sprite.map((row) => row.length)) * scale2);
        image.height = Math.ceil(sprite.length * scale2);
        drawSprite(image.getContext("2d"), sprite, 0, 0, scale2, colors);
        cache.set(cacheKey, image);
      } catch {
        image = null;
        cache.set(cacheKey, null);
      }
    }
    if (!image) {
      drawSprite(ctx2, sprite, x, y, scale2, colors);
      return;
    }
    if (opts && (opts.sx !== 1 || opts.sy !== 1)) {
      const sx = (_a2 = opts.sx) != null ? _a2 : 1;
      const sy = (_b2 = opts.sy) != null ? _b2 : 1;
      const w = image.width * sx;
      const h = image.height * sy;
      const dx = x + (image.width - w) / 2;
      const dy = y + (image.height - h);
      ctx2.drawImage(image, Math.round(dx), Math.round(dy), Math.round(w), Math.round(h));
      return;
    }
    ctx2.drawImage(image, Math.round(x), Math.round(y));
  }

  // src/lesson/sprites.js
  var CUSTOMER_IDLE = [
    "................................",
    "................................",
    "...........11111111.............",
    "..........1444444441............",
    ".........144444444441...........",
    ".........1444444444411..........",
    "........144444444444411.........",
    "........144444444444441.........",
    "........144222222222441.........",
    "........142222222222241.........",
    "........142244222244241.........",
    "........142222222222241.........",
    "........142222442222241.........",
    ".........1422222222241..........",
    ".........1142222222411..........",
    "...........112222211............",
    "..........13333333331...........",
    ".........1333333333331..........",
    "........133333333333331.........",
    "........132333333333231.........",
    "........132333333333231.........",
    "........132333333333231.........",
    "........112333333333211.........",
    "..........13333333331...........",
    "..........15555555551...........",
    "..........15515551551...........",
    "..........15515551551...........",
    "..........1551...1551...........",
    "..........1551...1551...........",
    "..........1551...1551...........",
    ".........11771...17711..........",
    "................................"
  ];
  var CUSTOMER_SQUAT_DOWN = [
    "................................",
    "................................",
    "................................",
    "................................",
    ".............11111111...........",
    "............1444444441..........",
    "...........144444444441.........",
    "...........1444444444411........",
    "..........144444444444411.......",
    "..........144444444444441.......",
    "..........144222222222441.......",
    "..........142222222222241.......",
    "..........142244222244241.......",
    "..........142222222222241.......",
    "..........142222442222241.......",
    "...........1422222222241........",
    "...........1142222222411........",
    ".............112222211..........",
    ".........1113333333333111.......",
    "........132113333333311231......",
    "........132213333333312231......",
    "........11221333333312211.......",
    "..........1115555555111.........",
    "........11555515515555511.......",
    "........15551..151..15551.......",
    ".......11551...151...15511......",
    ".......1551....151....1551......",
    "......11551....151....15511.....",
    "......11771....151....17711.....",
    "......11771...17771...17711.....",
    "......1111....11111....1111.....",
    "................................"
  ];
  var CUSTOMER_MARCH_L = [
    "................................",
    "................................",
    "...........11111111.............",
    "..........1444444441............",
    ".........144444444441...........",
    ".........1444444444411..........",
    "........144444444444411.........",
    "........144444444444441.........",
    "........144222222222441.........",
    "........142222222222241.........",
    "........142244222244241.........",
    "........142222222222241.........",
    "........142222442222241.........",
    ".........1422222222241..........",
    ".........1142222222411..........",
    "...........112222211............",
    "..........13333333331...........",
    ".........1333333333331..........",
    "........133333333333331.........",
    ".......1132333333333231.........",
    ".......1321333333333132.........",
    ".......1321333333333132.........",
    ".......1121333333333112.........",
    "..........13333333331...........",
    "..........15555555551...........",
    ".........1155555555551..........",
    "........11555555555551..........",
    "........15551....15551..........",
    "........1771.....1551...........",
    "...................1551.........",
    "...................1771.........",
    "................................"
  ];
  var CUSTOMER_MARCH_R = [
    "................................",
    "................................",
    "...........11111111.............",
    "..........1444444441............",
    ".........144444444441...........",
    ".........1444444444411..........",
    "........144444444444411.........",
    "........144444444444441.........",
    "........144222222222441.........",
    "........142222222222241.........",
    "........142244222244241.........",
    "........142222222222241.........",
    "........142222442222241.........",
    ".........1422222222241..........",
    ".........1142222222411..........",
    "...........112222211............",
    "..........13333333331...........",
    ".........1333333333331..........",
    "........133333333333331.........",
    "........1323333333332311........",
    ".........2313333333331231.......",
    ".........2313333333331231.......",
    ".........2113333333331211.......",
    "..........13333333331...........",
    "..........15555555551...........",
    "..........15555555555511........",
    "..........155555555555511.......",
    "..........15551....15551........",
    "...........1551.....1771........",
    ".........1551...................",
    ".........1771...................",
    "................................"
  ];
  var CUSTOMER_COLORS = {
    1: "#2A2030",
    2: "#FFD9B8",
    3: "#FF8A5B",
    4: "#33221F",
    5: "#4B5A8A",
    6: "#FFD166",
    7: "#241F2E"
  };
  var LAZY1_IDLE = [
    "........................................",
    "........................................",
    "........................................",
    "........................................",
    "........................................",
    "........................................",
    "........................................",
    "........................................",
    "........................................",
    "........................................",
    "..............11111111111111............",
    "...........1116666666666666111..........",
    ".........11666666666666666666611........",
    "........1666666666666666666666661.......",
    ".......166666666666666666666666661......",
    "......16666666666666666666666666661.....",
    "......16666888666666666666888666661.....",
    "......16668822866666666668822866661.....",
    "......16666666666666666666666666661.....",
    "......16666666666666666666666666661.....",
    "......16666666666222222226666666661.....",
    "......16666666662222222222666666661.....",
    "......16666666666222222226666666661.....",
    "......16666666666622222666666666661.....",
    "......16666666666666666666666666661.....",
    "......16666666666666666666666666661.....",
    "......16666666666666666666666666661.....",
    "......11666666666666666666666666611.....",
    ".......116666666666666666666666611......",
    "........1116666666666666666666611.......",
    "..........111166666666666666111.........",
    "..............11111111111111............"
  ];
  var LAZY2_IDLE = [
    "........................................",
    "........................................",
    "........................................",
    "........................................",
    "........................................",
    ".............1111111111111..............",
    "...........116666666666666611...........",
    "..........16666666666666666661..........",
    ".........16666666666666666666661........",
    "........1666666666666666666666661.......",
    "........1666688666666666688666661.......",
    "........1666822866666666822866661.......",
    "........1666822866666666822866661.......",
    "........1666666666666666666666661.......",
    "........1666666666666666666666661.......",
    "........1666666662266666226666661.......",
    "........1666666666222222666666661.......",
    ".........166666666666666666666661.......",
    ".........166666666666666666666661.......",
    ".........116666666666666666666611.......",
    "..........1166666666666666666611........",
    "...........11166666666666666111.........",
    ".............1116666666666111...........",
    ".............1666666666666661...........",
    ".............1666666666666661...........",
    "..............11666666666611............",
    "...............116611661166.............",
    "................1661..1661..............",
    "................1661..1661..............",
    "...............11661..16611.............",
    "................111....111..............",
    "........................................"
  ];
  var LAZY2_BAND = LAZY2_IDLE.map((row, i) => {
    if (i === 15) return "........1666666662266666226666661.......";
    return row;
  });
  var LAZY2_MARCH_L = LAZY2_IDLE.map((row, i) => {
    if (i === 27) return "...............11661166................";
    if (i === 28) return "................1661...................";
    if (i === 29) return "...............11661...................";
    return row;
  });
  var LAZY2_MARCH_R = LAZY2_IDLE.map((row, i) => {
    if (i === 27) return "................11661166...............";
    if (i === 28) return "....................1661...............";
    if (i === 29) return "...................11661...............";
    return row;
  });
  var LAZY3_IDLE = [
    "........................................",
    "........................................",
    "........................................",
    "........................................",
    "............111111111111111.............",
    "...........144444444444444441...........",
    "..........14444444444444444441..........",
    ".........114444111444444444444411.......",
    "........1666666666666666666666661.......",
    ".......166666666666666666666666661......",
    ".......166666666666666666666666661......",
    "......16666666666666666666666666661.....",
    "......16666888666666666668886666661.....",
    "......16668822866666666688228666661.....",
    "......16668822866666666688228666661.....",
    "......16666666666666666666666666661.....",
    "......16666666666666666666666666661.....",
    "......16666666626666666626666666661.....",
    "......16666666622666666226666666661.....",
    "......16666666662222222266666666661.....",
    "......16666666666666666666666666661.....",
    "......16666666666666666666666666661.....",
    "......11666666666666666666666666611.....",
    ".......116666666666666666666666611......",
    "........1116666666666666666666111.......",
    "..........111666666666666666111.........",
    "............11166666666666111...........",
    ".............1666666666666661...........",
    ".............116666666666611............",
    "..............1166116611661.............",
    "..............11661..16611..............",
    "...............111....111..............."
  ];
  var LAZY3_MARCH_L = LAZY3_IDLE.map((row, i) => {
    if (i === 30) return "..............11661166................";
    if (i === 31) return "...............1661...................";
    return row;
  });
  var LAZY3_MARCH_R = LAZY3_IDLE.map((row, i) => {
    if (i === 30) return "...............11661166...............";
    if (i === 31) return "..................1661................";
    return row;
  });
  var LAZY_COLORS = {
    1: "#2A1B3D",
    2: "#3A2445",
    3: "#B58AD9",
    4: "#FFD166",
    6: "#76549A",
    8: "#FFF4DE"
  };
  var LAZY3_COLORS = {
    ...LAZY_COLORS,
    6: "#8E68B4",
    1: "#392847"
  };
  var CUSTOMER_SETS = {
    idle: CUSTOMER_IDLE,
    squatDown: CUSTOMER_SQUAT_DOWN,
    marchL: CUSTOMER_MARCH_L,
    marchR: CUSTOMER_MARCH_R
  };
  var LAZY_SETS = {
    1: { idle: LAZY1_IDLE, marchL: LAZY1_IDLE, marchR: LAZY1_IDLE, colors: LAZY_COLORS },
    2: { idle: LAZY2_IDLE, marchL: LAZY2_MARCH_L, marchR: LAZY2_MARCH_R, colors: LAZY_COLORS },
    3: { idle: LAZY3_IDLE, marchL: LAZY3_MARCH_L, marchR: LAZY3_MARCH_R, colors: LAZY3_COLORS }
  };
  function eyeClusters(matrix) {
    const cells = [];
    matrix.forEach((row, r) => {
      for (let c = 0; c < row.length; c++) if (row[c] === "8") cells.push([r, c]);
    });
    if (!cells.length) return [];
    cells.sort((a, b) => a[1] - b[1]);
    const clusters = [[cells[0]]];
    for (const cell of cells.slice(1)) {
      const last = clusters[clusters.length - 1];
      if (cell[1] - last[last.length - 1][1] >= 4) clusters.push([cell]);
      else last.push(cell);
    }
    return clusters.map((cluster) => {
      const rows = cluster.map(([r]) => r);
      const cols = cluster.map(([, c]) => c);
      return {
        r0: Math.min(...rows),
        r1: Math.max(...rows),
        c0: Math.min(...cols),
        c1: Math.max(...cols)
      };
    });
  }
  function writeRows(matrix, edits) {
    return matrix.map((row, r) => {
      if (!edits.has(r)) return row;
      const chars = row.split("");
      for (const [c, ch] of edits.get(r)) chars[c] = ch;
      return chars.join("");
    });
  }
  function fillEyeRegion(matrix, box, fill, pad = 1) {
    const edits = /* @__PURE__ */ new Map();
    for (let r = Math.max(0, box.r0 - pad); r <= Math.min(matrix.length - 1, box.r1 + pad); r++) {
      if (!edits.has(r)) edits.set(r, /* @__PURE__ */ new Map());
      for (let c = Math.max(0, box.c0 - pad); c <= Math.min(matrix[r].length - 1, box.c1 + pad); c++) {
        if (matrix[r][c] === "8" || matrix[r][c] === "2") edits.get(r).set(c, fill);
      }
    }
    return writeRows(matrix, edits);
  }
  function makeBlink(matrix) {
    let out = matrix;
    for (const box of eyeClusters(matrix)) {
      out = fillEyeRegion(out, { r0: box.r0 - 1, r1: box.r1 + 1, c0: box.c0, c1: box.c1 }, "6", 0);
    }
    return out;
  }
  function makeLook(matrix, dx) {
    if (!dx) return matrix;
    const boxes = eyeClusters(matrix);
    if (!boxes.length) return matrix;
    const contents = boxes.map((box) => {
      const rows = [];
      for (let r = box.r0; r <= box.r1; r++) rows.push(matrix[r].slice(box.c0, box.c1 + 1));
      return rows;
    });
    let out = matrix;
    for (const box of boxes) {
      out = fillEyeRegion(out, { r0: box.r0, r1: box.r1, c0: box.c0 - 1, c1: box.c1 + 1 }, "6", 0);
    }
    const edits = /* @__PURE__ */ new Map();
    boxes.forEach((box, bi) => {
      const rows = contents[bi];
      rows.forEach((rowStr, ri) => {
        const r = box.r0 + ri;
        if (!edits.has(r)) edits.set(r, /* @__PURE__ */ new Map());
        for (let ci = 0; ci < rowStr.length; ci++) {
          const ch = rowStr[ci];
          if (ch === "8" || ch === "2") {
            const c = box.c0 + ci + dx;
            if (c >= 0 && c < matrix[r].length) edits.get(r).set(c, ch);
          }
        }
      });
    });
    return writeRows(out, edits);
  }
  var LAZY_EYES = {};
  for (const stage of [1, 2, 3]) {
    const base = LAZY_SETS[stage].idle;
    LAZY_EYES[stage] = {
      center: base,
      blink: makeBlink(base),
      lookL: makeLook(base, -1),
      lookR: makeLook(base, 1)
    };
  }
  var COACH32 = [
    "................................",
    "................................",
    ".............1111111............",
    "............122222221...........",
    "...........12222222221..........",
    "...........12422222421..........",
    "...........12222222221..........",
    "...........12224422221..........",
    "...........12222222221..........",
    "............122222221...........",
    ".............1222221............",
    "...........13333333331..........",
    "..........1333333333331.........",
    ".........133333333333331........",
    ".........132333333333231........",
    ".........132333333333231........",
    ".........132333333333231........",
    ".........112333333333211........",
    "...........13333333331..........",
    "...........14444444441..........",
    "...........14414441441..........",
    "...........14414441441..........",
    "...........1441...1441..........",
    "...........1441...1441..........",
    "...........1441...1441..........",
    "..........11441...14411.........",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................"
  ];
  var COACH_COLORS = {
    1: "#1A1F33",
    2: "#FFD9B8",
    3: "#FFD166",
    4: "#10131F"
  };
  var COACH_CHEER = (() => {
    const rows = COACH32.map((r) => r.split(""));
    for (let r = 13; r <= 17; r++) {
      for (let c = 0; c < 32; c++) {
        if (rows[r][c] === "2" && (c <= 12 || c >= 19)) rows[r][c] = "3";
      }
    }
    const arms = [
      // [row, col] 左臂（画面左）
      [13, 9],
      [13, 10],
      [12, 8],
      [12, 9],
      [11, 7],
      [11, 8],
      [10, 6],
      [10, 7],
      [13, 21],
      [13, 22],
      [12, 22],
      [12, 23],
      [11, 23],
      [11, 24],
      [10, 24],
      [10, 25]
      // 右臂
    ];
    for (const [r, c] of arms) rows[r][c] = "3";
    rows[9][5] = "2";
    rows[9][6] = "2";
    rows[9][25] = "2";
    rows[9][26] = "2";
    return rows.map((r) => r.join(""));
  })();

  // src/render/particles.js
  var GRAVITY = 260;
  var Particles = class {
    constructor(capacity = 220) {
      this.capacity = capacity;
      this.x = new Float32Array(capacity);
      this.y = new Float32Array(capacity);
      this.vx = new Float32Array(capacity);
      this.vy = new Float32Array(capacity);
      this.life = new Float32Array(capacity);
      this.maxLife = new Float32Array(capacity);
      this.size = new Float32Array(capacity);
      this.gravity = new Float32Array(capacity);
      this.color = new Array(capacity);
      this.shape = new Array(capacity);
      this.count = 0;
      this.cursor = 0;
      this.seed = 20261130;
    }
    rand() {
      this.seed = this.seed * 1664525 + 1013904223 >>> 0;
      return this.seed / 4294967295;
    }
    spawn(x, y, options = {}) {
      var _a2, _b2, _c2, _d2, _e2, _f, _g;
      const i = this.cursor;
      this.cursor = (this.cursor + 1) % this.capacity;
      this.count = Math.min(this.count + 1, this.capacity);
      this.x[i] = x;
      this.y[i] = y;
      this.vx[i] = (_a2 = options.vx) != null ? _a2 : 0;
      this.vy[i] = (_b2 = options.vy) != null ? _b2 : 0;
      this.maxLife[i] = this.life[i] = (_c2 = options.life) != null ? _c2 : 0.8;
      this.size[i] = (_d2 = options.size) != null ? _d2 : 3;
      this.gravity[i] = (_e2 = options.gravity) != null ? _e2 : 0;
      this.color[i] = (_f = options.color) != null ? _f : "#FFD166";
      this.shape[i] = (_g = options.shape) != null ? _g : "rect";
    }
    // 动作确认：计数点一小簇星光
    burst(x, y, color = "#FFD166", n = 7, speed = 90) {
      for (let k = 0; k < n; k++) {
        const a = k / n * Math.PI * 2 + this.rand() * 0.5;
        const v = speed * (0.55 + this.rand() * 0.7);
        this.spawn(x, y, {
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v - 40,
          life: 0.5 + this.rand() * 0.35,
          size: 2 + this.rand() * 2.5,
          gravity: GRAVITY * 0.6,
          color,
          shape: "spark"
        });
      }
    }
    // 组完成/毕业：喷泉式彩纸（暖色系，不用闪白）
    confetti(x, y, n = 26) {
      const palette = ["#FFD166", "#63D6A4", "#FF8A5B", "#B58AD9", "#6FCFDF"];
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
          shape: this.rand() > 0.5 ? "rect" : "circle"
        });
      }
    }
    // 转变演出：紫色微光上升（它不再是负担，是向上的东西）
    glowRise(x, y, n = 18) {
      const palette = ["#B58AD9", "#FFD166", "#FFF4DE", "#8E68B4"];
      for (let k = 0; k < n; k++) {
        this.spawn(x + (this.rand() - 0.5) * 90, y + (this.rand() - 0.5) * 40, {
          vx: (this.rand() - 0.5) * 26,
          vy: -30 - this.rand() * 55,
          life: 1.2 + this.rand() * 1.1,
          size: 1.5 + this.rand() * 3,
          gravity: -14,
          // 缓慢向上加速
          color: palette[k % palette.length],
          shape: "circle"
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
        color: "rgba(255,209,102,.5)",
        shape: "circle"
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
    draw(ctx2) {
      let alive = 0;
      for (let i = 0; i < this.capacity; i++) {
        if (this.life[i] <= 0) continue;
        alive++;
        const alpha = Math.min(1, this.life[i] / (this.maxLife[i] * 0.45));
        ctx2.globalAlpha = alpha;
        ctx2.fillStyle = this.color[i];
        const s = this.size[i];
        if (this.shape[i] === "circle") {
          ctx2.beginPath();
          ctx2.arc(this.x[i], this.y[i], s, 0, Math.PI * 2);
          ctx2.fill();
        } else if (this.shape[i] === "spark") {
          const x = this.x[i];
          const y = this.y[i];
          ctx2.fillRect(x - s / 2, y - s / 2, s, s);
          ctx2.fillRect(x - s, y - 0.5, s * 2, 1);
          ctx2.fillRect(x - 0.5, y - s, 1, s * 2);
        } else {
          ctx2.fillRect(this.x[i] - s / 2, this.y[i] - s / 2, s, s);
        }
      }
      ctx2.globalAlpha = 1;
      return alive;
    }
    clear() {
      this.life.fill(0);
      this.count = 0;
      this.cursor = 0;
    }
  };

  // src/lesson/scene.js
  var particles = new Particles(220);
  var dustAccumulator = 0;
  var FONT = '"PingFang SC","Microsoft YaHei",system-ui,sans-serif';
  var C = {
    bg: "#151726",
    panel: "#24283F",
    floor: "#1D2033",
    line: "#373C57",
    text: "#FFF4DE",
    dim: "#B8BDD3",
    yellow: "#FFD166",
    green: "#63D6A4",
    cyan: "#6FCFDF",
    orange: "#FF8A5B",
    purple: "#B58AD9",
    darkPurple: "#76549A",
    red: "#E47A86"
  };
  function roundRect(ctx2, x, y, w, h, r) {
    const radius = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx2.beginPath();
    ctx2.moveTo(x + radius, y);
    ctx2.arcTo(x + w, y, x + w, y + h, radius);
    ctx2.arcTo(x + w, y + h, x, y + h, radius);
    ctx2.arcTo(x, y + h, x, y, radius);
    ctx2.arcTo(x, y, x + w, y, radius);
    ctx2.closePath();
  }
  function text(ctx2, value, x, y, size = 20, color = C.text, weight = "normal", align = "center", maxWidth) {
    ctx2.fillStyle = color;
    ctx2.font = `${weight} ${size}px ${FONT}`;
    ctx2.textAlign = align;
    ctx2.textBaseline = "middle";
    if (maxWidth) ctx2.fillText(String(value), x, y, maxWidth);
    else ctx2.fillText(String(value), x, y);
    ctx2.textBaseline = "alphabetic";
  }
  function wrapped(ctx2, value, x, y, maxWidth, lineHeight, size = 20, color = C.text, weight = "normal") {
    ctx2.font = `${weight} ${size}px ${FONT}`;
    const lines = [];
    let line = "";
    for (const char of String(value)) {
      if (ctx2.measureText(line + char).width > maxWidth && line) {
        lines.push(line);
        line = char;
      } else line += char;
    }
    if (line) lines.push(line);
    lines.slice(0, 3).forEach((item, index) => text(ctx2, item, x, y + index * lineHeight, size, color, weight));
    return lines.length;
  }
  function background(ctx2, now, reduced = false, beatPhase = 0) {
    ctx2.fillStyle = C.bg;
    ctx2.fillRect(0, 0, CANVAS_W, CANVAS_H);
    const beatGlow = reduced ? 0.35 : 0.22 + 0.18 * Math.max(0, Math.cos(beatPhase * Math.PI * 2));
    const glow = ctx2.createRadialGradient(270, 180, 20, 270, 180, 380);
    glow.addColorStop(0, `rgba(255,209,102,${beatGlow})`);
    glow.addColorStop(1, "rgba(255,209,102,0)");
    ctx2.fillStyle = glow;
    ctx2.fillRect(0, 0, CANVAS_W, 610);
    ctx2.fillStyle = "#20243A";
    roundRect(ctx2, 36, 106, 108, 142, 10);
    ctx2.fill();
    ctx2.fillStyle = "#10182B";
    roundRect(ctx2, 45, 115, 90, 122, 6);
    ctx2.fill();
    ctx2.fillStyle = "rgba(111,207,223,.22)";
    for (let i = 0; i < 6; i++) {
      const px = 55 + i * 37 % 70;
      const py = 125 + i * 43 % 90;
      ctx2.fillRect(px, py, 3, 3);
    }
    ctx2.fillStyle = "rgba(111,207,223,.07)";
    ctx2.beginPath();
    ctx2.moveTo(48, 118);
    ctx2.lineTo(132, 118);
    ctx2.lineTo(210, 318);
    ctx2.lineTo(84, 318);
    ctx2.closePath();
    ctx2.fill();
    ctx2.strokeStyle = C.line;
    ctx2.lineWidth = 3;
    ctx2.beginPath();
    ctx2.moveTo(90, 115);
    ctx2.lineTo(90, 237);
    ctx2.moveTo(45, 176);
    ctx2.lineTo(135, 176);
    ctx2.stroke();
    ctx2.fillStyle = C.panel;
    roundRect(ctx2, 396, 126, 104, 48, 8);
    ctx2.fill();
    text(ctx2, "\u6765", 448, 145, 13, C.yellow, "bold");
    text(ctx2, "\u5C31 \u597D", 448, 162, 13, C.yellow, "bold");
    ctx2.strokeStyle = "#0D0F1A";
    ctx2.lineWidth = 3;
    ctx2.beginPath();
    ctx2.moveTo(270, 0);
    ctx2.lineTo(270, 30);
    ctx2.stroke();
    ctx2.fillStyle = "#1A1D30";
    ctx2.beginPath();
    ctx2.moveTo(246, 30);
    ctx2.lineTo(294, 30);
    ctx2.lineTo(284, 52);
    ctx2.lineTo(256, 52);
    ctx2.closePath();
    ctx2.fill();
    ctx2.fillStyle = `rgba(255,209,102,${0.5 + beatGlow * 0.8})`;
    roundRect(ctx2, 262, 52, 16, 7, 3);
    ctx2.fill();
    ctx2.fillStyle = C.floor;
    ctx2.fillRect(0, 318, CANVAS_W, 360);
    ctx2.fillStyle = C.line;
    ctx2.fillRect(0, 318, CANVAS_W, 4);
    ctx2.strokeStyle = "rgba(184,189,211,.10)";
    ctx2.lineWidth = 2;
    for (let x = -80; x < 640; x += 90) {
      ctx2.beginPath();
      ctx2.moveTo(270, 318);
      ctx2.lineTo(x, 600);
      ctx2.stroke();
    }
    ctx2.fillStyle = "rgba(255,138,91,.08)";
    roundRect(ctx2, 80, 290, 250, 48, 12);
    ctx2.fill();
    ctx2.fillStyle = C.panel;
    roundRect(ctx2, 438, 248, 56, 70, 8);
    ctx2.fill();
    ctx2.fillStyle = C.green;
    ctx2.fillRect(464, 232, 5, 22);
    ctx2.fillRect(450, 240, 10, 6);
    ctx2.fillRect(474, 238, 10, 6);
    if (!reduced) {
      const pulse = 0.4 + 0.15 * Math.sin(now / 900);
      ctx2.globalAlpha = pulse;
      ctx2.fillStyle = C.yellow;
      ctx2.fillRect(268, 36, 4, 4);
      ctx2.globalAlpha = 1;
    }
  }
  function customerPose(kind, progress, phaseType) {
    if (phaseType === "set") {
      if (kind === "squat") {
        return progress > 0.12 && progress < 0.78 ? [CUSTOMER_SETS.squatDown, "squat"] : [CUSTOMER_SETS.idle, "idle"];
      }
      const step = Math.floor(progress * 2) % 2;
      return step === 0 ? [CUSTOMER_SETS.marchL, "marchL"] : [CUSTOMER_SETS.marchR, "marchR"];
    }
    return [CUSTOMER_SETS.idle, "idle"];
  }
  function lazyPose(lazySet, kind, progress, phaseType, lazyStage) {
    if (lazyStage < 2 || phaseType !== "set") return [lazySet.idle, "idle"];
    if (kind === "march" || kind === "seated") {
      const step = Math.floor(progress * 2) % 2;
      return step === 0 ? [lazySet.marchL, "marchL"] : [lazySet.marchR, "marchR"];
    }
    return [lazySet.idle, "idle"];
  }
  function lazyEyeFrame(stage, now, repPulse, reduced) {
    const eyes = LAZY_EYES[stage];
    if (!eyes || reduced) return eyes == null ? void 0 : eyes.center;
    const cycle = 3800 + stage * 977 % 1600;
    const phase = now % cycle;
    if (phase < 130) return eyes.blink;
    if (stage === 1 && now % 6e3 > 4900 && now % 6e3 < 5600) return eyes.lookR;
    if (repPulse) return eyes.lookL;
    return eyes.center;
  }
  function characters(ctx2, state2, now, report2 = false) {
    var _a2;
    const session = state2.session;
    const phase = session == null ? void 0 : session.phase;
    const set = session == null ? void 0 : session.currentSet;
    const stage = ((_a2 = state2.lesson) == null ? void 0 : _a2.lazyStage) || 1;
    const lazySet = LAZY_SETS[Math.min(3, stage)] || LAZY_SETS[1];
    const reduced = state2.reducedMotion;
    const cs = report2 ? 4.5 : 4.8;
    const ks = report2 ? 3.2 : 3.6;
    const onShoulder = stage === 1 && !report2 && (phase == null ? void 0 : phase.type) !== "transform";
    const ls = report2 ? 2.1 : onShoulder ? 1.3 : 2.3;
    let customerX = report2 ? 130 : 96;
    let customerY = report2 ? 132 : 138;
    let lazyX = report2 ? 250 : 268;
    let lazyY = report2 ? 158 : 168;
    let coachX = report2 ? 330 : 396;
    let coachY = report2 ? 148 : 178;
    let cPoseKey = "idle";
    let cPose = CUSTOMER_SETS.idle;
    let lPoseKey = "idle";
    let lPose = lazySet.idle;
    const phaseType = phase == null ? void 0 : phase.type;
    let progress = 0;
    if (phaseType === "set" && set) {
      progress = session.phaseElapsed % set.repMs / set.repMs;
      if (!reduced) {
        [cPose, cPoseKey] = customerPose(set.kind, progress, phaseType);
        const lazyP = ((session.phaseElapsed - 240) % set.repMs + set.repMs) % set.repMs / set.repMs;
        [lPose, lPoseKey] = lazyPose(lazySet, set.kind, lazyP, phaseType, stage);
      }
      if (set.customerLead && session.totalCurrentReps >= Math.max(0, (phase.target || 0) - 4) || state2.lesson.customerLeadAll) {
        coachX += 30;
      }
    }
    if (state2.repPulse && stage >= 2 && !reduced) lazyY -= 4;
    if (phaseType === "rest" && !reduced) {
      const breath = Math.sin(Math.min(1, session.phaseElapsed / 6e3) * Math.PI * 2) * 2.5;
      customerY += breath;
      if (!onShoulder) lazyY += breath * 0.7;
    }
    if (!reduced && !report2 && phaseType !== "set" && phaseType !== "transform") {
      const idle = Math.sin(now / 620) * 1.6;
      customerY += idle;
      if (!onShoulder) lazyY += Math.sin(now / 780 + 1.2) * 1.3;
      coachY += Math.sin(now / 700 + 0.5) * 1.2;
    }
    if (onShoulder) {
      lazyX = customerX + 17.5 * cs - 20 * ls;
      lazyY = customerY + 17 * cs - 31 * ls + 2;
      if (cPoseKey === "squat") lazyY += 3 * cs;
    }
    let bandVisible = stage === 3 || report2;
    if (phaseType === "transform") {
      const p = Math.min(1, session.phaseElapsed / 3e3);
      lazyX -= Math.min(1, p * 1.35) * 62;
      lazyY += Math.sin(Math.min(1, p * 1.5) * Math.PI) * 8;
      if (session.phaseElapsed > 1650) bandVisible = true;
      else bandVisible = false;
      [lPose, lPoseKey] = [lazySet.idle, "idle"];
    }
    if (phaseType !== "transform" && !report2) bandVisible = stage === 3;
    ctx2.fillStyle = "rgba(0,0,0,.28)";
    const shadows = [
      [customerX + 16 * cs, customerY + 31 * cs, 15 * cs],
      [coachX + 16 * ks, coachY + 24.5 * ks, 13 * ks]
    ];
    if (!onShoulder) shadows.splice(1, 0, [lazyX + 20 * ls, lazyY + 30.5 * ls, 16 * ls]);
    for (const [sx, sy, rx] of shadows) {
      ctx2.beginPath();
      ctx2.ellipse(sx, sy, rx, rx * 0.16, 0, 0, Math.PI * 2);
      ctx2.fill();
    }
    let lPoseFinal = lPose;
    let lKeyFinal = lPoseKey;
    if (lPoseKey === "idle" && !report2) {
      lPoseFinal = lazyEyeFrame(stage, now, state2.repPulse, reduced) || lPose;
      if (lPoseFinal !== lPose) {
        lKeyFinal = lPoseFinal === LAZY_EYES[stage].blink ? "idle-blink" : lPoseFinal === LAZY_EYES[stage].lookL ? "idle-lookL" : lPoseFinal === LAZY_EYES[stage].lookR ? "idle-lookR" : "idle";
      }
    }
    let squash = null;
    if (!reduced && cPoseKey === "squat") {
      squash = { sx: 1.06, sy: 0.9 };
    } else if (!reduced && phaseType === "set" && (set == null ? void 0 : set.kind) === "squat") {
      const rebound = progress > 0.78 && progress < 0.93;
      if (rebound) squash = { sx: 0.97, sy: 1.045 };
    }
    const cheering = !reduced && !report2 && (phaseType === "setEnd" || phaseType === "transform" || phaseType === "set" && set && state2.repPulse && session.totalCurrentReps >= (phase.target || 99) - 0);
    const coachFrame = cheering ? COACH_CHEER : COACH32;
    const coachKey = cheering ? "coach-cheer" : "coach32";
    drawSpriteCached(ctx2, coachFrame, coachX, coachY, ks, COACH_COLORS, coachKey);
    drawSpriteCached(ctx2, cPose, customerX, customerY, cs, CUSTOMER_COLORS, `customer-${cPoseKey}`, squash);
    drawSpriteCached(ctx2, lPoseFinal, lazyX, lazyY, ls, lazySet.colors, `lazy-s${stage}-${lKeyFinal}`);
    ctx2.fillStyle = "#FFF4DE";
    if (stage === 1 && !report2) {
      ctx2.fillRect(customerX + 21 * cs, customerY + 16 * cs, 2.2 * cs, 7 * cs);
    } else if (!report2) {
      ctx2.fillRect(customerX + 7.5 * cs, customerY + 17 * cs, 2.4 * cs, 9 * cs);
    }
    if (stage === 2 && !report2 && phaseType !== "transform") {
      ctx2.fillStyle = C.yellow;
      ctx2.fillRect(lazyX + 26 * ls, lazyY + 21 * ls, 5.5 * ls, 1.6 * ls);
    }
    if ((bandVisible || report2) && stage < 3) {
      ctx2.fillStyle = C.yellow;
      ctx2.fillRect(lazyX + 12 * ls, lazyY + 10.5 * ls, 17 * ls, 2.2 * ls);
      ctx2.fillRect(lazyX + 28 * ls, lazyY + 9.6 * ls, 2.4 * ls, 3.6 * ls);
    }
  }
  function topBar(ctx2, state2) {
    var _a2;
    const lesson2 = state2.lesson;
    text(ctx2, `${lesson2.customer} \xB7 \u7B2C ${lesson2.number} \u8BFE`, 24, 34, 23, C.text, "bold", "left");
    text(ctx2, lesson2.title, 24, 62, 16, C.dim, "normal", "left");
    const completed = ((_a2 = state2.session) == null ? void 0 : _a2.completedSets) || 0;
    for (let i = 0; i < 3; i++) {
      ctx2.beginPath();
      ctx2.arc(250 + i * 28, 46, 7, 0, Math.PI * 2);
      ctx2.fillStyle = i < completed ? C.green : C.line;
      ctx2.fill();
    }
    ctx2.fillStyle = "rgba(36,40,63,.88)";
    roundRect(ctx2, 414, 22, 102, 38, 12);
    ctx2.fill();
    text(ctx2, MODE_LABELS[state2.mode], 465, 41, 14, state2.mode === "motion" ? C.green : C.dim);
  }
  function home(ctx2, state2, now) {
    text(ctx2, "\u4E00 \u95F4 \u4E0D \u8BC4 \u59FF \u52BF \u7684 \u5065 \u8EAB \u623F", 270, 30, 15, C.dim);
    text(ctx2, "\u52A8\u8D77\u6765\uFF01\u61D2\u60F0\u602A", 270, 82, 43, C.text, "bold");
    text(ctx2, `\u7B2C ${state2.lesson.number} \u8BFE \xB7 ${state2.lesson.title}  /  \u300A${state2.lesson.trackTitle}\u300B`, 270, 124, 20, C.yellow, "bold");
    characters(ctx2, state2, now);
    if (state2.graduated) {
      text(ctx2, "\u{1F393} \u4F60\u548C\u5B83\uFF0C\u90FD\u6BD5\u4E1A\u4E86", 270, 150, 19, C.green, "bold");
      text(ctx2, "\u5B83\u5DF2\u7ECF\u4E0D\u7528\u8C01\u5E26\u4E86\u2014\u2014\u5C31\u50CF\u4F60\u4E00\u6837\u3002", 270, 316, 14, C.dim);
    }
    wrapped(ctx2, `\u963F\u8FB0\uFF1A\u201C${state2.lesson.introCustomer}\u201D`, 270, 334, 470, 26, 18, C.dim);
    wrapped(ctx2, `\u6559\u7EC3\uFF1A\u201C${state2.lesson.introCoach}\u201D`, 270, 368, 470, 26, 18, C.text);
    if (state2.memoryLine) wrapped(ctx2, state2.memoryLine, 270, 416, 470, 22, 15, C.green);
    else text(ctx2, "\u4E00\u5206\u949F\u6B63\u5F0F\u8BAD\u7EC3 \xB7 \u6CA1\u6709\u5931\u8D25 \xB7 \u968F\u65F6\u53EF\u505C", 270, 420, 15, C.dim);
  }
  function ring(ctx2, state2, phase) {
    const radius = 128;
    const cy = 505;
    ctx2.strokeStyle = "rgba(255,209,102,.16)";
    ctx2.lineWidth = 9;
    ctx2.beginPath();
    ctx2.arc(270, cy, radius, 0, Math.PI * 2);
    ctx2.stroke();
    const set = state2.session.currentSet;
    const p = Math.min(1, state2.session.phaseElapsed / phase.ms);
    ctx2.strokeStyle = state2.session.currentAssisted ? C.cyan : C.green;
    ctx2.lineWidth = 9;
    ctx2.beginPath();
    ctx2.arc(270, cy, radius, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2);
    ctx2.stroke();
    if (!state2.reducedMotion) {
      const beatMs = 6e4 / state2.lesson.bpm;
      const beat = state2.session.elapsed % beatMs / beatMs;
      const a = -Math.PI / 2 + beat * Math.PI * 2;
      const beatPulse = 1 + 0.5 * Math.max(0, 1 - beat * 3);
      ctx2.fillStyle = C.yellow;
      ctx2.beginPath();
      ctx2.arc(270 + Math.cos(a) * radius, cy + Math.sin(a) * radius, 5.5 * beatPulse, 0, Math.PI * 2);
      ctx2.fill();
    }
    if (set && phase.type === "set") {
      const repFrac = Math.min(1, set.repMs / phase.ms);
      ctx2.fillStyle = "rgba(255,244,222,.30)";
      const ticks = Math.min(phase.target, 24);
      for (let i = 1; i <= ticks; i++) {
        const a = -Math.PI / 2 + repFrac * i * Math.PI * 2;
        const x1 = 270 + Math.cos(a) * (radius - 7), y1 = cy + Math.sin(a) * (radius - 7);
        const x2 = 270 + Math.cos(a) * (radius + 7), y2 = cy + Math.sin(a) * (radius + 7);
        ctx2.strokeStyle = "rgba(255,244,222,.22)";
        ctx2.lineWidth = 2;
        ctx2.beginPath();
        ctx2.moveTo(x1, y1);
        ctx2.lineTo(x2, y2);
        ctx2.stroke();
      }
    }
  }
  function center(ctx2, state2) {
    const session = state2.session;
    if (!session) return;
    const phase = session.phase;
    const set = session.currentSet;
    if ((phase == null ? void 0 : phase.type) === "intro") {
      text(ctx2, `\u7B2C ${state2.lesson.number} \u8BFE \xB7 ${state2.lesson.title}`, 270, 364, 20, C.dim);
      wrapped(ctx2, state2.lesson.lines.intro, 270, 424, 460, 46, 34, C.text, "bold");
      text(ctx2, "\u4E0D\u7528\u505A\u5BF9\uFF0C\u5148\u5F00\u59CB\u3002", 270, 514, 20, C.dim);
      return;
    }
    if ((phase == null ? void 0 : phase.type) === "prep" && set) {
      text(ctx2, "\u51C6\u5907", 270, 405, 46, C.yellow, "bold");
      text(ctx2, set.label, 270, 468, 30, C.text, "bold");
      text(ctx2, state2.bodyMode === "standing" ? "\u624B\u673A\u63E1\u5728\u80F8\u524D" : "\u6309\u81EA\u5DF1\u7684\u80FD\u529B\u8DDF\u505A", 270, 518, 19, C.dim);
      return;
    }
    if ((phase == null ? void 0 : phase.type) === "set" && set) {
      text(ctx2, set.label, 270, 348, 34, C.text, "bold");
      ring(ctx2, state2, phase);
      text(ctx2, `${session.totalCurrentReps} / ${phase.target}`, 270, 500, state2.repPulse && !state2.reducedMotion ? 94 : 88, state2.repPulse ? C.green : C.yellow, "bold");
      const repProgress = session.phaseElapsed % set.repMs / set.repMs;
      let cue;
      let cueColor = C.text;
      if (session.currentAssisted) {
        cue = "\u5DF2\u6539\u5F15\u5BFC\u8BA1\u6570 \xB7 \u52A8\u4F5C\u4E0D\u7528\u505C";
        cueColor = C.cyan;
      } else if (state2.mode === "finger") {
        cue = set.kind === "march" || set.kind === "seated" ? "\u5DE6\u53F3\u4EA4\u66FF\u70B9\u51FB / A D" : "\u5728\u753B\u9762\u4E0A\u5411\u4E0B\u6ED1";
      } else if (set.kind === "squat") {
        const downPhase = repProgress < 0.5;
        cue = downPhase ? "\u4E0B \u2014\u2014 \u6162\u6162\u8E72" : "\u4E0A \u2014\u2014 \u8D77\u6765\u4E86";
        cueColor = downPhase ? C.text : C.green;
      } else {
        const leftPhase = Math.floor(repProgress * 2) % 2 === 0;
        cue = leftPhase ? "\u5DE6 \u2014\u2014" : "\u2014\u2014 \u53F3";
      }
      text(ctx2, cue, 270, 674, state2.mode === "finger" ? 23 : 27, session.currentAssisted ? C.cyan : cueColor, "bold");
      const leader = set.customerLead && session.totalCurrentReps >= Math.max(0, phase.target - 4) || state2.lesson.customerLeadAll;
      text(ctx2, leader ? "\u963F\u8FB0\u5E26\u62CD" : "\u7B2C " + session.currentSetNumber + " \u7EC4 \xB7 \u4E0D\u7528\u8FFD\u62CD", 270, 724, 18, leader ? C.green : C.dim);
      return;
    }
    if ((phase == null ? void 0 : phase.type) === "setEnd") {
      const result = session.setResults[session.setResults.length - 1];
      text(ctx2, "\u8FD9\u7EC4\u5230\u4E86", 270, 422, 40, C.green, "bold");
      text(ctx2, result ? `${result.label} \xB7 ${result.reps}/${result.target}` : "", 270, 482, 23, C.text);
      if ((result == null ? void 0 : result.guidedReps) > 0 && (result == null ? void 0 : result.measuredReps) > 0) text(ctx2, `\u5B9E\u6D4B ${result.measuredReps} \xB7 \u5F15\u5BFC ${result.guidedReps}`, 270, 522, 17, C.cyan);
      return;
    }
    if ((phase == null ? void 0 : phase.type) === "rest") {
      breathing(ctx2, state2);
      return;
    }
    if ((phase == null ? void 0 : phase.type) === "transform") {
      const copy = session.phaseElapsed < 700 ? "\u5B83\u4F4E\u5934\u770B\u4E86\u770B\u81EA\u5DF1" : session.phaseElapsed < 1600 ? "\u5B83\u8BD5\u7740\u8DDF\u4E86\u4E00\u6B21" : session.phaseElapsed < 2300 ? "\u5934\u5E26\uFF0C\u6234\u597D\u4E86" : "\u4E0D\u662F\u88AB\u6253\u8D25\uFF0C\u662F\u613F\u610F\u4E00\u8D77\u7EC3";
      text(ctx2, copy, 270, 420, copy.length > 12 ? 23 : 32, C.yellow, "bold");
      text(ctx2, "\u4ECA\u5929\uFF0C\u4E00\u8D77\u52A8\u4E86\u3002", 270, 474, 20, C.dim);
    }
  }
  function breathing(ctx2, state2) {
    const t = state2.session.phaseElapsed % 6e3;
    const inhale = t < 2e3;
    const p = inhale ? t / 2e3 : 1 - (t - 2e3) / 4e3;
    const radius = 70 + Math.max(0, Math.min(1, p)) * 32;
    text(ctx2, "\u4F11\u606F \xB7 \u4E0D\u8BC4\u5206", 270, 354, 21, C.dim);
    ctx2.strokeStyle = "rgba(99,214,164,.20)";
    ctx2.lineWidth = 12;
    ctx2.beginPath();
    ctx2.arc(270, 490, 116, 0, Math.PI * 2);
    ctx2.stroke();
    ctx2.strokeStyle = C.green;
    ctx2.lineWidth = 12;
    ctx2.beginPath();
    ctx2.arc(270, 490, radius, 0, Math.PI * 2);
    ctx2.stroke();
    text(ctx2, inhale ? "\u5438\u6C14" : "\u547C\u6C14", 270, 490, 48, C.text, "bold");
    text(ctx2, "\u4E0D\u7528\u6309\u5C4F\u5E55", 270, 618, 19, C.dim);
  }
  function waveHud(ctx2, state2) {
    const ring2 = state2.signalRing;
    if (!ring2 || ring2.size < 2 || state2.screen !== "playing") return;
    const x = 40, w = 460, y = 764, h = 56;
    const mid = y + h / 2;
    ctx2.fillStyle = "rgba(21,23,38,.72)";
    roundRect(ctx2, x - 8, y - 8, w + 16, h + 16, 10);
    ctx2.fill();
    let maxAbs = 2;
    for (const pt of ring2) maxAbs = Math.max(maxAbs, Math.abs(pt.s));
    maxAbs = Math.min(maxAbs, 12);
    ctx2.strokeStyle = "rgba(255,255,255,.10)";
    ctx2.lineWidth = 1;
    ctx2.beginPath();
    ctx2.moveTo(x, mid);
    ctx2.lineTo(x + w, mid);
    ctx2.stroke();
    if (state2.motionThreshold) {
      const scale3 = h * 0.44 / maxAbs;
      ctx2.strokeStyle = "rgba(255,209,102,.38)";
      ctx2.setLineDash([5, 5]);
      for (const sign of [-1, 1]) {
        const ty = mid - sign * state2.motionThreshold * scale3;
        if (ty > y && ty < y + h) {
          ctx2.beginPath();
          ctx2.moveTo(x, ty);
          ctx2.lineTo(x + w, ty);
          ctx2.stroke();
        }
      }
      ctx2.setLineDash([]);
    }
    const scale2 = h * 0.44 / maxAbs;
    ctx2.strokeStyle = "#63D6A4";
    ctx2.lineWidth = 2;
    ctx2.beginPath();
    for (let i = 0; i < ring2.size; i++) {
      const px = x + i / (ring2.size - 1) * w;
      const py = mid - ring2.at(i).s * scale2;
      if (i === 0) ctx2.moveTo(px, py);
      else ctx2.lineTo(px, py);
    }
    ctx2.stroke();
    for (let i = 0; i < ring2.size; i++) {
      if (!ring2.at(i).hit) continue;
      const px = x + i / (ring2.size - 1) * w;
      ctx2.fillStyle = "rgba(255,209,102,.85)";
      ctx2.fillRect(px - 1.5, y + 2, 3, h - 4);
    }
    text(ctx2, "\u8EAB\u4F53\u4FE1\u53F7", x + 4, y + h + 16, 11, C.dim, "normal", "left");
  }
  function bottom(ctx2, state2) {
    var _a2;
    const phase = (_a2 = state2.session) == null ? void 0 : _a2.phase;
    let title = (phase == null ? void 0 : phase.type) === "rest" ? "\u7AD9\u597D\uFF0C\u6162\u6162\u547C\u5438" : (phase == null ? void 0 : phase.type) === "transform" ? "\u8F6C\u53D8" : "\u5A31\u4E50\u5411\u8FD0\u52A8\u4F53\u9A8C \xB7 \u91CF\u529B\u800C\u884C";
    const compact = state2.mode === "guided" && (phase == null ? void 0 : phase.type) === "set";
    const hasWave = state2.signalRing && state2.signalRing.size > 1 && state2.mode === "motion";
    if (!hasWave) text(ctx2, title, 270, compact ? 770 : 808, 18, C.dim);
    text(ctx2, "\u5982\u6709\u75BC\u75DB\u3001\u5934\u6655\u6216\u6C14\u77ED\uFF0C\u8BF7\u7ACB\u5373\u505C\u6B62", 270, compact ? 798 : hasWave ? 866 : 840, 15, C.dim);
  }
  function report(ctx2, state2, now, forShare = false) {
    const r = state2.report;
    if (!r) return;
    ctx2.fillStyle = "rgba(15,17,28,.78)";
    ctx2.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx2.fillStyle = C.panel;
    roundRect(ctx2, 24, 40, 492, 800, 20);
    ctx2.fill();
    ctx2.strokeStyle = r.earlyExit ? C.line : C.yellow;
    ctx2.lineWidth = 2;
    roundRect(ctx2, 24, 40, 492, 800, 20);
    ctx2.stroke();
    const title = r.earlyExit ? "\u4ECA\u5929\u5230\u8FD9\u91CC" : r.lessonNumber === 3 ? "\u6BD5\u4E1A \xB7 \u6211\u4E5F\u80FD\u5F00\u59CB" : "\u7B2C " + r.lessonNumber + " \u8BFE\u5B8C\u6210";
    text(ctx2, title, 270, 76, 32, r.earlyExit ? C.text : C.yellow, "bold");
    const gradient = ctx2.createLinearGradient(52, 104, 488, 286);
    gradient.addColorStop(0, "#302B50");
    gradient.addColorStop(1, "#60503F");
    ctx2.fillStyle = gradient;
    roundRect(ctx2, 50, 104, 440, 202, 14);
    ctx2.fill();
    characters(ctx2, { ...state2, session: null }, now, true);
    text(ctx2, `\u300A${r.trackTitle}\u300B`, 270, 332, 27, C.yellow, "bold");
    text(ctx2, r.earlyExit ? "\u80FD\u56DE\u6765\uFF0C\u5C31\u5DF2\u7ECF\u5728\u7EE7\u7EED" : "\u4ECA\u5929\uFF0C\u4E00\u8D77\u52A8\u4E86", 270, 378, 29, C.text, "bold");
    const kindTotals = {};
    for (const set of r.sets) kindTotals[set.kind] = (kindTotals[set.kind] || 0) + set.reps;
    const kindNames = { squat: ["\u6DF1\u8E72", "\u6B21"], march: ["\u8E0F\u6B65", "\u6B65"], seated: ["\u5750\u59FF\u52A8\u4F5C", "\u6B21"] };
    const countText = Object.entries(kindTotals).map(([kind, count]) => {
      const [label, unit] = kindNames[kind] || [kind, "\u6B21"];
      return `${label} ${count} ${unit}`;
    }).join(" \xB7 ");
    text(ctx2, countText || "\u4ECA\u5929\uFF0C\u6765\u8FC7\u4E86", 270, 424, 23, C.text, "bold", "center", 420);
    const measured = Object.values(r.measuredReps).reduce((a, b) => a + b, 0);
    const guided = Object.values(r.guidedReps).reduce((a, b) => a + b, 0);
    const finger = Object.values(r.fingerReps).reduce((a, b) => a + b, 0);
    const source = r.mode === "finger" ? `\u5B89\u9759\u8DDF\u62CD ${finger} \u6B21` : r.mode === "guided" ? `\u81EA\u4E3B\u8DDF\u7EC3 \xB7 \u81EA\u6211\u8BB0\u5F55 ${guided} \u6B21` : `\u5B9E\u6D4B ${measured}${guided ? ` \xB7 \u5F15\u5BFC ${guided}` : ""}`;
    text(ctx2, source, 270, 462, 18, r.assisted ? C.cyan : C.dim);
    ctx2.fillStyle = "rgba(21,23,38,.6)";
    roundRect(ctx2, 50, 486, 440, 66, 12);
    ctx2.fill();
    const rowY = 534;
    const rowW = 132;
    r.sets.slice(0, 3).forEach((set, i) => {
      const cx = 116 + i * 154;
      ctx2.beginPath();
      ctx2.arc(cx - rowW / 2 + 10, rowY - 4, 5, 0, Math.PI * 2);
      ctx2.fillStyle = set.completed ? C.green : C.line;
      ctx2.fill();
      text(ctx2, set.label, cx - rowW / 2 + 24, rowY, 14, C.dim, "normal", "left");
      const parts = [];
      if (set.measuredReps) parts.push(`\u6D4B${set.measuredReps}`);
      if (set.guidedReps) parts.push(`\u5F15${set.guidedReps}`);
      if (set.fingerReps) parts.push(`\u62CD${set.fingerReps}`);
      const detail = parts.length ? parts.join(" ") : `${set.reps}`;
      text(ctx2, `${detail}`, cx + rowW / 2 - 2, rowY, 15, set.completed ? C.text : C.dim, "bold", "right");
      text(ctx2, `/${set.target}`, cx + rowW / 2 + 22, rowY, 12, C.dim, "normal", "right");
    });
    const rhythm = r.rhythmCv == null ? "\u6837\u672C\u4E0D\u8DB3\u65F6\u4E0D\u8BC4\u4EF7\u8282\u594F" : r.rhythmCv <= 0.2 ? "\u8282\u594F\u7A33\uFF0C\u4FDD\u6301\u81EA\u5DF1\u7684\u901F\u5EA6" : "\u6709\u70B9\u6025\u4E5F\u6CA1\u5173\u7CFB\uFF0C\u4E0D\u7528\u8865\u62CD";
    text(ctx2, `\u5B8C\u6210 ${r.completedSets}/${r.totalSets} \u7EC4 \xB7 ${r.mode === "guided" ? "\u4E0D\u8BC4\u4EF7\u8282\u594F" : rhythm}`, 270, 508, 13, C.dim);
    wrapped(ctx2, `\u963F\u8FB0\uFF1A\u201C${r.customerLine}\u201D`, 270, 584, 416, 28, 20, C.text, "bold");
    wrapped(ctx2, `\u6559\u7EC3\uFF1A\u201C${r.coachLine}\u201D`, 270, 650, 416, 26, 17, C.dim);
    if (r.earlyExit) text(ctx2, "\u6CA1\u6709\u5931\u8D25\u3002\u4E0B\u6B21\u4E0D\u7528\u8865\uFF0C\u76F4\u63A5\u518D\u6765\u3002", 270, 710, 17, C.green);
    else if (r.lessonNumber === 3) text(ctx2, "\u6BD5\u4E1A\u4E0D\u662F\u7ED3\u675F\uFF0C\u662F\u4F60\u80FD\u5E26\u81EA\u5DF1\u5F00\u59CB\u3002", 270, 710, 17, C.green);
    else text(ctx2, `${new Date(r.createdAt).toLocaleDateString("zh-CN")} \xB7 \u8BB0\u5F55\u53EA\u4FDD\u5B58\u5728\u672C\u673A`, 270, 710, 15, C.dim);
    text(ctx2, "\u5A31\u4E50\u5411\u8FD0\u52A8\u4F53\u9A8C \xB7 \u4E0D\u63D0\u4F9B\u59FF\u52BF\u3001\u5065\u5EB7\u6216\u533B\u7597\u5EFA\u8BAE", 270, 744, 11, C.dim);
    if (forShare) text(ctx2, "\u52A8\u8D77\u6765\uFF01\u61D2\u60F0\u602A \xB7 wenye9556.github.io/lazyfit-game", 270, 814, 12, C.dim);
  }
  function beatPhaseOf(state2, now) {
    var _a2;
    const beatMs = 6e4 / (((_a2 = state2.lesson) == null ? void 0 : _a2.bpm) || 100);
    const t = state2.session && state2.screen !== "home" ? state2.session.elapsed : now % 6e4;
    return t % beatMs / beatMs;
  }
  function drawLesson(ctx2, state2, now = performance.now()) {
    if (state2.lastFrameNow != null) particles.update((now - state2.lastFrameNow) / 1e3);
    state2.lastFrameNow = now;
    if (!state2.reducedMotion && state2.screen !== "report") {
      dustAccumulator += 1;
      if (dustAccumulator >= 22) {
        dustAccumulator = 0;
        particles.dust(CANVAS_W, 620);
      }
    }
    const beatPhase = beatPhaseOf(state2, now);
    ctx2.clearRect(0, 0, CANVAS_W, CANVAS_H);
    background(ctx2, now, state2.reducedMotion, beatPhase);
    if (state2.screen === "home") {
      home(ctx2, state2, now);
      particles.draw(ctx2);
      return;
    }
    if (state2.screen === "report" && state2.report) {
      report(ctx2, state2, now);
      return;
    }
    topBar(ctx2, state2);
    characters(ctx2, state2, now);
    center(ctx2, state2);
    waveHud(ctx2, state2);
    bottom(ctx2, state2);
    particles.draw(ctx2);
    if (state2.stopHoldProgress > 0) {
      ctx2.fillStyle = "rgba(255,255,255,.14)";
      roundRect(ctx2, 120, 884, 300, 8, 4);
      ctx2.fill();
      ctx2.fillStyle = C.yellow;
      roundRect(ctx2, 120, 884, 300 * state2.stopHoldProgress, 8, 4);
      ctx2.fill();
    }
    if (state2.screen === "countdown") {
      ctx2.fillStyle = "rgba(10,12,20,.66)";
      ctx2.fillRect(0, 0, CANVAS_W, CANVAS_H);
      text(ctx2, String(state2.countdownValue), 270, 430, 120, C.yellow, "bold");
      text(ctx2, "\u51C6\u5907\u7EE7\u7EED", 270, 520, 22, C.dim);
    }
    if (state2.screen === "preflight") {
      text(ctx2, "\u5148\u8BA9\u624B\u673A\u8BA4\u8BC6\u4F60\u7684\u52A8\u4F5C", 270, 360, 28, C.text, "bold");
      text(ctx2, "\u4E0D\u7528\u8E72\u6DF1\uFF0C\u4E5F\u4E0D\u9700\u8981\u8DF3", 270, 402, 19, C.dim);
    }
  }

  // src/lesson/memory.js
  var KEY = "lazyfit.memory.v2";
  var PREVIOUS_KEY = "lazyfit.memory.v1";
  var EMPTY = () => ({ lessons: {}, completed: {}, settings: {} });
  function read(storage, key) {
    const raw = storage == null ? void 0 : storage.getItem(key);
    if (!raw) return null;
    const data = JSON.parse(raw);
    return data && typeof data === "object" && typeof data.lessons === "object" ? data : null;
  }
  function loadMemory(storage) {
    try {
      const target = storage != null ? storage : globalThis.localStorage;
      const data = read(target, KEY) || read(target, PREVIOUS_KEY);
      if (!data) return EMPTY();
      return {
        lessons: data.lessons || {},
        completed: data.completed || {},
        sessions: data.sessions || 0,
        totalRepsAll: data.totalRepsAll || 0,
        settings: { sound: true, voice: true, reducedMotion: false, ...data.settings || {} }
      };
    } catch {
      return EMPTY();
    }
  }
  function writeMemory(memory2, storage) {
    try {
      const target = storage != null ? storage : globalThis.localStorage;
      target == null ? void 0 : target.setItem(KEY, JSON.stringify(memory2));
      return true;
    } catch {
      return false;
    }
  }
  function saveReport(report2, storage) {
    var _a2;
    const memory2 = loadMemory(storage);
    memory2.lessons[report2.lessonId] = {
      lessonId: report2.lessonId,
      finishedAt: (/* @__PURE__ */ new Date()).toISOString(),
      mode: report2.mode,
      completedSets: report2.completedSets,
      totalSets: report2.totalSets,
      totalReps: report2.totalReps,
      earlyExit: report2.earlyExit,
      stoppedInSet: report2.earlyExit && report2.sets.length ? report2.sets[report2.sets.length - 1].label : null,
      rhythmCv: (_a2 = report2.rhythmCv) != null ? _a2 : null
    };
    memory2.sessions = (memory2.sessions || 0) + 1;
    memory2.totalRepsAll = (memory2.totalRepsAll || 0) + (report2.totalReps || 0);
    if (!report2.earlyExit && report2.completedSets >= report2.totalSets) {
      memory2.completed[report2.lessonId] = true;
    }
    return writeMemory(memory2, storage);
  }
  function saveSettings(settings2, storage) {
    const memory2 = loadMemory(storage);
    memory2.settings = { ...memory2.settings, ...settings2 };
    return writeMemory(memory2, storage);
  }
  function lineFor(last) {
    if (!last) return null;
    if (last.earlyExit && last.stoppedInSet) {
      return `\u4E0A\u6B21\u4F60\u505C\u5728${last.stoppedInSet}\u3002\u4ECA\u5929\u80FD\u4ECE\u54EA\u91CC\u5F00\u59CB\uFF0C\u5C31\u4ECE\u54EA\u91CC\u5F00\u59CB\u3002`;
    }
    if (last.mode === "guided" || last.mode === "finger") {
      return `\u4E0A\u6B21\u4F60\u7528${last.mode === "guided" ? "\u81EA\u4E3B\u8DDF\u7EC3\uFF08\u5B89\u9759\u6A21\u5F0F\uFF09" : "\u5B89\u9759\u8DDF\u62CD\uFF08\u8DDF\u62CD\u6A21\u5F0F\uFF09"}\u5B8C\u6210\u4E86\u8FD9\u4E00\u8BFE\u3002`;
    }
    if (last.totalReps > 0 && last.totalReps < 5) return null;
    if (last.completedSets >= (last.totalSets || 3)) {
      return last.rhythmCv != null && last.rhythmCv > 0.3 ? "\u4E0A\u6B21\u7ED3\u5C3E\u6709\u70B9\u6025\uFF1B\u4ECA\u5929\u4E0D\u7528\u8FFD\u62CD\u3002" : "\u4E0A\u6B21\u4E09\u7EC4\u90FD\u5230\u4E86\uFF0C\u4ECA\u5929\u8FD8\u6309\u4F60\u7684\u901F\u5EA6\u3002";
    }
    return null;
  }
  function memoryIntroLine(memory2, lessonId) {
    var _a2, _b2, _c2, _d2;
    const own = lineFor((_a2 = memory2 == null ? void 0 : memory2.lessons) == null ? void 0 : _a2[lessonId]);
    if (own) return own;
    if (lessonId === "1-2") return lineFor((_b2 = memory2 == null ? void 0 : memory2.lessons) == null ? void 0 : _b2["1-1"]);
    if (lessonId === "1-3") return lineFor((_c2 = memory2 == null ? void 0 : memory2.lessons) == null ? void 0 : _c2["1-2"]) || lineFor((_d2 = memory2 == null ? void 0 : memory2.lessons) == null ? void 0 : _d2["1-1"]);
    return null;
  }

  // src/minigame/ui.js
  var FONT2 = '"PingFang SC","Microsoft YaHei",system-ui,sans-serif';
  var C2 = {
    bg: "#151726",
    panel: "#24283F",
    floor: "#1D2033",
    line: "#373C57",
    text: "#FFF4DE",
    dim: "#B8BDD3",
    yellow: "#FFD166",
    green: "#63D6A4",
    cyan: "#6FCFDF",
    orange: "#FF8A5B",
    red: "#E47A86",
    dark: "#151726"
  };
  function roundRect2(ctx2, x, y, w, h, r) {
    const radius = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx2.beginPath();
    ctx2.moveTo(x + radius, y);
    ctx2.arcTo(x + w, y, x + w, y + h, radius);
    ctx2.arcTo(x + w, y + h, x, y + h, radius);
    ctx2.arcTo(x, y + h, x, y, radius);
    ctx2.arcTo(x, y, x + w, y, radius);
    ctx2.closePath();
  }
  function text2(ctx2, value, x, y, size = 20, color = C2.text, weight = "normal", align = "center", maxWidth) {
    ctx2.fillStyle = color;
    ctx2.font = `${weight} ${size}px ${FONT2}`;
    ctx2.textAlign = align;
    ctx2.textBaseline = "middle";
    if (maxWidth) ctx2.fillText(String(value), x, y, maxWidth);
    else ctx2.fillText(String(value), x, y);
    ctx2.textBaseline = "alphabetic";
  }
  function wrapped2(ctx2, value, x, y, maxWidth, lineHeight, size = 20, color = C2.text, weight = "normal", maxLines = 3) {
    ctx2.font = `${weight} ${size}px ${FONT2}`;
    const lines = [];
    let line = "";
    for (const char of String(value)) {
      if (ctx2.measureText(line + char).width > maxWidth && line) {
        lines.push(line);
        line = char;
      } else {
        line += char;
      }
    }
    if (line) lines.push(line);
    lines.slice(0, maxLines).forEach((item, index) => text2(ctx2, item, x, y + index * lineHeight, size, color, weight));
    return lines.length;
  }
  function buttonBox(ctx2, button, pressedId) {
    const { x, y, w, h, variant = "normal", selected = false, disabled = false, softDisabled = false } = button;
    const pressed = pressedId === button.id;
    const dy = pressed ? 1 : 0;
    ctx2.save();
    if (disabled) ctx2.globalAlpha = 0.42;
    else if (softDisabled) ctx2.globalAlpha = 0.55;
    let fill = C2.panel;
    let border = C2.line;
    let color = C2.text;
    let weight = "normal";
    let lineWidth = 1;
    if (variant === "primary") {
      fill = C2.yellow;
      border = C2.yellow;
      color = C2.dark;
      weight = "bold";
    } else if (variant === "lesson") {
      if (selected) {
        fill = "#3B3742";
        border = C2.yellow;
        lineWidth = 2;
        weight = "bold";
      }
    } else if (variant === "mode") {
      if (selected) {
        fill = C2.yellow;
        border = C2.yellow;
        color = C2.dark;
        weight = "bold";
      }
    } else if (variant === "body") {
      if (selected) {
        fill = C2.green;
        border = C2.green;
        color = C2.dark;
        weight = "bold";
      }
    } else if (variant === "settings") {
      fill = "rgba(36,40,63,.72)";
      color = C2.dim;
    } else if (variant === "stop") {
      border = "#8A626F";
    }
    ctx2.fillStyle = fill;
    roundRect2(ctx2, x, y + dy, w, h, variant === "lesson" ? 10 : 12);
    ctx2.fill();
    ctx2.strokeStyle = border;
    ctx2.lineWidth = lineWidth;
    ctx2.stroke();
    if (variant === "lesson" && selected) {
      ctx2.fillStyle = C2.yellow;
      ctx2.fillRect(x + 2, y + dy + h - 3, w - 4, 3);
    }
    const cx = x + w / 2;
    const cy = y + dy + h / 2;
    if (variant === "lesson") {
      text2(ctx2, button.label, cx, cy - 9, 14, color, weight, "center", w - 10);
      text2(ctx2, button.sub || "", cx, cy + 13, 11, selected ? C2.green : C2.dim, "normal", "center", w - 10);
    } else if (variant === "mode") {
      text2(ctx2, button.label, cx, cy - (button.sub ? 7 : 0), 13, color, weight, "center", w - 8);
      if (button.sub) text2(ctx2, button.sub, cx, cy + 11, 10, selected ? "rgba(21,23,38,.72)" : C2.dim, "normal", "center", w - 8);
    } else if (variant === "primary") {
      text2(ctx2, button.label, cx, cy, 18, color, weight, "center", w - 16);
    } else if (variant === "settings") {
      text2(ctx2, button.label, cx, cy, 12, color, weight, "center", w - 8);
    } else if (variant === "stop") {
      text2(ctx2, button.label, cx, cy, 14, color, weight, "center", w - 10);
    } else {
      text2(ctx2, button.label, cx, cy, 14, color, weight, "center", w - 10);
    }
    ctx2.restore();
  }
  function labelText(ctx2, value, x, y) {
    text2(ctx2, value, x, y, 10, C2.dim, "normal", "left");
  }
  var LESSON_SUBS = { "1-1": "\u5148\u52A8\u4E00\u4E0B", "1-2": "\u6309\u4F60\u7684\u901F\u5EA6", "1-3": "\u6BD5\u4E1A\u8BFE" };
  function homeButtons(state2) {
    const completed = state2.completed || {};
    const lessons = ["1-1", "1-2", "1-3"].map((id, index) => {
      const lesson2 = state2.lessons.find((item) => item.id === id);
      return {
        id: `lesson:${id}`,
        variant: "lesson",
        x: 24 + index * 166,
        y: 463,
        w: 160,
        h: 66,
        selected: state2.lesson.id === id,
        label: `0${lesson2.number} ${lesson2.title}`,
        sub: completed[id] ? "\u2713 \u5DF2\u5B8C\u6210" : LESSON_SUBS[id]
      };
    });
    const modes = [
      { id: "mode:guided", label: "\u81EA\u4E3B\u8DDF\u7EC3", sub: "" },
      { id: "mode:motion", label: "\u771F\u5B9E\u52A8\u4F5C", sub: "\u5C0F\u6E38\u620F\u7248\u672A\u5F00\u653E", softDisabled: true },
      { id: "mode:finger", label: "\u5B89\u9759\u8DDF\u62CD", sub: "" }
    ].map((item, index) => ({
      ...item,
      variant: "mode",
      x: 24 + index * 166,
      y: 553,
      w: 160,
      h: 48,
      selected: state2.mode === item.id.slice(5)
    }));
    const bodies = [
      { id: "body:standing", label: "\u7AD9\u7ACB" },
      { id: "body:lowImpact", label: "\u4F4E\u51B2\u51FB" },
      { id: "body:seated", label: "\u5750\u59FF" }
    ].map((item, index) => ({
      ...item,
      variant: "body",
      x: 24 + index * 166,
      y: 624,
      w: 160,
      h: 40,
      selected: state2.bodyMode === item.id.slice(5)
    }));
    const settings2 = [
      { id: "setting:sound", label: `\u58F0\u97F3\uFF1A${state2.muted ? "\u5173" : "\u5F00"}` },
      { id: "setting:voice", label: "\u8BED\u97F3\uFF1A\u65E0", softDisabled: true },
      { id: "setting:motion", label: `\u52A8\u6548\uFF1A${state2.reducedMotion ? "\u51CF\u5F31" : "\u6807\u51C6"}` },
      { id: "setting:about", label: "\u5173\u4E8E" }
    ].map((item, index) => ({
      ...item,
      variant: "settings",
      x: 24 + index * 125,
      y: 802,
      w: 117,
      h: 38
    }));
    return {
      lessons,
      modes,
      bodies,
      settings: settings2,
      start: {
        id: "start",
        variant: "primary",
        x: 24,
        y: 732,
        w: 492,
        h: 54,
        label: `\u5F00\u59CB\u7B2C ${state2.lesson.number} \u8BFE \xB7 ${state2.lesson.title}`
      },
      captionY: 674,
      visitsY: 704,
      labels: [
        ["\u8BFE\u7A0B", 26, 453],
        ["\u8F93\u5165", 26, 543],
        ["\u6D3B\u52A8\u65B9\u5F0F", 26, 614]
      ]
    };
  }
  function trainingButtons(state2) {
    var _a2;
    const active = state2.screen === "playing";
    const buttons = [
      { id: "pause", variant: "normal", x: 24, y: 902, w: 120, h: 44, label: "\u6682\u505C", disabled: !active },
      { id: "mute", variant: "normal", x: 152, y: 902, w: 120, h: 44, label: state2.muted ? "\u5F00\u58F0" : "\u9759\u97F3" },
      { id: "stop", variant: "stop", x: 280, y: 902, w: 236, h: 44, label: "\u6309\u4F4F\u505C\u6B62", disabled: !active }
    ];
    const session = state2.session;
    const showConfirm = active && state2.mode === "guided" && ((_a2 = session == null ? void 0 : session.phase) == null ? void 0 : _a2.type) === "set";
    if (showConfirm) {
      buttons.push({
        id: "confirm",
        variant: "primary",
        x: 24,
        y: 810,
        w: 492,
        h: 48,
        label: "\u5B8C\u6210\u672C\u7EC4\uFF08\u81EA\u6211\u8BB0\u5F55\uFF09"
      });
    }
    return { buttons, showConfirm };
  }
  function pauseButtons() {
    return [
      { id: "resume", variant: "primary", x: 110, y: 360, w: 320, h: 56, label: "\u51C6\u5907\u597D\uFF0C\u7EE7\u7EED" },
      { id: "restart", variant: "normal", x: 110, y: 428, w: 320, h: 50, label: "\u91CD\u65B0\u5F00\u59CB\u672C\u8BFE" },
      { id: "home", variant: "normal", x: 110, y: 490, w: 320, h: 48, label: "\u56DE\u9996\u9875" }
    ];
  }
  function reportButtons(state2) {
    var _a2;
    const hasNext = state2.nextLessonAvailable && !((_a2 = state2.report) == null ? void 0 : _a2.earlyExit);
    return [
      {
        id: "next",
        variant: "primary",
        x: 24,
        y: 782,
        w: 492,
        h: 50,
        label: hasNext ? "\u4E0B\u4E00\u8BFE" : "\u56DE\u9996\u9875"
      },
      { id: "retry", variant: "normal", x: 24, y: 842, w: 240, h: 44, label: "\u518D\u7EC3\u4E00\u6B21" },
      { id: "share", variant: "normal", x: 276, y: 842, w: 240, h: 44, label: "\u5206\u4EAB\u7ED9\u670B\u53CB" },
      { id: "report-home", variant: "settings", x: 24, y: 896, w: 492, h: 44, label: "\u56DE\u9996\u9875" }
    ];
  }
  function buttonsFor(state2) {
    if (state2.screen === "home") {
      const layout = homeButtons(state2);
      return [...layout.lessons, ...layout.modes, ...layout.bodies, ...layout.settings, layout.start];
    }
    if (state2.screen === "playing" || state2.screen === "countdown") return trainingButtons(state2).buttons;
    if (state2.screen === "paused") return pauseButtons();
    if (state2.screen === "report") return reportButtons(state2);
    return [];
  }
  function hitButton(buttons, point) {
    for (let i = buttons.length - 1; i >= 0; i--) {
      const b = buttons[i];
      if (point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h) return b;
    }
    return null;
  }
  function drawHomeUI(ctx2, state2, pressedId) {
    const layout = homeButtons(state2);
    for (const [label, x, y] of layout.labels) labelText(ctx2, label, x, y);
    for (const b of [...layout.lessons, ...layout.modes, ...layout.bodies, ...layout.settings, layout.start]) {
      buttonBox(ctx2, b, pressedId);
    }
    wrapped2(ctx2, state2.modeCaption, 270, layout.captionY, 480, 16, 12, C2.dim, "normal", 2);
    if (state2.totalSessions > 1) {
      text2(ctx2, `\u4F60\u5DF2\u7ECF\u6765\u8FC7 ${state2.totalSessions} \u6B21 \xB7 \u6BCF\u4E00\u6B21\u90FD\u7B97\u6570`, 270, layout.visitsY, 12, C2.green);
    }
  }
  function drawTrainingUI(ctx2, state2, pressedId) {
    for (const b of trainingButtons(state2).buttons) buttonBox(ctx2, b, pressedId);
  }
  function drawPauseUI(ctx2, state2, pressedId) {
    ctx2.fillStyle = "rgba(15,17,28,.84)";
    ctx2.fillRect(0, 0, 540, 960);
    text2(ctx2, "\u5148\u6B47\u4E00\u4E0B", 270, 300, 40, C2.text, "bold");
    text2(ctx2, "\u5DF2\u6682\u505C\u3002\u51C6\u5907\u597D\u518D\u7EE7\u7EED\u3002", 270, 336, 14, C2.dim);
    for (const b of pauseButtons()) buttonBox(ctx2, b, pressedId);
  }
  function drawReportUI(ctx2, state2, pressedId) {
    ctx2.fillStyle = "rgba(15,17,28,.94)";
    ctx2.fillRect(0, 770, 540, 190);
    for (const b of reportButtons(state2)) buttonBox(ctx2, b, pressedId);
  }
  function drawStatus(ctx2, state2, now) {
    if (!state2.statusMessage) return;
    if (state2.statusUntil !== Infinity && now >= state2.statusUntil) return;
    if (state2.screen === "home") {
      wrapped2(ctx2, state2.statusMessage, 270, 858, 480, 16, 12, C2.dim, "normal", 2);
      return;
    }
    ctx2.font = `normal 13px ${FONT2}`;
    const lines = [];
    let line = "";
    for (const char of state2.statusMessage) {
      if (ctx2.measureText(line + char).width > 420 && line) {
        lines.push(line);
        line = char;
      } else {
        line += char;
      }
    }
    if (line) lines.push(line);
    const height = 20 + lines.length * 18;
    ctx2.fillStyle = "rgba(21,23,38,.94)";
    roundRect2(ctx2, 40, 84, 460, height, 12);
    ctx2.fill();
    ctx2.strokeStyle = C2.line;
    ctx2.lineWidth = 1;
    ctx2.stroke();
    lines.slice(0, 2).forEach((item, index) => {
      text2(ctx2, item, 270, 84 + 14 + index * 18, 13, C2.text);
    });
  }
  function drawUI(ctx2, state2, now, pressedId) {
    if (state2.screen === "home") drawHomeUI(ctx2, state2, pressedId);
    else if (state2.screen === "playing" || state2.screen === "countdown") drawTrainingUI(ctx2, state2, pressedId);
    else if (state2.screen === "paused") drawPauseUI(ctx2, state2, pressedId);
    else if (state2.screen === "report") drawReportUI(ctx2, state2, pressedId);
    drawStatus(ctx2, state2, now);
  }

  // src/minigame/main.js
  bootstrapPlatform();
  var canvas = isDouyin ? tt.createCanvas() : null;
  if (!canvas) throw new Error("\u6296\u97F3\u5C0F\u6E38\u620F\u8FD0\u884C\u65F6\u672A\u627E\u5230 tt.createCanvas");
  var ctx = canvas.getContext("2d");
  var pixelRatio = 1;
  var scale = 1;
  var offsetX = 0;
  var offsetY = 0;
  var memory = loadMemory();
  var settings = memory.settings || {};
  var state = {
    screen: "home",
    mode: "guided",
    bodyMode: "standing",
    lessons: LESSONS,
    lesson: getLessonVariant(LESSONS[0]),
    session: null,
    report: null,
    audio: null,
    muted: settings.sound === false,
    voice: false,
    reducedMotion: Boolean(settings.reducedMotion),
    countdownUntil: 0,
    countdownValue: 3,
    stopHoldStart: 0,
    lastCue: "",
    repPulseStarted: -1e3,
    statusMessage: "",
    statusUntil: 0,
    pressedId: null,
    hiddenPaused: false,
    completed: {},
    graduated: false,
    totalSessions: memory.sessions || 0,
    modeCaption: "",
    memoryLine: null,
    nextLessonAvailable: false,
    audioAvailable: true,
    lastFrameNow: void 0
  };
  var starting = false;
  var lastFrameAt = nowMs();
  var particleClock;
  function nowMs() {
    return typeof performance !== "undefined" && performance.now ? performance.now() : Date.now();
  }
  function showStatus(message, duration = 3200) {
    state.statusMessage = message;
    state.statusUntil = duration === 0 ? Infinity : nowMs() + duration;
  }
  function probe(event, extra = {}) {
    try {
      console.log("[LZ]" + JSON.stringify({
        event,
        screen: state.screen,
        mode: state.mode,
        lessonId: state.lesson.id,
        ...extra
      }));
    } catch {
    }
  }
  function refreshDerived() {
    const saved = loadMemory();
    state.completed = saved.completed || {};
    state.graduated = ["1-1", "1-2", "1-3"].every((id) => state.completed[id]);
    state.totalSessions = saved.sessions || 0;
    state.memoryLine = memoryIntroLine(saved, state.lesson.id);
    state.nextLessonAvailable = Boolean(getNextLesson(state.lesson.id));
    const captions = {
      guided: "\u542C\u7740\u8282\u62CD\u771F\u7684\u505A\u52A8\u4F5C\uFF0C\u505A\u5B8C\u70B9\u201C\u5B8C\u6210\u672C\u7EC4\u201D\u3002\u6CA1\u4F20\u611F\u5668\u4E5F\u80FD\u73A9",
      finger: '\u624B\u6307\u8DDF\u8282\u594F\u70B9\u5C4F\u5E55\uFF08\u6DF1\u8E72\u4E0B\u6ED1\u3001\u8E0F\u6B65\u5DE6\u53F3\u70B9\uFF09\u3002\u662F"\u8DDF\u62CD"\u6210\u7EE9\uFF0C\u4E0D\u7B97\u8BAD\u7EC3',
      motion: "\u771F\u5B9E\u52A8\u4F5C\u68C0\u6D4B\u53EA\u5728\u7F51\u9875\u7248\u5B9E\u9A8C\u5F00\u653E\uFF1B\u5C0F\u6E38\u620F\u7248\u8BF7\u7528\u81EA\u4E3B\u8DDF\u7EC3\u6216\u5B89\u9759\u8DDF\u62CD"
    };
    state.modeCaption = captions[state.mode];
  }
  function setScreen(screen) {
    state.screen = screen;
  }
  function selectLesson(id) {
    state.lesson = getLessonVariant(getLesson(id), state.bodyMode);
    refreshDerived();
  }
  function selectMode(mode) {
    if (mode === "motion") {
      showStatus("\u771F\u5B9E\u52A8\u4F5C\u68C0\u6D4B\u53EA\u5728\u7F51\u9875\u7248\u5B9E\u9A8C\u5F00\u653E\u3002\u5C0F\u6E38\u620F\u7248\u8BF7\u7528\u81EA\u4E3B\u8DDF\u7EC3\u6216\u5B89\u9759\u8DDF\u62CD\u3002", 4200);
      return;
    }
    state.mode = mode;
    refreshDerived();
  }
  function selectBodyMode(bodyMode) {
    state.bodyMode = bodyMode;
    if (bodyMode !== "standing" && state.mode === "motion") state.mode = "guided";
    state.lesson = getLessonVariant(getLesson(state.lesson.id), bodyMode);
    refreshDerived();
    showStatus(bodyMode === "standing" ? "\u7AD9\u7ACB\u8BFE\u7A0B\u3002" : "\u4F4E\u51B2\u51FB/\u5750\u59FF\u8BFE\u7A0B\u4F7F\u7528\u5F15\u5BFC\u8BA1\u6570\uFF0C\u6309\u81EA\u5DF1\u7684\u80FD\u529B\u5B8C\u6210\u3002");
  }
  function persistSettings() {
    saveSettings({ sound: !state.muted, voice: false, reducedMotion: state.reducedMotion });
  }
  function cleanup() {
    var _a2;
    (_a2 = state.audio) == null ? void 0 : _a2.stop();
    state.audio = null;
    state.session = null;
    state.stopHoldStart = 0;
    state.lastCue = "";
    state.pressedId = null;
    particles.clear();
  }
  async function startLesson() {
    if (starting) return;
    starting = true;
    probe("start-lesson", { bodyMode: state.bodyMode });
    cleanup();
    state.report = null;
    state.lesson = getLessonVariant(getLesson(state.lesson.id), state.bodyMode);
    refreshDerived();
    try {
      const audio = new LessonAudio(state.lesson.bpm, { voice: false, muted: state.muted, variant: state.lesson.number });
      state.audio = audio;
      await audio.start();
      state.audioAvailable = audio.available;
      probe("audio", { available: state.audioAvailable });
    } catch {
      state.audioAvailable = false;
      probe("audio", { available: false });
    }
    beginSession();
    starting = false;
  }
  function beginSession() {
    if (state.screen === "playing") return;
    const session = new LessonSession(state.lesson, state.mode, {
      onPhase(phase) {
        var _a2, _b2, _c2;
        (_a2 = state.audio) == null ? void 0 : _a2.setResting(phase.type === "rest");
        probe("phase", { type: phase.type, setIndex: (_b2 = phase.setIndex) != null ? _b2 : null });
        if (phase.type === "transform") {
          (_c2 = state.audio) == null ? void 0 : _c2.transform();
          if (!state.reducedMotion) particles.glowRise(250, 300, 22);
        }
        updateUI();
      },
      onRep(reps, target, detail) {
        var _a2, _b2;
        state.repPulseStarted = nowMs();
        probe("rep", { reps, target, source: detail.source });
        if (detail.source !== "guided") {
          (_a2 = state.audio) == null ? void 0 : _a2.rep(detail.source);
          try {
            (_b2 = tt.vibrateShort) == null ? void 0 : _b2.call(tt, { type: "light" });
          } catch {
          }
        }
        if (!state.reducedMotion) {
          const color = detail.source === "measured" ? "#63D6A4" : detail.source === "finger" ? "#6FCFDF" : "#FFD166";
          particles.burst(270, 500, color, detail.source === "measured" ? 9 : 6);
        }
        showStatus(`${state.mode === "finger" ? "\u8DDF\u62CD" : detail.source === "guided" ? "\u5F15\u5BFC" : "\u6570\u5230\u4E86"} ${reps}/${target}`, 700);
      },
      onAssist() {
        showStatus("\u5DF2\u6539\u5F15\u5BFC\u8BA1\u6570\uFF0C\u52A8\u4F5C\u4E0D\u7528\u505C\uFF1B\u62A5\u544A\u4F1A\u5206\u522B\u6807\u8BB0\u3002", 4e3);
      },
      onSetComplete(result) {
        var _a2;
        probe("set-complete", { label: result.label, reps: result.reps, target: result.target, completed: result.completed });
        if (result.completed) (_a2 = state.audio) == null ? void 0 : _a2.addLayer(session.completedSets);
        if (result.completed && !state.reducedMotion) particles.confetti(270, 420, session.completedSets >= 3 ? 34 : 24);
        showStatus(`${result.label}\uFF1A${result.reps}/${result.target}\uFF0C\u8FD9\u7EC4\u5230\u4E86\u3002`, 1600);
      },
      onFinish(report2) {
        var _a2;
        state.report = report2;
        probe("finish", { completedSets: report2.completedSets, totalSets: report2.totalSets, earlyExit: report2.earlyExit });
        saveReport(report2);
        refreshDerived();
        state.memoryLine = memoryIntroLine(loadMemory(), state.lesson.id);
        if (report2.earlyExit) {
          (_a2 = state.audio) == null ? void 0 : _a2.stop();
        } else {
          const audio = state.audio;
          setTimeout(() => {
            if (state.audio === audio) audio == null ? void 0 : audio.stop();
          }, 2900);
        }
        setScreen("report");
        showStatus(report2.earlyExit ? "\u4ECA\u5929\u5230\u8FD9\u91CC\uFF0C\u4E5F\u5F88\u597D\u3002" : "\u4ECA\u5929\uFF0C\u4E00\u8D77\u52A8\u4E86\u3002");
      }
    });
    state.session = session;
    setScreen("playing");
    probe("session-start");
    session.start(nowMs());
  }
  function updateUI() {
    state.muted = state.audio ? state.audio.muted : state.muted;
  }
  function pauseSession() {
    var _a2, _b2;
    if (state.screen !== "playing") return;
    (_a2 = state.session) == null ? void 0 : _a2.pause(nowMs());
    (_b2 = state.audio) == null ? void 0 : _b2.pause();
    setScreen("paused");
    probe("pause");
    showStatus("\u5DF2\u6682\u505C\u3002\u51C6\u5907\u597D\u518D\u7EE7\u7EED\u3002", 0);
  }
  function beginResumeCountdown() {
    if (!state.session) return;
    state.countdownUntil = nowMs() + 3e3;
    state.countdownValue = 3;
    setScreen("countdown");
    showStatus("\u51C6\u5907\u2014\u20143", 900);
  }
  function finishResumeCountdown() {
    var _a2, _b2;
    (_a2 = state.session) == null ? void 0 : _a2.resume(nowMs());
    (_b2 = state.audio) == null ? void 0 : _b2.resume();
    setScreen("playing");
    probe("resume");
    showStatus("\u7EE7\u7EED\u3002", 800);
  }
  function backHome() {
    cleanup();
    state.report = null;
    state.hiddenPaused = false;
    state.lesson = getLessonVariant(getLesson(state.lesson.id), state.bodyMode);
    refreshDerived();
    setScreen("home");
    showStatus("\u4E00\u5206\u949F\u6B63\u5F0F\u8BAD\u7EC3\u3002\u6CA1\u6709\u5931\u8D25\uFF0C\u968F\u65F6\u53EF\u505C\u3002", 2500);
  }
  function nextLesson() {
    var _a2;
    if (!((_a2 = state.report) == null ? void 0 : _a2.earlyExit)) {
      const next = getNextLesson(state.lesson.id);
      if (next) {
        state.lesson = getLessonVariant(next, state.bodyMode);
        refreshDerived();
        startLesson();
        return;
      }
    }
    backHome();
  }
  function toggleMute() {
    state.muted = state.audio ? state.audio.toggleMute() : !state.muted;
    persistSettings();
  }
  function share() {
    if (isDouyin && typeof tt.shareAppMessage === "function") {
      tt.shareAppMessage({
        title: "\u52A8\u8D77\u6765\uFF01\u61D2\u60F0\u602A \xB7 \u4E00\u5206\u949F\uFF0C\u5E26\u201C\u7B97\u4E86\u5427\u201D\u4E00\u8D77\u7EC3",
        query: ""
      });
    } else {
      showStatus("\u957F\u6309\u5C4F\u5E55\u622A\u56FE\u5373\u53EF\u5206\u4EAB\u3002", 3e3);
    }
  }
  function activate(id) {
    var _a2;
    probe("action", { id });
    if (id.startsWith("lesson:")) {
      selectLesson(id.slice(7));
      return;
    }
    if (id.startsWith("mode:")) {
      selectMode(id.slice(5));
      return;
    }
    if (id.startsWith("body:")) {
      selectBodyMode(id.slice(5));
      return;
    }
    if (id === "start") {
      startLesson();
      return;
    }
    if (id === "pause") {
      pauseSession();
      return;
    }
    if (id === "mute") {
      toggleMute();
      return;
    }
    if (id === "confirm") {
      (_a2 = state.session) == null ? void 0 : _a2.completeCurrentSet();
      return;
    }
    if (id === "resume") {
      beginResumeCountdown();
      return;
    }
    if (id === "restart") {
      startLesson();
      return;
    }
    if (id === "home" || id === "report-home") {
      backHome();
      return;
    }
    if (id === "next") {
      nextLesson();
      return;
    }
    if (id === "retry") {
      startLesson();
      return;
    }
    if (id === "share") {
      share();
      return;
    }
    if (id === "setting:sound") {
      toggleMute();
      return;
    }
    if (id === "setting:voice") {
      showStatus("\u5C0F\u6E38\u620F\u7248\u6CA1\u6709\u8BED\u97F3\u5408\u6210\uFF1B\u539F\u521B\u97F3\u4E50\u4E0E\u52A8\u4F5C\u97F3\u6548\u6B63\u5E38\u3002", 3600);
      return;
    }
    if (id === "setting:motion") {
      state.reducedMotion = !state.reducedMotion;
      persistSettings();
      showStatus(state.reducedMotion ? "\u52A8\u6548\u5DF2\u51CF\u5F31\u3002" : "\u52A8\u6548\u6062\u590D\u6807\u51C6\u3002", 1600);
      return;
    }
    if (id === "setting:about") {
      showStatus("\u300A\u52A8\u8D77\u6765\uFF01\u61D2\u60F0\u602A\u300B\xB7 \u5A31\u4E50\u5411\u8FD0\u52A8\u4F53\u9A8C\uFF0C\u4E0D\u8BC4\u4EF7\u59FF\u52BF\uFF0C\u4E0D\u8BA1\u7B97\u5361\u8DEF\u91CC\u3002", 4200);
    }
  }
  function resize() {
    const info = tt.getSystemInfoSync();
    pixelRatio = Math.min(info.pixelRatio || 1, 2);
    const width = info.windowWidth || CANVAS_W;
    const height = info.windowHeight || CANVAS_H;
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    scale = Math.min(width / CANVAS_W, height / CANVAS_H);
    offsetX = (width - CANVAS_W * scale) / 2;
    offsetY = (height - CANVAS_H * scale) / 2;
    if ("imageSmoothingEnabled" in ctx) ctx.imageSmoothingEnabled = false;
  }
  function toLogical(clientX, clientY) {
    return {
      x: (clientX - offsetX) / scale,
      y: (clientY - offsetY) / scale
    };
  }
  function drawFrame(now) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#0F111C";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const k = pixelRatio * scale;
    ctx.setTransform(k, 0, 0, k, pixelRatio * offsetX, pixelRatio * offsetY);
    drawLesson(ctx, {
      ...state,
      lastFrameNow: particleClock,
      repPulse: now - state.repPulseStarted < 160,
      signalRing: null,
      motionThreshold: 0,
      stopHoldProgress: state.stopHoldStart ? Math.min(1, (now - state.stopHoldStart) / 600) : 0
    }, now);
    particleClock = now;
    drawUI(ctx, state, now, state.pressedId);
  }
  function frame(now, scheduleNext = true) {
    var _a2;
    lastFrameAt = nowMs();
    if (state.screen === "countdown") {
      const remain = state.countdownUntil - now;
      const value = Math.max(1, Math.ceil(remain / 1e3));
      if (value !== state.countdownValue && remain > 0) {
        state.countdownValue = value;
        showStatus(`\u51C6\u5907\u2014\u2014${value}`, 900);
      }
      if (remain <= 0) finishResumeCountdown();
    }
    if (state.screen === "playing" && state.session) {
      state.session.tick(now);
      const phase = state.session.phase;
      const set = state.session.currentSet;
      if ((phase == null ? void 0 : phase.type) === "set" && set && !state.session.paused) {
        const divisions = set.kind === "squat" ? 2 : 1;
        const cueIndex = Math.floor(state.session.phaseElapsed / (set.repMs / divisions));
        const key = `${state.lesson.id}:${state.session.phaseIndex}:${cueIndex}`;
        if (cueIndex > 0 && key !== state.lastCue) {
          state.lastCue = key;
          (_a2 = state.audio) == null ? void 0 : _a2.cue(cueIndex % 2 === 1);
        }
      }
    }
    drawFrame(now);
    if (scheduleNext) requestAnimationFrame(frame);
  }
  var touches = /* @__PURE__ */ new Map();
  function touchXY(touch) {
    var _a2, _b2, _c2, _d2, _e2, _f;
    const x = (_c2 = (_b2 = (_a2 = touch.clientX) != null ? _a2 : touch.pageX) != null ? _b2 : touch.x) != null ? _c2 : 0;
    const y = (_f = (_e2 = (_d2 = touch.clientY) != null ? _d2 : touch.pageY) != null ? _e2 : touch.y) != null ? _f : 0;
    return { x, y };
  }
  function onTouchStart(event) {
    var _a2, _b2, _c2, _d2;
    const list = event.changedTouches || event.touches || [];
    for (const touch of list) {
      const id = (_a2 = touch.identifier) != null ? _a2 : 0;
      const raw = touchXY(touch);
      const point = toLogical(raw.x, raw.y);
      const buttons = buttonsFor(state);
      const button = hitButton(buttons, point);
      if (!button && state.screen === "playing" && state.mode === "finger" && ((_c2 = (_b2 = state.session) == null ? void 0 : _b2.phase) == null ? void 0 : _c2.type) === "set") {
        const kind = (_d2 = state.session.currentSet) == null ? void 0 : _d2.kind;
        const tap = kind === "march" || kind === "seated";
        touches.set(id, { kind, judged: tap, x0: point.x, y0: point.y, button: null, stopped: false });
        if (tap) state.session.completeRep(void 0, "finger");
        continue;
      }
      if (!button) continue;
      state.pressedId = button.id;
      if (button.id === "stop") state.stopHoldStart = nowMs();
      touches.set(id, {
        button: button.id,
        x0: point.x,
        y0: point.y,
        stopped: false
      });
    }
  }
  function onTouchMove(event) {
    var _a2, _b2;
    const list = event.changedTouches || event.touches || [];
    for (const touch of list) {
      const id = (_a2 = touch.identifier) != null ? _a2 : 0;
      const active = touches.get(id);
      if (!active) continue;
      const raw = touchXY(touch);
      const point = toLogical(raw.x, raw.y);
      if (active.button === "stop") {
        const dx2 = point.x - active.x0;
        const dy2 = point.y - active.y0;
        if (Math.hypot(dx2, dy2) > 24) {
          active.stopped = true;
          state.stopHoldStart = 0;
        }
        continue;
      }
      if (active.button || active.judged || active.kind !== "squat") continue;
      const dx = point.x - active.x0;
      const dy = point.y - active.y0;
      if (dy >= 42 && Math.abs(dy) > Math.abs(dx) * 1.15) {
        active.judged = true;
        (_b2 = state.session) == null ? void 0 : _b2.completeRep(void 0, "finger");
      }
    }
  }
  function onTouchEnd(event) {
    var _a2, _b2;
    const list = event.changedTouches || event.touches || [];
    for (const touch of list) {
      const id = (_a2 = touch.identifier) != null ? _a2 : 0;
      const active = touches.get(id);
      if (!active) continue;
      const raw = touchXY(touch);
      const point = toLogical(raw.x, raw.y);
      if (active.button === "stop") {
        const held = nowMs() - state.stopHoldStart;
        state.stopHoldStart = 0;
        state.pressedId = null;
        if (!active.stopped && held >= 600 && state.screen === "playing") (_b2 = state.session) == null ? void 0 : _b2.stop();
        touches.delete(id);
        continue;
      }
      if (active.button) {
        state.pressedId = null;
        const button = buttonsFor(state).find((item) => item.id === active.button);
        if (button && hitButton([button], point)) activate(button.id);
      }
      touches.delete(id);
    }
  }
  function onTouchCancel() {
    touches.clear();
    state.pressedId = null;
    state.stopHoldStart = 0;
  }
  var _a, _b, _c, _d, _e;
  if (isDouyin) {
    tt.onTouchStart(onTouchStart);
    tt.onTouchMove(onTouchMove);
    tt.onTouchEnd(onTouchEnd);
    tt.onTouchCancel(onTouchCancel);
    (_a = tt.onWindowResize) == null ? void 0 : _a.call(tt, () => resize());
    (_b = tt.onHide) == null ? void 0 : _b.call(tt, () => {
      var _a2, _b2;
      if (state.screen === "playing") {
        state.hiddenPaused = true;
        pauseSession();
      } else if (state.screen === "countdown") {
        state.hiddenPaused = true;
        (_a2 = state.session) == null ? void 0 : _a2.pause(nowMs());
        (_b2 = state.audio) == null ? void 0 : _b2.pause();
        setScreen("paused");
        showStatus("\u5DF2\u81EA\u52A8\u6682\u505C\u3002\u51C6\u5907\u597D\u518D\u7EE7\u7EED\u3002", 0);
      }
    });
    (_c = tt.onShow) == null ? void 0 : _c.call(tt, () => {
      if (state.hiddenPaused) {
        state.hiddenPaused = false;
        beginResumeCountdown();
      }
    });
    try {
      (_d = tt.showShareMenu) == null ? void 0 : _d.call(tt, { withShareTicket: true });
    } catch {
    }
    try {
      (_e = tt.onShareAppMessage) == null ? void 0 : _e.call(tt, () => ({ title: "\u52A8\u8D77\u6765\uFF01\u61D2\u60F0\u602A \xB7 \u4E00\u5206\u949F\uFF0C\u5E26\u201C\u7B97\u4E86\u5427\u201D\u4E00\u8D77\u7EC3", query: "" }));
    } catch {
    }
  }
  resize();
  refreshDerived();
  setScreen("home");
  showStatus("\u4E00\u5206\u949F\u6B63\u5F0F\u8BAD\u7EC3\u3002\u6CA1\u6709\u5931\u8D25\uFF0C\u968F\u65F6\u53EF\u505C\u3002", 2500);
  requestAnimationFrame(frame);
  setInterval(() => {
    if (nowMs() - lastFrameAt > 150) frame(nowMs(), false);
  }, 50);
  Object.defineProperty(globalThis, "__lz", {
    configurable: true,
    get: () => {
      var _a2, _b2, _c2, _d2, _e2, _f, _g, _h;
      return {
        version: "douyin-1.0",
        screen: state.screen,
        mode: state.mode,
        bodyMode: state.bodyMode,
        lessonId: state.lesson.id,
        phaseType: ((_b2 = (_a2 = state.session) == null ? void 0 : _a2.phase) == null ? void 0 : _b2.type) || null,
        reps: (_d2 = (_c2 = state.session) == null ? void 0 : _c2.totalCurrentReps) != null ? _d2 : 0,
        completedSets: (_f = (_e2 = state.session) == null ? void 0 : _e2.completedSets) != null ? _f : 0,
        finished: Boolean((_g = state.session) == null ? void 0 : _g.finished),
        paused: Boolean((_h = state.session) == null ? void 0 : _h.paused),
        audioAvailable: state.audioAvailable,
        muted: state.muted,
        totalSessions: state.totalSessions,
        lastFrameAt,
        press: (id) => {
          activate(id);
          return true;
        }
      };
    }
  });
})();
