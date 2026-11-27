const KEY = 'lazyfit.memory.v2';
const PREVIOUS_KEY = 'lazyfit.memory.v1';
const EMPTY = () => ({ lessons: {}, completed: {}, settings: {} });

function read(storage, key) {
  const raw = storage?.getItem(key);
  if (!raw) return null;
  const data = JSON.parse(raw);
  return data && typeof data === 'object' && typeof data.lessons === 'object' ? data : null;
}

export function loadMemory(storage) {
  try {
    const target = storage ?? globalThis.localStorage;
    const data = read(target, KEY) || read(target, PREVIOUS_KEY);
    if (!data) return EMPTY();
    return {
      lessons: data.lessons || {},
      completed: data.completed || {},
      settings: { sound: true, voice: true, reducedMotion: false, ...(data.settings || {}) },
    };
  } catch {
    return EMPTY();
  }
}

function writeMemory(memory, storage) {
  try {
    const target = storage ?? globalThis.localStorage;
    target?.setItem(KEY, JSON.stringify(memory));
    return true;
  } catch {
    return false;
  }
}

export function saveReport(report, storage) {
  const memory = loadMemory(storage);
  memory.lessons[report.lessonId] = {
    lessonId: report.lessonId,
    finishedAt: new Date().toISOString(),
    mode: report.mode,
    completedSets: report.completedSets,
    totalSets: report.totalSets,
    totalReps: report.totalReps,
    earlyExit: report.earlyExit,
    stoppedInSet: report.earlyExit && report.sets.length
      ? report.sets[report.sets.length - 1].label : null,
    rhythmCv: report.rhythmCv ?? null,
  };
  if (!report.earlyExit && report.completedSets >= report.totalSets) {
    memory.completed[report.lessonId] = true;
  }
  return writeMemory(memory, storage);
}

export function saveSettings(settings, storage) {
  const memory = loadMemory(storage);
  memory.settings = { ...memory.settings, ...settings };
  return writeMemory(memory, storage);
}

function lineFor(last) {
  if (!last) return null;
  if (last.earlyExit && last.stoppedInSet) {
    return `上次你停在${last.stoppedInSet}。今天能从哪里开始，就从哪里开始。`;
  }
  if (last.mode === 'guided' || last.mode === 'finger') {
    return `上次你用${last.mode === 'guided' ? '自主跟练（安静模式）' : '安静跟拍（跟拍模式）'}完成了这一课。`;
  }
  if (last.totalReps > 0 && last.totalReps < 5) return null;
  if (last.completedSets >= (last.totalSets || 3)) {
    return last.rhythmCv != null && last.rhythmCv > 0.3
      ? '上次结尾有点急；今天不用追拍。'
      : '上次三组都到了，今天还按你的速度。';
  }
  return null;
}

export function memoryIntroLine(memory, lessonId) {
  const own = lineFor(memory?.lessons?.[lessonId]);
  if (own) return own;
  if (lessonId === '1-2') return lineFor(memory?.lessons?.['1-1']);
  if (lessonId === '1-3') return lineFor(memory?.lessons?.['1-2']) || lineFor(memory?.lessons?.['1-1']);
  return null;
}
