import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  OnInit,
} from '@angular/core';

import { AuthService } from '../../../../../shared/data-access/api/auth.service';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { NzMessageModule, NzMessageService } from 'ng-zorro-antd/message';

import { FormValidationService } from '../../../../../shared/data-access/service/form-validation.service';
import { LoginRequest } from '../../../../../shared/data-access/model/login.model';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzDividerModule } from 'ng-zorro-antd/divider';

@Component({
  selector: 'app-login',
  templateUrl: 'login.component.html',
  styleUrls: ['login.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    NzFormModule,
    NzInputModule,
    NzButtonModule,
    NzIconModule,
    NzCheckboxModule,
    NzMessageModule,
    NzDividerModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginComponent implements OnInit {
  loginForm!: FormGroup;
  passwordVisible = false;
  loading = false;
  private authService = inject(AuthService);

  constructor(
    private fb: FormBuilder,
    private message: NzMessageService,
    private _formValidationSvc: FormValidationService
  ) {}

  ngOnInit(): void {
    this.initForm();
  }
  private initForm(): void {
    this.loginForm = this.fb.group({
      username: ['', [Validators.required]],
      password: ['', [Validators.required, Validators.minLength(6)]],
    });
  }
  private buildLoginRequest(): LoginRequest {
    const formValue = this.loginForm.value;
    return {
      username: formValue.username,
      password: formValue.password,
    };
  }
  togglePasswordVisibility(): void {
    this.passwordVisible = !this.passwordVisible;
  }
  onSubmit(): void {
    if (!this._formValidationSvc.isValidateForm(this.loginForm)) {
      return;
    }

    this.loading = true;
    const loginData: LoginRequest = this.buildLoginRequest();

    this.authService.login(loginData).subscribe({
      next: response => {
        this.loading = false;
        this.message.success('Đăng nhập thành công!');
        // AuthService sẽ tự động chuyển hướng đến /home
      },
      error: error => {
        this.loading = false;
        const errorMessage =
          error.error?.message ||
          'Đăng nhập thất bại! Vui lòng kiểm tra lại thông tin đăng nhập.';
        this.message.error(errorMessage);
      },
    });
  }
  onForgotPassword(): void {
    this.message.info('Chức năng quên mật khẩu sẽ được triển khai sớm!');
  }

  onGoogleLogin(): void {
    this.message.info(
      'Chức năng đăng nhập bằng Google sẽ được triển khai sớm!'
    );
    // TODO: Implement Google OAuth login
  }
}
