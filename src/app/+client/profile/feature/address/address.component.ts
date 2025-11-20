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

import { AddressService } from '../../data-access/api/address.service';
import {
  Address,
  CreateAddressRequest,
} from '../../data-access/model/address.model';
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
    this.loadAddresses();
  }

  /**
   * Load all addresses
   */
  private loadAddresses(): void {
    this.loading = true;
    this.cdr.markForCheck();
    this.addressService.getAddresses().subscribe({
      next: response => {
        this.addresses = response.result || [];
        this.loading = false;
        this.cdr.markForCheck();
      },
      error: error => {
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
    this.editingAddress = address || null;
    this.isModalVisible = true;
    this.submitting = false;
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
      this.addressService
        .updateAddress(this.editingAddress.id, addressData)
        .subscribe({
          next: response => {
            this.notificationService.success('Cập nhật địa chỉ thành công');
            this.submitting = false;
            this.closeModal();
            this.loadAddresses();
          },
          error: error => {
            this.notificationService.error('Lỗi khi cập nhật địa chỉ');
            this.submitting = false;
          },
        });
    } else {
      // Create new address
      this.addressService.createAddress(addressData).subscribe({
        next: response => {
          this.notificationService.success('Thêm địa chỉ thành công');
          this.submitting = false;
          this.closeModal();
          this.loadAddresses();
        },
        error: error => {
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
    this.loading = true;
    this.cdr.markForCheck();
    this.addressService.deleteAddress(id).subscribe({
      next: response => {
        this.notificationService.success('Xóa địa chỉ thành công');
        this.loadAddresses();
      },
      error: error => {
        this.notificationService.error('Lỗi khi xóa địa chỉ');
        this.loading = false;
        this.cdr.markForCheck();
      },
    });
  }

  /**
   * Set default address
   */
  setDefaultAddress(id: string): void {
    const address = this.addresses.find(a => a.id === id);
    if (address) {
      this.loading = true;
      this.cdr.markForCheck();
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
          this.notificationService.error('Lỗi khi đặt địa chỉ mặc định');
          this.loading = false;
          this.cdr.markForCheck();
        },
      });
    }
  }
}
