import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { ProductCardComponent } from '../../../product/feature/product-card/product-card.component';
import { TopProduct } from '../../data-access/model/top-product.model';
import { Store } from '@ngrx/store';
import { HomeActions } from '../../data-access/store/home.actions';
import { selectTopNewProduct } from '../../data-access/store/home.selector';
import { Product } from '../../../product/data-access/model/product.model';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

@Component({
  selector: 'app-top-new-product',
  standalone: true,
  imports: [CommonModule, NzGridModule, ProductCardComponent],
  templateUrl: './top-new-product.component.html',
  styleUrls: ['./top-new-product.component.scss'],
})
export class TopNewProductComponent {
  products$: Observable<Product[]>;

  constructor(private store: Store) {
    // Dispatch store action to load top new products
    this.store.dispatch(HomeActions.loadTopNewProduct());

    this.products$ = this.store.select(selectTopNewProduct).pipe(
      map((items: TopProduct[] | undefined | null) => {
        if (!items) return [] as Product[];
        return (items as TopProduct[])
          .map(tp => this.mapTopProduct(tp))
          .slice(0, 8);
      })
    );
  }

  private mapTopProduct(tp: TopProduct): Product {
    return {
      id: tp.productSpuId,
      name: tp.name,
      image: tp.image,
      brandId: tp.brandId,
      categoryId: tp.categoryId,
      minPrice: tp.minPrice,
      maxPrice: tp.maxPrice,
    } as Product;
  }

  trackById(_: number, item: Product) {
    return item.id;
  }
}
