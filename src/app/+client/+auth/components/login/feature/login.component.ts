import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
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
import { finalize } from 'rxjs';

import { FormValidationService } from '../../../../../shared/data-access/service/form-validation.service';
import { LoginRequest } from '../../../../../shared/data-access/model/login.model';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { RouterModule } from '@angular/router';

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
    RouterModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginComponent implements OnInit {
  loginForm!: FormGroup;
  passwordVisible = false;
  loading = false;
  private authService = inject(AuthService);
  private cdr = inject(ChangeDetectorRef);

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

    console.log('=== LOGIN START ===');
    console.log('Login Request Data:', loginData);

    this.authService
      .login(loginData)
      .pipe(
        finalize(() => {
          console.log('=== FINALIZE - Always runs ===');
          this.loading = false;
          this.cdr.markForCheck();
        })
      )
      .subscribe({
        next: response => {
          console.log('=== NEXT HANDLER ===');
          console.log('Response:', response);

          // Kiểm tra response code
          if (response.code === 1000) {
            console.log('Login SUCCESS');
            this.message.success('Đăng nhập thành công!');
          } else {
            // Response trả về nhưng không thành công
            console.log('Login FAILED - Code:', response.code);
            const errorMsg = response.message || 'Đăng nhập thất bại!';
            this.message.error(errorMsg);
          }
        },
        error: error => {
          console.log('=== ERROR HANDLER ===');
          console.log('Error:', error);

          // Error message có thể nằm ở nhiều chỗ khác nhau
          let errorMessage = 'Đăng nhập thất bại!';

          if (error.error?.message) {
            errorMessage = error.error.message;
          } else if (error.message && !error.message.includes('Http failure')) {
            errorMessage = error.message;
          } else if (error.statusText) {
            errorMessage = error.statusText;
          }

          console.log('Final error message:', errorMessage);
          this.message.error(errorMessage);
        },
        complete: () => {
          console.log('=== COMPLETE ===');
        },
      });
  }

  onGoogleLogin(): void {
    this.message.info(
      'Chức năng đăng nhập bằng Google sẽ được triển khai sớm!'
    );
    // TODO: Implement Google OAuth login
  }
}
