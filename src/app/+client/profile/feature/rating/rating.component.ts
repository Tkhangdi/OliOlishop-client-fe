import {
  Component,
  OnInit,
  ViewChild,
  inject,
  ChangeDetectorRef,
  Output,
  EventEmitter,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ReactiveFormsModule,
  FormBuilder,
  FormGroup,
  Validators,
} from '@angular/forms';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzRateModule } from 'ng-zorro-antd/rate';
import { NzUploadModule, NzUploadFile } from 'ng-zorro-antd/upload';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzMessageService } from 'ng-zorro-antd/message';
import { OrderService } from '../../data-access/api/oder.service';
import { SpinnerService } from '../../../../shared/data-access/service/spinner.service';
import { Observable, of } from 'rxjs';

@Component({
  selector: 'app-rating',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    NzModalModule,
    NzFormModule,
    NzInputModule,
    NzRateModule,
    NzUploadModule,
    NzButtonModule,
  ],
  templateUrl: './rating.component.html',
  styleUrl: './rating.component.scss',
})
export class RatingComponent implements OnInit {
  @Output() ratingSubmitted = new EventEmitter<void>();

  isVisible = false;
  selectedItem: any = null;
  ratingForm!: FormGroup;
  isSubmitting = false;
  uploadedFiles: any[] = [];

  // Map lưu preview URL (Base64) cho mỗi ảnh
  imagePreviews: Map<string, string> = new Map();

  // Lưu File objects trực tiếp
  selectedFileObjects: File[] = [];

  private fb = inject(FormBuilder);
  private orderService = inject(OrderService);
  private message = inject(NzMessageService);
  private spinnerService = inject(SpinnerService);
  private cdr = inject(ChangeDetectorRef);

  ngOnInit(): void {
    this.initializeForm();
  }

  initializeForm(): void {
    this.ratingForm = this.fb.group({
      star: [5, Validators.required],
      comment: ['', [Validators.required, Validators.minLength(1)]],
    });
  }

  show(item: any): void {
    this.selectedItem = item;
    this.isVisible = true;
    this.initializeForm();
    this.uploadedFiles = []; // LUÔN clear file list khi mở modal
    this.imagePreviews.clear(); // Clear preview map
    this.selectedFileObjects = []; // Clear file objects
    // Force change detection để Angular detect thay đổi
    this.cdr.detectChanges();
  }

  closeModal(): void {
    this.isVisible = false;
    this.ratingForm.reset();
    this.uploadedFiles = [];
    this.imagePreviews.clear();
    this.selectedFileObjects = [];
  }

  // ========== FILE UPLOAD HANDLER ==========

  // Xử lý khi user chọn file từ native input
  handleFileSelect(event: any): void {
    const files: FileList = event.target.files;

    if (!files || files.length === 0) {
      return;
    }

    // Process từng file
    Array.from(files).forEach((file: File, index: number) => {
      if (file.type.startsWith('image/')) {
        // Lưu file object trực tiếp
        this.selectedFileObjects.push(file);

        // Tạo preview bằng FileReader
        const reader = new FileReader();
        reader.onload = (e: any) => {
          const base64String = e.target.result;

          // Lưu preview vào Map
          this.imagePreviews.set(file.name, base64String);

          // Trigger UI update
          this.cdr.detectChanges();
        };
        reader.readAsDataURL(file);
      } else {
      }
    });

    this.cdr.detectChanges();
  }

  // Xử lý khi user thay đổi file list từ nz-upload (nếu vẫn dùng)
  onFileChange(event: any): void {
    this.cdr.detectChanges();
  }

  get starControl() {
    return this.ratingForm.get('star');
  }

  onStarChange(star: number): void {
    this.ratingForm.get('star')?.setValue(star);
    this.ratingForm.get('star')?.markAsTouched();
  }

  // Helper method để lấy array từ Map values (dùng trong template)
  getImagePreviewsArray(): string[] {
    return Array.from(this.imagePreviews.values());
  }

  submitRating(): void {
    // Trigger validation
    for (const key in this.ratingForm.controls) {
      this.ratingForm.get(key)?.markAsTouched();
    }

    if (!this.ratingForm.valid) {
      this.message.error('Vui lòng nhập đầy đủ thông tin đánh giá');
      return;
    }

    if (!this.selectedItem) {
      this.message.error('Lỗi: Không tìm thấy sản phẩm');
      return;
    }

    const formValue = this.ratingForm.value;

    // Sử dụng productSpuId nếu có, nếu không thì dùng productSkuId
    const productSpuId =
      this.selectedItem.productSpuId || this.selectedItem.productSkuId || '';

    const ratingData = {
      orderItemId: this.selectedItem.id,
      productSpuId: productSpuId,
      star: formValue.star,
      comment: formValue.comment,
    };

    // Lấy files từ selectedFileObjects (nơi mình lưu file object trực tiếp)
    const files = this.selectedFileObjects;

    this.isSubmitting = true;
    this.spinnerService.show();

    // Call API to submit rating - luôn gửi files (null nếu không có)
    this.orderService
      .createRating(ratingData, files.length > 0 ? files : undefined)
      .subscribe({
        next: (response: any) => {
          this.spinnerService.hide();
          this.isSubmitting = false;

          if (response.code === 1000) {
            this.message.success('Cảm ơn bạn đã đánh giá sản phẩm!');
            this.closeModal();
            // Emit event để reload order list
            this.ratingSubmitted.emit();
          } else {
            // Xử lý các lỗi business logic từ backend
            const errorMessage =
              response.message || 'Gửi đánh giá thất bại. Vui lòng thử lại.';
            this.message.error(errorMessage);
          }
        },
        error: (error: any) => {
          this.spinnerService.hide();
          this.isSubmitting = false;

          // Xử lý HTTP error (4xx, 5xx)
          const errorData = error?.error;
          let errorMessage = 'Lỗi gửi đánh giá. Vui lòng thử lại!';

          // Nếu backend trả về response error với message
          if (errorData && errorData.message) {
            errorMessage = errorData.message;
          } else if (error?.status === 409) {
            // 409 Conflict - có thể là đã đánh giá
            errorMessage = 'Bạn đã đánh giá sản phẩm này rồi.';
          } else if (error?.status === 400) {
            errorMessage = 'Dữ liệu không hợp lệ. Vui lòng kiểm tra lại.';
          } else if (error?.status >= 500) {
            errorMessage = 'Lỗi server. Vui lòng thử lại sau.';
          }

          this.message.error(errorMessage);
        },
        complete: () => {
          this.spinnerService.hide();
          this.isSubmitting = false;
        },
      });
  }
}
