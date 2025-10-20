import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  ChangePasswordService,
  ChangePasswordRequest,
} from '../../../../shared/data-access/api/change-password.service';
import { NzMessageService } from 'ng-zorro-antd/message';
import { SpinnerService } from '../../../../shared/data-access/service/spinner.service';

@Component({
  selector: 'app-change-password',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './change-password.component.html',
  styleUrl: './change-password.component.scss',
})
export class ChangePasswordComponent implements OnInit {
  private changePasswordService = inject(ChangePasswordService);
  private message = inject(NzMessageService);
  private spinnerService = inject(SpinnerService);
  private router = inject(Router);

  showOldPassword = false;
  showNewPassword = false;
  showConfirmPassword = false;
  isSubmitting = signal(false);

  formData = {
    oldPassword: '',
    newPassword: '',
    reNewPassword: '',
  };

  errors = {
    oldPassword: '',
    newPassword: '',
    reNewPassword: '',
  };

  ngOnInit(): void {
    // Component initialized
  }

  toggleOldPasswordVisibility(): void {
    this.showOldPassword = !this.showOldPassword;
  }

  toggleNewPasswordVisibility(): void {
    this.showNewPassword = !this.showNewPassword;
  }

  toggleConfirmPasswordVisibility(): void {
    this.showConfirmPassword = !this.showConfirmPassword;
  }

  validateOldPassword(): void {
    if (!this.formData.oldPassword) {
      this.errors.oldPassword = '';
    } else if (this.formData.oldPassword.length < 6) {
      this.errors.oldPassword = 'Mật khẩu phải có ít nhất 6 ký tự';
    } else {
      this.errors.oldPassword = '';
    }
  }

  validateNewPassword(): void {
    if (!this.formData.newPassword) {
      this.errors.newPassword = '';
    } else if (this.formData.newPassword.length < 6) {
      this.errors.newPassword = 'Mật khẩu phải có ít nhất 6 ký tự';
    } else if (this.formData.newPassword === this.formData.oldPassword) {
      this.errors.newPassword =
        'Mật khẩu mới không được trùng với mật khẩu hiện tại';
    } else {
      this.errors.newPassword = '';
    }
  }

  validateConfirmPassword(): void {
    if (!this.formData.reNewPassword) {
      this.errors.reNewPassword = '';
    } else if (this.formData.reNewPassword !== this.formData.newPassword) {
      this.errors.reNewPassword = 'Mật khẩu nhập lại không khớp';
    } else {
      this.errors.reNewPassword = '';
    }
  }

  getPasswordStrength(): number {
    const password = this.formData.newPassword;
    if (!password) return 0;
    if (password.length < 6) return 20;
    if (password.length < 8) return 40;
    if (!/[A-Z]/.test(password)) return 60;
    if (!/[0-9]/.test(password)) return 80;
    return 100;
  }

  isFormValid(): boolean {
    this.validateOldPassword();
    this.validateNewPassword();
    this.validateConfirmPassword();

    return (
      !this.errors.oldPassword &&
      !this.errors.newPassword &&
      !this.errors.reNewPassword &&
      !!this.formData.oldPassword &&
      !!this.formData.newPassword &&
      !!this.formData.reNewPassword
    );
  }

  onSubmit(): void {
    if (!this.isFormValid()) {
      this.message.error('Vui lòng kiểm tra lại thông tin');
      return;
    }

    this.isSubmitting.set(true);
    this.spinnerService.show();

    const request: ChangePasswordRequest = {
      oldPassword: this.formData.oldPassword,
      newPassword: this.formData.newPassword,
      reNewPassword: this.formData.reNewPassword,
    };

    this.changePasswordService.changePassword(request).subscribe({
      next: (response: any) => {
        this.spinnerService.hide();
        if (response.code === 1000) {
          this.message.success('Đổi mật khẩu thành công!');
          // Reset form
          this.formData = {
            oldPassword: '',
            newPassword: '',
            reNewPassword: '',
          };
          this.errors = {
            oldPassword: '',
            newPassword: '',
            reNewPassword: '',
          };
          // Redirect to profile after 1.5s
          setTimeout(() => {
            this.router.navigate(['/profile']);
          }, 1500);
        } else {
          this.message.error(response.message || 'Đổi mật khẩu thất bại');
        }
        this.isSubmitting.set(false);
      },
      error: (error: any) => {
        this.spinnerService.hide();
        this.isSubmitting.set(false);
        console.error('Change password error:', error);

        if (error.status === 401) {
          this.message.error('Mật khẩu cũ không chính xác');
        } else if (error.error?.message) {
          this.message.error(error.error.message);
        } else {
          this.message.error('Lỗi khi đổi mật khẩu');
        }
      },
    });
  }

  onCancel(): void {
    this.router.navigate(['/profile']);
  }
}
