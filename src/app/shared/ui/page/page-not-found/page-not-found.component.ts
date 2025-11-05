import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';

import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzResultModule } from 'ng-zorro-antd/result';

export enum NotFoundAttribute {
  PRODUCT = 'PRODUCT',
  CATEGORY = 'CATEGORY',
  ORDER = 'ORDER',
  DEFAULT = 'DEFAULT',
}

@Component({
  selector: 'app-page-not-found',
  imports: [NzButtonModule, NzResultModule, RouterModule],
  template: `
    <nz-result [nzStatus]="status" [nzTitle]="title" [nzSubTitle]="message">
      <div nz-result-extra>
        <button nz-button nzType="primary" (click)="goBack()">
          {{ backButtonText }}
        </button>
        <button nz-button nzType="default" [routerLink]="['/']">
          Về Trang Chủ
        </button>
      </div>
    </nz-result>
  `,
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PageNotFoundComponent implements OnInit {
  message = 'Không tìm thấy nội dung bạn đang tìm kiếm';
  attribute: NotFoundAttribute = NotFoundAttribute.DEFAULT;
  status: 'warning' | 'info' = 'warning';
  title = 'Không Tìm Thấy';
  backButtonText = 'Quay Lại';

  constructor(
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Get message and attribute from navigation state (preferred)
    const navigation = this.router.getCurrentNavigation();
    const state = navigation?.extras?.state || history.state;

    if (state?.['message']) {
      this.message = state['message'];
    }
    if (state?.['attribute']) {
      this.attribute = state['attribute'] as NotFoundAttribute;
      this.updateUIBasedOnAttribute();
    }

    // Fallback: Get from query params (for backward compatibility or direct URL access)
    if (!state?.['attribute']) {
      this.route.queryParams.subscribe(params => {
        if (params['message']) {
          this.message = params['message'];
        }
        if (params['attribute']) {
          this.attribute = params['attribute'] as NotFoundAttribute;
          this.updateUIBasedOnAttribute();
        }
      });
    }
  }

  private updateUIBasedOnAttribute(): void {
    switch (this.attribute) {
      case NotFoundAttribute.PRODUCT:
        this.title = 'Sản Phẩm Không Tồn Tại';
        this.backButtonText = 'Về Danh Sách Sản Phẩm';
        if (!this.route.snapshot.queryParams['message']) {
          this.message =
            'Sản phẩm hiện tại không tồn tại hoặc chưa được cập nhật. Vui lòng ghé lại sau.';
        }
        break;
      case NotFoundAttribute.CATEGORY:
        this.title = 'Danh Mục Không Tồn Tại';
        this.backButtonText = 'Về Danh Mục';
        if (!this.route.snapshot.queryParams['message']) {
          this.message =
            'Danh mục bạn tìm kiếm không tồn tại hoặc đã bị xóa. Vui lòng thử lại.';
        }
        break;
      case NotFoundAttribute.ORDER:
        this.title = 'Đơn Hàng Không Tồn Tại';
        this.backButtonText = 'Về Đơn Hàng';
        if (!this.route.snapshot.queryParams['message']) {
          this.message =
            'Đơn hàng không tồn tại hoặc bạn không có quyền truy cập.';
        }
        break;
      default:
        this.title = 'Không Tìm Thấy';
        this.backButtonText = 'Quay Lại';
        break;
    }
  }

  goBack(): void {
    switch (this.attribute) {
      case NotFoundAttribute.PRODUCT:
        this.router.navigate(['/category']);
        break;
      case NotFoundAttribute.CATEGORY:
        this.router.navigate(['/category']);
        break;
      case NotFoundAttribute.ORDER:
        this.router.navigate(['/profile/orders']);
        break;
      default:
        this.router.navigate(['/']);
        break;
    }
  }
}
