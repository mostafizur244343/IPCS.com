import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ThemeService } from '../../../core/services/theme';

/** One particle's inline style (position + animation timing). */
interface ParticleStyle {
  left: string;
  top?: string;
  animationDelay: string;
  animationDuration: string;
  width?: string;
  height?: string;
  opacity?: string;
}

/** Tiny deterministic PRNG (mulberry32) so particles sit in the same
 *  places on every render — no layout jump when the season changes. */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * ThemeEffectsComponent — v2: real seasonal scenes (image + animation).
 *
 * Each season now has a painted watercolor scene (public/assets/seasons/),
 * shown as a faint full-screen backdrop (low opacity + a light cream wash
 * on top, so text stays readable and buttons/forms are never disturbed),
 * with living CSS animation on top of it:
 *   গ্রীষ্ম grishmo — mango-tree sun scene + golden glow + warm sparks
 *   বর্ষা  borsha  — monsoon scene + drifting grey clouds + rain streaks
 *                    + a sunbeam that breaks through now and then
 *   শরৎ   shorot  — kash-flower river scene + soft white clouds drifting
 *   হেমন্ত hemonto — golden paddy + kash scene + swaying kash tufts
 *                    along the bottom + golden leaves falling
 *   শীত   sheet   — foggy dawn scene + slow banks of pale fog
 *   বসন্ত  bosonto — krishnachura tree + river scene + pink/red petals
 *                    drifting down + birds flying across the sky
 *
 * Rendered once in AppComponent, before the router outlet, so the same
 * season shows on every page (login, dashboard, all features).
 *
 * v3: in 'simple' mode this component renders nothing at all (the
 * *ngIf below) — the app looks exactly as it did before themes.
 * styles.css also hides .theme-fx under data-theme="simple".
 *
 * Layering (v3 — this is the whole point): the layer sits BEHIND all
 * content (z-index -1) while the page shells are transparent in season
 * themes (see styles.css), so the scene and its animation live in the
 * background, behind cards and buttons, and never veil the text.
 * Text is crisp because it paints above the layer; glass cards blur
 * the scene beneath them, so the animation shows through softly.
 * global prefers-reduced-motion rule stills it all. All keyframes live
 * in styles.css (SEASON THEMES section); this file only positions the
 * particles. Scene images are chosen in styles.css per data-theme.
 */
@Component({
  selector: 'app-theme-effects',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="theme-fx" *ngIf="themeSvc.mode() !== 'simple'" [attr.data-season]="themeSvc.activeSeason()" aria-hidden="true">
      <div class="fx-scene"></div>
      <div class="fx-wash"></div>
      <div class="fx-glow fx-glow-a"></div>
      <div class="fx-glow fx-glow-b"></div>
      <ng-container [ngSwitch]="themeSvc.activeSeason()">
        <ng-container *ngSwitchCase="'grishmo'">
          <span class="fx-spark" *ngFor="let s of sparks" [ngStyle]="s"></span>
        </ng-container>
        <ng-container *ngSwitchCase="'borsha'">
          <span class="fx-cloud" *ngFor="let c of clouds" [ngStyle]="c"></span>
          <span class="fx-rain" *ngFor="let r of rain" [ngStyle]="r"></span>
          <span class="fx-sunbreak"></span>
        </ng-container>
        <ng-container *ngSwitchCase="'shorot'">
          <span class="fx-cloud" *ngFor="let c of clouds" [ngStyle]="c"></span>
        </ng-container>
        <ng-container *ngSwitchCase="'hemonto'">
          <span class="fx-kash" *ngFor="let k of kash" [ngStyle]="k"></span>
          <span class="fx-leaf" *ngFor="let l of leaves" [ngStyle]="l"></span>
        </ng-container>
        <ng-container *ngSwitchCase="'sheet'">
          <span class="fx-fog" *ngFor="let f of fogs" [ngStyle]="f"></span>
        </ng-container>
        <ng-container *ngSwitchCase="'bosonto'">
          <svg class="fx-bird" *ngFor="let b of birds" [ngStyle]="b" viewBox="0 0 40 16" fill="none" aria-hidden="true">
            <path d="M2 10 Q10 2 20 10 Q30 2 38 10" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>
          </svg>
          <span class="fx-petal" *ngFor="let p of petals" [ngStyle]="p"></span>
        </ng-container>
      </ng-container>
    </div>
  `,
  styles: [`
    .theme-fx {
      position: fixed;
      inset: 0;
      z-index: -1;
      pointer-events: none;
      overflow: hidden;
    }
  `]
})
export class ThemeEffectsComponent {
  themeSvc = inject(ThemeService);

  readonly sparks: ParticleStyle[];
  readonly rain: ParticleStyle[];
  readonly clouds: ParticleStyle[];
  readonly leaves: ParticleStyle[];
  readonly fogs: ParticleStyle[];
  readonly petals: ParticleStyle[];
  readonly kash: ParticleStyle[];
  readonly birds: ParticleStyle[];

  constructor() {
    const r = rng(20261130);

    // গ্রীষ্ম: warm sparks rising slowly in the sunlit corner.
    this.sparks = Array.from({ length: 8 }, () => ({
      left: `${55 + r() * 42}%`,
      top: `${6 + r() * 42}%`,
      animationDelay: `${(r() * 6).toFixed(1)}s`,
      animationDuration: `${(5 + r() * 4).toFixed(1)}s`,
      opacity: (0.35 + r() * 0.3).toFixed(2),
    }));

    // বর্ষা: thin rain streaks + a few grey clouds up top.
    this.rain = Array.from({ length: 26 }, () => ({
      left: `${(r() * 100).toFixed(1)}%`,
      animationDelay: `${(r() * 1.4).toFixed(2)}s`,
      animationDuration: `${(0.85 + r() * 0.5).toFixed(2)}s`,
      opacity: (0.25 + r() * 0.25).toFixed(2),
    }));
    this.clouds = Array.from({ length: 4 }, (_, i) => ({
      left: `${(r() * 80).toFixed(1)}%`,
      top: `${3 + i * 5 + r() * 4}%`,
      animationDelay: `${(-r() * 60).toFixed(0)}s`,
      animationDuration: `${(70 + r() * 50).toFixed(0)}s`,
      width: `${130 + r() * 90}px`,
      opacity: (0.5 + r() * 0.25).toFixed(2),
    }));

    // হেমন্ত: golden leaves falling with a sway.
    this.leaves = Array.from({ length: 12 }, () => ({
      left: `${(r() * 100).toFixed(1)}%`,
      animationDelay: `${(r() * 10).toFixed(1)}s`,
      animationDuration: `${(9 + r() * 5).toFixed(1)}s`,
      width: `${9 + r() * 6}px`,
      height: `${12 + r() * 7}px`,
      opacity: (0.5 + r() * 0.3).toFixed(2),
    }));

    // হেমন্ত: kash-flower tufts swaying along the bottom edge.
    this.kash = Array.from({ length: 7 }, (_, i) => ({
      left: `${(4 + i * 14 + r() * 6).toFixed(1)}%`,
      animationDelay: `${(-r() * 4).toFixed(1)}s`,
      animationDuration: `${(4.5 + r() * 2).toFixed(1)}s`,
      width: `${20 + r() * 14}px`,
      height: `${46 + r() * 26}px`,
      opacity: (0.5 + r() * 0.25).toFixed(2),
    }));

    // শীত: slow banks of pale fog.
    this.fogs = Array.from({ length: 3 }, (_, i) => ({
      left: `${(-20 + r() * 40).toFixed(0)}%`,
      top: `${12 + i * 30 + r() * 8}%`,
      animationDelay: `${(-r() * 80).toFixed(0)}s`,
      animationDuration: `${(80 + r() * 40).toFixed(0)}s`,
      opacity: (0.35 + r() * 0.15).toFixed(2),
    }));

    // বসন্ত: pink/red petals drifting down.
    this.petals = Array.from({ length: 14 }, () => ({
      left: `${(r() * 100).toFixed(1)}%`,
      animationDelay: `${(r() * 12).toFixed(1)}s`,
      animationDuration: `${(10 + r() * 6).toFixed(1)}s`,
      width: `${8 + r() * 5}px`,
      height: `${8 + r() * 5}px`,
      opacity: (0.55 + r() * 0.3).toFixed(2),
    }));

    // বসন্ত: birds flying across the sky, one after another.
    this.birds = Array.from({ length: 2 }, (_, i) => ({
      left: '0',
      top: `${8 + i * 7 + r() * 4}%`,
      animationDelay: `${(i * 11 + r() * 4).toFixed(1)}s`,
      animationDuration: `${(24 + r() * 6).toFixed(1)}s`,
      opacity: (0.45 + r() * 0.2).toFixed(2),
    }));
  }
}
