import {
  Component,
  ChangeDetectionStrategy,
  signal,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzHeaderComponent } from 'ng-zorro-antd/layout';
import { HeaderMenuEnum } from '../data-access/enum/header.enum';
import { Router } from '@angular/router';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, NzDrawerModule, NzIconModule, NzHeaderComponent],
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeaderComponent {
  readonly HeaderMenuEnum = HeaderMenuEnum;
  private router = inject(Router);

  cartCount = signal(0);
  drawerVisible = signal(false);
  activeMenu = signal(HeaderMenuEnum.HOME);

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
      // Add other menu navigations as needed
      default:
        break;
    }
  }

  navigateToLogin(): void {
    this.router.navigate(['/auth/login']);
  }
}
