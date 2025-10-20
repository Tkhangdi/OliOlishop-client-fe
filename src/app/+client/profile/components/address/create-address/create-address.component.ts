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
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ReactiveFormsModule,
  FormBuilder,
  FormGroup,
  Validators,
} from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';

import {
  Address,
  CreateAddressRequest,
} from '../../../../../shared/data-access/api/address.service';
import {
  LocationService,
  Province,
  District,
  Ward,
} from '../../../../../shared/data-access/api/location.service';

@Component({
  selector: 'app-create-address',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    NzButtonModule,
    NzInputModule,
    NzSelectModule,
    NzIconModule,
    NzGridModule,
    NzFormModule,
    NzCheckboxModule,
  ],
  templateUrl: './create-address.component.html',
  styleUrl: './create-address.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreateAddressComponent implements OnInit, OnChanges {
  @Input() isVisible = false;
  @Input() editingAddress: Address | null = null;
  @Input() submitting = false; // Loading state from parent
  @Output() isVisibleChange = new EventEmitter<boolean>();
  @Output() submitted = new EventEmitter<CreateAddressRequest>();

  addressForm!: FormGroup;

  // Location data
  provinces: Province[] = [];
  districts: District[] = [];
  wards: Ward[] = [];
  selectedProvinceId: number | null = null;
  selectedDistrictId: number | null = null;

  constructor(
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
    private locationService: LocationService
  ) {}

  ngOnInit(): void {
    console.log('[CreateAddressComponent] ngOnInit');
    this.initializeForm();
    this.loadLocationData();
  }

  /**
   * Load location data (provinces, districts, wards)
   */
  private loadLocationData(): void {
    console.log('[CreateAddressComponent] Loading location data...');
    this.locationService.getProvinces().subscribe(data => {
      console.log('[CreateAddressComponent] Provinces received:', data.length);
      this.provinces = data;
      this.cdr.markForCheck();
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    // Khi modal mở (isVisible thay đổi từ false -> true)
    if (changes['isVisible']?.currentValue === true) {
      console.log('[CreateAddressComponent] ngOnChanges: isVisible=true');
      this.initializeForm(); // Luôn reset form khi mở modal
      this.cdr.markForCheck();
      if (this.editingAddress) {
        console.log(
          '[CreateAddressComponent] Populating form for editing:',
          this.editingAddress.id
        );
        setTimeout(() => {
          this.populateForm();
          this.cdr.markForCheck();
        }, 0); // Populate sau khi form khởi tạo
      }
    }

    // Khi chọn địa chỉ để chỉnh sửa
    if (changes['editingAddress'] && this.editingAddress && this.addressForm) {
      console.log(
        '[CreateAddressComponent] ngOnChanges: editingAddress changed'
      );
      this.populateForm();
      this.cdr.markForCheck();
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
        [Validators.required, Validators.pattern(/^[0-9]{10,11}$/)],
      ],
      wardId: ['', Validators.required], // Mã phường/xã
      detailAddress: ['', [Validators.required, Validators.minLength(5)]],
      addressType: ['home'], // mặc định nhà riêng
      isDefault: [false],
    });
  }

  /**
   * Populate form khi chỉnh sửa
   */
  private populateForm(): void {
    if (this.editingAddress) {
      this.addressForm.patchValue({
        name: this.editingAddress.name,
        phoneNumber: this.editingAddress.phoneNumber,
        detailAddress: this.editingAddress.detailAddress,
        isDefault: this.editingAddress.default,
      });
    }
  }

  /**
   * Close modal
   */
  closeModal(): void {
    this.addressForm.reset();
    this.selectedProvinceId = null;
    this.selectedDistrictId = null;
    this.districts = [];
    this.wards = [];
    this.cdr.markForCheck();
    this.isVisibleChange.emit(false);
  }

  /**
   * Handle province change
   */
  onProvinceChange(provinceId: number): void {
    console.log('[CreateAddressComponent] Province selected:', provinceId);
    this.selectedProvinceId = provinceId;
    this.selectedDistrictId = null;
    this.districts = [];
    this.wards = [];
    this.addressForm.patchValue({ wardId: '' });

    this.locationService.getDistrictsByProvince(provinceId).subscribe(data => {
      console.log(
        '[CreateAddressComponent] Districts for province:',
        data.length
      );
      this.districts = data;
      this.cdr.markForCheck();
    });
  }

  /**
   * Handle district change
   */
  onDistrictChange(districtId: number): void {
    console.log('[CreateAddressComponent] District selected:', districtId);
    this.selectedDistrictId = districtId;
    this.wards = [];
    this.addressForm.patchValue({ wardId: '' });

    this.locationService.getWardsByDistrict(districtId).subscribe(data => {
      console.log('[CreateAddressComponent] Wards for district:', data.length);
      this.wards = data;
      this.cdr.markForCheck();
    });
  }

  /**
   * Submit form
   */
  submitForm(): void {
    if (this.addressForm.valid) {
      const formValue = this.addressForm.value;
      const addressData: CreateAddressRequest = {
        name: formValue.name,
        phoneNumber: formValue.phoneNumber,
        wardId: formValue.wardId,
        detailAddress: formValue.detailAddress,
        isDefault: formValue.isDefault,
      };
      this.submitted.emit(addressData);
      this.cdr.markForCheck();
      this.closeModal();
    } else {
      // Mark all fields as touched để hiển thị error
      Object.keys(this.addressForm.controls).forEach(key => {
        this.addressForm.get(key)?.markAsTouched();
      });
      this.cdr.markForCheck();
    }
  }

  /**
   * Check if field có lỗi
   */
  getFieldError(fieldName: string): string {
    const control = this.addressForm.get(fieldName);
    if (control?.hasError('required')) {
      return `${fieldName} là bắt buộc`;
    }
    if (control?.hasError('minlength')) {
      return `${fieldName} phải có ít nhất ${control.getError('minlength').requiredLength} ký tự`;
    }
    if (control?.hasError('pattern')) {
      return `${fieldName} không hợp lệ`;
    }
    return '';
  }
}
