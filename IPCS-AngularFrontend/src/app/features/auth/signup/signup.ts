import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { AuthService } from '../../../core/services/auth';
import { LogoComponent } from '../../../shared/components/logo/logo';
import { LanguageSwitcherComponent } from '../../../shared/components/language-switcher/language-switcher';

/**
 * SignupComponent — public self-signup, Atelier shell shared with login.
 * Email AND mobile are both required; after signup the user can sign in
 * with either one. First public signup becomes SuperAdmin, later signups
 * stay pending until an admin assigns a role (shown on success).
 */
@Component({
  selector: 'app-signup',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, LogoComponent, TranslatePipe, LanguageSwitcherComponent],
  templateUrl: './signup.html',
})
export class SignupComponent {
  signupData = { fullName: '', email: '', mobileNumber: '', password: '', confirmPassword: '' };
  isLoading = false;
  errorMsg = '';
  successMsg = '';
  showPassword = false;
  showConfirmPassword = false;

  constructor(
    private auth: AuthService,
    private router: Router,
    private translate: TranslateService,
  ) {}

  togglePassword() {
    this.showPassword = !this.showPassword;
  }

  toggleConfirmPassword() {
    this.showConfirmPassword = !this.showConfirmPassword;
  }

  onSubmit() {
    if (this.signupData.password !== this.signupData.confirmPassword) {
      this.errorMsg = this.translate.instant('validation.passwordMismatch');
      return;
    }
    this.isLoading = true;
    this.errorMsg = '';
    this.successMsg = '';

    const payload = {
      fullName: this.signupData.fullName.trim(),
      email: this.signupData.email.trim(),
      mobileNumber: this.signupData.mobileNumber.trim(),
      password: this.signupData.password,
      confirmPassword: this.signupData.confirmPassword,
    };

    this.auth.signup(payload).subscribe({
      next: (res) => {
        this.isLoading = false;
        const isSuperAdmin = res.isSuperAdmin ?? res.IsSuperAdmin ?? false;
        this.successMsg = this.translate.instant(
          isSuperAdmin ? 'auth.signupSuccessFirst' : 'auth.signupSuccessPending',
        );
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
