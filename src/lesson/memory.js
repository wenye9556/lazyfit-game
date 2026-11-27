// 教练"记得你"系统（design §7.3）
// 只存本地、只引用真实记录；禁止任何姿势/体力/卡路里评价。
// 存储键沿用 design §5.3 命名空间：lazyfit.*

const KEY = 'lazyfit.memory.v1';

export function loadMemory(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(KEY);
    if (!raw) return { lessons: {} };
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || typeof data.lessons !== 'object') {
      return { lessons: {} };
    }
    return data;
  } catch {
    return { lessons: {} };
  }
}

export function saveReport(report, storage = globalThis.localStorage) {
  try {
    const memory = loadMemory(storage);
    memory.lessons[report.lessonId] = {
      lessonId: report.lessonId,
      finishedAt: new Date().toISOString(),
      mode: report.mode,
      completedSets: report.completedSets,
      totalReps: report.totalReps,
      earlyExit: report.earlyExit,
      stoppedInSet: report.earlyExit
        ? (report.sets.length ? report.sets[report.sets.length - 1].label : null)
        : null,
      rhythmCv: report.rhythmCv ?? null,
    };
    storage?.setItem(KEY, JSON.stringify(memory));
    return true;
  } catch {
    return false; // 存档损坏/不可用不崩溃（design §10.7）
  }
}

// 根据上次记录生成开场台词；没有记录返回 null
// 规则与 design §7.3 表格一一对应
export function memoryIntroLine(memory, lessonId) {
  const last = memory?.lessons?.[lessonId];
  if (!last) return null;

  if (last.earlyExit && last.stoppedInSet) {
    return `上次你停在${last.stoppedInSet}。今天能从哪里开始，就从哪里开始。`;
  }

  if (last.mode === 'guided' || last.mode === 'finger') {
    const label = last.mode === 'guided' ? '安静模式' : '跟拍模式';
    return `上次你用${label}完成了这一课。`;
  }

  if (last.completedSets >= 3) {
    if (last.rhythmCv != null && last.rhythmCv > 0.3) {
      return '上次结尾有点急；今天不用追拍。';
    }
    return '上次三组都到了，今天还按你的速度。';
  }

  if (last.totalReps > 0 && last.totalReps < 5) {
    return null; // 有效动作 <5 次：不评价节奏、幅度（design §7.3）
  }

  return null;
}
