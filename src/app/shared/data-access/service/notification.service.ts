import { Injectable } from '@angular/core';
import { NzNotificationService } from 'ng-zorro-antd/notification';

export interface NotificationConfig {
  duration?: number;
  width?: string;
  position?: 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight';
}

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private defaultConfig: NotificationConfig = {
    duration: 4500,
    width: '400px',
    position: 'topRight',
  };

  constructor(private nzNotification: NzNotificationService) {}

  /**
   * Show success notification
   */
  success(message: string, title?: string, config?: NotificationConfig): void {
    const finalConfig = { ...this.defaultConfig, ...config };

    this.nzNotification.success(title || '', message, {
      nzDuration: finalConfig.duration,
      nzPlacement: finalConfig.position,
      nzStyle: {
        width: finalConfig.width,
        background: '#f6ffed',
        border: '1px solid #b7eb8f',
        color: '#389e0d',
        borderRadius: '8px',
        boxShadow: '0 4px 12px rgba(56, 158, 13, 0.15)',
      },
    });
  }

  /**
   * Show error notification
   */
  error(message: string, title?: string, config?: NotificationConfig): void {
    const finalConfig = { ...this.defaultConfig, ...config };

    this.nzNotification.error(title || '', message, {
      nzDuration: finalConfig.duration,
      nzPlacement: finalConfig.position,
      nzStyle: {
        width: finalConfig.width,
        background: '#fff1f0',
        border: '1px solid #ffa39e',
        color: '#cf1322',
        borderRadius: '8px',
        boxShadow: '0 4px 12px rgba(207, 19, 34, 0.15)',
      },
    });
  }

  /**
   * Show warning notification
   */
  warning(message: string, title?: string, config?: NotificationConfig): void {
    const finalConfig = { ...this.defaultConfig, ...config };

    this.nzNotification.warning(title || '', message, {
      nzDuration: finalConfig.duration,
      nzPlacement: finalConfig.position,
      nzStyle: {
        width: finalConfig.width,
        background: '#fffbe6',
        border: '1px solid #ffe58f',
        color: '#d48806',
        borderRadius: '8px',
        boxShadow: '0 4px 12px rgba(212, 136, 6, 0.15)',
      },
    });
  }

  /**
   * Show info notification
   */
  info(message: string, title?: string, config?: NotificationConfig): void {
    const finalConfig = { ...this.defaultConfig, ...config };

    this.nzNotification.info(title || '', message, {
      nzDuration: finalConfig.duration,
      nzPlacement: finalConfig.position,
      nzStyle: {
        width: finalConfig.width,
        background: '#e6f7ff',
        border: '1px solid #91d5ff',
        color: '#096dd9',
        borderRadius: '8px',
        boxShadow: '0 4px 12px rgba(9, 109, 217, 0.15)',
      },
    });
  }

  /**
   * Show notification based on status (backward compatibility)
   */
  show(status: boolean, message: string, title?: string): void {
    if (status) {
      this.success(message, title);
    } else {
      this.error(message, title);
    }
  }

  /**
   * Remove all notifications
   */
  removeAll(): void {
    this.nzNotification.remove();
  }
}
