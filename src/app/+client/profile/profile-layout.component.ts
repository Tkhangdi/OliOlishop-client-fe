import { Component, inject, OnInit } from '@angular/core';
import { Router, RouterModule, NavigationEnd } from '@angular/router';
import { CommonModule } from '@angular/common';
import { filter } from 'rxjs';
import { AuthService } from '../../shared/data-access/api/auth.service';

@Component({
  selector: 'app-profile-layout',
  imports: [RouterModule, CommonModule],
  templateUrl: './profile-layout.component.html',
  styleUrl: './profile-layout.component.scss',
})
export class ProfileLayoutComponent implements OnInit {
  private router = inject(Router);
  private authService = inject(AuthService);
  openMenu: string | null = 'account'; // Mặc định mở “Tài Khoản Của Tôi”

  currentUser: any = null;
  activeRoute: string = '';

  toggleMenu(menu: string): void {
    this.openMenu = this.openMenu === menu ? null : menu;
  }

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();

    // Track active route
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe((event: any) => {
        this.activeRoute = event.url;
      });

    // Set initial active route
    this.activeRoute = this.router.url;
  }

  getUserAvatar(): string {
    const username = this.currentUser?.username || 'User';
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(username)}&background=7e22ce&color=fff`;
  }

  getUserDisplayName(): string {
    return this.currentUser?.username || 'User';
  }

  isActive(route: string): boolean {
    return this.activeRoute.includes(route);
  }

  navigateTo(route: string): void {
    this.router.navigate([route]);
  }
}
