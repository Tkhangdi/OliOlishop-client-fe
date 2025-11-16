import {
  Component,
  ChangeDetectionStrategy,
  signal,
  inject,
  OnInit,
  OnDestroy,
  ChangeDetectorRef,
  ElementRef,
  ViewChild,
  HostListener,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzHeaderComponent } from 'ng-zorro-antd/layout';
import { NzDropDownModule } from 'ng-zorro-antd/dropdown';
import { NzAvatarModule } from 'ng-zorro-antd/avatar';
import { HeaderMenuEnum } from '../data-access/enum/header.enum';
import { Router } from '@angular/router';
import { AuthService } from '../../../../../+client/+auth/data-access/api/auth.service';
import { ProfileService } from '../../../../../+client/profile/data-access/api/profile.service';
import { CartPreviewService } from '../../../../../shared/data-access/service/cart-preview.service';
import { Subject, takeUntil, debounceTime, distinctUntilChanged } from 'rxjs';
import { environment } from '../../../../../../environments/environment';
import { FormsModule } from '@angular/forms';
import { NzToolTipModule } from 'ng-zorro-antd/tooltip';
import { HttpClient } from '@angular/common/http';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzPaginationModule } from 'ng-zorro-antd/pagination';
import { Console } from 'node:console';
import { ImageSearchService } from '../../../../../shared/data-access/service/image-search.service';

enum SelectionMode {
  NONE,
  DRAWING,
  MOVING,
  RESIZING_NW,
  RESIZING_NE,
  RESIZING_SW,
  RESIZING_SE,
  RESIZING_N,
  RESIZING_S,
  RESIZING_W,
  RESIZING_E,
}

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

  cartCount = this.cartPreviewService.cartCount;
  drawerVisible = signal(false);
  activeMenu = signal(HeaderMenuEnum.HOME);
  currentUser = signal<any>(null);
  isLoggedIn = signal(false);
  searchQuery = signal<string>('');
  imageSearchModalVisible = false;
  selectedImage: string | null = null;
  selection = { x: 0, y: 0, width: 0, height: 0 };
  isCanvasReady = signal(false);
  startX = 0;
  startY = 0;

  @ViewChild('cropCanvas') cropCanvas!: ElementRef<HTMLCanvasElement>;
  private ctx!: CanvasRenderingContext2D;
  private imageObj = new Image();

  private displayedImageWidth: number = 0;
  private displayedImageHeight: number = 0;
  private displayedImageOffsetX: number = 0;
  private displayedImageOffsetY: number = 0;

  selectionMode: SelectionMode = SelectionMode.NONE;
  readonly SelectionMode = SelectionMode;
  public resizeHandleSize = 20;
  private initialSelection = { x: 0, y: 0, width: 0, height: 0 };
  private mouseOffsetX = 0;
  private mouseOffsetY = 0;

  @HostListener('document:mouseup', ['$event'])
  onDocumentMouseUp(e: MouseEvent) {
    if (this.selectionMode !== SelectionMode.NONE) {
      this.onMouseUp();
    }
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

    const file = input.files[0];
    const reader = new FileReader();
    reader.onload = e => {
      this.selectedImage = e.target?.result as string;
      this.imageSearchModalVisible = true;

      this.isCanvasReady.set(false);
      this.selection = { x: 0, y: 0, width: 0, height: 0 };
      this.cdr.detectChanges();

      Promise.resolve().then(() => this.loadImageToCanvas());
    };
    reader.readAsDataURL(file);
  }

  loadImageToCanvas(): void {
    if (!this.cropCanvas?.nativeElement || !this.selectedImage) {
      return;
    }

    const canvas = this.cropCanvas.nativeElement;
    this.ctx = canvas.getContext('2d')!;

    this.ctx.clearRect(0, 0, canvas.width, canvas.height);
    this.isCanvasReady.set(false);

    this.imageObj.src = this.selectedImage;

    if (this.imageObj.complete && this.imageObj.naturalHeight !== 0) {
      this.drawImageAndReady();
    } else {
      this.imageObj.onload = () => {
        this.drawImageAndReady();
      };
      this.imageObj.onerror = err => {
        this.isCanvasReady.set(true);
        this.cdr.detectChanges();
        alert('Không thể tải ảnh. Vui lòng thử lại.');
      };
    }
  }

  private drawImageAndReady(): void {
    if (!this.cropCanvas?.nativeElement || !this.ctx) {
      return;
    }

    const canvas = this.cropCanvas.nativeElement;
    const imgWidth = this.imageObj.naturalWidth;
    const imgHeight = this.imageObj.naturalHeight;

    const modalContentElement = canvas.closest('.ant-modal-content');
    const maxWidth = modalContentElement
      ? modalContentElement.clientWidth - 80
      : 700;
    const maxHeight = 700;

    let targetWidth = imgWidth;
    let targetHeight = imgHeight;

    if (imgWidth > maxWidth || imgHeight > maxHeight) {
      const ratio = Math.min(maxWidth / imgWidth, maxHeight / imgHeight);
      targetWidth = imgWidth * ratio;
      targetHeight = imgHeight * ratio;
    }

    canvas.width = targetWidth;
    canvas.height = targetHeight;

    this.ctx.clearRect(0, 0, canvas.width, canvas.height);
    this.ctx.drawImage(this.imageObj, 0, 0, targetWidth, targetHeight);

    this.displayedImageWidth = targetWidth;
    this.displayedImageHeight = targetHeight;
    this.displayedImageOffsetX = 0;
    this.displayedImageOffsetY = 0;

    this.isCanvasReady.set(true);
    this.cdr.detectChanges();
  }

  private getMousePos(event: MouseEvent): { x: number; y: number } {
    const rect = this.cropCanvas.nativeElement.getBoundingClientRect();
    const scaleX = this.cropCanvas.nativeElement.width / rect.width;
    const scaleY = this.cropCanvas.nativeElement.height / rect.height;

    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  // ==== Thay đổi logic xử lý chuột ====
  onMouseDown(e: MouseEvent): void {
    if (!this.isCanvasReady()) return;
    const mousePos = this.getMousePos(e);
    this.startX = mousePos.x;
    this.startY = mousePos.y;

    if (this.selection.width > 0) {
      const handle = this.getHandleAtPoint(mousePos.x, mousePos.y);
      if (handle !== SelectionMode.NONE) {
        this.selectionMode = handle;
      } else if (this.isPointInsideSelection(mousePos.x, mousePos.y)) {
        this.selectionMode = SelectionMode.MOVING;
        this.mouseOffsetX = mousePos.x - this.selection.x;
        this.mouseOffsetY = mousePos.y - this.selection.y;
      } else {
        this.selectionMode = SelectionMode.DRAWING;
        this.selection = {
          x: this.startX,
          y: this.startY,
          width: 0,
          height: 0,
        };
      }
    } else {
      this.selectionMode = SelectionMode.DRAWING;
      this.selection = { x: this.startX, y: this.startY, width: 0, height: 0 };
    }

    if (
      this.selectionMode === SelectionMode.MOVING ||
      this.selectionMode >= SelectionMode.RESIZING_NW
    ) {
      this.initialSelection = { ...this.selection };
    }

    this.cdr.detectChanges();
  }

  onMouseMove(e: MouseEvent): void {
    if (this.selectionMode === SelectionMode.NONE || !this.isCanvasReady())
      return;

    const mousePos = this.getMousePos(e);
    let currentX = mousePos.x;
    let currentY = mousePos.y;

    const canvasWidth = this.cropCanvas.nativeElement.width;
    const canvasHeight = this.cropCanvas.nativeElement.height;

    let newX = this.selection.x;
    let newY = this.selection.y;
    let newWidth = this.selection.width;
    let newHeight = this.selection.height;
    switch (this.selectionMode) {
      case SelectionMode.DRAWING:
        newX = Math.min(this.startX, currentX);
        newY = Math.min(this.startY, currentY);
        newWidth = Math.abs(currentX - this.startX);
        newHeight = Math.abs(currentY - this.startY);
        break;

      case SelectionMode.MOVING:
        newX = currentX - this.mouseOffsetX;
        newY = currentY - this.mouseOffsetY;
        break;

      case SelectionMode.RESIZING_NW:
        newWidth =
          this.initialSelection.x + this.initialSelection.width - currentX;
        newHeight =
          this.initialSelection.y + this.initialSelection.height - currentY;
        newX = currentX;
        newY = currentY;
        break;
      case SelectionMode.RESIZING_NE:
        newWidth = currentX - this.initialSelection.x;
        newHeight =
          this.initialSelection.y + this.initialSelection.height - currentY;
        newX = this.initialSelection.x;
        newY = currentY;
        break;
      case SelectionMode.RESIZING_SW:
        newWidth =
          this.initialSelection.x + this.initialSelection.width - currentX;
        newHeight = currentY - this.initialSelection.y;
        newX = currentX;
        newY = this.initialSelection.y;
        break;
      case SelectionMode.RESIZING_SE:
        newWidth = currentX - this.initialSelection.x;
        newHeight = currentY - this.initialSelection.y;
        newX = this.initialSelection.x;
        newY = this.initialSelection.y;
        break;
      case SelectionMode.RESIZING_N:
        newHeight =
          this.initialSelection.y + this.initialSelection.height - currentY;
        newY = currentY;
        newX = this.initialSelection.x;
        newWidth = this.initialSelection.width;
        break;
      case SelectionMode.RESIZING_S:
        newHeight = currentY - this.initialSelection.y;
        newY = this.initialSelection.y;
        newX = this.initialSelection.x;
        newWidth = this.initialSelection.width;
        break;
      case SelectionMode.RESIZING_W:
        newWidth =
          this.initialSelection.x + this.initialSelection.width - currentX;
        newX = currentX;
        newY = this.initialSelection.y;
        newHeight = this.initialSelection.height;
        break;
      case SelectionMode.RESIZING_E:
        newWidth = currentX - this.initialSelection.x;
        newX = this.initialSelection.x;
        newY = this.initialSelection.y;
        newHeight = this.initialSelection.height;
        break;
    }

    if (newWidth < 0) {
      newX += newWidth;
      newWidth = Math.abs(newWidth);
    }
    if (newHeight < 0) {
      newY += newHeight;
      newHeight = Math.abs(newHeight);
    }

    newX = Math.max(0, newX);
    newY = Math.max(0, newY);

    if (newX + newWidth > canvasWidth) {
      newWidth = canvasWidth - newX;
    }
    newWidth = Math.max(0, newWidth);

    if (newY + newHeight > canvasHeight) {
      newHeight = canvasHeight - newY;
    }
    newHeight = Math.max(0, newHeight);

    this.selection = {
      x: newX,
      y: newY,
      width: newWidth,
      height: newHeight,
    };

    this.cdr.detectChanges();
  }

  onMouseUp(): void {
    this.selectionMode = SelectionMode.NONE;
    this.cdr.detectChanges();
  }

  private isPointInsideSelection(x: number, y: number): boolean {
    return (
      x >= this.selection.x &&
      x <= this.selection.x + this.selection.width &&
      y >= this.selection.y &&
      y <= this.selection.y + this.selection.height
    );
  }

  private getHandleAtPoint(x: number, y: number): SelectionMode {
    const s = this.selection;
    const hs = this.resizeHandleSize;

    const cornerTolerance = hs * 2.0;

    const distNW = Math.sqrt(Math.pow(x - s.x, 2) + Math.pow(y - s.y, 2));
    if (distNW <= cornerTolerance) {
      return SelectionMode.RESIZING_NW;
    }

    const distNE = Math.sqrt(
      Math.pow(x - (s.x + s.width), 2) + Math.pow(y - s.y, 2)
    );
    if (distNE <= cornerTolerance) {
      return SelectionMode.RESIZING_NE;
    }

    const distSW = Math.sqrt(
      Math.pow(x - s.x, 2) + Math.pow(y - (s.y + s.height), 2)
    );
    if (distSW <= cornerTolerance) {
      return SelectionMode.RESIZING_SW;
    }

    const distSE = Math.sqrt(
      Math.pow(x - (s.x + s.width), 2) + Math.pow(y - (s.y + s.height), 2)
    );
    if (distSE <= cornerTolerance) {
      return SelectionMode.RESIZING_SE;
    }

    const edgeTolerance = hs * 1.2;

    if (
      Math.abs(y - s.y) <= edgeTolerance &&
      x >= s.x + cornerTolerance &&
      x <= s.x + s.width - cornerTolerance
    ) {
      return SelectionMode.RESIZING_N;
    }

    if (
      Math.abs(y - (s.y + s.height)) <= edgeTolerance &&
      x >= s.x + cornerTolerance &&
      x <= s.x + s.width - cornerTolerance
    ) {
      return SelectionMode.RESIZING_S;
    }

    if (
      Math.abs(x - s.x) <= edgeTolerance &&
      y >= s.y + cornerTolerance &&
      y <= s.y + s.height - cornerTolerance
    ) {
      return SelectionMode.RESIZING_W;
    }

    if (
      Math.abs(x - (s.x + s.width)) <= edgeTolerance &&
      y >= s.y + cornerTolerance &&
      y <= s.y + s.height - cornerTolerance
    ) {
      return SelectionMode.RESIZING_E;
    }

    return SelectionMode.NONE;
  }

  private isNear(
    px: number,
    py: number,
    x: number,
    y: number,
    tolerance: number
  ): boolean {
    return Math.abs(px - x) <= tolerance && Math.abs(py - y) <= tolerance;
  }

  resetSelection(): void {
    this.selection = { x: 0, y: 0, width: 0, height: 0 };
    this.selectionMode = SelectionMode.NONE;
    if (this.selectedImage) {
      this.loadImageToCanvas();
    } else {
      this.isCanvasReady.set(false);
    }
    this.cdr.detectChanges();
  }

  closeImageSearchModal(): void {
    this.imageSearchModalVisible = false;
    this.selectedImage = null;
    this.resetSelection();
    this.cdr.detectChanges();
  }

  searchWithCroppedImage(): void {
    if (!this.selection.width || !this.selection.height) {
      alert('Vui lòng khoanh vùng ảnh trước khi tìm kiếm.');
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = this.selection.width;
    canvas.height = this.selection.height;
    const ctx = canvas.getContext('2d')!;

    ctx.drawImage(
      this.cropCanvas.nativeElement,
      this.selection.x,
      this.selection.y,
      this.selection.width,
      this.selection.height,
      0,
      0,
      this.selection.width,
      this.selection.height
    );

    canvas.toBlob(
      blob => {
        if (!blob) {
          alert('Không thể tạo ảnh cắt. Vui lòng thử lại.');
          return;
        }
        const formData = new FormData();
        formData.append('file', blob, 'crop.jpg');
        formData.append('page', '0');
        formData.append('size', '10000'); // Get all results for pagination on category page

        this.http
          .post(`${environment.API_DOMAIN}/spu/image-search`, formData)
          .subscribe({
            next: (res: any) => {
              if (res.code === 1000 && res.result?.content?.length > 0) {
                // Set image search results via service
                const searchData = {
                  products: res.result.content,
                  totalElements: res.result.totalElements,
                };
                this.imageSearchService.setImageSearchResults(searchData);
                // Close modal
                this.imageSearchModalVisible = false;
                this.cdr.detectChanges();
                // Navigate to category to show results (no reload needed)
                this.router.navigate(['/category']);
              } else {
                alert('Không tìm thấy sản phẩm tương tự.');
              }
            },
            error: err => {
              alert('Không thể tìm kiếm. Vui lòng thử lại.');
            },
          });
      },
      'image/jpeg',
      0.95
    );
  }
}
