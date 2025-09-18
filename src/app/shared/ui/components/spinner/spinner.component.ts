import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subject, takeUntil } from 'rxjs';
import { SpinnerService } from '../../../data-access/service/spinner.service';

@Component({
  selector: 'app-spinner',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      *ngIf="isLoading"
      class="tw-fixed tw-inset-0 tw-bg-black tw-bg-opacity-50 tw-flex tw-items-center tw-justify-center tw-z-50"
    >
      <div class="spinner-container">
        <div class="spinner"></div>
        <p class="tw-text-white tw-mt-4">Đang tải...</p>
      </div>
    </div>
  `,
  styles: [
    `
      .spinner-container {
        @apply tw-flex tw-flex-col tw-items-center;
      }

      .spinner {
        @apply tw-w-12 tw-h-12 tw-border-4 tw-border-black tw-border-t-black tw-rounded-full tw-animate-spin;
      }
    `,
  ],
})
export class SpinnerComponent implements OnInit, OnDestroy {
  isLoading = false;
  private destroy$ = new Subject<void>();

  constructor(private spinnerService: SpinnerService) {}

  ngOnInit() {
    this.spinnerService.loading$
      .pipe(takeUntil(this.destroy$))
      .subscribe(loading => {
        this.isLoading = loading;
      });
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
