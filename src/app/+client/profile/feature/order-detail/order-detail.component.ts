import {
  Component,
  OnInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  inject,
  signal,
  effect,
  input,
  output,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { OrderService } from '../../data-access/api/oder.service';
import { Order, OrderStatus } from '../../data-access/model/order.model';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { NzEmptyModule } from 'ng-zorro-antd/empty';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzModalService } from 'ng-zorro-antd/modal';
import { environment } from '../../../../../environments/environment';

@Component({
  selector: 'app-order-detail',
  standalone: true,
  imports: [
    CommonModule,
    NzSpinModule,
    NzTagModule,
    NzEmptyModule,
    NzButtonModule,
    NzIconModule,
  ],
  templateUrl: './order-detail.component.html',
  styleUrl: './order-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderDetailComponent implements OnInit {
  private orderService = inject(OrderService);
  private cdr = inject(ChangeDetectorRef);
  private modal = inject(NzModalService);
  private router = inject(Router);

  orderId = input<string>('');
  closeDetails = output<void>();

  order = signal<Order | null>(null);
  loading = signal(false);
  orderStatuses = signal<OrderStatus[]>([]);

  constructor() {
    // Watch for orderId changes and fetch order details
    effect(() => {
      const id = this.orderId();
      if (id && id.trim()) {
        this.fetchOrderDetails(id);
      } else {
        this.order.set(null);
      }
    });

    // Track order signal changes
    effect(() => {
      const currentOrder = this.order();
      if (currentOrder) {
        this.cdr.markForCheck();
      }
    });
  }

  ngOnInit(): void {
    this.loadOrderStatuses();
  }

  /**
   * Tải danh sách trạng thái đơn hàng
   */
  private loadOrderStatuses(): void {
    this.orderService.getOrderStatuses().subscribe({
      next: response => {
        if (response.result) {
          this.orderStatuses.set(response.result);
        }
      },
      error: error => {},
    });
  }

  /**
   * Fetch order details by ID
   */
  fetchOrderDetails(orderId: string): void {
    this.loading.set(true);
    this.orderService.getOrderById(orderId).subscribe({
      next: response => {
        if (response.result) {
          this.order.set(response.result);
          this.cdr.markForCheck();
        }
        this.loading.set(false);
      },
      error: error => {
        this.loading.set(false);
      },
    });
  }

  /**
   * Lấy label trạng thái từ code
   */
  getStatusLabel(statusCode: string): string {
    const status = this.orderStatuses().find(s => s.code === statusCode);
    return status ? status.label : statusCode;
  }

  /**
   * Format giá tiền
   */
  formatPrice(price: number): string {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(price);
  }

  /**
   * Format ngày tháng
   */
  formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  /**
   * Lấy đường dẫn ảnh đầy đủ
   */
  getImagePath(imagePath: string): string {
    if (!imagePath) {
      return 'assets/images/no-image.svg';
    }
    return `${environment.API_DOMAIN}/image/${imagePath}`;
  }

  /**
   * Xử lý lỗi tải ảnh
   */
  onImageError(event: any): void {
    const target = event.target as HTMLImageElement;
    if (target) {
      target.src = 'assets/images/no-image.svg';
    }
  }

  /**
   * Hủy đơn hàng
   */
  onCancelOrder(): void {
    const order = this.order();
    if (!order) return;

    this.modal.confirm({
      nzTitle: 'Xác nhận hủy đơn hàng',
      nzContent:
        'Bạn có chắc chắn muốn hủy đơn hàng này không? Tiền sẽ được hoàn về tài khoản quý khách trong khoảng 7 - 14 ngày tới.',
      nzOkText: 'Hủy đơn hàng',
      nzCancelText: 'Quay lại',
      nzOkType: 'primary',
      nzOkDanger: true,
      nzOnOk: () => {
        this.performCancelOrder(order);
      },
    });
  }

  /**
   * Thực hiện hủy đơn hàng
   */
  private performCancelOrder(order: Order): void {
    this.loading.set(true);
    this.orderService.cancelOrder(order.id, 'PM_VNPAY').subscribe({
      next: (response: any) => {
        this.loading.set(false);
        if (response.code === 1000) {
          this.modal.success({
            nzTitle: 'Thành công',
            nzContent: response.result || 'Đơn hàng đã được hủy thành công!',
            nzOnOk: () => {
              this.onClose();
            },
          });
        } else {
          this.modal.error({
            nzTitle: 'Lỗi',
            nzContent: 'Hủy đơn hàng thất bại!',
          });
        }
      },
      error: (error: any) => {
        this.loading.set(false);
        this.modal.error({
          nzTitle: 'Lỗi',
          nzContent: 'Lỗi hủy đơn hàng. Vui lòng thử lại!',
        });
      },
    });
  }

  /**
   * Đóng modal
   */
  onClose(): void {
    this.closeDetails.emit();
  }

  /**
   * Navigate to product detail page
   */
  viewProductDetail(productSpuId: string): void {
    this.router.navigate(['/product', productSpuId]);
  }
}
