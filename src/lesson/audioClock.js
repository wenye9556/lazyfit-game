// 返回不早于 now + minLead 的下一格音频时间。音频起点必须固定，
// 不能用 scheduler 的 nextTime（它会持续向前移动，把反馈延迟到未来数百毫秒）。
export function nextGridTime(now, startTime, bpm = 100, subdivision = 2, minLead = 0.012) {
  if (![now, startTime, bpm, subdivision].every(Number.isFinite) || bpm <= 0 || subdivision <= 0) return now;
  const grid = 60 / bpm / subdivision;
  const index = Math.max(0, Math.ceil((now + minLead - startTime) / grid));
  return startTime + index * grid;
}
