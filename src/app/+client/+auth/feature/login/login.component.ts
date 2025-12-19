import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  inject,
  OnInit,
} from '@angular/core';

import { AuthService } from '../../data-access/api/auth.service';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { NzMessageModule, NzMessageService } from 'ng-zorro-antd/message';
import { finalize } from 'rxjs';
import { CartService } from '../../../cart/data-access/api/cart.service';
import { CartPreviewService } from '../../../../shared/data-access/service/cart-preview.service';

import { FormValidationService } from '../../../../shared/data-access/service/form-validation.service';
import { LoginRequest } from '../../data-access/model/login.model';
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
  private cartService = inject(CartService);
  private cartPreviewService = inject(CartPreviewService);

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

    this.authService
      .login(loginData)
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        })
      )
      .subscribe({
        next: response => {
          // Kiểm tra response code
          if (response.code === 1000) {
            this.message.success('Đăng nhập thành công!');

            // Sync local cart to server after successful login
            const localItems = this.cartService.getLocalCartItems();
            if (localItems.length > 0) {
              this.cartService.syncLocalCartToServer().subscribe({
                next: () => {
                  // Refresh cart count after sync completes
                  this.cartPreviewService.refreshCart();
                },
                error: () => {
                  // Even if sync fails, refresh cart to get server cart
                  this.cartPreviewService.refreshCart();
                },
              });
            } else {
              // No local items, just refresh to get server cart
              this.cartPreviewService.refreshCart();
            }
          } else {
            // Nếu backend trả về lỗi validation chi tiết
            if (response.result && Array.isArray(response.result)) {
              response.result.forEach((error: any) => {
                this.message.error(error.message || 'Lỗi xác thực!');
              });
            } else {
              const errorMsg = response.message || 'Đăng nhập thất bại!';
              this.message.error(errorMsg);
            }
          }
        },
        error: error => {
          // Backend trả về 400 với result là array
          const errorResponse = error.error || error;

          // Kiểm tra status code 401 (mật khẩu sai)
          if (error.status === 401) {
            this.message.error('Tên đăng nhập hoặc mật khẩu không đúng!');
            return;
          }

          try {
            // Nếu backend trả về lỗi validation chi tiết trong error response
            if (errorResponse?.result && Array.isArray(errorResponse.result)) {
              errorResponse.result.forEach((err: any) => {
                this.message.error(err.message || 'Lỗi xác thực!');
              });
            } else {
              let errorMessage = 'Đăng nhập thất bại!';

              if (errorResponse?.message) {
                errorMessage = errorResponse.message;
              } else if (
                error.message &&
                !error.message.includes('Http failure')
              ) {
                errorMessage = error.message;
              } else if (error.statusText) {
                errorMessage = error.statusText;
              }

              this.message.error(errorMessage);
            }
          } catch (err) {
            this.message.error('Đăng nhập thất bại!');
          }
        },
        complete: () => {},
      });
  }

  onGoogleLogin(): void {
    this.message.info(
      'Chức năng đăng nhập bằng Google sẽ được triển khai sớm!'
    );
    // TODO: Implement Google OAuth login
  }
}
