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
  ViewChild,
  ElementRef,
  AfterViewInit,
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
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { BehaviorSubject } from 'rxjs';

import {
  Address,
  CreateAddressRequest,
  Province,
  District,
  Ward,
} from '../../../data-access/model/address.model';
import { AddressService } from '../../../data-access/api/address.service';
import { GoogleMapsService } from '../../../../../shared/data-access/service/google-maps.service';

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
export class CreateAddressComponent
  implements OnInit, OnChanges, AfterViewInit
{
  @Input() isVisible = false;
  @Input() editingAddress: Address | null = null;
  @Input() submitting = false; // Loading state from parent
  @Input() totalAddresses = 0; // Total number of addresses
  @Output() isVisibleChange = new EventEmitter<boolean>();
  @Output() submitted = new EventEmitter<CreateAddressRequest>();

  @ViewChild('detailAddressInput') detailAddressInput: ElementRef | null = null;

  addressForm!: FormGroup;

  // Location data
  provinces: Province[] = [];
  districts: District[] = [];
  wards: Ward[] = [];
  selectedProvinceId: string | null = null;
  selectedDistrictId: string | null = null;

  // Google Maps autocomplete - Using BehaviorSubject to track changes
  private autocompletePredictionsSubject = new BehaviorSubject<any[]>([]);
  autocompletePredictions$ = this.autocompletePredictionsSubject.asObservable();
  autocompletePredictions: any[] = [];

  private showAutocompleteListSubject = new BehaviorSubject<boolean>(false);
  showAutocompleteList$ = this.showAutocompleteListSubject.asObservable();
  showAutocompleteList = false;

  private googleMapsService = inject(GoogleMapsService);

  constructor(
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef,
    private addressService: AddressService
  ) {}

  ngAfterViewInit(): void {
    // Setup autocomplete after view initialized
    setTimeout(() => {
      this.setupDetailAddressAutocomplete();
      this.positionDropdown();
      // Add scroll listener to reposition dropdown when page scrolls
      window.addEventListener('scroll', () => this.positionDropdown(), true);
      // Add click outside listener to close dropdown
      document.addEventListener('click', (event: any) =>
        this.handleClickOutside(event)
      );
    }, 100);
  }

  /**
   * Handle click outside dropdown to close it
   */
  private handleClickOutside(event: any): void {
    const dropdown = document.querySelector(
      '.autocomplete-dropdown'
    ) as HTMLElement;
    const input = this.detailAddressInput?.nativeElement as HTMLElement;

    if (
      dropdown &&
      input &&
      !dropdown.contains(event.target) &&
      !input.contains(event.target)
    ) {
      this.closeAutocompleteDropdown();
    }
  }

  /**
   * Position dropdown relative to input
   */
  private positionDropdown(): void {
    if (!this.detailAddressInput) return;

    const input = this.detailAddressInput.nativeElement as HTMLInputElement;
    const rect = input.getBoundingClientRect();

    // Set dropdown position
    const dropdown = document.querySelector(
      '.autocomplete-dropdown'
    ) as HTMLElement;
    if (dropdown) {
      dropdown.style.top = rect.bottom + 5 + 'px';
      dropdown.style.left = rect.left + 'px';
      dropdown.style.width = rect.width + 'px';
    }
  }

  ngOnInit(): void {
    const initStart = performance.now();
    this.initializeForm();
    this.loadProvinces();
    const initEnd = performance.now();
  }

  /**
   * Setup Google Maps autocomplete for detail address
   */
  private setupDetailAddressAutocomplete(): void {
    const detailAddressControl = this.addressForm.get('detailAddress');
    if (!detailAddressControl) {
      return;
    }

    // Handle Escape key to close dropdown
    const inputElement = this.detailAddressInput
      ?.nativeElement as HTMLInputElement;
    if (inputElement) {
      inputElement.addEventListener('keydown', (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          this.closeAutocompleteDropdown();
        }
      });
    }

    detailAddressControl.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged())
      .subscribe(async value => {
        if (value && value.length > 2) {
          try {
            // Build search context from selected district/ward to filter results
            let searchContext = '';
            const districtId = this.addressForm.get('district')?.value;
            const wardId = this.addressForm.get('wardId')?.value;

            if (wardId) {
              const ward = this.wards.find(w => w.id === wardId);
              if (ward) searchContext = ward.name;
            }

            if (!searchContext && districtId) {
              const district = this.districts.find(d => d.id === districtId);
              if (district) searchContext = district.name;
            }

            // Add search context to input to bias results towards selected area
            const searchInput = searchContext
              ? `${value}, ${searchContext}`
              : value;

            this.autocompletePredictions =
              await this.googleMapsService.getAutocompletePredictions(
                searchInput
              );
            this.autocompletePredictionsSubject.next(
              this.autocompletePredictions
            );
            this.showAutocompleteList = this.autocompletePredictions.length > 0;
            this.showAutocompleteListSubject.next(this.showAutocompleteList);
            setTimeout(() => this.positionDropdown(), 0);
            this.cdr.markForCheck();
          } catch (error) {
            this.showAutocompleteList = false;
            this.showAutocompleteListSubject.next(false);
            this.cdr.markForCheck();
          }
        } else {
          this.showAutocompleteList = false;
          this.showAutocompleteListSubject.next(false);
          this.autocompletePredictionsSubject.next([]);
          this.cdr.markForCheck();
        }
      });
  }

  /**
   * Handle autocomplete selection
   */
  selectAutocompletePrediction(prediction: any): void {
    const detailAddressControl = this.addressForm.get('detailAddress');
    if (detailAddressControl) {
      const value = prediction.main_text || prediction.description;
      detailAddressControl.setValue(value);
      this.showAutocompleteList = false;
      this.showAutocompleteListSubject.next(false);
      this.autocompletePredictions = [];
      this.autocompletePredictionsSubject.next([]);
      this.cdr.markForCheck();
    }
  }

  /**
   * Close autocomplete dropdown
   */
  closeAutocompleteDropdown(): void {
    this.showAutocompleteList = false;
    this.showAutocompleteListSubject.next(false);
    this.autocompletePredictions = [];
    this.autocompletePredictionsSubject.next([]);
    this.cdr.markForCheck();
  }

  /**
   * Trigger change detection (for template use)
   */
  triggerChangeDetection(): void {
    this.cdr.markForCheck();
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
      error: error => {},
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    const changesStart = performance.now();

    // Khi modal mở (isVisible thay đổi từ false -> true)
    if (changes['isVisible']?.currentValue === true) {
      const isVisStart = performance.now();
      this.initializeForm(); // Luôn reset form khi mở modal
      const isVisFormInit = performance.now();

      this.cdr.markForCheck();
      if (this.editingAddress) {
        setTimeout(() => {
          const populateStart = performance.now();
          this.populateForm();
          const populateEnd = performance.now();
          this.cdr.markForCheck();
        }, 0); // Populate sau khi form khởi tạo
      }
    }

    // Khi chọn địa chỉ để chỉnh sửa
    if (changes['editingAddress'] && this.editingAddress && this.addressForm) {
      this.populateForm();
      this.cdr.markForCheck();
    }

    const changesEnd = performance.now();
  }

  /**
   * Initialize form với validators
   */
  private initializeForm(): void {
    this.addressForm = this.fb.group({
      name: [
        '',
        [
          Validators.required,
          Validators.minLength(3),
          Validators.pattern(/^[a-zA-ZÀ-ỿ\s]+$/), // Chỉ chữ cái và khoảng trắng
        ],
      ],
      phoneNumber: [
        '',
        [
          Validators.required,
          Validators.pattern(/^0[2-9]\d{8}$/), // 0 + (2-9) + 8 chữ số = 10 tổng
        ],
      ],
      province: ['', Validators.required],
      district: ['', Validators.required],
      wardId: ['', Validators.required],
      detailAddress: ['', [Validators.required, Validators.minLength(5)]],
      addressType: ['home'],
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

      // Extract only the street address part (before first comma)
      // Example: "123 abc, Phường An Khê, Quận Thanh Khê, Đà Nẵng" -> "123 abc"
      const streetAddressPart = this.editingAddress.detailAddress
        .split(',')[0]
        .trim();

      // Set basic form values
      this.addressForm.patchValue({
        name: this.editingAddress.name,
        phoneNumber: this.editingAddress.phoneNumber,
        detailAddress: streetAddressPart, // Only street address (before first comma)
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
        this.addressForm.patchValue({
          province: provinceId,
        });

        // Load districts for the province
        this.addressService.getDistricts(parseInt(provinceId)).subscribe({
          next: response => {
            this.districts = response.result || [];

            // Set district value
            this.addressForm.patchValue({
              district: districtId,
            });

            // Load wards for the district
            this.addressService.getWards(parseInt(districtId)).subscribe({
              next: wardsResponse => {
                this.wards = wardsResponse.result || [];

                // Set ward value
                this.addressForm.patchValue({
                  wardId: wardId,
                });

                this.cdr.markForCheck();
              },
              error: error => {},
            });

            this.cdr.markForCheck();
          },
          error: error => {},
        });
      } else if (this.editingAddress.wardId) {
        // Fallback: Use wardId to find province and district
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

                    // Load wards
                    this.addressService
                      .getWards(parseInt(location.districtId))
                      .subscribe({
                        next: wardsResponse => {
                          this.wards = wardsResponse.result || [];
                          this.cdr.markForCheck();
                        },
                        error: error => {},
                      });
                  },
                  error: error => {},
                });
            },
            error: error => {},
          });
      }

      const endTime = performance.now();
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

      // Build full address by combining street address + ward + district + province
      // Example: "54 Bạch Đằng, Phường An Lợi Đông, Quận 2, Hồ Chí Minh"
      const fullAddress = this.buildFullAddress(formValue);

      const addressData: CreateAddressRequest = {
        name: formValue.name,
        phoneNumber: formValue.phoneNumber,
        wardId: formValue.wardId,
        detailAddress: fullAddress, // Gửi địa chỉ đầy đủ (số nhà + phường + quận + tỉnh)
        isDefault: isDefault,
      };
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

    if (!control || !control.touched) {
      return '';
    }

    if (control.hasError('required')) {
      // Tùy chỉnh thông báo cho từng field
      if (fieldName === 'wardId') {
        return 'Vui lòng chọn Phường / Xã';
      }
      if (fieldName === 'name') {
        return 'Tên là bắt buộc';
      }
      if (fieldName === 'phoneNumber') {
        return 'Số điện thoại là bắt buộc';
      }
      if (fieldName === 'detailAddress') {
        return 'Địa chỉ chi tiết là bắt buộc';
      }
      if (fieldName === 'district') {
        return 'Vui lòng chọn Quận / Huyện';
      }
      if (fieldName === 'province') {
        return 'Vui lòng chọn Tỉnh / Thành phố';
      }
      return `${fieldName} là bắt buộc`;
    }

    if (fieldName === 'name' && control.hasError('minlength')) {
      return 'Tên phải có ít nhất 3 ký tự';
    }

    if (fieldName === 'name' && control.hasError('pattern')) {
      return 'Tên không được chứa ký tự số';
    }

    if (fieldName === 'phoneNumber' && control.hasError('pattern')) {
      return 'Số điện thoại phải bắt đầu bằng 02-09 và có 10 chữ số';
    }

    if (fieldName === 'detailAddress' && control.hasError('minlength')) {
      return 'Địa chỉ chi tiết phải có ít nhất 5 ký tự';
    }

    return '';
  }
}
