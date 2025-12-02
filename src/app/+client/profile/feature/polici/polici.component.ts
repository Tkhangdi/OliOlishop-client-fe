import {
  Component,
  OnInit,
  inject,
  signal,
  ChangeDetectorRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { PoliceyService } from '../../data-access/api/polici.service';
import { Policy } from '../../data-access/model/polici.model';
import { NzMessageService } from 'ng-zorro-antd/message';
import { SpinnerService } from '../../../../shared/data-access/service/spinner.service';
import { environment } from '../../../../../environments/environment';
import { timeout } from 'rxjs/operators';

@Component({
  selector: 'app-polici',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './polici.component.html',
  styleUrl: './polici.component.scss',
})
export class PoliciComponent implements OnInit {
  private policyService = inject(PoliceyService);
  private message = inject(NzMessageService);
  private spinnerService = inject(SpinnerService);
  private cdr = inject(ChangeDetectorRef);
  private sanitizer = inject(DomSanitizer);

  policies = signal<Policy[]>([]);
  isLoading = signal(false);
  selectedPolicy = signal<Policy | null>(null);
  pdfBlob = signal<Blob | null>(null);
  pdfUrl = signal<string | null>(null);
  safePdfUrl = signal<SafeResourceUrl | null>(null);

  ngOnInit(): void {
    this.loadPolicies();
  }

  loadPolicies(): void {
    this.isLoading.set(true);
    this.spinnerService.show();

    this.policyService
      .getAllPolicies()
      .pipe(
        timeout(30000) // 30 second timeout
      )
      .subscribe({
        next: (response: any) => {
          if (response.code === 1000) {
            this.policies.set(response.result || []);
          } else {
            this.message.error('Không thể tải danh sách chính sách');
          }
          this.isLoading.set(false);
          this.spinnerService.hide();
          this.cdr.markForCheck();
        },
        error: (error: any) => {
          this.isLoading.set(false);
          this.spinnerService.hide();
          this.cdr.markForCheck();

          if (error?.name === 'TimeoutError') {
            this.message.error(
              'Timeout: Yêu cầu mất quá lâu. Vui lòng thử lại'
            );
          } else {
            this.message.error('Lỗi khi tải danh sách chính sách');
          }
        },
      });
  }

  /**
   * Select a policy to view its PDF
   */
  selectPolicy(policy: Policy): void {
    this.selectedPolicy.set(policy);
    this.isLoading.set(true);
    this.spinnerService.show();

    // Fetch PDF
    this.policyService.getPolicyPdf(policy.item).subscribe({
      next: (blob: Blob) => {
        this.pdfBlob.set(blob);
        // Create object URL for display
        const url = URL.createObjectURL(blob);
        this.pdfUrl.set(url);
        // Sanitize the URL for iframe
        const safeUrl = this.sanitizer.bypassSecurityTrustResourceUrl(url);
        this.safePdfUrl.set(safeUrl);
        this.isLoading.set(false);
        this.spinnerService.hide();
        this.cdr.markForCheck();
      },
      error: (error: any) => {
        this.isLoading.set(false);
        this.spinnerService.hide();
        this.cdr.markForCheck();
        this.message.error('Lỗi khi tải PDF');
      },
    });
  }

  /**
   * Go back to policy list
   */
  goBack(): void {
    this.selectedPolicy.set(null);
    // Revoke object URL
    if (this.pdfUrl()) {
      URL.revokeObjectURL(this.pdfUrl()!);
    }
    this.pdfUrl.set(null);
    this.safePdfUrl.set(null);
    this.pdfBlob.set(null);
  }

  /**
   * Get PDF URL for viewing/downloading - use item field as parameter
   */
  getPdfUrl(policyItem: string): string {
    return `${environment.API_DOMAIN}/policy/${policyItem}/pdf`;
  }

  /**
   * Get display URL for iframe
   */
  getDisplayPdfUrl(): SafeResourceUrl | null {
    return this.safePdfUrl();
  }

  /**
   * Download PDF
   */
  downloadPdf(policy: Policy): void {
    this.policyService.getPolicyPdf(policy.item).subscribe({
      next: (blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${policy.item}.pdf`;
        link.click();
        window.URL.revokeObjectURL(url);
        this.message.success('Tải xuống thành công!');
      },
      error: (error: any) => {
        this.message.error('Lỗi khi tải xuống PDF');
      },
    });
  }
}
