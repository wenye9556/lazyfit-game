export const LESSON_1_1 = {
  id: '1-1',
  customer: '阿辰',
  title: '敢动',
  trackId: 'track-1-1',
  trackTitle: '先动一下',
  bpm: 100,
  intro: {
    ms: 3000,
    text: '五个，跟着我就行。',
  },
  sets: [
    { id: 'squat', label: '深蹲', kind: 'squat', target: 5, repMs: 2400 },
    { type: 'rest', id: 'rest-1', ms: 6000, inhaleMs: 2000, exhaleMs: 4000 },
    { id: 'march', label: '原地踏步', kind: 'march', target: 20, repMs: 600 },
    { type: 'rest', id: 'rest-2', ms: 6000, inhaleMs: 2000, exhaleMs: 4000 },
    { id: 'march-final', label: '原地踏步', kind: 'march', target: 10, repMs: 600, customerLead: true },
  ],
  transform: { ms: 3000 },
  lines: {
    intro: '五个，跟着我就行。',
    set1: '蹲下去，慢一点。',
    set2: '原地踏步，按我的拍子。',
    set3: '最后十步，让它也来。',
    rest: '吸气——呼气——',
    transform: '它捡起了头带。',
    customer: '今天不算厉害，但我来了。',
    coach: '下次还按你的速度。',
  },
};

export const MODE_LABELS = {
  guided: '引导',
  finger: '手指',
  motion: '真实',
};
