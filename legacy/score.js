export class ScoreState {
  constructor() {
    this.combo = 0;
    this.maxCombo = 0;
    this.counts = { perfect: 0, good: 0, miss: 0 };
    this.damage = 0;
    this.energy = 0;
    this.feverUntil = 0;
  }

  multiplier() {
    return Math.min(1 + 0.1 * Math.floor(this.combo / 10), 1.5);
  }

  hit(result, tMs) {
    const base = result === 'perfect' ? 10 : 6;
    const multiplier = this.multiplier();
    const fever = tMs < this.feverUntil ? 2 : 1;
    const damage = base * multiplier * fever;

    this.combo += 1;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.counts[result] += 1;
    this.damage += damage;

    // 暴汗期间不再积攒能量
    if (tMs >= this.feverUntil) {
      this.energy = Math.min(100, this.energy + (result === 'perfect' ? 5 : 3));
      if (this.energy >= 100) {
        this.feverUntil = tMs + 8000;
        this.energy = 0;
      }
    }

    return damage;
  }

  miss() {
    this.combo = 0;
    this.counts.miss += 1;
  }

  accuracy() {
    const judged = this.counts.perfect + this.counts.good + this.counts.miss;
    if (judged === 0) return 0;
    return ((this.counts.perfect + this.counts.good * 0.6) / judged) * 100;
  }

  virtualCals() {
    return Math.round(this.damage * 0.25);
  }
}
