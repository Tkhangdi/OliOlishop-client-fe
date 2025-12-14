import {
  Component,
  OnInit,
  ChangeDetectionStrategy,
  inject,
  ChangeDetectorRef,
  OnDestroy,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { NzLayoutModule } from 'ng-zorro-antd/layout';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzTreeViewModule } from 'ng-zorro-antd/tree-view';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { FlatTreeControl } from '@angular/cdk/tree';
import { NzTreeFlatDataSource, NzTreeFlattener } from 'ng-zorro-antd/tree-view';
import { CategoryService } from '../data-access/api/category.service';
import { Category } from '../data-access/model/category.model';
import { ShowProductComponent } from '../../product/feature/product.component';
import { ImageSearchService } from '../../../shared/data-access/service/image-search.service';
import { TextSearchService } from '../../../shared/data-access/service/text-search.service';
import { CategoryStateService } from '../../../shared/data-access/service/category-state.service';
import { takeUntil } from 'rxjs';
import { Subject } from 'rxjs';

interface FlatNode {
  expandable: boolean;
  name: string;
  level: number;
  disabled: boolean;
  id: string;
  leaf: boolean;
  category: Category;
}

@Component({
  selector: 'app-category',
  standalone: true,
  imports: [
    CommonModule,
    NzLayoutModule,
    NzSpinModule,
    NzIconModule,
    NzTreeViewModule,
    NzModalModule,
    NzButtonModule,
    ShowProductComponent,
  ],
  templateUrl: './category.component.html',
  styleUrl: './category.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoryComponent implements OnInit, OnDestroy {
  private categoryService = inject(CategoryService);
  private cdr = inject(ChangeDetectorRef);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private imageSearchService = inject(ImageSearchService);
  private textSearchService = inject(TextSearchService);
  private categoryStateService = inject(CategoryStateService);
  private destroy$ = new Subject<void>();

  categories: Category[] = [];
  selectedCategory: Category | null = null;
  selectedCategoryId: string = '';
  categoryPath: Category[] = [];
  loading = false;
  imageSearchResults: any[] = [];
  isImageSearch = false;
  searchImageUrl: string | null = null; // Store original search image URL
  textSearchResults: any[] = [];
  isTextSearch = false;
  totalElements = 0;
  savedCategoryState = signal<any>(null); // Store saved state to pass to ShowProductComponent
  // Mobile category modal visibility
  isCategoryModalVisible = signal(false);

  private transformer = (node: Category, level: number): FlatNode => {
    return {
      expandable: !node.leaf && !!node.children && node.children.length > 0,
      name: node.name,
      level: level,
      disabled: false,
      id: node.id,
      leaf: node.leaf,
      category: node,
    };
  };

  treeControl = new FlatTreeControl<FlatNode>(
    node => node.level,
    node => node.expandable
  );

  treeFlattener = new NzTreeFlattener(
    this.transformer,
    node => node.level,
    node => node.expandable,
    node => node.children
  );

  dataSource = new NzTreeFlatDataSource(this.treeControl, this.treeFlattener);

  hasChild = (_: number, node: FlatNode): boolean => node.expandable;

  ngOnInit() {
    // Listen to image search results from service
    this.imageSearchService.imageSearch$
      .pipe(takeUntil(this.destroy$))
      .subscribe(searchData => {
        if (searchData) {
          this.isImageSearch = true;
          this.isTextSearch = false;
          this.imageSearchResults = searchData.products;
          this.totalElements = searchData.totalElements;
          this.searchImageUrl = searchData.searchImageUrl || null; // Store search image URL
          this.cdr.detectChanges();
          return;
        }
      });

    // Listen to text search results from service
    this.textSearchService.textSearch$
      .pipe(takeUntil(this.destroy$))
      .subscribe(searchData => {
        if (searchData) {
          this.isTextSearch = true;
          this.isImageSearch = false;
          this.textSearchResults = searchData.products;
          this.totalElements = searchData.totalElements;
          this.cdr.detectChanges();
          return;
        }
      });

    this.checkImageSearchResults();
    this.checkTextSearchResults();
    this.loadCategories();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private checkImageSearchResults(): void {
    // Check if coming from image search
    const searchResults = localStorage.getItem('imageSearchResults');

    if (searchResults) {
      this.isImageSearch = true;
      this.isTextSearch = false;
      const searchData = JSON.parse(searchResults);
      // Handle both old format (array) and new format (object with products + totalElements)
      this.imageSearchResults = searchData.products || searchData;
      this.totalElements =
        searchData.totalElements || this.imageSearchResults.length;
      localStorage.removeItem('imageSearchResults'); // Clear after use
      this.cdr.detectChanges();
    }
  }

  private checkTextSearchResults(): void {
    // Check if coming from text search
    const searchResults = localStorage.getItem('textSearchState');

    if (searchResults) {
      this.isTextSearch = true;
      this.isImageSearch = false;
      const searchData = JSON.parse(searchResults);
      this.textSearchResults = searchData.products || searchData;
      this.totalElements =
        searchData.totalElements || this.textSearchResults.length;
      this.cdr.detectChanges();
    }
  }

  loadCategories() {
    this.loading = true;
    this.cdr.detectChanges();

    this.categoryService.getCategories().subscribe({
      next: response => {
        if (response.code === 1000) {
          this.categories = response.result;
          this.dataSource.setData(this.categories);

          // Check if there's a saved category state from product detail page
          const savedCategoryState =
            this.categoryStateService.getCategoryState();
          if (savedCategoryState && savedCategoryState.selectedCategoryId) {
            this.savedCategoryState.set(savedCategoryState); // Store in signal
            this.selectCategoryById(savedCategoryState.selectedCategoryId);
          } else {
            this.savedCategoryState.set(null);
            // Check if there's a categoryId in query params
            const categoryId = this.route.snapshot.queryParams['categoryId'];
            if (categoryId) {
              this.selectCategoryById(categoryId);
            } else {
              // Auto-select first leaf category
              this.autoSelectFirstLeafCategory();
            }
          }
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: error => {
        this.loading = false;
        this.cdr.detectChanges();
      },
    });

    // Listen to query params for categoryId changes
    this.route.queryParams.subscribe(params => {
      const categoryId = params['categoryId'];
      if (categoryId && this.categories.length > 0) {
        this.selectCategoryById(categoryId);
      }
    });
  }

  private autoSelectFirstLeafCategory() {
    const firstLeaf = this.findFirstLeafCategory(this.categories);
    if (firstLeaf) {
      this.selectCategoryWithPath(firstLeaf);
    }
  }

  private findFirstLeafCategory(categories: Category[]): Category | null {
    for (const category of categories) {
      if (category.leaf) {
        return category;
      }
      if (category.children && category.children.length > 0) {
        const leafInChildren = this.findFirstLeafCategory(category.children);
        if (leafInChildren) {
          return leafInChildren;
        }
      }
    }
    return null;
  }

  onNodeClick(node: FlatNode): void {
    if (node.leaf) {
      this.selectCategoryWithPath(node.category);
    } else {
      this.treeControl.toggle(node);
    }
  }

  private selectCategoryWithPath(category: Category) {
    this.selectedCategory = category;
    this.selectedCategoryId = category.id;
    this.categoryPath = this.buildCategoryPath(category.id);

    // Expand path to selected category
    this.expandPathToCategory(category.id);

    this.cdr.detectChanges();
  }

  private buildCategoryPath(categoryId: string): Category[] {
    const path: Category[] = [];
    this.findCategoryPath(this.categories, categoryId, path);
    return path;
  }

  private findCategoryPath(
    categories: Category[],
    targetId: string,
    currentPath: Category[]
  ): boolean {
    for (const category of categories) {
      const newPath = [...currentPath, category];

      if (category.id === targetId) {
        currentPath.splice(0, currentPath.length, ...newPath);
        return true;
      }

      if (category.children && category.children.length > 0) {
        if (this.findCategoryPath(category.children, targetId, newPath)) {
          currentPath.splice(0, currentPath.length, ...newPath);
          return true;
        }
      }
    }
    return false;
  }

  private expandPathToCategory(categoryId: string) {
    // Get all nodes that need to be expanded
    const nodesToExpand: FlatNode[] = [];

    this.categoryPath.forEach((category, index) => {
      if (index < this.categoryPath.length - 1) {
        // Find the flat node for this category
        const flatNode = this.treeControl.dataNodes.find(
          node => node.id === category.id
        );
        if (flatNode && flatNode.expandable) {
          nodesToExpand.push(flatNode);
        }
      }
    });

    // Expand all nodes in the path
    nodesToExpand.forEach(node => {
      if (!this.treeControl.isExpanded(node)) {
        this.treeControl.expand(node);
      }
    });
  }

  private selectCategoryById(categoryId: string) {
    const category = this.findCategoryInTree(this.categories, categoryId);
    if (category) {
      this.selectCategoryWithPath(category);
    } else {
      this.router.navigate(['/not-found'], {
        state: {
          message: `Danh mục với ID "${categoryId}" không tồn tại hoặc đã bị xóa. Vui lòng chọn danh mục khác.`,
          attribute: 'CATEGORY',
        },
      });
    }
  }

  private findCategoryInTree(
    categories: Category[],
    targetId: string
  ): Category | null {
    for (const category of categories) {
      if (category.id === targetId) {
        return category;
      }
      if (category.children && category.children.length > 0) {
        const found = this.findCategoryInTree(category.children, targetId);
        if (found) return found;
      }
    }
    return null;
  }

  goToCategory(): void {
    // Reset all search states and category state
    this.imageSearchService.clearImageSearchResults();
    this.textSearchService.clearTextSearchResults();
    this.categoryStateService.clearCategoryState();
    this.isImageSearch = false;
    this.isTextSearch = false;
    this.imageSearchResults = [];
    this.textSearchResults = [];
    this.selectedCategory = null;
    this.selectedCategoryId = '';
    this.categoryPath = [];
    this.cdr.detectChanges();

    // Reload categories
    this.loadCategories();
  }

  // Mobile modal open/close
  openCategoryModal(): void {
    this.isCategoryModalVisible.set(true);
    this.cdr.detectChanges();
  }

  closeCategoryModal(): void {
    this.isCategoryModalVisible.set(false);
    this.cdr.detectChanges();
  }
}
