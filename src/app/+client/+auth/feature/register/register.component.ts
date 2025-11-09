import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  inject,
  OnInit,
} from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
  AbstractControl,
  ValidationErrors,
} from '@angular/forms';
import { NzMessageModule, NzMessageService } from 'ng-zorro-antd/message';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { NzModalModule, NzModalService } from 'ng-zorro-antd/modal';
import { Router } from '@angular/router';
import { AuthService } from '../../data-access/api/auth.service';
import { FormValidationService } from '../../../../shared/data-access/service/form-validation.service';
import { RegisterRequest } from '../../data-access/model/register.model';

@Component({
  selector: 'app-register',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    NzFormModule,
    NzInputModule,
    NzButtonModule,
    NzIconModule,
    NzMessageModule,
    NzDividerModule,
    NzModalModule,
  ],
  templateUrl: './register.component.html',
  styleUrl: './register.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RegisterComponent implements OnInit {
  registerForm!: FormGroup;
  otpForm!: FormGroup;
  passwordVisible = false;
  confirmPasswordVisible = false;
  loading = false;
  otpModalVisible = false;
  otpLoading = false;
  userEmail = '';
  private authService = inject(AuthService);
  private router = inject(Router);
  private modal = inject(NzModalService);
  private cdr = inject(ChangeDetectorRef);

  constructor(
    private fb: FormBuilder,
    private message: NzMessageService,
    private _formValidationSvc: FormValidationService
  ) {}

  ngOnInit(): void {
    this.initForm();
    this.initOtpForm();
  }

  private initForm(): void {
    this.registerForm = this.fb.group(
      {
        username: [
          '',
          [Validators.required, Validators.pattern(/^[a-zA-Z0-9_]+$/)],
        ],
        email: ['', [Validators.required, Validators.email]],
        phone: ['', [Validators.required]],
        password: ['', [Validators.required]],
        confirmPassword: ['', [Validators.required]],
      },
      { validators: this.passwordMatchValidator }
    );
  }

  private initOtpForm(): void {
    this.otpForm = this.fb.group({
      otp: ['', [Validators.required, Validators.minLength(6)]],
    });
  }

  private passwordMatchValidator(
    control: AbstractControl
  ): ValidationErrors | null {
    const password = control.get('password');
    const confirmPassword = control.get('confirmPassword');

    if (!password || !confirmPassword) {
      return null;
    }

    if (password.value !== confirmPassword.value) {
      confirmPassword.setErrors({ passwordMismatch: true });
      return { passwordMismatch: true };
    } else {
      // Clear the error if passwords match
      const errors = confirmPassword.errors;
      if (errors) {
        delete errors['passwordMismatch'];
        confirmPassword.setErrors(
          Object.keys(errors).length > 0 ? errors : null
        );
      }
      return null;
    }
  }

  togglePasswordVisibility(): void {
    this.passwordVisible = !this.passwordVisible;
  }

  toggleConfirmPasswordVisibility(): void {
    this.confirmPasswordVisible = !this.confirmPasswordVisible;
  }

  onSubmit(): void {
    if (!this._formValidationSvc.isValidateForm(this.registerForm)) {
      return;
    }

    this.loading = true;
    const registerData: RegisterRequest = {
      username: this.registerForm.value.username,
      email: this.registerForm.value.email,
      password: this.registerForm.value.password,
      phoneNumber: this.registerForm.value.phone,
    };

    this.userEmail = registerData.email;

    this.authService.registerSendOtp(registerData).subscribe({
      next: response => {
        this.loading = false;
        if (response.code === 1000) {
          this.message.success(
            response.message || 'OTP đã được gửi đến email của bạn!'
          );
          this.showOtpModal();
        } else {
          // Nếu backend trả về lỗi validation chi tiết
          if (response.result && Array.isArray(response.result)) {
            response.result.forEach((error: any) => {
              this.message.error(error.message || 'Lỗi xác thực!');
            });
          } else {
            this.message.error(response.message || 'Đăng ký thất bại!');
          }
        }
        this.cdr.markForCheck();
      },
      error: error => {
        this.loading = false;

        // Backend trả về 400 với result là array
        const errorResponse = error.error || error;

        // Nếu backend trả về lỗi validation chi tiết trong error response
        if (errorResponse?.result && Array.isArray(errorResponse.result)) {
          errorResponse.result.forEach((err: any) => {
            this.message.error(err.message || 'Lỗi xác thực!');
          });
        } else {
          const errorMessage =
            errorResponse?.message ||
            error.message ||
            'Đăng ký thất bại! Vui lòng thử lại.';
          this.message.error(errorMessage);
        }
        this.cdr.markForCheck();
      },
    });
  }

  showOtpModal(): void {
    this.otpModalVisible = true;
    this.otpForm.reset();
    this.cdr.markForCheck();
  }

  handleOtpCancel(): void {
    this.otpModalVisible = false;
    this.cdr.markForCheck();
  }

  onVerifyOtp(): void {
    if (!this._formValidationSvc.isValidateForm(this.otpForm)) {
      return;
    }

    this.otpLoading = true;
    const verifyData = {
      email: this.userEmail,
      otp: this.otpForm.value.otp,
      type: 'REGISTER',
    };

    this.authService.verifyOtp(verifyData).subscribe({
      next: response => {
        this.otpLoading = false;
        if (response.code === 1000 && response.result) {
          this.message.success(
            `Xác thực thành công! Chào mừng ${response.result.username}. Vui lòng đăng nhập.`
          );
          this.otpModalVisible = false;

          // Navigate thẳng đến /auth/login
          window.location.href = '/auth/login';
        } else {
          this.message.error(response.message || 'Mã OTP không chính xác!');
        }
        this.cdr.markForCheck();
      },
      error: error => {
        this.otpLoading = false;

        // Message có thể nằm ở error.message hoặc error.error.message
        const errorMessage =
          error.message ||
          error.error?.message ||
          'Xác thực OTP thất bại! Vui lòng thử lại.';
        this.message.error(errorMessage);
        this.cdr.markForCheck();
      },
    });
  }

  resendOtp(): void {
    if (!this.userEmail) {
      this.message.warning('Vui lòng đăng ký lại!');
      return;
    }

    const registerData: RegisterRequest = {
      username: this.registerForm.value.username,
      email: this.registerForm.value.email,
      password: this.registerForm.value.password,
      phoneNumber: this.registerForm.value.phone,
    };

    this.authService.registerSendOtp(registerData).subscribe({
      next: response => {
        if (response.code === 1000) {
          this.message.success('OTP đã được gửi lại!');
        } else {
          this.message.error(response.message || 'Gửi lại OTP thất bại!');
        }
      },
      error: error => {
        const errorMessage =
          error.message ||
          error.error?.message ||
          'Gửi lại OTP thất bại! Vui lòng thử lại.';
        this.message.error(errorMessage);
      },
    });
  }

  onGoogleRegister(): void {
    this.message.info('Chức năng đăng ký bằng Google sẽ được triển khai sớm!');
    // TODO: Implement Google OAuth register
  }
}
