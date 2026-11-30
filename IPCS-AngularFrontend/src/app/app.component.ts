import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { NotificationService } from './core/services/notification';
import { ThemeService } from './core/services/theme';
import { ThemeEffectsComponent } from './shared/components/theme-effects/theme-effects';

/**
 * Root AppComponent
 * Includes the main router outlet and the global notification (toast) container.
 * The seasonal effects layer renders here, before the outlet, so the same
 * season shows on every page (login, dashboard, all features).
 */
@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, CommonModule, ThemeEffectsComponent],
  template: `
    <app-theme-effects></app-theme-effects>
    <!-- Main View -->
    <router-outlet></router-outlet>
  `,
  styles: [``]
})
export class AppComponent {
  // Injecting ThemeService applies the saved/auto season at startup.
  private theme = inject(ThemeService);

  constructor(public notification: NotificationService) {
    // Prevent mouse wheel from changing values on focused number inputs globally,
    // by blurring the input, ensuring page scroll is not blocked.
    document.addEventListener('wheel', () => {
      const activeEl = document.activeElement;
      if (
        activeEl &&
        activeEl.tagName === 'INPUT' &&
        (activeEl as HTMLInputElement).type === 'number'
      ) {
        (activeEl as HTMLInputElement).blur();
      }
    });
  }
}
