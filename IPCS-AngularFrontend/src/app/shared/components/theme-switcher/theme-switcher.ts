import { Component, HostListener, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslatePipe } from '@ngx-translate/core';
import { ThemeService, ThemeMode, SEASONS } from '../../../core/services/theme';

/**
 * ThemeSwitcherComponent
 * Seasonal theme picker, mirroring LanguageSwitcherComponent's pattern:
 * a small pill button next to the language switcher (dashboard header
 * and login topbar), opening a dropdown with 8 options — "সাধারণ"
 * (Simple, the original Atelier look, no theme), "স্বয়ংক্রিয়
 * (বর্তমান ঋতু)" (Automatic, follows today's season) plus the six
 * seasons. Every label comes from a translate key — nothing is
 * hardcoded — so the menu is fully English in English and fully
 * Bengali in Bengali. The button always shows the theme currently
 * in effect. Switching updates every page at once (ThemeService sets
 * data-theme on <html>) and persists in localStorage.
 */
@Component({
  selector: 'app-theme-switcher',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  template: `
    <div class="theme-switcher">
      <button type="button" class="theme-btn" (click)="toggle()" [attr.aria-expanded]="open" [attr.aria-label]="themeSvc.mode() === 'simple' ? ('theme.simple' | translate) : ('theme.' + themeSvc.activeSeason() | translate)">
        <span class="theme-dot" [attr.data-season]="themeSvc.mode() === 'simple' ? 'simple' : themeSvc.activeSeason()"></span>
        <span class="theme-name">{{ themeSvc.mode() === 'simple' ? ('theme.simple' | translate) : ('theme.' + themeSvc.activeSeason() | translate) }}</span>
        <svg class="theme-caret" [class.open]="open" xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>
      </button>
      <div class="theme-menu" *ngIf="open" role="menu">
        <button type="button" *ngFor="let opt of options" role="menuitem" [class.active]="themeSvc.mode() === opt" (click)="choose(opt)">
          <span class="theme-dot" [attr.data-season]="opt === 'auto' ? themeSvc.activeSeason() : opt"></span>
          <span *ngIf="opt === 'simple'">{{ 'theme.simple' | translate }}</span>
          <span *ngIf="opt === 'auto'">{{ 'theme.auto' | translate }} ({{ 'theme.' + themeSvc.todaySeason() | translate }})</span>
          <span *ngIf="opt !== 'simple' && opt !== 'auto'">{{ 'theme.' + opt | translate }}</span>
          <span class="theme-check" *ngIf="themeSvc.mode() === opt" aria-hidden="true">✓</span>
        </button>
      </div>
      <div class="theme-backdrop" *ngIf="open" (click)="close()" aria-hidden="true"></div>
    </div>
  `,
  styles: [`
    .theme-switcher { position: relative; display: inline-flex; }
    .theme-btn {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 3px 12px 3px 8px;
      min-height: 30px;
      border-radius: 999px;
      background: rgba(15, 118, 110, 0.08);
      border: 1px solid rgba(15, 118, 110, 0.15);
      color: #475569;
      font-size: 12px;
      font-weight: 600;
      line-height: 1;
      cursor: pointer;
      white-space: nowrap;
      transition: background 0.18s, color 0.18s, box-shadow 0.18s;
    }
    .theme-btn:hover { color: #0f766e; box-shadow: 0 2px 6px rgba(15, 118, 110, 0.15); }
    .theme-caret { transition: transform 0.18s; color: #94a3b8; }
    .theme-caret.open { transform: rotate(180deg); }
    .theme-dot {
      width: 10px; height: 10px; flex: none;
      border-radius: 50%;
      background: var(--primary);
      box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.65);
    }
    .theme-dot[data-season="simple"] { background: #b8b09a; box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.65), inset 0 0 0 2px rgba(255, 255, 255, 0.9); }
    .theme-dot[data-season="grishmo"] { background: #d97706; }
    .theme-dot[data-season="borsha"] { background: #0284c7; }
    .theme-dot[data-season="shorot"] { background: #0e7490; }
    .theme-dot[data-season="hemonto"] { background: #ca8a04; }
    .theme-dot[data-season="sheet"] { background: #64748b; }
    .theme-dot[data-season="bosonto"] { background: #db2777; }
    .theme-dot[data-season="july"] { background: #b91c1c; }
    .theme-menu {
      position: absolute;
      top: calc(100% + 6px);
      right: 0;
      z-index: 200;
      min-width: 218px;
      padding: 5px;
      border-radius: 12px;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      box-shadow: 0 12px 28px rgba(15, 23, 42, 0.14);
      animation: pc-pop-in 0.18s ease-out both;
    }
    .theme-menu button {
      display: flex;
      align-items: center;
      gap: 9px;
      width: 100%;
      padding: 9px 11px;
      border: 0;
      border-radius: 8px;
      background: transparent;
      color: #334155;
      font-size: 13px;
      font-weight: 500;
      text-align: left;
      cursor: pointer;
      transition: background 0.15s, color 0.15s;
    }
    .theme-menu button:hover { background: #f0fdfa; color: #0f766e; }
    .theme-menu button.active { background: #ccfbf1; color: #0f766e; font-weight: 600; }
    .theme-check { margin-left: auto; font-weight: 700; }
    .theme-backdrop {
      position: fixed;
      inset: 0;
      z-index: 199;
      background: transparent;
    }
  `]
})
export class ThemeSwitcherComponent {
  themeSvc = inject(ThemeService);

  open = false;
  readonly options: ThemeMode[] = ['simple', 'auto', ...SEASONS];

  toggle(): void {
    this.open = !this.open;
  }

  /** Escape closes the menu (the backdrop click does the same). */
  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.open = false;
  }

  close(): void {
    this.open = false;
  }

  choose(mode: ThemeMode): void {
    this.themeSvc.setMode(mode);
    this.open = false;
  }
}
