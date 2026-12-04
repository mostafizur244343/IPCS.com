import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { AuthService } from '../../../core/services/auth';
import { LogoComponent } from '../../../shared/components/logo/logo';
import { LanguageSwitcherComponent } from '../../../shared/components/language-switcher/language-switcher';

/**
 * ResetPasswordComponent — step 3 of the email OTP reset flow,
 * in the Atelier shell shared with login.
 * Expects ?email=...&token=... from the verify-otp step; without them it
 * sends the user back to /forgot-password.
 */
@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, LogoComponent, TranslatePipe, LanguageSwitcherComponent],
  templateUrl: './reset-password.html',
})
export class ResetPasswordComponent implements OnInit {
  email = '';
  token = '';
  newPassword = '';
  confirmPassword = '';
  isLoading = false;
  errorMsg = '';
  successMsg = '';
  showPassword = false;
  showConfirmPassword = false;

  constructor(
    private auth: AuthService,
    private route: ActivatedRoute,
    private router: Router,
    private translate: TranslateService,
  ) {}

  ngOnInit() {
    this.email = this.route.snapshot.queryParamMap.get('email') ?? '';
    this.token = this.route.snapshot.queryParamMap.get('token') ?? '';
    if (!this.email || !this.token) {
      this.router.navigate(['/forgot-password']);
    }
  }

  togglePassword() {
    this.showPassword = !this.showPassword;
  }

  toggleConfirmPassword() {
    this.showConfirmPassword = !this.showConfirmPassword;
  }

  onSubmit() {
    if (this.newPassword !== this.confirmPassword) {
      this.errorMsg = this.translate.instant('validation.passwordMismatch');
      return;
    }
    this.isLoading = true;
    this.errorMsg = '';

    this.auth.resetPassword({
      email: this.email,
      resetToken: this.token,
      newPassword: this.newPassword,
      confirmPassword: this.confirmPassword,
    }).subscribe({
      next: () => {
        this.isLoading = false;
        this.successMsg = this.translate.instant('auth.resetSuccess');
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMsg = err.error?.message || err.error?.Message || this.translate.instant('auth.invalidCredentials');
      },
    });
  }

  goToLogin() {
    this.router.navigate(['/login']);
  }
}
