import { Component, OnInit, inject } from '@angular/core';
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
})
export class AddressComponent implements OnInit {
  private addressService = inject(AddressService);
  private notificationService = inject(NotificationService);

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
    this.addressService.getAddresses().subscribe({
      next: response => {
        this.addresses = response.result || [];
        this.loading = false;
      },
      error: error => {
        console.error('Load addresses error:', error);
        this.notificationService.error('Lỗi khi tải danh sách địa chỉ');
        this.loading = false;
      },
    });
  }

  /**
   * Show add/edit modal
   */
  showModal(address?: Address): void {
    console.log('[AddressComponent] showModal called', address?.id);
    this.submitting = false; // Reset submitting state khi mở form
    this.editingAddress = address || null;
    this.isModalVisible = true;
    console.log('[AddressComponent] isModalVisible=true, submitting=false');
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
        wardId: address.id,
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
