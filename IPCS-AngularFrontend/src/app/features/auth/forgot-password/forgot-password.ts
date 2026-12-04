import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { AuthService } from '../../../core/services/auth';
import { LogoComponent } from '../../../shared/components/logo/logo';
import { LanguageSwitcherComponent } from '../../../shared/components/language-switcher/language-switcher';

/**
 * ForgotPasswordComponent — steps 1 and 2 of the email OTP reset flow,
 * in the Atelier shell shared with login.
 * Step 1: email -> a 6-digit code is sent (valid 10 minutes).
 * Step 2: enter the code -> on success, go to /reset-password with the
 * reset token. Resend is disabled for 60 seconds after each send
 * (the server also enforces a 1-minute cooldown).
 */
@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, LogoComponent, TranslatePipe, LanguageSwitcherComponent],
  templateUrl: './forgot-password.html',
})
export class ForgotPasswordComponent {
  email = '';
  code = '';
  step = 1;
  isLoading = false;
  errorMsg = '';
  infoMsg = '';
  resendDisabled = false;

  constructor(
    private auth: AuthService,
    private router: Router,
    private translate: TranslateService,
  ) {}

  sendCode() {
    this.isLoading = true;
    this.errorMsg = '';
    this.infoMsg = '';

    this.auth.forgotPassword(this.email.trim()).subscribe({
      next: () => {
        this.isLoading = false;
        this.step = 2;
        this.infoMsg = this.translate.instant('auth.codeSent');
        this.resendDisabled = true;
        setTimeout(() => (this.resendDisabled = false), 60000);
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMsg = err.error?.message || err.error?.Message || this.translate.instant('auth.invalidCredentials');
      },
    });
  }

  verifyCode() {
    this.isLoading = true;
    this.errorMsg = '';

    this.auth.verifyOtp(this.email.trim(), this.code.trim()).subscribe({
      next: (res) => {
        this.isLoading = false;
        const token = res.resetToken || res.ResetToken;
        this.router.navigate(['/reset-password'], {
          queryParams: { email: this.email.trim(), token },
        });
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMsg = err.error?.message || err.error?.Message || this.translate.instant('auth.invalidCredentials');
      },
    });
  }
}
