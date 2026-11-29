const REST_1 = { type: 'rest', id: 'rest-1', ms: 6000, inhaleMs: 2000, exhaleMs: 4000 };
const REST_2 = { type: 'rest', id: 'rest-2', ms: 6000, inhaleMs: 2000, exhaleMs: 4000 };

function lesson(config) {
  return {
    customer: '阿辰', bpm: 100, introMs: 3000, transformMs: 3000,
    lowImpactOnly: false, ...config,
  };
}

export const LESSONS = [
  lesson({
    id: '1-1', number: 1, title: '敢动', trackTitle: '先动一下', lazyStage: 1,
    introCustomer: '我毛巾还没拆……要不下次？',
    introCoach: '不用准备好。先做五个。',
    sets: [
      { id: 'squat', label: '深蹲', kind: 'squat', target: 5, repMs: 2400 },
      REST_1,
      { id: 'march', label: '原地踏步', kind: 'march', target: 20, repMs: 600 },
      REST_2,
      { id: 'march-final', label: '一起踏步', kind: 'march', target: 10, repMs: 600, customerLead: true },
    ],
    lines: {
      intro: '五个，跟着我就行。',
      set1: '蹲下去，慢一点。', set2: '原地踏步，按我的拍子。', set3: '最后十步，让它也来。',
      rest: '吸气，呼气。', transform: '它捡起了头带。',
      customer: '今天不算厉害，但我来了。', coach: '下次还按你的速度。',
    },
  }),
  lesson({
    id: '1-2', number: 2, title: '不用标准', trackTitle: '不用标准', lazyStage: 2,
    introCustomer: '我还是怕做得不好看。',
    introCoach: '这里不评姿势。按你的速度来。',
    sets: [
      { id: 'squat', label: '深蹲', kind: 'squat', target: 6, repMs: 2400 },
      REST_1,
      { id: 'march', label: '原地踏步', kind: 'march', target: 24, repMs: 600 },
      REST_2,
      { id: 'march-final', label: '一起踏步', kind: 'march', target: 12, repMs: 600, customerLead: true },
    ],
    lines: {
      intro: '不用标准，先来就好。',
      set1: '六个，自己的速度。', set2: '漏一拍不用补，下一拍见。', set3: '最后一段，阿辰接拍。',
      rest: '停下来，也是课程的一部分。', transform: '它把头带拿在了手里。',
      customer: '我没等不紧张，就先动了。', coach: '你不需要准备好，才配开始。',
    },
  }),
  lesson({
    id: '1-3', number: 3, title: '我也能开始', trackTitle: '我也能开始', lazyStage: 3,
    introCustomer: '今天最后一段，我来喊慢一点。',
    introCoach: '好。这次你带，我们一起。',
    customerLeadAll: true,
    sets: [
      { id: 'squat', label: '深蹲', kind: 'squat', target: 5, repMs: 2400 },
      REST_1,
      { id: 'march', label: '原地踏步', kind: 'march', target: 20, repMs: 600 },
      REST_2,
      { id: 'march-final', label: '阿辰带拍', kind: 'march', target: 10, repMs: 600, customerLead: true },
    ],
    lines: {
      intro: '今天，你带最后一组。',
      set1: '五个，还是你的速度。', set2: '听自己的步子。', set3: '阿辰带拍，我们一起。',
      rest: '会停，才会再来。', transform: '它戴好头带，站到了阿辰旁边。',
      customer: '原来不是我不懒，是我也能开始。', coach: '三节课。以后，你也可以带自己。',
    },
  }),
];

export const LESSON_1_1 = LESSONS[0];
export const MODE_LABELS = { guided: '自主跟练', finger: '安静跟拍', motion: '真实动作·实验' };
export const BODY_MODE_LABELS = { standing: '站立', lowImpact: '低冲击', seated: '坐姿' };

export function getLesson(id) {
  return LESSONS.find((item) => item.id === id) || LESSONS[0];
}

export function getNextLesson(id) {
  const index = LESSONS.findIndex((item) => item.id === id);
  return index >= 0 && index < LESSONS.length - 1 ? LESSONS[index + 1] : null;
}

export function getLessonVariant(source, bodyMode = 'standing') {
  const base = getLesson(source?.id);
  if (bodyMode === 'standing') return { ...base, bodyMode, sets: base.sets.map((set) => ({ ...set })) };

  const sets = base.sets.map((set) => {
    if (set.type === 'rest') return { ...set };
    if (bodyMode === 'seated') {
      return { ...set, label: set.kind === 'squat' ? '坐姿交替抬膝' : '坐姿踏步', kind: 'seated' };
    }
    return {
      ...set,
      label: set.kind === 'squat' ? '扶椅起立' : '缓慢踏步',
      repMs: set.kind === 'squat' ? 2800 : 750,
    };
  });
  return { ...base, bodyMode, sets, lowImpactOnly: true };
}
