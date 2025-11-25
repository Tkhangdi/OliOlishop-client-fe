import {
  Component,
  ChangeDetectionStrategy,
  signal,
  inject,
  OnInit,
  OnDestroy,
  ChangeDetectorRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzHeaderComponent } from 'ng-zorro-antd/layout';
import { NzDropDownModule } from 'ng-zorro-antd/dropdown';
import { NzAvatarModule } from 'ng-zorro-antd/avatar';
import { HeaderMenuEnum } from '../data-access/enum/header.enum';
import { Router } from '@angular/router';
import { Category } from '../../../../../+client/category/data-access/model/category.model';
import { CategoryService } from '../../../../../+client/category/data-access/api/category.service';
import { AuthService } from '../../../../../+client/+auth/data-access/api/auth.service';
import { ProfileService } from '../../../../../+client/profile/data-access/api/profile.service';
import { CartPreviewService } from '../../../../../shared/data-access/service/cart-preview.service';
import { Subject, takeUntil, debounceTime, distinctUntilChanged } from 'rxjs';
import { environment } from '../../../../../../environments/environment';
import { FormsModule } from '@angular/forms';
import { NzToolTipModule } from 'ng-zorro-antd/tooltip';
import { HttpClient } from '@angular/common/http';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { ImageCropperComponent, ImageCroppedEvent } from 'ngx-image-cropper';
import { ImageSearchService } from '../../../../../shared/data-access/service/image-search.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [
    CommonModule,
    NzDrawerModule,
    NzIconModule,
    NzHeaderComponent,
    NzDropDownModule,
    NzAvatarModule,
    FormsModule,
    NzToolTipModule,
    NzModalModule,
    ImageCropperComponent,
  ],
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeaderComponent implements OnInit, OnDestroy {
  readonly HeaderMenuEnum = HeaderMenuEnum;
  private router = inject(Router);
  private authService = inject(AuthService);
  private profileService = inject(ProfileService);
  private cartPreviewService = inject(CartPreviewService);
  private cdr = inject(ChangeDetectorRef);
  private destroy$ = new Subject<void>();
  private profileLoadSubject$ = new Subject<any>();
  private lastLoadedUserId: string | null = null;
  private http = inject(HttpClient);
  private imageSearchService = inject(ImageSearchService);
  private categoryService = inject(CategoryService);

  cartCount = this.cartPreviewService.cartCount;
  drawerVisible = signal(false);
  activeMenu = signal(HeaderMenuEnum.HOME);
  currentUser = signal<any>(null);
  isLoggedIn = signal(false);
  searchQuery = signal<string>('');
  imageSearchModalVisible = false;

  imageChangedEvent: any = null;
  croppedImage: any = null;
  showCropper: boolean = false;

  // Categories for header mega menu
  categories = signal<Category[]>([]);
  filteredParents = signal<Category[]>([]);

  ngOnInit(): void {
    this.authService.currentUser$
      .pipe(
        distinctUntilChanged((prev, curr) => {
          return prev?.id === curr?.id;
        }),
        debounceTime(300),
        takeUntil(this.destroy$)
      )
      .subscribe(user => {
        this.currentUser.set(user);
        this.isLoggedIn.set(!!user);

        // Reset lastLoadedUserId when user logs out (null)
        if (!user) {
          this.lastLoadedUserId = null;
        }

        // Load user profile only if user is logged in and is different from last loaded
        if (user && user.id !== this.lastLoadedUserId) {
          this.lastLoadedUserId = user.id;
          this.loadUserProfile();
        }
      });

    // Load categories for header menu
    this.loadCategories();
  }

  loadCategories(): void {
    this.categoryService
      .getCategories()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res: any) => {
          const all: Category[] = res?.result || [];
          this.categories.set(all);

          // We only want parents with ids 915 (nam) and 931 (nữ)
          const desiredIds = ['915', '931'];
          const parents: Category[] = desiredIds
            .map(id => this.categoryService.findCategoryById(all, id))
            .filter((c): c is Category => !!c);

          this.filteredParents.set(parents);
          this.cdr.markForCheck();
          console.log(this.filteredParents());
        },
        error: () => {},
      });
  }

  loadUserProfile(): void {
    this.profileService.getProfile().subscribe({
      next: (response: any) => {
        if (response.code === 1000) {
          // Try customerResponse.image (profile structure)
          let imageUrl = response.result?.customerResponse?.image;

          // Fallback to direct image field
          if (!imageUrl) {
            imageUrl = response.result?.image;
          }

          if (imageUrl) {
            // Update currentUser with image
            this.currentUser.set({
              ...this.currentUser(),
              image: imageUrl,
            });
            // Update authService
            this.authService.updateCurrentUser({
              image: imageUrl,
            });
            // Trigger change detection
            this.cdr.markForCheck();
          }
        }
      },
      error: (error: any) => {},
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  getUserAvatar(): string {
    if (this.currentUser()?.image) {
      return `${environment.API_DOMAIN}/image/${this.currentUser().image}`;
    }
    const username = this.currentUser()?.username || 'User';
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(username)}&background=7e22ce&color=fff`;
  }

  getUserDisplayName(): string {
    return this.currentUser()?.username || 'User';
  }

  openDrawer(): void {
    this.drawerVisible.set(true);
  }

  closeDrawer(): void {
    this.drawerVisible.set(false);
  }

  setActiveMenu(menuItem: HeaderMenuEnum): void {
    this.activeMenu.set(menuItem);
    switch (menuItem) {
      case HeaderMenuEnum.HOME:
        this.router.navigate(['/home']);
        break;
      case HeaderMenuEnum.SHOP:
        this.router.navigate(['/category']);
        break;
      case HeaderMenuEnum.CONTACT:
        this.router.navigate(['/contact']);
        break;
      default:
        break;
    }
  }

  navigateToLogin(): void {
    this.router.navigate(['/auth/login']);
  }

  navigateToProfile(): void {
    this.router.navigate(['/profile']);
  }

  navigateToOrders(): void {
    this.router.navigate(['/profile/orders']);
  }

  navigateTo(route: string): void {
    this.router.navigate([route]);
  }

  navigateToCategory(category: Category): void {
    if (!category) return;
    // Navigate to category page, passing category id as query param
    this.router.navigate(['/category'], {
      queryParams: { category: category.id },
    });
    this.cdr.markForCheck();
  }

  onLogout(): void {
    this.authService.logout().subscribe({
      next: () => {},
      error: () => {},
    });
  }

  toggleCartPreview(): void {
    if (!this.router.url.includes('/cart')) {
      this.cartPreviewService.togglePreview();
    }
  }

  onTextSearch(query: string): void {
    if (!query.trim()) return;
    this.searchQuery.set('');
    this.router.navigate(['/category'], { queryParams: { q: query.trim() } });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;

    this.imageChangedEvent = event;
    this.imageSearchModalVisible = true;
    this.showCropper = true;
    this.croppedImage = null;
  }

  imageCropped(event: ImageCroppedEvent) {
    this.croppedImage = event.blob;
  }

  searchWithCroppedImage(): void {
    if (!this.croppedImage) {
      alert('Vui lòng khoanh vùng ảnh trước!');
      return;
    }

    const formData = new FormData();
    formData.append('file', this.croppedImage, 'crop.jpg'); // Changed from 'image' to 'file'
    formData.append('page', '0'); // Start from page 0
    formData.append('size', '10000'); // Get all results

    this.http.post('/spu/image-search', formData).subscribe({
      next: (res: any) => {
        if (res.code === 1000 && res.result) {
          // Store search results in service
          const products = res.result.content || res.result;
          this.imageSearchService.setImageSearchResults({
            products: Array.isArray(products) ? products : [],
            totalElements: res.result.totalElements || products.length || 0,
            currentPage: 1,
          });

          // Close modal FIRST
          this.closeImageSearchModal();

          // Navigate to category
          this.router.navigate(['/category']);
        } else {
          alert('Không tìm thấy sản phẩm tương tự');
          this.closeImageSearchModal();
        }
      },
      error: error => {
        alert('Tìm kiếm thất bại!');
        this.closeImageSearchModal();
      },
    });
  }

  closeImageSearchModal(): void {
    this.imageSearchModalVisible = false;
    this.showCropper = false;
    this.imageChangedEvent = null;
    this.croppedImage = null;
    this.cdr.markForCheck(); // Force Angular to update the view
  }
}
