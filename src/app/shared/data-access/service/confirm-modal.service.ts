import { Injectable } from '@angular/core';
import { NzButtonType } from 'ng-zorro-antd/button';
import { NzModalService } from 'ng-zorro-antd/modal';

export interface ConfirmModalConfig {
  title: string;
  content: string;
  okText?: string;
  cancelText?: string;
  type?: NzButtonType;
  okDanger?: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class ConfirmModalService {
  constructor(private modal: NzModalService) {}

  /**
   * Show confirmation modal
   * @param config - Modal configuration
   * @param onOk - Callback when OK is clicked
   * @param onCancel - Callback when Cancel is clicked (optional)
   */
  showConfirm(
    config: ConfirmModalConfig,
    onOk: () => void,
    onCancel?: () => void
  ): void {
    this.modal.confirm({
      nzTitle: `<p class="tw-text-lg tw-font-medium">${config.title}</p>`,
      nzContent: `<p class="tw-text-base tw-font-medium">${config.content}</p>`,
      nzOkText: config.okText || 'OK',
      nzCancelText: config.cancelText || 'Cancel',
      nzOkType: config.type || 'primary',
      nzOkDanger: config.okDanger ?? true,
      nzOnOk: onOk,
      nzOnCancel: onCancel || (() => {}),
    });
  }

  /**
   * Show delete confirmation modal (preset)
   */
  showDeleteConfirm(itemName: string, onConfirm: () => void): void {
    this.showConfirm(
      {
        title: 'Xác nhận xóa',
        content: `Bạn có chắc chắn muốn xóa "${itemName}"? Hành động này không thể hoàn tác.`,
        okText: 'Xóa',
        cancelText: 'Hủy',
        type: 'primary',
        okDanger: true,
      },
      onConfirm
    );
  }

  /**
   * Show warning confirmation modal (preset)
   */
  showWarningConfirm(
    title: string,
    content: string,
    onConfirm: () => void
  ): void {
    this.showConfirm(
      {
        title,
        content,
        okText: 'Đồng ý',
        cancelText: 'Hủy',
        type: 'primary',
        okDanger: false,
      },
      onConfirm
    );
  }

  /**
   * Show info confirmation modal (preset)
   */
  showInfoConfirm(title: string, content: string, onConfirm: () => void): void {
    this.showConfirm(
      {
        title,
        content,
        okText: 'OK',
        cancelText: 'Hủy',
        type: 'default',
        okDanger: false,
      },
      onConfirm
    );
  }
}
