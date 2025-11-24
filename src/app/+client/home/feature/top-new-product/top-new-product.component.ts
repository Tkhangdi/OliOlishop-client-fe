import { Component } from '@angular/core';
import { BehaviorSubject, combineLatest } from 'rxjs';
import { CommonModule } from '@angular/common';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzCarouselModule } from 'ng-zorro-antd/carousel';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { ProductCardComponent } from '../../../product/feature/product-card/product-card.component';
import { TopProduct } from '../../data-access/model/top-product.model';
import { Store } from '@ngrx/store';
import { HomeActions } from '../../data-access/store/home.actions';
import { selectTopNewProduct } from '../../data-access/store/home.selector';
import { Product } from '../../../product/data-access/model/product.model';
import { Observable } from 'rxjs';
import { map, take } from 'rxjs/operators';

@Component({
  selector: 'app-top-new-product',
  standalone: true,
  imports: [
    CommonModule,
    NzGridModule,
    NzCarouselModule,
    NzButtonModule,
    ProductCardComponent,
  ],
  templateUrl: './top-new-product.component.html',
  styleUrls: ['./top-new-product.component.scss'],
})
export class TopNewProductComponent {
  products$: Observable<Product[]>;
  private startIndex$ = new BehaviorSubject<number>(0);
  visibleProducts$: Observable<Product[]>;
  canPrev$: Observable<boolean>;
  canNext$: Observable<boolean>;
  private readonly VISIBLE_COUNT = 4;

  constructor(private store: Store) {
    this.store.dispatch(HomeActions.loadTopNewProduct());

    this.products$ = this.store.select(selectTopNewProduct).pipe(
      map((items: TopProduct[] | undefined | null) => {
        if (!items) return [] as Product[];
        return (items as TopProduct[])
          .map(tp => this.mapTopProduct(tp))
          .slice(0, 8);
      })
    );

    this.visibleProducts$ = combineLatest([
      this.products$,
      this.startIndex$,
    ]).pipe(
      map(([products, start]) => {
        if (!products || products.length === 0) return [] as Product[];
        const result: Product[] = [];
        const visible = Math.min(this.VISIBLE_COUNT, products.length);
        for (let i = 0; i < visible; i++) {
          const idx = start + i;
          if (idx < products.length) result.push(products[idx]);
        }
        return result;
      })
    );

    this.canPrev$ = combineLatest([this.products$, this.startIndex$]).pipe(
      map(([products, start]) => !!products && products.length > 0 && start > 0)
    );

    this.canNext$ = combineLatest([this.products$, this.startIndex$]).pipe(
      map(([products, start]) => {
        if (!products || products.length === 0) return false;
        const maxStart = Math.max(
          0,
          products.length - Math.min(this.VISIBLE_COUNT, products.length)
        );
        return start < maxStart;
      })
    );
  }

  nextSlide(): void {
    const current = this.startIndex$.value;
    this.products$.pipe(take(1)).subscribe(products => {
      if (!products || products.length === 0) return;
      const maxStart = Math.max(
        0,
        products.length - Math.min(this.VISIBLE_COUNT, products.length)
      );
      const next = Math.min(current + 1, maxStart);
      this.startIndex$.next(next);
    });
  }

  prevSlide(): void {
    const current = this.startIndex$.value;
    this.products$.pipe(take(1)).subscribe(products => {
      if (!products || products.length === 0) return;
      const prev = Math.max(0, current - 1);
      this.startIndex$.next(prev);
    });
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
