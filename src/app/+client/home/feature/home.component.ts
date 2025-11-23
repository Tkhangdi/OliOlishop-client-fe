import {
  Component,
  OnInit,
  ChangeDetectionStrategy,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { BannerComponent } from './banner/banner.component';
import { TopBestSellingComponent } from './top-best-selling/top-best-selling.component';
import { TopNewProductComponent } from './top-new-product/top-new-product.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    CommonModule,
    NzGridModule,
    NzCardModule,
    NzButtonModule,
    NzSpinModule,
    NzIconModule,
    BannerComponent,
    TopBestSellingComponent,
    TopNewProductComponent,
  ],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent implements OnInit {
  loading = false;

  ngOnInit() {
    console.log('Home component initialized');
  }
}
