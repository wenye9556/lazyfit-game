// 判定：纯函数，方便后续单元测试

export function judgeNote(note, tMs, windows) {
  const errMs = tMs - note.hitMs;
  const abs = Math.abs(errMs);

  if (abs <= windows.perfect) return { result: 'perfect', errMs };
  if (abs <= windows.good) return { result: 'good', errMs };
  // 在幽灵窗口内但超出 Good，判 Miss 并消耗音符
  if (abs <= (windows.ghost ?? 200)) return { result: 'miss', errMs };
  return null;
}

export function findNearest(notes, lane, tMs, ghostMs) {
  let best = null;
  let bestDistance = Infinity;

  for (const note of notes) {
    if (note.lane !== lane || note.state !== 'pending') continue;
    const distance = Math.abs(note.hitMs - tMs);
    if (distance <= ghostMs && distance < bestDistance) {
      best = note;
      bestDistance = distance;
    }
  }

  return best;
}
