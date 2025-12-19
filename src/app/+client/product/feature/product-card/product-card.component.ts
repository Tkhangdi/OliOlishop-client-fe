import {
  Component,
  Input,
  Output,
  EventEmitter,
  ChangeDetectionStrategy,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { Product } from '../../data-access/model/product.model';
import { environment } from '../../../../../environments/environment';
import { Router } from '@angular/router';

@Component({
  selector: 'app-product-card',
  standalone: true,
  imports: [CommonModule, NzCardModule, NzSpinModule, NzIconModule],
  templateUrl: './product-card.component.html',
  styleUrl: './product-card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductCardComponent {
  @Input() product!: Product;
  @Input() isImageSearch: boolean = false;
  @Output() addToCart = new EventEmitter<Product>();

  imageLoaded = true;

  private router = inject(Router);

  onAddToCart(event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    this.addToCart.emit(this.product);
  }

  viewProductDetail(): void {
    const id =
      (this.product &&
        (this.product.id || (this.product as any).productSpuId)) ||
      '';
    if (id) {
      this.router.navigate(['/product', id]);
    }
  }

  onImageLoad(event: Event): void {
    this.imageLoaded = true;
  }

  // onImageError(event: Event): void {
  //   const target = event.target as HTMLImageElement;
  //   if (target) {
  //     // Prevent recursive error events by clearing the handler before assigning fallback
  //     try {
  //       target.onerror = null as any;
  //     } catch (e) {
  //       // ignore
  //     }
  //     // Use absolute path to avoid route-relative resolution
  //     const fallback = '/assets/images/no-image.svg';
  //     if (!target.src || !target.src.includes('no-image.svg')) {
  //       target.src = fallback;
  //     }
  //     this.imageLoaded = true;
  //   }
  // }

  getImagePath(imagePath: string): string {
    if (!imagePath) {
      return '../../../../../assets/images/aothun.jpg';
    }
    const fullImageUrl = `${environment.API_DOMAIN}/image/${imagePath}`;
    return fullImageUrl;
  }

  formatPrice(minPrice: number, maxPrice: number): string {
    if (minPrice === maxPrice) {
      return `${minPrice.toLocaleString('vi-VN')}đ`;
    }
    return `${minPrice.toLocaleString('vi-VN')}đ - ${maxPrice.toLocaleString('vi-VN')}đ`;
  }

  formatScore(score: number): string {
    // Limit to 6 decimal places
    return score.toFixed(6);
  }
}
