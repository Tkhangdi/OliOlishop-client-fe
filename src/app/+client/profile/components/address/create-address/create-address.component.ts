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

import {
  Address,
  CreateAddressRequest,
  Province,
  District,
  Ward,
} from '../../../../../shared/data-access/model/address.model';
import { AddressService } from '../../../../../shared/data-access/api/address.service';

@Component({
  selector: 'app-create-address',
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
  ],
  templateUrl: './create-address.component.html',
  styleUrl: './create-address.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreateAddressComponent implements OnInit, OnChanges {
  @Input() isVisible = false;
  @Input() editingAddress: Address | null = null;
  @Input() submitting = false; // Loading state from parent
  @Input() totalAddresses = 0; // Total number of addresses
  @Output() isVisibleChange = new EventEmitter<boolean>();
  @Output() submitted = new EventEmitter<CreateAddressRequest>();

  addressForm!: FormGroup;

  // Location data
  provinces: Province[] = [];
  districts: District[] = [];
  wards: Ward[] = [];
  selectedProvinceId: string | null = null;
  selectedDistrictId: string | null = null;

  constructor(
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
    private addressService: AddressService
  ) {}

  ngOnInit(): void {
    const initStart = performance.now();
    console.log(
      '[CreateAddressComponent] ⏱️ ngOnInit START at:',
      new Date().toLocaleTimeString()
    );
    this.initializeForm();
    this.loadProvinces();
    const initEnd = performance.now();
    console.log(
      '[CreateAddressComponent] ⏱️ ngOnInit END at:',
      new Date().toLocaleTimeString(),
      '- took',
      (initEnd - initStart).toFixed(2),
      'ms'
    );
  }

  /**
   * Load provinces from API
   */
  private loadProvinces(): void {
    this.addressService.getProvinces().subscribe({
      next: response => {
        this.provinces = response.result || [];
        console.log(
          '[CreateAddressComponent] Provinces loaded:',
          this.provinces.length
        );
        this.cdr.markForCheck();
      },
      error: error => {
        console.error(
          '[CreateAddressComponent] Error loading provinces:',
          error
        );
      },
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    const changesStart = performance.now();
    console.log(
      '[CreateAddressComponent] ⏱️ ngOnChanges START at:',
      new Date().toLocaleTimeString()
    );
    console.log('[CreateAddressComponent] Changes:', Object.keys(changes));

    // Khi modal mở (isVisible thay đổi từ false -> true)
    if (changes['isVisible']?.currentValue === true) {
      const isVisStart = performance.now();
      console.log(
        '[CreateAddressComponent] ⏱️ isVisible changed to true at:',
        new Date().toLocaleTimeString()
      );
      this.initializeForm(); // Luôn reset form khi mở modal
      const isVisFormInit = performance.now();
      console.log(
        '[CreateAddressComponent] ⏱️ initializeForm took:',
        (isVisFormInit - isVisStart).toFixed(2),
        'ms'
      );

      this.cdr.markForCheck();
      if (this.editingAddress) {
        console.log(
          '[CreateAddressComponent] ⏱️ editingAddress exists, will populate'
        );
        setTimeout(() => {
          const populateStart = performance.now();
          this.populateForm();
          const populateEnd = performance.now();
          console.log(
            '[CreateAddressComponent] ⏱️ populateForm done (took',
            (populateEnd - populateStart).toFixed(2),
            'ms)'
          );
          this.cdr.markForCheck();
        }, 0); // Populate sau khi form khởi tạo
      }
    }

    // Khi chọn địa chỉ để chỉnh sửa
    if (changes['editingAddress'] && this.editingAddress && this.addressForm) {
      console.log('[CreateAddressComponent] ⏱️ editingAddress changed');
      this.populateForm();
      this.cdr.markForCheck();
    }

    const changesEnd = performance.now();
    console.log(
      '[CreateAddressComponent] ⏱️ ngOnChanges END - took',
      (changesEnd - changesStart).toFixed(2),
      'ms'
    );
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
      province: ['', Validators.required], // Tỉnh thành - required
      district: ['', Validators.required], // Quận huyện - required
      wardId: ['', Validators.required], // Mã phường/xã
      // Chi tiết địa chỉ: không cho phép dấu phẩy, dấu chấm, dấu chấm phẩy
      // Regex: ^(?!.*[,.;]).*$ = không chứa dấu phẩy, dấu chấm, hay dấu chấm phẩy
      detailAddress: [
        '',
        [
          Validators.required,
          Validators.minLength(5),
          Validators.pattern(/^(?!.*[,.;]).*$/),
        ],
      ],
      addressType: ['home'], // mặc định nhà riêng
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
      const startTime = performance.now();
      console.log(
        '[CreateAddressComponent] ⏱️ populateForm START at:',
        new Date().toLocaleTimeString()
      );
      console.log(
        '[CreateAddressComponent] Editing address:',
        this.editingAddress
      );

      // Set basic form values
      this.addressForm.patchValue({
        name: this.editingAddress.name,
        phoneNumber: this.editingAddress.phoneNumber,
        detailAddress: this.editingAddress.detailAddress,
        isDefault: this.editingAddress.default,
        wardId:
          this.editingAddress.ward?.id || this.editingAddress.wardId || '',
      });

      // Check if API response contains province, district, ward objects
      if (
        this.editingAddress.province &&
        this.editingAddress.district &&
        this.editingAddress.ward
      ) {
        console.log(
          '[CreateAddressComponent] Using province/district/ward objects from API response'
        );

        const provinceId = this.editingAddress.province.id;
        const districtId = this.editingAddress.district.id;
        const wardId = this.editingAddress.ward.id;

        this.selectedProvinceId = provinceId;
        this.selectedDistrictId = districtId;

        // Set province value
        this.addressForm.patchValue({
          province: provinceId,
        });

        // Load districts for the province
        this.addressService.getDistricts(parseInt(provinceId)).subscribe({
          next: response => {
            this.districts = response.result || [];
            console.log(
              '[CreateAddressComponent] Districts loaded:',
              this.districts.length
            );

            // Set district value
            this.addressForm.patchValue({
              district: districtId,
            });

            // Load wards for the district
            this.addressService.getWards(parseInt(districtId)).subscribe({
              next: wardsResponse => {
                this.wards = wardsResponse.result || [];
                console.log(
                  '[CreateAddressComponent] Wards loaded:',
                  this.wards.length
                );

                // Set ward value
                this.addressForm.patchValue({
                  wardId: wardId,
                });

                this.cdr.markForCheck();
              },
              error: error => {
                console.error(
                  '[CreateAddressComponent] Error loading wards:',
                  error
                );
              },
            });

            this.cdr.markForCheck();
          },
          error: error => {
            console.error(
              '[CreateAddressComponent] Error loading districts:',
              error
            );
          },
        });
      } else if (this.editingAddress.wardId) {
        // Fallback: Use wardId to find province and district
        console.log(
          '[CreateAddressComponent] Fallback: Looking up province/district from wardId'
        );
        this.addressService
          .getLocationByWardId(this.editingAddress.wardId)
          .subscribe({
            next: location => {
              this.selectedProvinceId = location.provinceId;
              this.selectedDistrictId = location.districtId;
              this.addressForm.patchValue({
                province: location.provinceId,
                district: location.districtId,
              });

              // Load districts
              this.addressService
                .getDistricts(parseInt(location.provinceId))
                .subscribe({
                  next: response => {
                    this.districts = response.result || [];
                    console.log(
                      '[CreateAddressComponent] Districts loaded:',
                      this.districts.length
                    );

                    // Load wards
                    this.addressService
                      .getWards(parseInt(location.districtId))
                      .subscribe({
                        next: wardsResponse => {
                          this.wards = wardsResponse.result || [];
                          console.log(
                            '[CreateAddressComponent] Wards loaded:',
                            this.wards.length
                          );
                          this.cdr.markForCheck();
                        },
                        error: error => {
                          console.error(
                            '[CreateAddressComponent] Error loading wards:',
                            error
                          );
                        },
                      });
                  },
                  error: error => {
                    console.error(
                      '[CreateAddressComponent] Error loading districts:',
                      error
                    );
                  },
                });
            },
            error: error => {
              console.error(
                '[CreateAddressComponent] Error looking up location:',
                error
              );
            },
          });
      }

      const endTime = performance.now();
      console.log(
        '[CreateAddressComponent] ⏱️ populateForm COMPLETE at:',
        new Date().toLocaleTimeString()
      );
      console.log(
        '[CreateAddressComponent] ⏱️ Time taken:',
        (endTime - startTime).toFixed(2),
        'ms'
      );
      this.cdr.markForCheck();
    }
  }

  /**
   * Close modal
   */
  closeModal(): void {
    this.addressForm.reset({ isDefault: false }); // Reset với isDefault = false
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
  onProvinceChange(provinceId: string): void {
    console.log('[CreateAddressComponent] Province selected:', provinceId);
    this.selectedProvinceId = provinceId;
    this.selectedDistrictId = null;
    this.districts = [];
    this.wards = [];
    this.addressForm.patchValue({ wardId: '' });

    // Load districts for selected province
    this.addressService.getDistricts(parseInt(provinceId)).subscribe({
      next: response => {
        this.districts = response.result || [];
        console.log(
          '[CreateAddressComponent] Districts loaded:',
          this.districts.length
        );
        this.cdr.markForCheck();
      },
      error: error => {
        console.error(
          '[CreateAddressComponent] Error loading districts:',
          error
        );
      },
    });
  }

  /**
   * Handle district change
   */
  onDistrictChange(districtId: string): void {
    console.log('[CreateAddressComponent] District selected:', districtId);
    this.selectedDistrictId = districtId;
    this.wards = [];
    this.addressForm.patchValue({ wardId: '' });

    // Load wards for selected district
    this.addressService.getWards(parseInt(districtId)).subscribe({
      next: response => {
        this.wards = response.result || [];
        console.log(
          '[CreateAddressComponent] Wards loaded:',
          this.wards.length
        );
        this.cdr.markForCheck();
      },
      error: error => {
        console.error('[CreateAddressComponent] Error loading wards:', error);
      },
    });
  }

  /**
   * Submit form
   */
  submitForm(): void {
    if (this.addressForm.valid) {
      const formValue = this.addressForm.value;
      console.log('[CreateAddressComponent] Form value:', formValue);

      // Xác định isDefault:
      // - Khi tạo mới + chưa có địa chỉ nào: auto set isDefault = true
      // - Khi tạo mới + đã có địa chỉ: lấy giá trị từ form (user chọn, backend xử lý)
      // - Khi edit: lấy giá trị từ form
      let isDefault: boolean;
      if (this.editingAddress) {
        // Khi edit: lấy giá trị từ form
        isDefault =
          formValue.isDefault === true || formValue.isDefault === 'true';
      } else if (this.totalAddresses === 0) {
        // Khi tạo mới + chưa có địa chỉ nào: auto default = true
        isDefault = true;
      } else {
        // Khi tạo mới + đã có địa chỉ: lấy giá trị từ form (backend xử lý logic default)
        isDefault =
          formValue.isDefault === true || formValue.isDefault === 'true';
      }

      // Build full address logic:
      // - Nếu là tạo mới: luôn nối (detailAddress + ward + district + province)
      // - Nếu là cập nhật: chỉ lưu detailAddress đơn (người dùng nhập)
      let detailAddress = formValue.detailAddress.trim();

      if (!this.editingAddress) {
        // Tạo mới: kết hợp địa chỉ
        console.log(
          '[CreateAddressComponent] Creating new address - building full address'
        );
        detailAddress = this.buildFullAddress(formValue);
      } else {
        // Cập nhật: chỉ lưu chuỗi đơn
        console.log(
          '[CreateAddressComponent] Updating address - keeping simple address'
        );
      }

      const addressData: CreateAddressRequest = {
        name: formValue.name,
        phoneNumber: formValue.phoneNumber,
        wardId: formValue.wardId,
        detailAddress: detailAddress,
        isDefault: isDefault,
      };
      console.log(
        '[CreateAddressComponent] Submitting address data:',
        addressData
      );
      this.submitted.emit(addressData);
      this.cdr.markForCheck();
    } else {
      // Mark all fields as touched để hiển thị error
      Object.keys(this.addressForm.controls).forEach(key => {
        this.addressForm.get(key)?.markAsTouched();
      });
      this.cdr.markForCheck();
    }
  }

  /**
   * Build full address by combining street address + ward + district + province
   * Example: "54 Bạch Đằng, Phường An Lợi Đông, Quận 2, Hồ Chí Minh"
   * Only used when creating new address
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
      return `${fieldName} là bắt buộc`;
    }
    if (fieldName === 'phoneNumber' && control?.hasError('pattern')) {
      return 'Số điện thoại phải bắt đầu bằng 02-09 và có 10-11 chữ số';
    }
    if (fieldName === 'detailAddress' && control?.hasError('pattern')) {
      return 'Địa chỉ không được chứa dấu phẩy, dấu chấm hoặc dấu chấm phẩy';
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
