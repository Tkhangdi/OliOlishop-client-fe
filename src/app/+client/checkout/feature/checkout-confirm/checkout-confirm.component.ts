import {
  Component,
  OnInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzResultModule } from 'ng-zorro-antd/result';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzMessageService } from 'ng-zorro-antd/message';
import { CheckoutService } from '../../data-access/api/checkout.service';

@Component({
  selector: 'app-checkout-confirm',
  standalone: true,
  imports: [CommonModule, NzButtonModule, NzResultModule, NzSpinModule],
  templateUrl: './checkout-confirm.component.html',
  styleUrl: './checkout-confirm.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckoutConfirmComponent implements OnInit {
  loading = true;
  paymentSuccess = false;
  errorMessage = '';
  orderId = '';
  transactionId = '';
  responseCode = '';
  amount = 0;
  bankCode = '';

  private router = inject(Router);
  private activatedRoute = inject(ActivatedRoute);
  private checkoutService = inject(CheckoutService);
  private message = inject(NzMessageService);
  private cdr = inject(ChangeDetectorRef);

  ngOnInit(): void {
    // Get query parameters from URL
    this.activatedRoute.queryParams.subscribe(params => {
      this.orderId = params['orderId'] || '';

      // Check nếu hiện tại là success route hay fail route
      const currentUrl = this.router.url;

      if (currentUrl.includes('/checkout/confirm') && this.orderId) {
        this.paymentSuccess = true;
        this.message.success('Thanh toán thành công!');
        this.loading = false;
        this.cdr.markForCheck();
      } else if (currentUrl.includes('/checkout/fail') && this.orderId) {
        this.paymentSuccess = false;
        this.errorMessage = 'Thanh toán không thành công. Vui lòng thử lại.';
        this.message.error(this.errorMessage);
        this.loading = false;
        this.cdr.markForCheck();
      } else {
        this.paymentSuccess = false;
        this.errorMessage = 'Không xác định được trạng thái thanh toán';
        this.message.error(this.errorMessage);
        this.loading = false;
        this.cdr.markForCheck();
      }
    });
  }

  goToHome(): void {
    // Clear cart after successful payment
    if (this.paymentSuccess) {
      sessionStorage.removeItem('checkoutItems');
    }
    this.router.navigate(['/']);
  }

  continueShopping(): void {
    if (this.paymentSuccess) {
      sessionStorage.removeItem('checkoutItems');
    }
    this.router.navigate(['/']);
  }

  viewOrder(): void {
    // Navigate to order management and pass orderId to show details
    this.router.navigate(['/profile/orders'], {
      queryParams: { orderId: this.orderId },
    });
  }
}
