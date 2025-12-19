import {
  Component,
  ChangeDetectionStrategy,
  signal,
  inject,
  OnInit,
  OnDestroy,
  ChangeDetectorRef,
  AfterViewInit,
  ElementRef,
  Renderer2,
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
import { ProductService } from '../../../../../+client/product/data-access/api/product.service';
import { AuthService } from '../../../../../+client/+auth/data-access/api/auth.service';
import { ProfileService } from '../../../../../+client/profile/data-access/api/profile.service';
import { CartPreviewService } from '../../../../../shared/data-access/service/cart-preview.service';
import {
  Subject,
  takeUntil,
  debounceTime,
  distinctUntilChanged,
  firstValueFrom,
} from 'rxjs';
import { environment } from '../../../../../../environments/environment';
import { FormsModule } from '@angular/forms';
import { NzToolTipModule } from 'ng-zorro-antd/tooltip';
import { HttpClient, HttpContext } from '@angular/common/http';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { ImageCropperComponent, ImageCroppedEvent } from 'ngx-image-cropper';
import { ImageSearchService } from '../../../../../shared/data-access/service/image-search.service';
import { TextSearchService } from '../../../../../shared/data-access/service/text-search.service';
import { CategoryStateService } from '../../../../../shared/data-access/service/category-state.service';
import { SpinnerService } from '../../../../../shared/data-access/service/spinner.service';
import { REQUIRE_AUTH } from '../../../../../shared/utils/interceptor/interceptors';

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
    NzDropDownModule,
  ],
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeaderComponent implements OnInit, AfterViewInit, OnDestroy {
  // add AfterViewInit to lifecycle signature
  readonly HeaderMenuEnum = HeaderMenuEnum;
  // Map header menu to parent category ids (adjust ids if needed)
  readonly fashionParentIds: Record<string, string> = {
    [HeaderMenuEnum.FASHION_MAN]: '915',
    [HeaderMenuEnum.FASHION_WOMAN]: '931',
  };
  private router = inject(Router);
  private authService = inject(AuthService);
  private profileService = inject(ProfileService);
  private cartPreviewService = inject(CartPreviewService);
  private cdr = inject(ChangeDetectorRef);
  private destroy$ = new Subject<void>();
  private elementRef = inject(ElementRef<HTMLElement>);
  private renderer = inject(Renderer2);
  private lastLoadedUserId: string | null = null;
  private http = inject(HttpClient);
  private imageSearchService = inject(ImageSearchService);
  private textSearchService = inject(TextSearchService);
  private categoryStateService = inject(CategoryStateService);
  private spinnerService = inject(SpinnerService);
  private categoryService = inject(CategoryService);
  private productService = inject(ProductService);

  cartCount = this.cartPreviewService.cartCount;
  drawerVisible = signal(false);
  activeMenu = signal(HeaderMenuEnum.HOME);
  currentUser = signal<any>(null);
  isLoggedIn = signal(false);
  searchQuery = signal<string>('');
  imageSearchModalVisible = signal(false);

  // Mobile search state (controls showing expanded search input on small screens)
  mobileSearchActive = signal(false);
  avatarSize = signal<number>(32);

  imageChangedEvent: any = null;
  croppedImage: any = null;
  showCropper: boolean = false;

  // Categories for header mega menu
  categories = signal<Category[]>([]);
  filteredParents = signal<Category[]>([]);

  // Return the parent category associated with a header menu (if loaded)
  getParentForMenu(menu: HeaderMenuEnum): Category | undefined {
    const id = this.fashionParentIds[menu];
    if (!id) return undefined;
    return this.filteredParents().find(p => p.id === id);
  }

  // Safe getter for children
  getChildren(cat?: Category): Category[] {
    return cat?.children || [];
  }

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

  ngAfterViewInit(): void {
    // Set initial header height CSS variable for layout padding (measure after initial paint)
    setTimeout(() => this.setHeaderHeightVar(), 0);

    // Recalculate on window resize to handle responsive header height changes
    window.addEventListener('resize', this.onWindowResize);
    // Setup avatar size responsive listener
    if (typeof window !== 'undefined') {
      this.updateAvatarSize();
      window.addEventListener('resize', this.updateAvatarSize);
    }
  }

  loadCategories(): void {
    // Load categories directly from API (no local mock) and build filtered parents
    const processAll = (allRaw: any, sourceLabel = 'api') => {
      const all = this.normalizeCategories(allRaw);
      this.categories.set(all);
      this.setFilteredParents(all);
      this.cdr.markForCheck();
      console.log(
        `header: loaded filteredParents (${sourceLabel}):`,
        this.filteredParents()
      );
    };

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
        },
        error: () => {},
      });
  }

  // Normalize various API/mock response shapes into Category[]
  private normalizeCategories(payload: any): Category[] {
    if (!payload) return [];

    // If payload is already an array of categories
    if (Array.isArray(payload)) return payload as Category[];

    // If payload contains .result which is an array
    if (Array.isArray(payload.result)) return payload.result as Category[];

    // If payload contains content (common paged responses)
    if (payload.result && Array.isArray(payload.result.content))
      return payload.result.content as Category[];

    // If payload is a single category object (the API might return one node)
    if (payload.id && payload.name) return [payload as Category];

    // If payload contains data array
    if (Array.isArray(payload.data)) return payload.data as Category[];

    // Nothing matched — return empty
    return [];
  }

  private setFilteredParents(all: Category[]) {
    // Use the configured fashionParentIds to determine which parents to show
    const desiredIds = Object.values(this.fashionParentIds);
    const parents: Category[] = desiredIds
      .map(id => this.categoryService.findCategoryById(all, id))
      .filter((c): c is Category => !!c);

    // If API already returned the parent nodes directly (e.g. payload includes id 915 and 931 as top-level items)
    // categoryService.findCategoryById will already return them. If not found, filteredParents will be empty.
    // If the returned parents don't include children, fetch children individually
    const parentsWithChildrenPromises = parents.map(parent => {
      if (!parent.children || parent.children.length === 0) {
        return this.categoryService
          .getCategoryChildren(parent.id)
          .pipe(takeUntil(this.destroy$));
        return firstValueFrom(
          this.categoryService
            .getCategoryChildren(parent.id)
            .pipe(takeUntil(this.destroy$))
        )
          .then((res: any) => {
            const normalizedChildren = this.normalizeCategories(res);
            parent.children = normalizedChildren || [];
            return parent;
          })
          .catch(_ => parent);
      }
      return Promise.resolve(parent);
    });

    Promise.all(parentsWithChildrenPromises).then(parentsPopulated => {
      this.filteredParents.set(parentsPopulated as Category[]);
      this.cdr.markForCheck();
      console.log(
        'header: filteredParents populated from API:',
        this.filteredParents()
      );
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
    window.removeEventListener('resize', this.onWindowResize);
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', this.updateAvatarSize);
    }
  }

  private updateAvatarSize = (): void => {
    try {
      // mobile breakpoint <768px uses 20, otherwise 32
      const width = typeof window !== 'undefined' ? window.innerWidth : 1024;
      const newSize = width < 768 ? 20 : 32;
      if (this.avatarSize() !== newSize) {
        this.avatarSize.set(newSize);
        this.cdr.markForCheck();
      }
    } catch (e) {
      // ignore errors on server
    }
  };

  private onWindowResize = () => {
    this.setHeaderHeightVar();
  };

  private setHeaderHeightVar(): void {
    try {
      const el = this.elementRef?.nativeElement as HTMLElement | undefined;
      if (!el) return;
      // Compute the full header height (includes top banner + nav)
      const height = el.getBoundingClientRect().height;
      // Set CSS variable on root for layout to use as padding-top
      document.documentElement.style.setProperty(
        '--app-header-height',
        `${Math.ceil(height)}px`
      );
    } catch (e) {
      // swallow errors
    }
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

    const categoryId = category?.id;
    if (!categoryId) return;

    // Clear any previous search state first
    this.imageSearchService.clearImageSearchResults();
    this.textSearchService.clearTextSearchResults();
    this.categoryStateService.clearCategoryState();

    // Fetch products for the category and save them to CategoryStateService
    this.productService.getProductsByCategory(categoryId, 0, 30).subscribe({
      next: response => {
        const products = response?.result?.content || [];
        const total = response?.result?.totalElements || products.length;

        this.categoryStateService.saveCategoryState({
          selectedCategoryId: categoryId,
          currentPage: 1,
          minPrice: 0,
          maxPrice: 0,
          selectedBrandId: null,
          preloadedProducts: products,
          totalElements: total,
          pageSize: 30,
        });

        this.router.navigate(['/category'], { queryParams: { categoryId } });
      },
      error: () => {
        // Save a minimal state so category page can still load and fallback to API
        this.categoryStateService.saveCategoryState({
          selectedCategoryId: categoryId,
          currentPage: 1,
          minPrice: 0,
          maxPrice: 0,
          selectedBrandId: null,
        });
        this.router.navigate(['/category'], { queryParams: { categoryId } });
      },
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

    // Clear previous search state and category state
    this.imageSearchService.clearImageSearchResults();
    this.categoryStateService.clearCategoryState();

    // Show spinner
    this.spinnerService.show();

    // Call API to get text search results using GET with search param
    const params = new URLSearchParams();
    params.append('search', query.trim());
    params.append('page', '0');
    params.append('size', '10000'); // Get all results for pagination

    this.http.get(`/spu?${params.toString()}`).subscribe({
      next: (res: any) => {
        this.spinnerService.hide();
        if (res.code === 1000 && res.result) {
          // Store search results in service
          const products = res.result.content || res.result;
          this.textSearchService.setTextSearchResults({
            products: Array.isArray(products) ? products : [],
            totalElements: res.result.totalElements || products.length || 0,
            currentPage: 1,
            query: query.trim(),
          });

          // Navigate to category
          this.router.navigate(['/category']);
        } else {
          alert('Không tìm thấy sản phẩm');
        }
      },
      error: error => {
        this.spinnerService.hide();
        alert('Tìm kiếm thất bại!');
      },
      complete: () => {
        // Close modal after search completes
        this.cdr.markForCheck();
      },
    });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;

    this.imageChangedEvent = event;
    this.imageSearchModalVisible.set(true);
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

    // Clear previous search state and category state
    this.textSearchService.clearTextSearchResults();
    this.categoryStateService.clearCategoryState();

    // Show spinner
    this.spinnerService.show();

    // Create blob URL for the cropped image (for display in results)
    const searchImageUrl = URL.createObjectURL(this.croppedImage);

    const formData = new FormData();
    formData.append('file', this.croppedImage, 'crop.jpg'); // Changed from 'image' to 'file'
    formData.append('page', '0'); // Start from page 0
    formData.append('size', '10000'); // Get all results

    this.http
      .post('/spu/image-search', formData, {
        context: new HttpContext().set(REQUIRE_AUTH, false),
      })
      .subscribe({
        next: (res: any) => {
          this.spinnerService.hide();
          if (res.code === 1000 && res.result) {
            // Store search results in service
            const products = res.result.content || res.result;
            this.imageSearchService.setImageSearchResults({
              products: Array.isArray(products) ? products : [],
              totalElements: res.result.totalElements || products.length || 0,
              currentPage: 1,
              searchImageUrl: searchImageUrl, // Store original search image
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
          this.spinnerService.hide();
          alert('Tìm kiếm thất bại!');
          this.closeImageSearchModal();
        },
      });
  }

  closeImageSearchModal(): void {
    this.imageSearchModalVisible.set(false);
    this.showCropper = false;
    this.imageChangedEvent = null;
    this.croppedImage = null;
    this.cdr.markForCheck(); // Force Angular to update the view
  }

  toggleMobileSearch(show?: boolean): void {
    const next = typeof show === 'boolean' ? show : !this.mobileSearchActive();
    this.mobileSearchActive.set(next);
    this.cdr.markForCheck();

    if (next) {
      // focus the input after it becomes visible
      setTimeout(() => {
        const el = document.getElementById(
          'mobileSearchInput'
        ) as HTMLInputElement | null;
        el?.focus();
      }, 50);
    }
    // Recalculate header height in case the header expands or collapses when mobile search toggles
    setTimeout(() => this.setHeaderHeightVar(), 60);
  }
}
