import {
  Component,
  EventEmitter,
  Input,
  Output,
  OnInit,
  OnChanges,
  SimpleChanges,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ReactiveFormsModule,
  FormBuilder,
  FormGroup,
  Validators,
} from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzModalModule } from 'ng-zorro-antd/modal';

import {
  Address,
  CreateAddressRequest,
  Province,
  District,
  Ward,
} from '../../../profile/data-access/model/address.model';
import { AddressService } from '../../../profile/data-access/api/address.service';
import { NotificationService } from '../../../../shared/data-access/service/notification.service';

@Component({
  selector: 'app-checkout-address',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    NzButtonModule,
    NzInputModule,
    NzSelectModule,
    NzIconModule,
    NzGridModule,
    NzFormModule,
    NzCheckboxModule,
    NzModalModule,
  ],
  templateUrl: './checkout-address.component.html',
  styleUrl: './checkout-address.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckoutAddressComponent implements OnInit, OnChanges {
  @Input() isVisible = false;
  @Input() editingAddress: Address | null = null;
  @Input() submitting = false;
  @Output() isVisibleChange = new EventEmitter<boolean>();
  @Output() submitted = new EventEmitter<CreateAddressRequest>();
  @Output() addressAdded = new EventEmitter<void>();

  private addressService = inject(AddressService);
  private notificationService = inject(NotificationService);
  private fb = inject(FormBuilder);
  private cdr = inject(ChangeDetectorRef);

  addressForm!: FormGroup;

  // Location data
  provinces: Province[] = [];
  districts: District[] = [];
  wards: Ward[] = [];
  selectedProvinceId: string | null = null;
  selectedDistrictId: string | null = null;

  ngOnInit(): void {
    this.initializeForm();
    this.loadProvinces();
  }

  /**
   * Load provinces from API
   */
  private loadProvinces(): void {
    this.addressService.getProvinces().subscribe({
      next: response => {
        this.provinces = response.result || [];
        this.cdr.markForCheck();
      },
      error: error => {
        this.notificationService.error('Lỗi khi tải danh sách tỉnh thành');
      },
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    // Khi modal mở (isVisible thay đổi từ false -> true)
    if (changes['isVisible']?.currentValue === true) {
      this.initializeForm();
      this.cdr.markForCheck();
      // Force detect changes để Angular render template bên trong nz-modal
      setTimeout(() => {
        this.cdr.detectChanges();
      }, 0);

      if (this.editingAddress) {
        setTimeout(() => {
          this.populateForm();
          this.cdr.detectChanges();
        }, 100);
      }
    }

    // Khi chọn địa chỉ để chỉnh sửa
    if (changes['editingAddress'] && this.editingAddress && this.addressForm) {
      this.populateForm();
      this.cdr.detectChanges();
    }
  }

  /**
   * Initialize form với validators
   */
  private initializeForm(): void {
    this.addressForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3)]],
      phoneNumber: [
        '',
        [Validators.required, Validators.pattern(/^0[2-9]\d{8,9}$/)],
      ],
      province: ['', Validators.required],
      district: ['', Validators.required],
      wardId: ['', Validators.required],
      detailAddress: [
        '',
        [
          Validators.required,
          Validators.minLength(5),
          Validators.pattern(/^(?!.*[,.;]).*$/),
        ],
      ],
      isDefault: [false],
    });

    // Listen to province changes
    this.addressForm.get('province')?.valueChanges.subscribe(provinceId => {
      if (provinceId) {
        this.onProvinceChange(provinceId);
      }
    });

    // Listen to district changes
    this.addressForm.get('district')?.valueChanges.subscribe(districtId => {
      if (districtId) {
        this.onDistrictChange(districtId);
      }
    });
  }

  /**
   * Populate form khi chỉnh sửa
   */
  private populateForm(): void {
    if (this.editingAddress) {
      // Extract only the street address part (before first comma)
      // Example: "123 abc, Phường An Khê, Quận Thanh Khê, Đà Nẵng" -> "123 abc"
      const streetAddressPart = this.editingAddress.detailAddress
        .split(',')[0]
        .trim();

      // Set basic form values
      this.addressForm.patchValue({
        name: this.editingAddress.name,
        phoneNumber: this.editingAddress.phoneNumber,
        detailAddress: streetAddressPart,
        isDefault: this.editingAddress.defaultAddress,
        wardId:
          this.editingAddress.ward?.id || this.editingAddress.wardId || '',
      });

      // Check if API response contains province, district, ward objects
      if (
        this.editingAddress.province &&
        this.editingAddress.district &&
        this.editingAddress.ward
      ) {
        const provinceId = this.editingAddress.province.id;
        const districtId = this.editingAddress.district.id;
        const wardId = this.editingAddress.ward.id;

        this.selectedProvinceId = provinceId;
        this.selectedDistrictId = districtId;

        // Set province value
        this.addressForm.patchValue({ province: provinceId });

        // Load districts for selected province
        this.addressService.getDistricts(parseInt(provinceId)).subscribe({
          next: response => {
            this.districts = response.result || [];
            this.addressForm.patchValue({ district: districtId });
            this.cdr.markForCheck();

            // Load wards for selected district
            this.addressService.getWards(parseInt(districtId)).subscribe({
              next: wardsResponse => {
                this.wards = wardsResponse.result || [];
                this.addressForm.patchValue({ wardId: wardId });
                this.cdr.markForCheck();
              },
              error: error => {},
            });
          },
          error: error => {},
        });
      }
    }
  }

  /**
   * Close modal
   */
  closeModal(): void {
    this.addressForm.reset({ isDefault: false });
    this.selectedProvinceId = null;
    this.selectedDistrictId = null;
    this.districts = [];
    this.wards = [];
    this.cdr.markForCheck();
    this.isVisibleChange.emit(false);
    // Emit addressAdded để parent component reload danh sách
    this.addressAdded.emit();
  }

  /**
   * Handle province change
   */
  onProvinceChange(provinceId: string): void {
    this.selectedProvinceId = provinceId;
    this.selectedDistrictId = null;
    this.districts = [];
    this.wards = [];
    this.addressForm.patchValue({ wardId: '' });

    // Load districts for selected province
    this.addressService.getDistricts(parseInt(provinceId)).subscribe({
      next: response => {
        this.districts = response.result || [];
        this.cdr.markForCheck();
      },
      error: error => {},
    });
  }

  /**
   * Handle district change
   */
  onDistrictChange(districtId: string): void {
    this.selectedDistrictId = districtId;
    this.wards = [];
    this.addressForm.patchValue({ wardId: '' });

    // Load wards for selected district
    this.addressService.getWards(parseInt(districtId)).subscribe({
      next: response => {
        this.wards = response.result || [];
        this.cdr.markForCheck();
      },
      error: error => {},
    });
  }

  /**
   * Submit form
   */
  submitForm(): void {
    if (this.addressForm.valid) {
      const formValue = this.addressForm.value;

      // Build full address by combining street address + ward + district + province
      const fullAddress = this.buildFullAddress(formValue);

      const request: CreateAddressRequest = {
        name: formValue.name,
        phoneNumber: formValue.phoneNumber,
        wardId: formValue.wardId,
        detailAddress: fullAddress,
        isDefault: formValue.isDefault,
      };

      this.submitted.emit(request);
    } else {
      // Mark all fields as touched to show errors
      Object.keys(this.addressForm.controls).forEach(key => {
        this.addressForm.get(key)?.markAsTouched();
      });
      this.cdr.markForCheck();
    }
  }

  /**
   * Build full address by combining street address + ward + district + province
   * Example: "54 Bạch Đằng, Phường An Lợi Đông, Quận 2, Hồ Chí Minh"
   */
  private buildFullAddress(formValue: any): string {
    const parts: string[] = [];

    // 1. Add street address (số nhà, tên đường)
    if (formValue.detailAddress) {
      parts.push(formValue.detailAddress.trim());
    }

    // 2. Add ward name
    const wardId = formValue.wardId;
    const ward = this.wards.find(w => w.id === wardId);
    if (ward) {
      parts.push(ward.name);
    }

    // 3. Add district name
    const districtId = formValue.district;
    const district = this.districts.find(d => d.id === districtId);
    if (district) {
      parts.push(district.name);
    }

    // 4. Add province name
    const provinceId = formValue.province;
    const province = this.provinces.find(p => p.id === provinceId);
    if (province) {
      parts.push(province.name);
    }

    // Join all parts with ", "
    return parts.join(', ');
  }

  /**
   * Check if field có lỗi
   */
  getFieldError(fieldName: string): string {
    const control = this.addressForm.get(fieldName);
    if (control?.hasError('required')) {
      return 'Trường này không được bỏ trống';
    }
    if (fieldName === 'phoneNumber' && control?.hasError('pattern')) {
      return 'Số điện thoại không hợp lệ';
    }
    if (fieldName === 'detailAddress' && control?.hasError('pattern')) {
      return 'Địa chỉ không được chứa dấu phẩy, chấm hoặc chấm phẩy';
    }
    if (control?.hasError('minlength')) {
      return `Tối thiểu ${control.getError('minlength')?.requiredLength} ký tự`;
    }
    if (control?.hasError('pattern')) {
      return 'Dữ liệu không hợp lệ';
    }
    return '';
  }
}
