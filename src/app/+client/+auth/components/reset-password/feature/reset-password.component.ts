import {
  Component,
  OnInit,
  inject,
  signal,
  OnDestroy,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  NgZone,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  ResetPasswordService,
  SendOtpRequest,
  VerifyOtpRequest,
  ResetPasswordRequest,
} from '../../../../../shared/data-access/api/reset-password.service';
import { NzMessageService } from 'ng-zorro-antd/message';
import { SpinnerService } from '../../../../../shared/data-access/service/spinner.service';
import { Subject, interval, takeUntil } from 'rxjs';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './reset-password.component.html',
  styleUrl: './reset-password.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResetPasswordComponent implements OnInit, OnDestroy {
  private resetPasswordService = inject(ResetPasswordService);
  private message = inject(NzMessageService);
  private spinnerService = inject(SpinnerService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);
  private ngZone = inject(NgZone);
  private destroy$ = new Subject<void>();

  // Step control
  currentStep: number = 1;
  isSubmitting = signal(false);

  // Step 1: Email
  email: string = '';

  // Step 2: OTP
  otp: string = '';
  otpVerified: boolean = false;
  otpCountdown: number = 0;

  // Step 3: New Password
  newPassword: string = '';
  confirmPassword: string = '';
  showNewPassword: boolean = false;
  showConfirmPassword: boolean = false;

  // Errors
  errors = {
    email: '',
    otp: '',
    newPassword: '',
    confirmPassword: '',
  };

  ngOnInit(): void {
    // Component initialized
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onBack(): void {
    if (this.currentStep > 1) {
      this.currentStep--;
      this.resetStepData();
    } else {
      this.router.navigate(['/auth/login']);
    }
  }

  private resetStepData(): void {
    if (this.currentStep === 1) {
      this.otp = '';
      this.otpVerified = false;
      this.otpCountdown = 0;
    } else if (this.currentStep === 2) {
      this.newPassword = '';
      this.confirmPassword = '';
    }
  }

  // Step 1: Send OTP
  sendOtp(): void {
    if (!this.validateEmail()) {
      return;
    }

    this.isSubmitting.set(true);
    this.spinnerService.show();

    const request: SendOtpRequest = {
      email: this.email,
      type: 'RESET_PASSWORD',
    };

    this.resetPasswordService.sendOtp(request).subscribe({
      next: (response: any) => {
        this.spinnerService.hide();
        if (response.code === 1000) {
          this.message.success('Mã xác nhận đã được gửi đến email của bạn');
          this.currentStep = 2;
          this.startOtpCountdown();
          this.cdr.markForCheck();
        } else {
          this.message.error(response.message || 'Gửi mã xác nhận thất bại');
        }
        this.isSubmitting.set(false);
      },
      error: (error: any) => {
        this.spinnerService.hide();
        this.isSubmitting.set(false);
        console.error('Send OTP error:', error);

        // Kiểm tra error status để hiển thị message chính xác
        let errorMessage = 'Lỗi khi gửi mã xác nhận';
        if (error.status === 404) {
          errorMessage =
            'Tài khoản không tồn tại. Vui lòng kiểm tra lại email hoặc số điện thoại';
        } else if (error.error?.message) {
          errorMessage = error.error.message;
        } else if (error.status === 400) {
          errorMessage =
            'Yêu cầu không hợp lệ. Vui lòng kiểm tra lại thông tin';
        } else if (error.status === 429) {
          errorMessage = 'Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau';
        }

        this.message.error(errorMessage);
        this.errors.email = errorMessage;
        this.cdr.markForCheck();
      },
    });
  }

  validateEmail(): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRegex = /^[0-9]{10}$/;

    if (!this.email) {
      this.errors.email = 'Vui lòng nhập email hoặc số điện thoại';
      return false;
    }

    if (!emailRegex.test(this.email) && !phoneRegex.test(this.email)) {
      this.errors.email = 'Email hoặc số điện thoại không hợp lệ';
      return false;
    }

    this.errors.email = '';
    return true;
  }

  private startOtpCountdown(): void {
    this.otpCountdown = 60;
    this.ngZone.runOutsideAngular(() => {
      interval(1000)
        .pipe(takeUntil(this.destroy$))
        .subscribe(() => {
          this.otpCountdown--;
          if (this.otpCountdown <= 0) {
            this.otpCountdown = 0;
          }
          // Chạy Change Detection trong Angular zone
          this.ngZone.run(() => {
            this.cdr.markForCheck();
          });
        });
    });
  }

  resendOtp(event: Event): void {
    event.preventDefault();
    this.sendOtp();
  }

  // Step 2: Verify OTP
  verifyOtp(): void {
    if (!this.validateOtp()) {
      return;
    }

    this.isSubmitting.set(true);
    this.spinnerService.show();

    const request: VerifyOtpRequest = {
      email: this.email,
      otp: this.otp,
      type: 'RESET_PASSWORD',
    };

    this.resetPasswordService.verifyOtp(request).subscribe({
      next: (response: any) => {
        this.spinnerService.hide();
        if (response.code === 1000) {
          this.message.success('Xác minh thành công!');
          this.otpVerified = true;
          this.cdr.markForCheck();
          // Delay before moving to step 3
          setTimeout(() => {
            this.currentStep = 3;
            this.cdr.markForCheck();
          }, 1000);
        } else {
          this.message.error(response.message || 'Xác minh OTP thất bại');
        }
        this.isSubmitting.set(false);
      },
      error: (error: any) => {
        this.spinnerService.hide();
        this.isSubmitting.set(false);
        console.error('Verify OTP error:', error);

        let errorMessage = 'Lỗi khi xác minh mã';
        if (error.status === 400) {
          this.errors.otp = 'Mã xác nhận không chính xác hoặc đã hết hạn';
          errorMessage = this.errors.otp;
        } else if (error.error?.message) {
          this.errors.otp = error.error.message;
          errorMessage = error.error.message;
        }

        this.message.error(errorMessage);
        this.cdr.markForCheck();
      },
    });
  }

  validateOtp(): boolean {
    if (!this.otp) {
      this.errors.otp = 'Vui lòng nhập mã xác nhận';
      return false;
    }

    if (this.otp.length !== 6 || !/^\d+$/.test(this.otp)) {
      this.errors.otp = 'Mã xác nhận phải là 6 chữ số';
      return false;
    }

    this.errors.otp = '';
    return true;
  }

  // Step 3: Reset Password
  toggleNewPasswordVisibility(): void {
    this.showNewPassword = !this.showNewPassword;
  }

  toggleConfirmPasswordVisibility(): void {
    this.showConfirmPassword = !this.showConfirmPassword;
  }

  validateNewPassword(): void {
    if (!this.newPassword) {
      this.errors.newPassword = '';
      return;
    }

    const passwordErrors: string[] = [];

    if (this.newPassword.length < 8) {
      passwordErrors.push('ít nhất 8 ký tự');
    }
    if (!/[A-Z]/.test(this.newPassword)) {
      passwordErrors.push('ít nhất 1 chữ hoa (A-Z)');
    }
    if (!/[a-z]/.test(this.newPassword)) {
      passwordErrors.push('ít nhất 1 chữ thường (a-z)');
    }
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(this.newPassword)) {
      passwordErrors.push('ít nhất 1 ký tự đặc biệt (!@#$%^&*...)');
    }

    if (passwordErrors.length > 0) {
      this.errors.newPassword =
        'Mật khẩu phải có: ' + passwordErrors.join(', ');
    } else {
      this.errors.newPassword = '';
    }
  }

  validateConfirmPassword(): void {
    if (!this.confirmPassword) {
      this.errors.confirmPassword = '';
    } else if (this.confirmPassword !== this.newPassword) {
      this.errors.confirmPassword = 'Mật khẩu nhập lại không khớp';
    } else {
      this.errors.confirmPassword = '';
    }
  }

  getPasswordStrength(): number {
    const password = this.newPassword;
    if (!password) return 0;

    let strength = 0;

    // Length check
    if (password.length >= 8) strength += 20;
    if (password.length >= 12) strength += 10;

    // Character variety checks
    if (/[a-z]/.test(password)) strength += 20;
    if (/[A-Z]/.test(password)) strength += 20;
    if (/[0-9]/.test(password)) strength += 20;
    if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) strength += 10;

    return Math.min(strength, 100);
  }

  isPasswordFormValid(): boolean {
    this.validateNewPassword();
    this.validateConfirmPassword();
    return !this.errors.newPassword && !this.errors.confirmPassword;
  }

  resetPassword(): void {
    if (!this.isPasswordFormValid()) {
      this.message.error('Vui lòng kiểm tra lại thông tin');
      return;
    }

    this.isSubmitting.set(true);
    this.spinnerService.show();

    const request: ResetPasswordRequest = {
      email: this.email,
      newPassword: this.newPassword,
      reNewPassword: this.confirmPassword,
      type: 'RESET_PASSWORD',
    };

    this.resetPasswordService.resetPassword(request).subscribe({
      next: (response: any) => {
        this.spinnerService.hide();
        if (response.code === 1000) {
          this.message.success('Đặt lại mật khẩu thành công!');
          this.cdr.markForCheck();
          // Redirect to login after 1.5s
          setTimeout(() => {
            this.router.navigate(['/auth/login']);
          }, 1500);
        } else {
          this.message.error(response.message || 'Đặt lại mật khẩu thất bại');
        }
        this.isSubmitting.set(false);
      },
      error: (error: any) => {
        this.spinnerService.hide();
        this.isSubmitting.set(false);
        console.error('Reset password error:', error);

        let errorMessage = 'Lỗi khi đặt lại mật khẩu';
        if (error.error?.message) {
          errorMessage = error.error.message;
        } else if (error.status === 400) {
          errorMessage = 'Yêu cầu không hợp lệ. Vui lòng thử lại';
        } else if (error.status === 401) {
          errorMessage = 'Xác thực thất bại. Vui lòng thử lại từ đầu';
        }

        this.message.error(errorMessage);
        this.cdr.markForCheck();
      },
    });
  }
}
