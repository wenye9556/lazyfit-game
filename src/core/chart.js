import { BEAT_MS } from '../config/constants.js';

// Day 1 手感测试谱面：24 个音符，三个动作轮流出现
// 前 8 个每 2 拍一个，中间 8 个每拍一个，最后 8 个再放慢
export function buildTestChart() {
  const actions = ['squat', 'pull', 'punch'];
  const beats = [];

  for (let i = 0; i < 8; i++) beats.push(8 + i * 2);
  for (let i = 0; i < 8; i++) beats.push(24 + i);
  for (let i = 0; i < 8; i++) beats.push(34 + i * 2);

  return beats.map((beat, index) => {
    const action = actions[index % actions.length];
    return {
      id: index,
      action,
      lane: index % actions.length,
      hitMs: beat * BEAT_MS,
      durMs: 0,
      state: 'pending',
      judgment: null,
    };
  });
}
