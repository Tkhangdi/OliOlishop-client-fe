import {
  Component,
  OnInit,
  inject,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzEmptyModule } from 'ng-zorro-antd/empty';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzPopconfirmModule } from 'ng-zorro-antd/popconfirm';

import {
  AddressService,
  Address,
  CreateAddressRequest,
} from '../../../../shared/data-access/api/address.service';
import { NotificationService } from '../../../../shared/data-access/service/notification.service';
import { CreateAddressComponent } from './create-address/create-address.component';

@Component({
  selector: 'app-address',
  standalone: true,
  imports: [
    CommonModule,
    NzButtonModule,
    NzSpinModule,
    NzEmptyModule,
    NzIconModule,
    NzPopconfirmModule,
    CreateAddressComponent,
  ],
  templateUrl: './address.component.html',
  styleUrl: './address.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddressComponent implements OnInit {
  private addressService = inject(AddressService);
  private notificationService = inject(NotificationService);
  private cdr = inject(ChangeDetectorRef);

  // State management
  addresses: Address[] = [];
  loading = false;
  isModalVisible = false;
  editingAddress: Address | null = null;
  submitting = false; // Loading state for submit

  ngOnInit(): void {
    const initStart = performance.now();
    console.log(
      '[AddressComponent] ⏱️ ngOnInit START at:',
      new Date().toLocaleTimeString()
    );
    this.loadAddresses();
    const initEnd = performance.now();
    console.log(
      '[AddressComponent] ⏱️ ngOnInit END at:',
      new Date().toLocaleTimeString(),
      '- took',
      (initEnd - initStart).toFixed(2),
      'ms'
    );
  }

  /**
   * Load all addresses
   */
  private loadAddresses(): void {
    const loadStart = performance.now();
    console.log(
      '[AddressComponent] ⏱️ loadAddresses START at:',
      new Date().toLocaleTimeString()
    );
    this.loading = true;
    this.cdr.markForCheck();
    this.addressService.getAddresses().subscribe({
      next: response => {
        const loadEnd = performance.now();
        console.log(
          '[AddressComponent] ⏱️ API response received - took',
          (loadEnd - loadStart).toFixed(2),
          'ms'
        );
        console.log(
          '[AddressComponent] ⏱️ Addresses count:',
          response.result?.length || 0
        );
        this.addresses = response.result || [];
        this.loading = false;
        this.cdr.markForCheck();
        console.log('[AddressComponent] ⏱️ UI updated - loading=false');
      },
      error: error => {
        const loadEnd = performance.now();
        console.error(
          '[AddressComponent] ⏱️ API error - took',
          (loadEnd - loadStart).toFixed(2),
          'ms',
          error
        );
        this.notificationService.error('Lỗi khi tải danh sách địa chỉ');
        this.loading = false;
        this.cdr.markForCheck();
      },
    });
  }

  /**
   * Show form modal
   */
  showModal(address?: Address): void {
    const showStart = performance.now();
    console.log(
      '[AddressComponent] ⏱️ showModal called at:',
      new Date().toLocaleTimeString()
    );
    this.editingAddress = address || null;
    console.log(
      '[AddressComponent] editingAddress set to:',
      address ? address.id : 'null (new)'
    );
    this.isModalVisible = true;
    this.submitting = false;
    console.log(
      '[AddressComponent] ⏱️ isModalVisible set to true, submitting=false'
    );
    const showEnd = performance.now();
    console.log(
      '[AddressComponent] ⏱️ showModal complete - took',
      (showEnd - showStart).toFixed(2),
      'ms'
    );
  }

  /**
   * Handle modal close
   */
  closeModal(): void {
    this.isModalVisible = false;
    this.editingAddress = null;
  }

  /**
   * Handle form submitted
   */
  onFormSubmitted(addressData: CreateAddressRequest): void {
    console.log('[AddressComponent] Form submitted', {
      editing: !!this.editingAddress,
      data: addressData,
    });
    this.submitting = true;

    // Logic for isDefault:
    // - Tạo mới + chưa có địa chỉ nào: force isDefault = true
    // - Cập nhật + danh sách chỉ có 1 địa chỉ (cái đang cập nhật): force isDefault = true
    // - Cập nhật + danh sách có >1 địa chỉ: lấy từ form
    if (this.addresses.length === 0) {
      // No addresses at all: creating first address
      addressData.isDefault = true;
    } else if (this.editingAddress && this.addresses.length === 1) {
      // Updating the only address in the list
      addressData.isDefault = true;
    }
    // Otherwise: keep the value from form (user's choice)

    if (this.editingAddress) {
      // Update existing address
      console.log(
        '[AddressComponent] Calling updateAddress for:',
        this.editingAddress.id
      );
      this.addressService
        .updateAddress(this.editingAddress.id, addressData)
        .subscribe({
          next: response => {
            console.log('[AddressComponent] updateAddress success');
            this.notificationService.success('Cập nhật địa chỉ thành công');
            this.submitting = false;
            this.closeModal();
            this.loadAddresses();
          },
          error: error => {
            console.error('[AddressComponent] updateAddress error:', error);
            this.notificationService.error('Lỗi khi cập nhật địa chỉ');
            this.submitting = false;
          },
        });
    } else {
      // Create new address
      console.log('[AddressComponent] Calling createAddress');
      this.addressService.createAddress(addressData).subscribe({
        next: response => {
          console.log('[AddressComponent] createAddress success');
          this.notificationService.success('Thêm địa chỉ thành công');
          this.submitting = false;
          this.closeModal();
          this.loadAddresses();
        },
        error: error => {
          console.error('[AddressComponent] createAddress error:', error);
          this.notificationService.error('Lỗi khi thêm địa chỉ');
          this.submitting = false;
        },
      });
    }
  }

  /**
   * Delete address
   */
  deleteAddress(id: string): void {
    this.addressService.deleteAddress(id).subscribe({
      next: response => {
        this.notificationService.success('Xóa địa chỉ thành công');
        this.loadAddresses();
      },
      error: error => {
        console.error('Delete address error:', error);
        this.notificationService.error('Lỗi khi xóa địa chỉ');
      },
    });
  }

  /**
   * Set default address
   */
  setDefaultAddress(id: string): void {
    const address = this.addresses.find(a => a.id === id);
    if (address) {
      const request = {
        name: address.name,
        phoneNumber: address.phoneNumber,
        wardId: address.ward?.id || address.wardId || '',
        detailAddress: address.detailAddress,
        isDefault: true,
      };

      this.addressService.updateAddress(id, request).subscribe({
        next: response => {
          this.notificationService.success(
            'Đặt làm địa chỉ mặc định thành công'
          );
          this.loadAddresses();
        },
        error: error => {
          console.error('Set default address error:', error);
          this.notificationService.error('Lỗi khi đặt địa chỉ mặc định');
        },
      });
    }
  }
}
