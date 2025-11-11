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
import { AuthService } from '../../../../../+client/+auth/data-access/api/auth.service';
import { ProfileService } from '../../../../../+client/profile/data-access/api/profile.service';
import { CartPreviewService } from '../../../../../shared/data-access/service/cart-preview.service';
import { Subject, takeUntil, debounceTime, distinctUntilChanged } from 'rxjs';
import { environment } from '../../../../../../environments/environment';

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

  cartCount = signal(0);
  drawerVisible = signal(false);
  activeMenu = signal(HeaderMenuEnum.HOME);
  currentUser = signal<any>(null);
  isLoggedIn = signal(false);

  ngOnInit(): void {
    // Subscribe to auth state changes with debounce and distinctUntilChanged
    this.authService.currentUser$
      .pipe(
        distinctUntilChanged((prev, curr) => {
          // Only trigger if user ID actually changes
          return prev?.id === curr?.id;
        }),
        debounceTime(300),
        takeUntil(this.destroy$)
      )
      .subscribe(user => {
        this.currentUser.set(user);
        this.isLoggedIn.set(!!user);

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
        if (
          response.code === 1000 &&
          response.result?.customerResponse?.image
        ) {
          // Update currentUser with image from API
          this.currentUser.set({
            ...this.currentUser(),
            image: response.result.customerResponse.image,
          });
          // Update authService
          this.authService.updateCurrentUser({
            image: response.result.customerResponse.image,
          });
          // Trigger change detection to update UI
          this.cdr.markForCheck();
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
    // Priority 1: Use image from user profile if available
    if (this.currentUser()?.image) {
      return `${environment.API_DOMAIN}/image/${this.currentUser().image}`;
    }

    // Priority 2: Generated avatar fallback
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

    // Navigate based on menu selection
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
      // Add other menu navigations as needed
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
      next: () => {
        // Logout successful, navigation handled in auth service
      },
      error: () => {
        // Error handling in auth service
      },
    });
  }

  toggleCartPreview(): void {
    // Only toggle preview if not already on cart page
    if (!this.router.url.includes('/cart')) {
      this.cartPreviewService.togglePreview();
    }
  }
}
