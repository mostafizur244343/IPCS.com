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
  /** v17: butterfly split halves (PIL-cut left/right webp). */
  wingL?: string;
  wingR?: string;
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
 *   জুলাই  july    — জুলাই আন্দোলন (জুলাই ২০২৪, ঋতু নয়): লাল ভোরের
 *                    আকাশে উদীয়মান লাল সূর্য + দুলন্ত বাংলাদেশের
 *                    পতাকা + ঝরন্ত লাল পাপড়ি + উড়ন্ত পাখি।
 *                    Manual-only option (never picked by 'auto').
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
 * in styles.css (SEASON THEMES section) — except July's, which live in
 * this component's inline styles; this file only positions the
 * particles. Scene images are chosen in styles.css per data-theme.
 *
 * v10: the richer per-season animations (sun, branch, snow, butterflies,
 * farmers, ...) also define their classes + keyframes in this
 * component's inline styles below.
 *
 * v17 (2026-12-02): PHOTOREALISTIC cutouts — user: সব আসল/real,
 * watercolor/cartoon নয়। SVG ফল/সূর্য/চাষী/প্রজাপতি/কাশফুল মোছা,
 * বদলে public/assets/anim/*.webp কাটআউট (PNG → lossy webp q82,
 * alpha-সহ, ~1.09 MB → ~0.24 MB)। সংখ্যা ~২০৫ → ২২০ (+১৫: শিশির
 * +১২, বড় তুষার +৩, নদীর streak +১, কাটা চাষী −১; কুয়াশা ×৩
 * display:none থাকায় আঁকা নোড +১২)। শুধু transform/opacity
 * অ্যানিমেশন (নদীর background-position-x একটিমাত্র ব্যতিক্রম),
 * Ken Burns প্যান অছোঁয়া, নতুন নিয়ম styles.css-এর v17 ব্লকে
 * (কম্পোনেন্ট CSS বাজেট ৮ kB)।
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
          <img class="fx-sun" src="/assets/anim/sun.webp" alt="" draggable="false">
          <svg class="fx-branch" viewBox="0 0 280 160" fill="none" aria-hidden="true">
            <defs>
              <linearGradient id="fx-bark" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stop-color="#8a5a30"/><stop offset="1" stop-color="#5d3d1e"/>
              </linearGradient>
              <linearGradient id="fx-leafg" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stop-color="#7fb23e"/><stop offset="0.55" stop-color="#4e7a2e"/><stop offset="1" stop-color="#2f5420"/>
              </linearGradient>
            </defs>
            <path d="M282 2 C 232 20, 192 30, 152 55 C 122 75, 96 102, 80 142" stroke="url(#fx-bark)" stroke-width="7" stroke-linecap="round"/>
            <path d="M202 28 C 182 55, 166 70, 142 86" stroke="url(#fx-bark)" stroke-width="4" stroke-linecap="round"/>
            <path d="M168 62 C 158 78, 152 92, 150 108" stroke="url(#fx-bark)" stroke-width="2.5" stroke-linecap="round"/>
            <g stroke="#2f5420" stroke-width="1" opacity="0.8">
              <g transform="translate(126 42) rotate(-28)"><path d="M0 0 C 14 -11, 32 -10, 40 0 C 32 10, 14 11, 0 0 Z" fill="url(#fx-leafg)" stroke="none"/><path d="M2 0 L38 0"/></g>
              <g transform="translate(88 84) rotate(-48)"><path d="M0 0 C 13 -10, 30 -9, 37 0 C 30 9, 13 10, 0 0 Z" fill="url(#fx-leafg)" stroke="none"/><path d="M2 0 L35 0"/></g>
              <g transform="translate(174 31) rotate(-12)"><path d="M0 0 C 13 -10, 30 -9, 37 0 C 30 9, 13 10, 0 0 Z" fill="url(#fx-leafg)" stroke="none"/><path d="M2 0 L35 0"/></g>
              <g transform="translate(218 8) rotate(-8)"><path d="M0 0 C 12 -9, 28 -8, 34 0 C 28 8, 12 9, 0 0 Z" fill="url(#fx-leafg)" stroke="none"/><path d="M2 0 L32 0"/></g>
              <g transform="translate(66 124) rotate(-60)"><path d="M0 0 C 11 -9, 26 -8, 32 0 C 26 8, 11 9, 0 0 Z" fill="url(#fx-leafg)" stroke="none"/><path d="M2 0 L30 0"/></g>
              <g transform="translate(148 69) rotate(-35)"><path d="M0 0 C 13 -10, 30 -9, 37 0 C 30 9, 13 10, 0 0 Z" fill="url(#fx-leafg)" stroke="none"/><path d="M2 0 L35 0"/></g>
            </g>
          </svg>
          <img class="fx-mango" *ngFor="let m of mangoes" [ngStyle]="m" src="/assets/anim/mango.webp" alt="" draggable="false">
          <img class="fx-jack" *ngFor="let j of jackfruits" [ngStyle]="j" src="/assets/anim/jackfruit.webp" alt="" draggable="false">
          <span class="fx-spark" *ngFor="let s of sparks" [ngStyle]="s"></span>
        </ng-container>
        <ng-container *ngSwitchCase="'borsha'">
          <span class="fx-cloud" *ngFor="let c of clouds" [ngStyle]="c"></span>
          <span class="fx-rain" *ngFor="let r of rain" [ngStyle]="r"></span>
          <span class="fx-rain2" *ngFor="let r2 of rain2" [ngStyle]="r2"></span>
          <span class="fx-rain-ripple" *ngFor="let rp of rainRipples" [ngStyle]="rp"></span>
        </ng-container>
        <ng-container *ngSwitchCase="'shorot'">
          <div class="fx-riverflow"></div>
          <span class="fx-cloud" *ngFor="let c of clouds" [ngStyle]="c"></span>
          <svg class="fx-bird" *ngFor="let b of shorotBirds" [ngStyle]="b" viewBox="0 0 44 20" fill="none" aria-hidden="true">
            <path d="M12 11 L2 8 L11 14 Z" fill="#475569"/>
            <ellipse cx="23" cy="11" rx="10" ry="4.5" fill="#64748b"/>
            <ellipse cx="23" cy="12.5" rx="8" ry="3" fill="#94a3b8" opacity="0.7"/>
            <circle cx="31.5" cy="9" r="3.4" fill="#64748b"/>
            <path d="M34.5 8.5 L39 9.8 L34.5 11 Z" fill="#f59e0b"/>
            <circle cx="32.5" cy="8" r="0.9" fill="#0f172a"/>
            <path class="wing-up" d="M21 10 C 15 1, 8 -1, 5 1 C 9 8, 14 11, 21 11 Z" fill="#475569"/>
            <path class="wing-down" d="M21 12 C 15 20, 9 22, 6 20 C 10 14, 15 12, 21 12 Z" fill="#334155"/>
          </svg>
          <img class="fx-kashwhite" *ngFor="let k of kashWhite" [ngStyle]="k" src="/assets/anim/kashful.webp" alt="" draggable="false">
          <span class="fx-fluff" *ngFor="let f of fluff" [ngStyle]="f"></span>
        </ng-container>
        <ng-container *ngSwitchCase="'hemonto'">
          <div class="fx-paddyband"></div>
          <img class="fx-farmer-walk" src="/assets/anim/farmer.webp" alt="" draggable="false">
          <span class="fx-kash" *ngFor="let k of kash" [ngStyle]="k"></span>
          <span class="fx-leaf" *ngFor="let l of leaves" [ngStyle]="l"></span>
        </ng-container>
        <ng-container *ngSwitchCase="'sheet'">
          <svg class="fx-barebranch" viewBox="0 0 240 150" fill="none" aria-hidden="true">
            <defs><linearGradient id="fx-twig" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stop-color="#57534e"/><stop offset="1" stop-color="#292524"/>
            </linearGradient></defs>
            <g stroke="url(#fx-twig)" stroke-linecap="round">
              <path d="M-2 0 C 60 25, 110 40, 150 75 C 180 100, 200 122, 216 148" stroke-width="5"/>
              <path d="M80 30 C 95 55, 100 72, 105 96" stroke-width="3"/>
              <path d="M140 60 C 160 80, 170 96, 176 116" stroke-width="3"/>
              <path d="M40 12 C 55 30, 62 44, 66 62" stroke-width="2.5"/>
              <path d="M105 96 C 112 108, 116 118, 118 128" stroke-width="2"/>
              <path d="M176 116 C 184 126, 190 134, 196 140" stroke-width="2"/>
              <path d="M66 62 C 74 72, 78 82, 80 92" stroke-width="1.8"/>
              <path d="M120 48 C 128 62, 132 74, 134 86" stroke-width="2"/>
            </g>
            <g class="fx-buds">
              <image class="fx-bud" href="/assets/anim/leaf-mango.webp" x="100" y="91" width="10" height="10" style="animation-delay: 0.1s"/>
              <image class="fx-bud" href="/assets/anim/leaf-mango.webp" x="113" y="123" width="10" height="10" style="animation-delay: 0.5s"/>
              <image class="fx-bud" href="/assets/anim/leaf-mango.webp" x="171" y="111" width="10" height="10" style="animation-delay: 0.9s"/>
              <image class="fx-bud" href="/assets/anim/leaf-mango.webp" x="61" y="57" width="10" height="10" style="animation-delay: 1.3s"/>
              <image class="fx-bud" href="/assets/anim/leaf-mango.webp" x="129" y="81" width="10" height="10" style="animation-delay: 1.7s"/>
              <image class="fx-bud" href="/assets/anim/leaf-mango.webp" x="75" y="87" width="10" height="10" style="animation-delay: 2.1s"/>
              <image class="fx-bud" href="/assets/anim/leaf-mango.webp" x="211" y="143" width="10" height="10" style="animation-delay: 2.5s"/>
              <image class="fx-bud" href="/assets/anim/leaf-mango.webp" x="145" y="70" width="10" height="10" style="animation-delay: 2.9s"/>
            </g>
          </svg>
          <span class="fx-fog" *ngFor="let f of fogs" [ngStyle]="f"></span>
          <span class="fx-snow" *ngFor="let s of snow" [ngStyle]="s"></span>
          <img class="fx-bigsnow" *ngFor="let s of bigSnow" [ngStyle]="s" src="/assets/anim/snowflake.webp" alt="" draggable="false">
          <span class="fx-deadleaf" *ngFor="let d of deadLeaves" [ngStyle]="d"></span>
          <span class="fx-dew" *ngFor="let d of dew" [ngStyle]="d"></span>
        </ng-container>
        <ng-container *ngSwitchCase="'bosonto'">
          <svg class="fx-bird" *ngFor="let b of birds" [ngStyle]="b" viewBox="0 0 44 20" fill="none" aria-hidden="true">
            <path d="M12 11 L2 8 L11 14 Z" fill="#475569"/>
            <ellipse cx="23" cy="11" rx="10" ry="4.5" fill="#64748b"/>
            <ellipse cx="23" cy="12.5" rx="8" ry="3" fill="#94a3b8" opacity="0.7"/>
            <circle cx="31.5" cy="9" r="3.4" fill="#64748b"/>
            <path d="M34.5 8.5 L39 9.8 L34.5 11 Z" fill="#f59e0b"/>
            <circle cx="32.5" cy="8" r="0.9" fill="#0f172a"/>
            <path class="wing-up" d="M21 10 C 15 1, 8 -1, 5 1 C 9 8, 14 11, 21 11 Z" fill="#475569"/>
            <path class="wing-down" d="M21 12 C 15 20, 9 22, 6 20 C 10 14, 15 12, 21 12 Z" fill="#334155"/>
          </svg>
          <span class="fx-butterfly" *ngFor="let bf of butterflies" [ngStyle]="bf">
            <img class="wing-l" [src]="bf.wingL" alt="" draggable="false">
            <img class="wing-r" [src]="bf.wingR" alt="" draggable="false">
          </span>
          <span class="fx-petal" *ngFor="let p of petals" [ngStyle]="p"></span>
          <span class="fx-krishna" *ngFor="let k of krishna" [ngStyle]="k"></span>
        </ng-container>
        <ng-container *ngSwitchCase="'july'">
          <svg class="fx-july-flag" *ngFor="let f of julyFlags" [ngStyle]="f" viewBox="0 0 72 52" aria-hidden="true">
            <defs>
              <linearGradient id="fx-flag-g" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stop-color="#059669"/><stop offset="0.55" stop-color="#006a4e"/><stop offset="1" stop-color="#064e3b"/>
              </linearGradient>
              <radialGradient id="fx-disc-g" cx="0.4" cy="0.35" r="0.8">
                <stop offset="0" stop-color="#fca5a5"/><stop offset="0.5" stop-color="#ef4444"/><stop offset="1" stop-color="#b91c1c"/>
              </radialGradient>
            </defs>
            <path d="M6 2 L6 50" stroke="#78350f" stroke-width="2.5" stroke-linecap="round"/>
            <circle cx="6" cy="2" r="2.6" fill="#f59e0b"/>
            <path d="M6 4 C 22 0, 44 2, 66 8 L 66 34 C 44 28, 22 26, 6 30 Z" fill="url(#fx-flag-g)"/>
            <path d="M6 4 C 22 0, 44 2, 66 8 L 66 14 C 44 8, 22 6, 6 10 Z" fill="#ffffff" opacity="0.14"/>
            <path d="M6 24 C 22 20, 44 22, 66 28 L 66 34 C 44 28, 22 26, 6 30 Z" fill="#000000" opacity="0.14"/>
            <circle cx="34" cy="17" r="9" fill="url(#fx-disc-g)"/>
            <circle cx="31" cy="14" r="2.6" fill="#fecaca" opacity="0.7"/>
          </svg>
          <svg class="fx-bird" *ngFor="let b of julyBirds" [ngStyle]="b" viewBox="0 0 44 20" fill="none" aria-hidden="true">
            <path d="M12 11 L2 8 L11 14 Z" fill="#475569"/>
            <ellipse cx="23" cy="11" rx="10" ry="4.5" fill="#64748b"/>
            <ellipse cx="23" cy="12.5" rx="8" ry="3" fill="#94a3b8" opacity="0.7"/>
            <circle cx="31.5" cy="9" r="3.4" fill="#64748b"/>
            <path d="M34.5 8.5 L39 9.8 L34.5 11 Z" fill="#f59e0b"/>
            <circle cx="32.5" cy="8" r="0.9" fill="#0f172a"/>
            <path class="wing-up" d="M21 10 C 15 1, 8 -1, 5 1 C 9 8, 14 11, 21 11 Z" fill="#475569"/>
            <path class="wing-down" d="M21 12 C 15 20, 9 22, 6 20 C 10 14, 15 12, 21 12 Z" fill="#334155"/>
          </svg>
          <span class="fx-redpetal" *ngFor="let p of redPetals" [ngStyle]="p"></span>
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
    /* জুলাই আন্দোলন: দুলন্ত বাংলাদেশের পতাকা — v16: কাপড়ের ঢেউ (skew + চাপা/টানা) */
    .theme-fx .fx-july-flag {
      position: absolute;
      transform-origin: left center;
      animation: fx-july-flag-wave 3.2s ease-in-out infinite alternate;
    }
    @keyframes fx-july-flag-wave {
      0% { transform: rotate(-2deg) skewY(-2deg) scaleX(0.97); }
      50% { transform: rotate(0.4deg) skewY(0.6deg) scaleX(1.01); }
      100% { transform: rotate(2.5deg) skewY(2.2deg) scaleX(0.98); }
    }
    /* জুলাই আন্দোলন: ঝরন্ত লাল পাপড়ি */
    .theme-fx .fx-redpetal {
      position: absolute;
      top: 0;
      border-radius: 50% 50% 50% 4px;
      background: radial-gradient(circle at 35% 35%, #fca5a5, #b91c1c);
      animation: fx-redpetal-fall 13s linear infinite;
    }
    /* v16: লাল পাপড়ি — দুলে + উল্টে (scaleX ফ্লিপ) পড়ে */
    @keyframes fx-redpetal-fall {
      0% { transform: translate3d(0, -5vh, 0) rotate(0deg) scaleX(1); }
      25% { transform: translate3d(-18px, 26vh, 0) rotate(110deg) scaleX(0.55); }
      50% { transform: translate3d(14px, 52vh, 0) rotate(210deg) scaleX(-1); }
      75% { transform: translate3d(-12px, 78vh, 0) rotate(290deg) scaleX(-0.55); }
      100% { transform: translate3d(-4px, 108vh, 0) rotate(380deg) scaleX(1); }
    }

    /* v17: আসল সূর্যের কাটআউট (sun.webp) — গ্রেডিয়েন্ট ডিস্ক + box-shadow
       + রশ্মি ::after (styles.css v16) সব মোছা; একই fx-sun-arc 60s-এ
       আসল সূর্যই আকাশ পেরিয়ে ওঠা-নামা করে। */
    .fx-sun {
      position: absolute;
      left: 0;
      top: 0;
      width: 120px;
      height: auto;
      opacity: 0;
      will-change: transform;
      animation: fx-sun-arc 60s linear infinite;
    }

    @keyframes fx-sun-arc {
      0% { transform: translate(3vw, 74vh); opacity: 0; }
      10% { opacity: 0.9; }
      50% { transform: translate(45vw, 3vh); opacity: 1; }
      90% { opacity: 0.9; }
      100% { transform: translate(88vw, 74vh); opacity: 0; }
    }
    .fx-branch {
      position: absolute;
      top: -6px;
      right: -8px;
      width: 280px;
      height: 160px;
      transform-origin: top right;
      animation: fx-branch-sway 7s ease-in-out infinite alternate;
    }
    @keyframes fx-branch-sway {
      from { transform: rotate(-1.2deg); }
      to { transform: rotate(1.8deg); }
    }
    /* v17: আসল আম/কাঁঠালের কাটআউট (mango.webp / jackfruit.webp) —
       SVG ফল মোছা; একই fx-pendulum দোলা। height:auto — ছবির আসল
       অনুপাত (আম 190×300, কাঁঠাল 300×214) যাতে চেপ্টা না হয়। */
    .fx-mango, .fx-jack {
      position: absolute;
      height: auto;
      transform-origin: top center;
      will-change: transform;
      animation: fx-pendulum 5s ease-in-out infinite alternate;
    }
    /* v16: ডালে ঝোলা ফল — গোড়া থেকে দোলা + হালকা নিচে-নামা */
    @keyframes fx-pendulum {
      from { transform: rotate(-4deg) translateY(0); }
      50% { transform: rotate(0.5deg) translateY(1.5px); }
      to { transform: rotate(5deg) translateY(0); }
    }
    /* v17: নরম গোল তুষারকণা — clip-path তারকা মোছা (নকল দেখাত);
       radial সাদা + 0.5px blur; একই fx-snow-fall দুলে-পড়া। */
    .fx-snow {
      position: absolute;
      top: 0;
      border-radius: 50%;
      background: radial-gradient(circle, #fff 0%, rgba(255,255,255,.9) 60%, rgba(226,232,240,.75) 100%);
      filter: blur(0.5px);
      animation: fx-snow-fall 14s linear infinite;
    }
    @keyframes fx-snow-fall {
      0% { transform: translate(0, -5vh) rotate(0deg); }
      20% { transform: translate(16px, 20vh) rotate(70deg); }
      40% { transform: translate(-14px, 42vh) rotate(150deg); }
      60% { transform: translate(14px, 64vh) rotate(230deg); }
      80% { transform: translate(-10px, 86vh) rotate(310deg); }
      100% { transform: translate(0, 106vh) rotate(390deg); }
    }
    /* v16: শুকনো পাতা — শিরা + শেডিং, বাতাসে উল্টে-পাল্টে পড়ে */
    .fx-deadleaf {
      position: absolute;
      top: 0;
      border-radius: 70% 4px 70% 4px;
      background:
        linear-gradient(45deg, transparent 47%, rgba(60, 40, 10, 0.55) 50%, transparent 53%),
        linear-gradient(135deg, #c49a52 0%, #a97c3f 45%, #6b4a1e 100%);
      box-shadow: inset 0 0 5px rgba(60, 40, 10, 0.4);
      animation: fx-deadleaf-fall 14s linear infinite;
    }
    @keyframes fx-deadleaf-fall {
      0% { transform: translate(0, -5vh) rotate(0deg) scaleX(1); opacity: 0; }
      8% { opacity: 0.85; }
      25% { transform: translate(20px, 26vh) rotate(140deg) scaleX(0.5); }
      50% { transform: translate(-16px, 52vh) rotate(280deg) scaleX(-1); }
      75% { transform: translate(14px, 78vh) rotate(430deg) scaleX(-0.5); }
      100% { transform: translate(6px, 106vh) rotate(580deg) scaleX(1); opacity: 0.85; }
    }
    .fx-barebranch {
      position: absolute;
      top: -4px;
      left: -6px;
      width: 240px;
      height: 150px;
      opacity: 0.55;
      transform-origin: top left;
      animation: fx-branch-sway 9s ease-in-out infinite alternate;
    }
    /* বর্ষা — second rain layer + river ripples */
    .fx-rain2 {
      position: absolute;
      top: 0;
      background: linear-gradient(to bottom, rgba(190, 210, 230, 0), rgba(190, 210, 230, 0.75));
      animation: fx-rain2-fall 0.8s linear infinite;
    }
    /* v16: দ্বিতীয় বৃষ্টির স্তর — লম্বা ফোঁটা, হালকা কোণে (12°) তির্যক পড়ে */
    @keyframes fx-rain2-fall {
      from { transform: translate(0, -12vh) rotate(12deg); }
      to { transform: translate(-5vw, 110vh) rotate(12deg); }
    }
    .fx-rain-ripple {
      position: absolute;
      border: 2px solid rgba(255, 255, 255, 0.55);
      border-radius: 50%;
      animation: fx-rain-ripple-grow 4s ease-out infinite;
    }
    /* v16: নদীর ঢেউ — আসল ঢেউয়ের মতো চ্যাপ্টা উপবৃত্ত (scaleY 0.45), ছড়িয়ে মিলিয়ে যায় */
    @keyframes fx-rain-ripple-grow {
      0% { transform: translate(-50%, -50%) scale(0.25, 0.11); opacity: 0.55; }
      40% { opacity: 0.4; }
      100% { transform: translate(-50%, -50%) scale(1.7, 0.77); opacity: 0; }
    }
    /* v17: আসল কাশফুলের কাটআউট (kashful.webp) — radial গ্রেডিয়েন্ট
       টাফ্ট মোছা; একই fx-kash-sway 5s। height:auto — ছবির অনুপাত
       (343×400) অক্ষত। v16-এর ::before/::after সুতো styles.css-এর
       v17 ব্লকে content:none দিয়ে নেভানো হয়েছে। */
    .fx-kashwhite {
      position: absolute;
      bottom: 0;
      height: auto;
      transform-origin: bottom center;
      will-change: transform;
      animation: fx-kash-sway 5s ease-in-out infinite alternate;
    }
    @keyframes fx-kash-sway {
      from { transform: rotate(-3deg); }
      to { transform: rotate(3.5deg); }
    }
    .fx-fluff {
      position: absolute;
      border-radius: 50%;
      background: radial-gradient(circle, rgba(255,255,255,.95) 0%, rgba(255,255,255,.55) 55%, rgba(255,255,255,0) 100%);
      animation: fx-fluff-drift 20s linear infinite;
    }
    @keyframes fx-fluff-drift {
      0% { transform: translate(-6vw, 0); opacity: 0; }
      10% { opacity: 0.9; }
      25% { transform: translate(25vw, -14px); opacity: 0.85; }
      50% { transform: translate(50vw, 2px); opacity: 0.85; }
      75% { transform: translate(78vw, -12px); opacity: 0.75; }
      90% { opacity: 0.7; }
      100% { transform: translate(106vw, -6vh); opacity: 0; }
    }
    /* হেমন্ত — paddy band, farmer cutting, farmer walking home */
    .fx-paddyband {
      position: absolute;
      left: -2%;
      right: -2%;
      bottom: 0;
      height: 118px;
      background:
        repeating-linear-gradient(90deg, rgba(160, 120, 20, 0.5) 0 2px, rgba(160, 120, 20, 0) 2px 15px),
        linear-gradient(to top, rgba(212, 164, 32, 0.55), rgba(232, 196, 80, 0.35) 60%, rgba(232, 196, 80, 0));
      transform-origin: bottom center;
      animation: fx-paddyband-sway 5s ease-in-out infinite alternate;
    }
    @keyframes fx-paddyband-sway {
      from { transform: skewX(-1.4deg); }
      to { transform: skewX(1.4deg); }
    }
    /* v17: হাঁটা চাষী — আসল কাটআউট (farmer.webp, 213×400)।
       কার্টুন .fx-farmer-cut SVG + কাস্তে মোছা (নতুন hemonto ছবিতেই
       কাস্তে হাতে আসল চাষী আছে)। একটাই still ছবি বলে পা দোলানো
       (v16 fx-leg-swing) যাবে না — শুধু fx-walk-across 75s-এর
       ওঠা-নামা (bob) + হালকা sway থাকে; styles.css-এর v16
       leg-swing নিয়ম এখন মৃত (লক্ষ্য এলিমেন্ট নেই)। */
    .fx-farmer-walk {
      position: absolute;
      left: 0;
      bottom: 34px;
      width: 64px;
      height: auto;
      opacity: 0.9;
      will-change: transform;
      animation: fx-walk-across 75s linear infinite;
    }
    /* v16: হাঁটা কৃষক — পা দোলায় (leg swing) + শরীর ওঠা-নামা (bob) */
    @keyframes fx-walk-across {
      0% { transform: translate(-12vw, 0); }
      12% { transform: translate(4vw, -6px); }
      25% { transform: translate(20vw, 0); }
      37% { transform: translate(36vw, -6px); }
      50% { transform: translate(52vw, 0); }
      62% { transform: translate(68vw, -6px); }
      75% { transform: translate(84vw, 0); }
      87% { transform: translate(100vw, -6px); }
      100% { transform: translate(116vw, 0); }
    }

    /* বসন্ত — butterflies + krishnachura flowers */
    .fx-butterfly {
      position: absolute;
      animation: fx-butterfly-fly 22s ease-in-out infinite;
    }
    /* v16: প্রজাপতি — বাঁকা পথে ওড়ে (waypoint-এ থেমে ফুলে বসে, মোড়ে হেলে যায়) */
    @keyframes fx-butterfly-fly {
      0% { transform: translate(0, 0) rotate(0deg); }
      12% { transform: translate(38px, -26px) rotate(6deg); }
      20% { transform: translate(70px, -38px) rotate(2deg); }
      28% { transform: translate(70px, -34px) rotate(0deg); }
      40% { transform: translate(118px, -6px) rotate(-7deg); }
      50% { transform: translate(150px, 6px) rotate(-2deg); }
      58% { transform: translate(150px, 10px) rotate(0deg); }
      70% { transform: translate(196px, -30px) rotate(8deg); }
      80% { transform: translate(230px, -44px) rotate(3deg); }
      88% { transform: translate(230px, -40px) rotate(0deg); }
      100% { transform: translate(310px, -8px) rotate(-4deg); }
    }
    /* v17: প্রজাপতি — আসল কাটআউটের দুই অর্ধেক (PIL-এ বাম/ডান কাটা)।
       বাম অর্ধেকের transform-origin ডান কিনারা, ডান অর্ধেকের বাম
       কিনারা — scaleX flap-এ ডানা ভিতরের কিনারায় ভাঁজ হয়, মাঝের
       শরীর জোড়া থাকে। কাটা খারাপ দেখালে ফলব্যাক: পুরো ছবিতে
       হালকা scaleX 1→0.88 flap (styles.css v17-এ মন্তব্যসহ রাখা)। */
    .fx-butterfly .wing-l, .fx-butterfly .wing-r {
      position: absolute;
      top: 0;
      width: 50%;
      height: 100%;
      will-change: transform;
      animation: fx-flap 0.26s ease-in-out infinite alternate;
    }
    .fx-butterfly .wing-l { left: 0; transform-origin: right center; }
    .fx-butterfly .wing-r { right: 0; transform-origin: left center; }
    /* v16: ডানা ঝাপটানো — প্রায় বন্ধ (0.12) পর্যন্ত, 0.26s দ্রুত */
    @keyframes fx-flap {
      from { transform: scaleX(1) rotate(0deg); }
      to { transform: scaleX(0.12) rotate(-6deg); }
    }

    /* v16: কৃষ্ণচূড়া ফুল — ৫ পাপড়ির আকৃতি (radial পাপড়ি) + হলুদ কেন্দ্র, দুলে পড়ে */
    .fx-krishna {
      position: absolute;
      top: 0;
      border-radius: 50%;
      background:
        radial-gradient(circle at 50% 12%, #ff6b1a 0 22%, transparent 23%),
        radial-gradient(circle at 88% 50%, #e63b12 0 22%, transparent 23%),
        radial-gradient(circle at 50% 88%, #ff6b1a 0 22%, transparent 23%),
        radial-gradient(circle at 12% 50%, #e63b12 0 22%, transparent 23%),
        radial-gradient(circle at 50% 50%, #facc15 0 16%, #c22e0a 17%, #c22e0a 100%);
      animation: fx-krishna-fall 12s linear infinite;
    }
    @keyframes fx-krishna-fall {
      0% { transform: translate(0, -5vh) rotate(0deg) scaleX(1); }
      25% { transform: translate(18px, 26vh) rotate(120deg) scaleX(0.55); }
      50% { transform: translate(-14px, 52vh) rotate(250deg) scaleX(-1); }
      75% { transform: translate(12px, 78vh) rotate(380deg) scaleX(-0.55); }
      100% { transform: translate(4px, 106vh) rotate(500deg) scaleX(1); }
    }
  `]
})
export class ThemeEffectsComponent {
  themeSvc = inject(ThemeService);

  readonly sparks: ParticleStyle[];
  readonly mangoes: ParticleStyle[];
  readonly jackfruits: ParticleStyle[];
  readonly rain: ParticleStyle[];
  readonly rain2: ParticleStyle[];
  readonly rainRipples: ParticleStyle[];
  readonly clouds: ParticleStyle[];
  readonly kashWhite: ParticleStyle[];
  readonly fluff: ParticleStyle[];
  readonly shorotBirds: ParticleStyle[];
  readonly leaves: ParticleStyle[];
  readonly fogs: ParticleStyle[];
  readonly snow: ParticleStyle[];
  readonly bigSnow: ParticleStyle[];
  readonly dew: ParticleStyle[];
  readonly deadLeaves: ParticleStyle[];
  readonly petals: ParticleStyle[];
  readonly butterflies: ParticleStyle[];
  readonly krishna: ParticleStyle[];
  readonly kash: ParticleStyle[];
  readonly birds: ParticleStyle[];
  readonly julyFlags: ParticleStyle[];
  readonly julyBirds: ParticleStyle[];
  readonly redPetals: ParticleStyle[];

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

    // গ্রীষ্ম: mangoes + jackfruit hanging from the branch, pendulum sway.
    // v17: আসল কাটআউট — width শুধু, height:auto (CSS) যাতে অনুপাত অক্ষত থাকে।
    this.mangoes = Array.from({ length: 2 }, (_, i) => ({
      left: `${78 + i * 8 + r() * 6}%`,
      top: `${15 + r() * 9}%`,
      animationDelay: `${(r() * 2).toFixed(1)}s`,
      animationDuration: `${(4 + r() * 1.5).toFixed(1)}s`,
      width: `${34 + r() * 10}px`,
      opacity: (0.85 + r() * 0.15).toFixed(2),
    }));
    this.jackfruits = Array.from({ length: 1 }, () => ({
      left: `${60 + r() * 6}%`,
      top: `${10 + r() * 5}%`,
      animationDelay: `${(r() * 2).toFixed(1)}s`,
      animationDuration: `${(5 + r() * 1.5).toFixed(1)}s`,
      width: '52px',
      opacity: '0.9',
    }));

    // বর্ষা: thin rain streaks + a few grey clouds up top.
    this.rain = Array.from({ length: 26 }, () => ({
      left: `${(r() * 100).toFixed(1)}%`,
      animationDelay: `${(r() * 1.4).toFixed(2)}s`,
      animationDuration: `${(0.85 + r() * 0.5).toFixed(2)}s`,
      opacity: (0.25 + r() * 0.25).toFixed(2),
    }));

    // বর্ষা: a second, denser rain layer + ripples on the river below.
    this.rain2 = Array.from({ length: 30 }, () => ({
      left: `${(r() * 100).toFixed(1)}%`,
      animationDelay: `${(r() * 1.2).toFixed(2)}s`,
      animationDuration: `${(0.6 + r() * 0.4).toFixed(2)}s`,
      width: '1.5px',
      height: `${50 + r() * 40}px`,
      opacity: (0.2 + r() * 0.25).toFixed(2),
    }));
    this.rainRipples = Array.from({ length: 10 }, (_, i) => ({
      left: `${(5 + r() * 90).toFixed(1)}%`,
      top: `${76 + r() * 16}%`,
      animationDelay: `${(i * 0.6 + r() * 0.5).toFixed(1)}s`,
      animationDuration: `${(3.5 + r() * 1.5).toFixed(1)}s`,
      width: `${46 + r() * 50}px`,
      height: `${46 + r() * 50}px`,
      opacity: '0.5',
    }));
    this.clouds = Array.from({ length: 4 }, (_, i) => ({
      left: `${(r() * 80).toFixed(1)}%`,
      top: `${3 + i * 5 + r() * 4}%`,
      animationDelay: `${(-r() * 60).toFixed(0)}s`,
      animationDuration: `${(70 + r() * 50).toFixed(0)}s`,
      width: `${130 + r() * 90}px`,
      opacity: (0.5 + r() * 0.25).toFixed(2),
    }));

    // শরৎ: white kash tufts along the bottom + fluff drifting across.
    // v17: আসল কাটআউট (kashful.webp 343×400) — width শুধু, height:auto।
    this.kashWhite = Array.from({ length: 7 }, (_, i) => ({
      left: `${(4 + i * 14 + r() * 6).toFixed(1)}%`,
      animationDelay: `${(-r() * 4).toFixed(1)}s`,
      animationDuration: `${(4.5 + r() * 2).toFixed(1)}s`,
      width: `${20 + r() * 14}px`,
      opacity: (0.55 + r() * 0.3).toFixed(2),
    }));
    this.fluff = Array.from({ length: 8 }, () => ({
      left: '0',
      top: `${30 + r() * 45}%`,
      animationDelay: `${(r() * 14).toFixed(1)}s`,
      animationDuration: `${(16 + r() * 10).toFixed(1)}s`,
      width: `${8 + r() * 7}px`,
      height: `${8 + r() * 7}px`,
      opacity: (0.5 + r() * 0.35).toFixed(2),
    }));
    // শরৎ: birds flying across the sky (reuses the .fx-bird style).
    this.shorotBirds = Array.from({ length: 2 }, (_, i) => ({
      left: '0',
      top: `${10 + i * 6 + r() * 4}%`,
      animationDelay: `${(i * 13 + r() * 4).toFixed(1)}s`,
      animationDuration: `${(26 + r() * 6).toFixed(1)}s`,
      opacity: (0.4 + r() * 0.2).toFixed(2),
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

    // শীত: snowflakes falling + swaying, and dry brown leaves.
    this.snow = Array.from({ length: 20 }, () => ({
      left: `${(r() * 100).toFixed(1)}%`,
      animationDelay: `${(r() * 12).toFixed(1)}s`,
      animationDuration: `${(9 + r() * 7).toFixed(1)}s`,
      width: `${5 + r() * 5}px`,
      height: `${5 + r() * 5}px`,
      opacity: (0.6 + r() * 0.4).toFixed(2),
    }));
    // v17: ৩টি বড় আসল তুষারকণা (snowflake.webp 271×300, হালকা
    // ধূসর-সাদা বলে শুধু গাঢ় অংশে) — sheet.webp-এর গাছের গুঁড়ি/
    // ডালপালার সামনে শুরু হয় (বাঁ গাছ ~10%, মাঝের গাছ ~35%,
    // ডান গাছ ~79%), ধীরে পড়ে (২৪–৩০s)।
    this.bigSnow = [
      { left: '9%', top: '28%', animationDelay: '0s', animationDuration: '26s', width: '120px', opacity: '0.85' },
      { left: '35%', top: '24%', animationDelay: '8s', animationDuration: '30s', width: '130px', opacity: '0.85' },
      { left: '79%', top: '22%', animationDelay: '16s', animationDuration: '24s', width: '120px', opacity: '0.85' },
    ];
    // v17: ঘাসের ব্যান্ডে (bottom ২–১৬%) শিশিরের twinkle বিন্দু ×১২ —
    // পুরো স্ক্রিনে ওয়াশ নয়, শুধু নিচের ঘাসে।
    this.dew = Array.from({ length: 12 }, () => ({
      left: `${(2 + r() * 96).toFixed(1)}%`,
      top: `${(84 + r() * 14).toFixed(1)}%`,
      animationDelay: `${(r() * 5).toFixed(1)}s`,
      animationDuration: '5s',
      width: `${3 + r() * 3}px`,
      height: `${3 + r() * 3}px`,
      opacity: '0.7',
    }));
    this.deadLeaves = Array.from({ length: 8 }, () => ({
      left: `${(r() * 100).toFixed(1)}%`,
      animationDelay: `${(r() * 10).toFixed(1)}s`,
      animationDuration: `${(11 + r() * 6).toFixed(1)}s`,
      width: `${10 + r() * 6}px`,
      height: `${12 + r() * 7}px`,
      opacity: (0.5 + r() * 0.35).toFixed(2),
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

    // বসন্ত: butterflies fluttering flower to flower + krishnachura blooms.
    // v17: দুই রঙের আসল কাটআউট (butterfly-1/2.webp, PIL-এ বাম/ডান
    // অর্ধেকে কাটা) — width/height প্রতিটির আসল অনুপাত মেনে
    // (১: 240×128 → 42×22, ২: 240×160 → 40×27)। ২য় প্রজাপতির
    // শুরু বামে আনা হলো (৩৮–৪৮% → ৩০–৪০%) যাতে bosonto.webp-এর
    // কৃষ্ণচূড়ার ডালপালা (বাঁ ~০–৫৫%) ছেড়ে খোলা আকাশে না যায়;
    // waypoint-এর থামার ধাপ (ফুলে বসা) অপরিবর্তিত।
    this.butterflies = Array.from({ length: 2 }, (_, i) => ({
      left: `${8 + i * 22 + r() * 10}%`,
      top: `${22 + i * 14 + r() * 10}%`,
      animationDelay: `${(i * 6 + r() * 3).toFixed(1)}s`,
      animationDuration: `${(20 + r() * 8).toFixed(1)}s`,
      width: i === 0 ? '42px' : '40px',
      height: i === 0 ? '22px' : '27px',
      opacity: '0.9',
      wingL: `/assets/anim/butterfly-${i + 1}-l.webp`,
      wingR: `/assets/anim/butterfly-${i + 1}-r.webp`,
    }));
    this.krishna = Array.from({ length: 10 }, () => ({
      left: `${(r() * 100).toFixed(1)}%`,
      animationDelay: `${(r() * 12).toFixed(1)}s`,
      animationDuration: `${(10 + r() * 6).toFixed(1)}s`,
      width: `${13 + r() * 7}px`,
      height: `${13 + r() * 7}px`,
      opacity: (0.6 + r() * 0.35).toFixed(2),
    }));

    // বসন্ত: birds flying across the sky, one after another.
    this.birds = Array.from({ length: 2 }, (_, i) => ({
      left: '0',
      top: `${8 + i * 7 + r() * 4}%`,
      animationDelay: `${(i * 11 + r() * 4).toFixed(1)}s`,
      animationDuration: `${(24 + r() * 6).toFixed(1)}s`,
      opacity: (0.45 + r() * 0.2).toFixed(2),
    }));

    // জুলাই আন্দোলন: দুলন্ত বাংলাদেশের পতাকা — আকাশের উপরের দিকে।
    this.julyFlags = Array.from({ length: 2 }, (_, i) => ({
      left: `${18 + i * 46 + r() * 8}%`,
      top: `${10 + i * 8 + r() * 6}%`,
      animationDelay: `${(i * 1.2 + r()).toFixed(1)}s`,
      animationDuration: `${(3.5 + r() * 1.5).toFixed(1)}s`,
      width: `${64 + r() * 16}px`,
      height: `${46 + r() * 12}px`,
      opacity: (0.85 + r() * 0.15).toFixed(2),
    }));

    // জুলাই আন্দোলন: পাখি উড়ে যায় আকাশ পেরিয়ে (.fx-bird স্টাইল শেয়ার করে)।
    this.julyBirds = Array.from({ length: 3 }, (_, i) => ({
      left: '0',
      top: `${8 + i * 6 + r() * 4}%`,
      animationDelay: `${(i * 9 + r() * 4).toFixed(1)}s`,
      animationDuration: `${(24 + r() * 6).toFixed(1)}s`,
      opacity: (0.45 + r() * 0.2).toFixed(2),
    }));

    // জুলাই আন্দোলন: ঝরন্ত লাল পাপড়ি।
    this.redPetals = Array.from({ length: 12 }, () => ({
      left: `${(r() * 100).toFixed(1)}%`,
      animationDelay: `${(r() * 12).toFixed(1)}s`,
      animationDuration: `${(10 + r() * 6).toFixed(1)}s`,
      width: `${8 + r() * 5}px`,
      height: `${8 + r() * 5}px`,
      opacity: (0.55 + r() * 0.3).toFixed(2),
    }));
  }
}
