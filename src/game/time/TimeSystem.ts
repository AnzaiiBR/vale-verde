import { CONFIG, SEASONS } from '../config';
export class TimeSystem {
  day = 1;
  minutes = CONFIG.dayStartMinutes;
  /** Avança o relógio. Retorna true se chegou à meia-noite. */
  tick(dtMs: number, speed = 1): boolean {
    this.minutes += (dtMs / 1000) * CONFIG.minutesPerSecond * speed;
    return this.minutes >= CONFIG.dayEndMinutes;
  }
  nextDay() { this.day++; this.minutes = CONFIG.dayStartMinutes; }
  get season() { return SEASONS[Math.floor((this.day - 1) / CONFIG.daysPerSeason) % 4]; }
  get dayOfSeason() { return ((this.day - 1) % CONFIG.daysPerSeason) + 1; }
  get year() { return Math.floor((this.day - 1) / (CONFIG.daysPerSeason * 4)) + 1; }
  get label() {
    const m = Math.floor(this.minutes); const h = Math.floor(m / 60) % 24; const mm = Math.floor((m % 60) / 10) * 10;
    return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  }
  /** 0 = dia claro, ~0.6 = noite. */
  get darkness(): number {
    const h = this.minutes / 60;
    if (h < 6.5) return 0.55;
    if (h < 7.5) return 0.55 * (7.5 - h);
    if (h < 18) return 0;
    if (h < 21) return 0.55 * ((h - 18) / 3);
    return 0.55;
  }
}
