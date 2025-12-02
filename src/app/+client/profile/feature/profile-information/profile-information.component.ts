import {
  Component,
  OnInit,
  inject,
  signal,
  ChangeDetectorRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ProfileService } from '../../data-access/api/profile.service';
import { ProfileInfo } from '../../data-access/model/profile.model';
import { AuthService } from '../../../+auth/data-access/api/auth.service';
import { NzMessageService } from 'ng-zorro-antd/message';
import { SpinnerService } from '../../../../shared/data-access/service/spinner.service';
import { environment } from '../../../../../environments/environment';
import { timeout } from 'rxjs/operators';

@Component({
  selector: 'app-profile-information',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './profile-information.component.html',
  styleUrl: './profile-information.component.scss',
})
export class ProfileInformationComponent implements OnInit {
  private profileService = inject(ProfileService);
  private authService = inject(AuthService);
  private message = inject(NzMessageService);
  private spinnerService = inject(SpinnerService);
  private cdr = inject(ChangeDetectorRef);

  profileData = signal<ProfileInfo | null>(null);
  isLoading = signal(false);
  selectedFile: File | null = null;
  isSaving = signal(false);
  previewImageUrl = signal<string | null>(null);

  customerInfo = {
    name: '',
    gender: '',
    dob: '',
    phoneNumber: '',
  };

  ngOnInit(): void {
    this.loadProfile();
  }

  loadProfile(): void {
    this.isLoading.set(true);
    this.spinnerService.show();
    this.profileService.getProfile().subscribe({
      next: (response: any) => {
        if (response.code === 1000) {
          this.profileData.set(response.result);
          // Set customer info from profile data
          const customer = response.result.customerResponse;
          this.customerInfo = {
            name: customer.name || '',
            gender: customer.gender || '',
            dob: customer.dob ? this.formatDateForInput(customer.dob) : '',
            phoneNumber: response.result.phoneNumber || '',
          };
        } else {
          this.message.error('Không thể tải thông tin hồ sơ');
        }
        this.isLoading.set(false);
        this.spinnerService.hide();
      },
      error: (error: any) => {
        this.spinnerService.hide();
        // Let interceptor handle 401 error - don't manually redirect
        // Component chỉ show error message
        this.message.error('Lỗi khi tải thông tin hồ sơ');
        this.isLoading.set(false);
      },
    });
  }

  formatDateForInput(dateString: string): string {
    // Convert from "2010-05-15" to "2010-05-15" (already correct format for input type="date")
    if (!dateString) return '';
    // If it's a date object or needs conversion
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  getAvatarUrl(): string {
    // First priority: preview image (newly selected)
    const preview = this.previewImageUrl();
    if (preview) {
      return preview;
    }

    // Second priority: existing image from profile - build full URL
    const profile = this.profileData();
    if (profile?.customerResponse?.image) {
      const imagePath = profile.customerResponse.image;
      // Fix: API returns path like "images_avatar/file.jpg", need to add "/image/" prefix
      return `${environment.API_DOMAIN}/image/${imagePath}`;
    }

    // Fallback: generated avatar
    const username = profile?.username || 'User';
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(username)}&background=7e22ce&color=fff`;
  }

  onSave(): void {
    // Validate required fields
    if (
      !this.customerInfo.name ||
      !this.customerInfo.gender ||
      !this.customerInfo.dob ||
      !this.customerInfo.phoneNumber
    ) {
      this.message.error('Vui lòng điền đầy đủ thông tin bắt buộc');
      return;
    }

    // Validate name: không được chứa ký tự số
    if (!/^[a-zA-ZÀ-ỿ\s]+$/.test(this.customerInfo.name)) {
      this.message.error('Tên không được chứa ký tự số hoặc ký tự đặc biệt');
      return;
    }

    // Validate phone number: phải là số Việt Nam (10-11 chữ số, bắt đầu bằng 0)
    if (!/^0\d{9,10}$/.test(this.customerInfo.phoneNumber)) {
      this.message.error(
        'Số điện thoại không hợp lệ. Vui lòng nhập số điện thoại Việt Nam (bắt đầu bằng 0)'
      );
      return;
    }

    // Validate age: phải >= 16 tuổi
    const dobDate = new Date(this.customerInfo.dob);
    const today = new Date();
    let age = today.getFullYear() - dobDate.getFullYear();
    const monthDiff = today.getMonth() - dobDate.getMonth();

    if (
      monthDiff < 0 ||
      (monthDiff === 0 && today.getDate() < dobDate.getDate())
    ) {
      age--;
    }

    if (age < 16) {
      this.message.error('Khách hàng phải trên 16 tuổi');
      return;
    }

    this.isSaving.set(true);
    this.spinnerService.show();

    // Create FormData
    const formData = new FormData();

    // Add JSON request data
    const requestData = {
      name: this.customerInfo.name,
      gender: this.customerInfo.gender,
      dob: this.customerInfo.dob,
      phoneNumber: this.customerInfo.phoneNumber,
    };

    formData.append(
      'request',
      new Blob([JSON.stringify(requestData)], { type: 'application/json' })
    );

    // Add file - always append, with null if no file selected
    if (this.selectedFile) {
      formData.append('file', this.selectedFile);
    } else {
      // Append null for file if no file selected
      formData.append('file', new Blob(), 'null');
    }

    this.profileService
      .updateProfile(formData)
      .pipe(
        timeout(30000) // 30 second timeout
      )
      .subscribe({
        next: (response: any) => {
          if (response.code === 1000) {
            this.message.success('Cập nhật thông tin thành công!');
            this.selectedFile = null; // Clear selected file
            this.previewImageUrl.set(null); // Clear preview
            // Update avatar in AuthService so all components re-render
            if (response.result?.customerResponse?.image) {
              this.authService.updateCurrentUser({
                image: response.result.customerResponse.image,
              });
            }
            this.loadProfile(); // Reload profile
          } else {
            // Show error message from backend
            this.message.error(response.message || 'Cập nhật thất bại');
          }
          this.isSaving.set(false);
          this.spinnerService.hide();
        },
        error: (error: any) => {
          // Always hide spinner and stop saving
          this.isSaving.set(false);
          this.spinnerService.hide();
          this.cdr.markForCheck(); // Force change detection

          // Handle error response from backend
          // Error structure: {code: 3018, message: "...", status: 409}
          if (error?.status === 409 || error?.code === 409) {
            // Phone number already exists
            this.message.error('Số điện thoại đã tồn tại');
            // Reset form to original values
            this.onCancel();
          } else if (error?.name === 'TimeoutError') {
            this.message.error(
              'Timeout: Yêu cầu mất quá lâu. Vui lòng thử lại'
            );
          } else {
            const errorMessage =
              error?.message ||
              error?.error?.message ||
              error?.error?.result ||
              'Không thể cập nhật thông tin';
            this.message.error('Lỗi: ' + errorMessage);
          }
        },
      });
  }

  onCancel(): void {
    this.selectedFile = null;
    this.previewImageUrl.set(null);
    this.loadProfile();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = input.files;
    if (files && files.length > 0) {
      const file = files[0];
      // Check file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        this.message.error('File quá lớn. Vui lòng chọn file dưới 5MB');
        return;
      }
      // Check file type - only JPEG
      if (file.type !== 'image/jpeg') {
        this.message.error('Chỉ hỗ trợ định dạng JPG');
        return;
      }
      this.selectedFile = file;
      // Preview image
      const reader = new FileReader();
      reader.onload = e => {
        if (e.target?.result) {
          // Set preview image URL
          this.previewImageUrl.set(e.target.result as string);
          this.message.success('Đã chọn ảnh. Nhấn "Lưu" để cập nhật');
        }
      };
      reader.readAsDataURL(file);
    }
  }
}
