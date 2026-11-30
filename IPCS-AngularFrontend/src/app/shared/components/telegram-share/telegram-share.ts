import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslatePipe } from '@ngx-translate/core';

/**
 * TelegramShareComponent
 * "Share" button that sends the IPCS app into any Telegram chat.
 *
 * Only rendered when the app is open inside Telegram (window.Telegram
 * .WebApp exists — i.e. via the @IPCSPharmaCareBot Mini App). Tapping
 * it calls Telegram.WebApp.switchInlineQuery(''), which opens
 * Telegram's chat picker with "@IPCSPharmaCareBot" prefilled; the
 * user picks a person/group/channel and the bot's inline card
 * (answered by the ipcs-telegram-bot service) is sent there.
 *
 * Outside Telegram the button is hidden — there is nothing to share
 * into. On very old Telegram clients without switchInlineQuery it
 * falls back to opening the Mini App link, which can be forwarded
 * from there.
 */
@Component({
  selector: 'app-telegram-share',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  template: `
    <button *ngIf="isInTelegram" type="button" class="tg-share-btn" (click)="share()" [title]="'nav.share' | translate">
      <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
      <span>{{ 'nav.share' | translate }}</span>
    </button>
  `,
  styles: [`
    .tg-share-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      border: 0;
      background: #0f766e;
      color: #fff;
      font-size: 12px;
      font-weight: 600;
      line-height: 1;
      padding: 9px 13px;
      border-radius: 999px;
      cursor: pointer;
      white-space: nowrap;
      box-shadow: 0 2px 6px rgba(15, 118, 110, 0.3);
      transition: background 0.18s, transform 0.15s, box-shadow 0.18s;
    }
    .tg-share-btn:hover { background: #0d6a63; }
    .tg-share-btn:active { transform: scale(0.96); }
  `]
})
export class TelegramShareComponent {
  /** True only when the app runs inside a Telegram Mini App. */
  get isInTelegram(): boolean {
    return typeof window !== 'undefined' && !!(window as any).Telegram?.WebApp;
  }

  share(): void {
    const tg = (window as any).Telegram?.WebApp;
    if (!tg) return;
    if (typeof tg.switchInlineQuery === 'function') {
      tg.switchInlineQuery('', ['users', 'groups', 'channels']);
    } else if (typeof tg.openTelegramLink === 'function') {
      tg.openTelegramLink('https://t.me/IPCSPharmaCareBot/pharmacare');
    }
  }
}
