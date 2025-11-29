import {
  Component,
  OnInit,
  OnDestroy,
  ChangeDetectorRef,
  inject,
  ViewChild,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { OrderService } from '../../data-access/api/oder.service';
import {
  OrderStatus,
  Order,
  OrderListResult,
  TabItem,
} from '../../data-access/model/order.model';
import { SpinnerService } from '../../../../shared/data-access/service/spinner.service';
import { RatingComponent } from '../rating/rating.component';
import { OrderDetailComponent } from '../order-detail/order-detail.component';
import { NzPaginationModule } from 'ng-zorro-antd/pagination';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzEmptyModule } from 'ng-zorro-antd/empty';
import { NzTabsModule } from 'ng-zorro-antd/tabs';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzMessageService } from 'ng-zorro-antd/message';
import { NzModalService } from 'ng-zorro-antd/modal';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { environment } from '../../../../../environments/environment';

@Component({
  selector: 'app-order-management',
  standalone: true,
  imports: [
    CommonModule,
    NzTabsModule,
    NzPaginationModule,
    NzSpinModule,
    NzEmptyModule,
    NzCardModule,
    NzButtonModule,
    NzModalModule,
    NzIconModule,
    RatingComponent,
    OrderDetailComponent,
  ],
  templateUrl: './order-management.component.html',
  styleUrl: './order-management.component.scss',
})
export class OrderManagementComponent implements OnInit, OnDestroy {
  @ViewChild(RatingComponent) ratingModal!: RatingComponent;

  orderStatuses: OrderStatus[] = [];
  tabs: TabItem[] = [];
  activeTabKey = 'pending_confirmation';
  activeTabIndex = 0;

  orders: Order[] = [];
  currentPage = 0;
  pageSize = 10;
  totalElements = 0;
  isLoading = false;
  isInitialized = false;

  selectedOrderId = signal<string | null>(null);
  showDetails = signal(false);

  private destroy$ = new Subject<void>();
  private message = inject(NzMessageService);
  private modal = inject(NzModalService);
  private spinnerService = inject(SpinnerService);
  private activatedRoute = inject(ActivatedRoute);
  private router = inject(Router);

  constructor(
    private orderService: OrderService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    // Check if orderId is passed in query params (from checkout confirmation)
    this.activatedRoute.queryParams
      .pipe(takeUntil(this.destroy$))
      .subscribe(params => {
        if (params['orderId']) {
          // Store orderId to open details after loading
          const orderId = params['orderId'];
          // Load statuses first, then open details
          this.loadOrderStatusesAndShowDetails(orderId);
        } else {
          this.loadOrderStatuses();
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /**
   * Load order statuses and auto-show order details if orderId provided
   */
  private loadOrderStatusesAndShowDetails(orderId: string): void {
    this.isLoading = true;
    this.orderService
      .getOrderStatuses()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: response => {
          if (response.result) {
            this.orderStatuses = response.result;
            this.buildTabs();
            // Load default tab then show details
            this.loadOrdersByTab(this.activeTabKey, () => {
              // After loading, show the order details
              this.selectedOrderId.set(orderId);
              this.showDetails.set(true);
              this.cdr.markForCheck();
            });
          } else {
            this.isLoading = false;
          }
        },
        error: error => {
          this.isLoading = false;
        },
      });
  }

  /**
   * Tải danh sách trạng thái đơn hàng từ API
   */
  private loadOrderStatuses(): void {
    this.isLoading = true;
    this.orderService
      .getOrderStatuses()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: response => {
          if (response.result) {
            this.orderStatuses = response.result;
            this.buildTabs();
            // Tải đơn hàng cho tab mặc định "Chờ xác nhận" - loadOrdersByTab sẽ set isLoading = false
            this.loadOrdersByTab(this.activeTabKey);
          } else {
            this.isLoading = false;
          }
        },
        error: error => {
          this.isLoading = false;
        },
      });
  }

  /**
   * Xây dựng danh sách tab từ danh sách trạng thái
   * Áp dụng quy tắc ánh xạ trạng thái
   */
  private buildTabs(): void {
    // Tab "Tất cả"
    this.tabs = [
      {
        label: 'Tất cả',
        key: 'all',
        statusCodes: [], // Gửi status nhưng để rỗng
      },
    ];

    // Tạo map ánh xạ từ status code sang danh sách code cần truyền API
    const statusMapping: { [key: string]: string[] } = {
      pending_confirmation: ['pending_confirmation'],
      confirmed: ['confirmed'],
      ready_to_pick: ['ready_to_pick'],
      shipping: ['shipping'],
      cancelled: ['cancelled'],
      delivered: ['delivered'],
      returned: ['returned', 'partially_returned'],
      pending_payment: ['pending_payment'],
      pending_cancellation: ['pending_cancellation'],
      payment_failed: ['payment_failed'],
      partially_returned: ['partially_returned'],
    };

    // Lọc các trạng thái cần hiển thị theo quy tắc
    const displayedStatuses = [
      'pending_confirmation',
      'confirmed',
      'ready_to_pick',
      'shipping',
      'cancelled',
      'delivered',
      'returned',
    ];

    this.orderStatuses.forEach(status => {
      if (displayedStatuses.includes(status.code)) {
        this.tabs.push({
          label: status.label,
          key: status.code,
          statusCodes: statusMapping[status.code] || [status.code],
        });
      }
    });

    // Tìm index của tab "Chờ xác nhận" (pending_confirmation)
    this.activeTabIndex = this.tabs.findIndex(
      tab => tab.key === 'pending_confirmation'
    );

    // Fallback nếu không tìm thấy (set lại là index 1 - tab đầu tiên sau "Tất cả")
    if (this.activeTabIndex === -1) {
      this.activeTabIndex = 1;
    }
  }

  /**
   * Xử lý sự kiện chuyển tab
   */
  onTabChange(index: number): void {
    this.activeTabIndex = index;
    this.activeTabKey = this.tabs[index]?.key || 'pending_confirmation';
    this.currentPage = 0;
    this.loadOrdersByTab(this.activeTabKey);
  }

  /**
   * Lấy index tab hiện tại
   */
  getCurrentTabIndex(): number {
    return this.activeTabIndex;
  }

  /**
   * Tải danh sách đơn hàng theo tab được chọn
   */
  private loadOrdersByTab(tabKey: string, onComplete?: () => void): void {
    this.isLoading = true;

    let statusList: string[] | 'all' = 'all';

    // Tìm tab hiện tại để lấy danh sách status codes
    if (tabKey !== 'all') {
      const currentTab = this.tabs.find(tab => tab.key === tabKey);
      if (currentTab && currentTab.statusCodes) {
        statusList = currentTab.statusCodes;
      }
    } else {
      // Tab "Tất cả" → gửi mảng rỗng (để API biết là tất cả)
      statusList = [];
    }

    this.orderService
      .getOrdersByStatus(statusList, this.currentPage, this.pageSize)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: response => {
          if (response.result) {
            this.orders = response.result.content || [];
            // Sắp xếp theo thời gian update (giảm dần - mới nhất trước)
            this.orders.sort((a, b) => {
              const dateA = new Date(a.updateDate || a.createDate).getTime();
              const dateB = new Date(b.updateDate || b.createDate).getTime();
              return dateB - dateA; // Giảm dần
            });
            this.totalElements = response.result.totalElements;
            this.currentPage = response.result.page;
            this.pageSize = response.result.size;
          }
          this.isLoading = false;
          this.isInitialized = true;
          this.cdr.markForCheck();
          // Call callback if provided
          if (onComplete) {
            onComplete();
          }
        },
        error: error => {
          this.isLoading = false;
          this.isInitialized = true;
          this.orders = [];
          this.cdr.markForCheck();
          // Call callback even on error
          if (onComplete) {
            onComplete();
          }
        },
      });
  }

  /**
   * Xử lý sự kiện thay đổi trang
   */
  onPageChange(page: number): void {
    this.currentPage = page - 1;
    this.loadOrdersByTab(this.activeTabKey);
  }

  /**
   * Format ngày tháng
   */
  formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN');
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
   * Lấy label trạng thái từ code
   */
  getStatusLabel(statusCode: string): string {
    const status = this.orderStatuses.find(s => s.code === statusCode);
    return status ? status.label : statusCode;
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
   * Lấy đường dẫn ảnh đầy đủ
   */
  getImagePath(imagePath: string): string {
    if (!imagePath) {
      return 'assets/images/no-image.svg';
    }
    // Sử dụng API_DOMAIN để construct full URL giống như product component
    const fullImageUrl = `${environment.API_DOMAIN}/image/${imagePath}`;
    return fullImageUrl;
  }

  /**
   * Hủy đơn hàng với confirmation dialog
   */
  onCancelOrder(order: Order): void {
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
   * Thực hiện hủy đơn hàng (sau khi confirm)
   */
  private performCancelOrder(order: Order): void {
    this.spinnerService.show();

    this.orderService
      .cancelOrder(order.id, 'PM_VNPAY')
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response: any) => {
          this.spinnerService.hide();
          if (response.code === 1000) {
            this.message.success(
              response.result || 'Đơn hàng đã được hủy thành công!'
            );
            // Reload current tab to refresh the list
            this.loadOrdersByTab(this.activeTabKey);
          } else {
            this.message.error('Hủy đơn hàng thất bại!');
          }
        },
        error: (error: any) => {
          this.spinnerService.hide();
          this.message.error('Lỗi hủy đơn hàng. Vui lòng thử lại!');
        },
      });
  }

  /**
   * Xử lý click nút "Đánh giá"
   */
  onRating(order: Order, item?: any): void {
    this.spinnerService.show();

    // Nếu truyền item, đánh giá trực tiếp cái item đó
    if (item) {
      this.spinnerService.hide();
      if (this.ratingModal) {
        this.ratingModal.show(item);
      }
      return;
    }

    // Nếu không truyền item, tìm item chưa đánh giá đầu tiên
    this.orderService
      .getOrderById(order.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response: any) => {
          this.spinnerService.hide();
          if (response.code === 1000 && response.result) {
            const orderDetails = response.result;
            const orderItems = orderDetails.orderItems || [];

            // Check if there are items that haven't been rated yet
            const unratedItems = orderItems.filter((item: any) => !item.rated);

            if (unratedItems.length === 0) {
              this.message.info(
                'Tất cả sản phẩm trong đơn hàng này đã được đánh giá!'
              );
              return;
            }

            if (this.ratingModal && unratedItems.length > 0) {
              this.ratingModal.show(unratedItems[0]);
            } else {
            }
          }
        },
        error: (error: any) => {
          this.spinnerService.hide();
          this.message.error('Lỗi tải chi tiết đơn hàng. Vui lòng thử lại!');
        },
      });
  }

  /**
   * Xử lý khi đánh giá xong - reload lại orders
   */
  onRatingSubmitted(): void {
    this.loadOrdersByTab(this.activeTabKey);
  }

  /**
   * Xem chi tiết đơn hàng (modal)
   */
  onViewOrderDetail(order: Order): void {
    this.selectedOrderId.set(order.id);
    this.showDetails.set(true);
    this.cdr.markForCheck();
  }

  /**
   * Đóng modal chi tiết đơn hàng
   */
  closeDetails(): void {
    this.showDetails.set(false);
    this.selectedOrderId.set(null);
  }

  /**
   * Navigate to product detail page
   */
  viewProductDetail(productSpuId: string): void {
    this.router.navigate(['/product', productSpuId]);
  }

  /**
   * Xử lý khi khách hàng xác nhận đã nhận được hàng
   */
  onConfirmReceived(order: Order): void {
    this.modal.confirm({
      nzTitle: 'Xác nhận đã nhận được hàng',
      nzContent:
        'Bạn có chắc chắn rằng đã nhận được hàng và trong tình trạng tốt không?',
      nzOkText: 'Xác nhận',
      nzCancelText: 'Quay lại',
      nzOkType: 'primary',
      nzOnOk: () => {
        this.performConfirmReceived(order);
      },
    });
  }

  /**
   * Thực hiện xác nhận đã nhận hàng (sau khi confirm)
   */
  private performConfirmReceived(order: Order): void {
    this.spinnerService.show();

    this.orderService
      .confirmReceived(order.id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response: any) => {
          this.spinnerService.hide();
          if (response.code === 1000) {
            this.message.success('Xác nhận đã nhận được hàng thành công!');
            // Reload current tab to refresh the list
            this.loadOrdersByTab(this.activeTabKey);
          } else {
            this.message.error('Xác nhận thất bại!');
          }
        },
        error: (error: any) => {
          this.spinnerService.hide();
          this.message.error('Lỗi xác nhận. Vui lòng thử lại!');
        },
      });
  }
}
