import {
  Component,
  inject,
  OnInit,
  signal,
  effect,
  ChangeDetectorRef,
} from '@angular/core';
import { Router, RouterModule, NavigationEnd } from '@angular/router';
import { CommonModule } from '@angular/common';
import { filter } from 'rxjs';
import { AuthService } from '../+auth/data-access/api/auth.service';
import { ProfileService } from './data-access/api/profile.service';
import { environment } from '../../../environments/environment';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzMessageService } from 'ng-zorro-antd/message';

@Component({
  selector: 'app-profile-layout',
  imports: [RouterModule, CommonModule, NzIconModule],
  templateUrl: './profile-layout.component.html',
  styleUrl: './profile-layout.component.scss',
})
export class ProfileLayoutComponent implements OnInit {
  private router = inject(Router);
  private authService = inject(AuthService);
  private profileService = inject(ProfileService);
  private cdr = inject(ChangeDetectorRef);
  private message = inject(NzMessageService);

  openMenu: string | null = 'account'; // Mặc định mở "Tài Khoản Của Tôi"
  currentUser = signal<any>(null);
  activeRoute = signal<string>('');
  private profileLoaded = false; // Guard để chỉ load profile 1 lần

  toggleMenu(menu: string): void {
    this.openMenu = this.openMenu === menu ? null : menu;
  }

  ngOnInit(): void {
    // Subscribe to current user changes
    this.authService.currentUser$.subscribe(user => {
      this.currentUser.set(user);
      // Nếu user không có image, load từ API (chỉ load 1 lần)
      if (user && !user?.image && !this.profileLoaded) {
        this.profileLoaded = true;
        this.loadUserProfile();
      }
    });

    // Track active route
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe((event: any) => {
        this.activeRoute.set(event.url);
      });

    // Set initial active route
    this.activeRoute.set(this.router.url);

    // Watch for currentUser changes and trigger UI update
    effect(() => {
      const user = this.currentUser();
      if (user) {
        this.cdr.markForCheck();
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
          // Update currentUser with image từ API
          const updatedUser = {
            ...this.currentUser(),
            image: response.result.customerResponse.image,
          };
          this.currentUser.set(updatedUser);
          // Cập nhật authService
          this.authService.updateCurrentUser({
            image: response.result.customerResponse.image,
          });
        }
      },
      error: (error: any) => {},
    });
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

  isActive(route: string): boolean {
    return this.activeRoute().includes(route);
  }

  navigateTo(route: string): void {
    this.router.navigate([route]);
  }

  showComingSoon(featureName: string): void {
    this.message.info(`${featureName} - Chức năng đang được phát triển`);
  }
}
