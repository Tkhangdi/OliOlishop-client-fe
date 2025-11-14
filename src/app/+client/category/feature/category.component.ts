import {
  Component,
  OnInit,
  ChangeDetectionStrategy,
  inject,
  ChangeDetectorRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { NzLayoutModule } from 'ng-zorro-antd/layout';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzTreeViewModule } from 'ng-zorro-antd/tree-view';
import { FlatTreeControl } from '@angular/cdk/tree';
import { NzTreeFlatDataSource, NzTreeFlattener } from 'ng-zorro-antd/tree-view';
import { CategoryService } from '../data-access/api/category.service';
import { Category } from '../data-access/model/category.model';
import { ShowProductComponent } from '../../product/feature/product.component';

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
    ShowProductComponent,
  ],
  templateUrl: './category.component.html',
  styleUrl: './category.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoryComponent implements OnInit {
  private categoryService = inject(CategoryService);
  private cdr = inject(ChangeDetectorRef);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  categories: Category[] = [];
  selectedCategory: Category | null = null;
  selectedCategoryId: string = '';
  categoryPath: Category[] = [];
  loading = false;
  imageSearchResults: any[] = [];
  isImageSearch = false;
  totalElements = 0;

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
    // Check if coming from image search
    const searchResults = localStorage.getItem('imageSearchResults');

    if (searchResults) {
      this.isImageSearch = true;
      const searchData = JSON.parse(searchResults);
      // Handle both old format (array) and new format (object with products + totalElements)
      this.imageSearchResults = searchData.products || searchData;
      this.totalElements =
        searchData.totalElements || this.imageSearchResults.length;
      localStorage.removeItem('imageSearchResults'); // Clear after use
      this.cdr.detectChanges();
      return;
    }

    this.loadCategories();

    // Listen to query params for categoryId
    this.route.queryParams.subscribe(params => {
      const categoryId = params['categoryId'];
      if (categoryId && this.categories.length > 0) {
        this.selectCategoryById(categoryId);
      }
    });
  }

  loadCategories() {
    this.loading = true;
    this.cdr.detectChanges();

    this.categoryService.getCategories().subscribe({
      next: response => {
        if (response.code === 1000) {
          this.categories = response.result;
          this.dataSource.setData(this.categories);

          // Check if there's a categoryId in query params
          const categoryId = this.route.snapshot.queryParams['categoryId'];
          if (categoryId) {
            this.selectCategoryById(categoryId);
          } else {
            // Auto-select first leaf category
            this.autoSelectFirstLeafCategory();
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
    // Reset image search state and reload to show normal categories
    this.isImageSearch = false;
    this.imageSearchResults = [];
    this.selectedCategory = null;
    this.selectedCategoryId = '';
    this.categoryPath = [];
    this.cdr.detectChanges();

    // Reload categories
    this.loadCategories();
  }
}
