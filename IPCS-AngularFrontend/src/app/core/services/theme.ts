import { Injectable, signal } from '@angular/core';

/** The six Bengali seasons (ছয় ঋতু). */
export type SeasonKey = 'grishmo' | 'borsha' | 'shorot' | 'hemonto' | 'sheet' | 'bosonto' | 'july';

/**
 * Theme mode: 'simple' is the original Atelier look (no scene, no
 * effects — exactly as the app looked before themes); 'auto' follows
 * the current Bengali season by date; otherwise a fixed season,
 * chosen by the user.
 */
export type ThemeMode = 'simple' | 'auto' | SeasonKey;

/** localStorage key for the persisted theme choice. */
export const THEME_STORAGE_KEY = 'ipcs-theme';

/** The six seasons, in calendar order. */
export const SEASONS: SeasonKey[] = ['grishmo', 'borsha', 'shorot', 'hemonto', 'sheet', 'bosonto', 'july'];

/**
 * Season boundaries as [start, end] month-day numbers (month * 100 + day),
 * on the Bengali calendar as used in Bangladesh (approximate Gregorian dates):
 *   গ্রীষ্ম grishmo: 14 Apr – 14 Jun
 *   বর্ষা  borsha:  15 Jun – 16 Aug
 *   শরৎ   shorot:  17 Aug – 16 Oct
 *   হেমন্ত hemonto: 17 Oct – 15 Dec
 *   শীত   sheet:   16 Dec – 12 Feb (spans the year boundary)
 *   বসন্ত  bosonto: 13 Feb – 13 Apr
 * Together the six ranges cover every day of the year with no gaps.
 */
const SEASON_RANGES: { season: SeasonKey; start: number; end: number }[] = [
  { season: 'grishmo', start: 414, end: 614 },
  { season: 'borsha', start: 615, end: 816 },
  { season: 'shorot', start: 817, end: 1016 },
  { season: 'hemonto', start: 1017, end: 1215 },
  { season: 'sheet', start: 1216, end: 212 },
  { season: 'bosonto', start: 213, end: 413 },
];

/** The Bengali season for a given date (local time). Pure function, no I/O. */
export function seasonForDate(date: Date): SeasonKey {
  const md = (date.getMonth() + 1) * 100 + date.getDate();
  for (const r of SEASON_RANGES) {
    if (r.start <= r.end) {
      if (md >= r.start && md <= r.end) return r.season;
    } else if (md >= r.start || md <= r.end) {
      return r.season;
    }
  }
  return 'hemonto'; // Unreachable: the ranges cover the whole year.
}

/**
 * ThemeService
 * Owns the seasonal theme, mirroring LanguageService's pattern:
 * the choice is persisted in localStorage ('ipcs-theme'), restored at
 * startup, and applied as a `data-theme` attribute on <html>, so every
 * page (login, dashboard, all features) reads the same theme from CSS.
 *
 * Default mode is 'simple': with no saved choice the app looks
 * exactly as it did before themes (original Atelier, no scene, no
 * effects). The user can pick 'auto' (the season follows the date)
 * or one fixed season; the choice persists in localStorage.
 * The active season is a signal, so switchers and effects update
 * immediately, without a reload.
 */
@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  /** The user's chosen mode: 'simple', 'auto', or one fixed season. */
  readonly mode = signal<ThemeMode>('simple');

  /** The season actually in effect (the mode itself, or auto's resolution).
   *  In 'simple' mode this is still today's season — it is only used for
   *  the "automatic" option's label, never rendered as a scene. */
  readonly activeSeason = signal<SeasonKey>(seasonForDate(new Date()));

  /** Today's season by date — what 'auto' resolves to. The switcher's
   *  "automatic" row shows this, so it always names the season auto
   *  would pick right now, even while a fixed season is active. */
  readonly todaySeason = signal<SeasonKey>(seasonForDate(new Date()));

  constructor() {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    const mode: ThemeMode =
      saved === 'simple' || saved === 'auto' || (SEASONS as string[]).includes(saved ?? '')
        ? (saved as ThemeMode)
        : 'simple';
    this.applyMode(mode);
  }

  setMode(mode: ThemeMode): void {
    if (mode === this.mode()) return;
    localStorage.setItem(THEME_STORAGE_KEY, mode);
    this.applyMode(mode);
  }

  private applyMode(mode: ThemeMode): void {
    this.mode.set(mode);
    const season = mode === 'auto' || mode === 'simple' ? seasonForDate(new Date()) : mode;
    this.activeSeason.set(season);
    document.documentElement.dataset.theme = mode === 'simple' ? 'simple' : season;
    document.documentElement.dataset.themeMode = mode;
  }
}
