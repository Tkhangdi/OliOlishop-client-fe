import {
  Component,
  OnInit,
  ChangeDetectionStrategy,
  inject,
  ChangeDetectorRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { NzLayoutModule } from 'ng-zorro-antd/layout';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { CategoryService } from '../../../shared/data-access/api/category.service';
import { Category } from '../../../shared/data-access/model/category.model';
import { ShowProductComponent } from '../../product/components/show_product/feature/show_product.component';

@Component({
  selector: 'app-category',
  standalone: true,
  imports: [
    CommonModule,
    NzLayoutModule,
    NzSpinModule,
    NzIconModule,
    ShowProductComponent, // Đảm bảo ShowProductComponent được import
  ],
  templateUrl: './category.component.html',
  styleUrl: './category.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoryComponent implements OnInit {
  private categoryService = inject(CategoryService);
  private cdr = inject(ChangeDetectorRef);
  private route = inject(ActivatedRoute);

  categories: (Category & { expanded?: boolean })[] = [];
  selectedCategory: Category | null = null;
  selectedCategoryId: string = ''; // Start with empty, will auto-select first leaf
  categoryPath: Category[] = []; // Breadcrumb path
  loading = false;

  ngOnInit() {
    console.log('🎯 Category component initialized');
    this.loadCategories();

    // Listen to query params for categoryId
    this.route.queryParams.subscribe(params => {
      const categoryId = params['categoryId'];
      if (categoryId && this.categories.length > 0) {
        console.log('🔍 Query param categoryId detected:', categoryId);
        this.selectCategoryById(categoryId);
      }
    });
  }

  loadCategories() {
    console.log('📥 Starting to load categories...');
    this.loading = true;
    this.cdr.detectChanges();

    this.categoryService.getCategories().subscribe({
      next: response => {
        console.log('✅ Categories response received:', response);
        if (response.code === 1000) {
          // Process the full category tree with nested children
          this.categories = this.processCategories(response.result);
          console.log('📋 Categories loaded:', this.categories.length, 'items');
          console.log('🌳 Full category tree:', this.categories);

          // Check if there's a categoryId in query params
          const categoryId = this.route.snapshot.queryParams['categoryId'];
          if (categoryId) {
            console.log('🔍 Initial categoryId from query param:', categoryId);
            this.selectCategoryById(categoryId);
          } else {
            // Auto-select first leaf category for better UX
            this.autoSelectFirstLeafCategory();
          }
        } else {
          console.warn('⚠️ Response code is not 1000:', response.code);
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: error => {
        console.error('❌ Error loading categories:', error);
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  private processCategories(
    categories: Category[]
  ): (Category & { expanded?: boolean })[] {
    return categories.map(cat => ({
      ...cat,
      expanded: false,
      children: cat.children ? this.processCategories(cat.children) : [],
    }));
  }

  private autoSelectFirstLeafCategory() {
    const firstLeaf = this.findFirstLeafCategory(this.categories);
    if (firstLeaf) {
      console.log('🎯 Auto-selecting first leaf category:', firstLeaf.name);
      this.selectCategoryWithPath(firstLeaf);
    }
  }

  private findFirstLeafCategory(
    categories: (Category & { expanded?: boolean })[]
  ): Category | null {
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

  private selectCategoryWithPath(category: Category) {
    this.selectedCategory = category;
    this.selectedCategoryId = category.id;

    // Build breadcrumb path
    this.categoryPath = this.buildCategoryPath(category.id);

    // Auto-expand parent categories to show the selected category
    this.expandPathToCategory(category.id);

    console.log(
      '🥖 Category breadcrumb path:',
      this.categoryPath.map(c => c.name).join(' → ')
    );
    console.log(
      '📦 Sending to show-product component:',
      this.selectedCategoryId
    );
    this.cdr.detectChanges();
  }

  private buildCategoryPath(categoryId: string): Category[] {
    const path: Category[] = [];
    this.findCategoryPath(this.categories, categoryId, path);
    return path;
  }

  private findCategoryPath(
    categories: (Category & { expanded?: boolean })[],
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
    // Expand all parent categories in the path
    this.categoryPath.forEach((category, index) => {
      if (index < this.categoryPath.length - 1) {
        // Don't expand the last one (selected category)
        const categoryInTree = this.findCategoryInTree(
          this.categories,
          category.id
        );
        if (categoryInTree && !categoryInTree.leaf) {
          categoryInTree.expanded = true;
        }
      }
    });
  }

  private findCategoryInTree(
    categories: (Category & { expanded?: boolean })[],
    targetId: string
  ): (Category & { expanded?: boolean }) | null {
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

  onCategoryToggle(category: Category & { expanded?: boolean }) {
    if (category.leaf) {
      // If it's a leaf category, select it instead of toggling
      this.selectCategoryWithPath(category);
      return;
    }

    // ACCORDION LOGIC - Only close siblings at the same level
    if (!category.expanded) {
      // Find the parent container that contains this category
      this.closeSiblingsOnly(this.categories, category.id);
    }

    // Toggle expand/collapse for non-leaf categories
    category.expanded = !category.expanded;
    console.log(
      category.expanded ? '� Expanded category:' : '📉 Collapsed category:',
      category.name
    );

    this.cdr.detectChanges();
  }

  private closeSiblingsOnly(
    categories: (Category & { expanded?: boolean })[],
    targetId: string
  ): boolean {
    // Check if targetId is in this level (direct child)
    const foundInThisLevel = categories.some(cat => cat.id === targetId);

    if (foundInThisLevel) {
      // Close all siblings except the target
      categories.forEach(cat => {
        if (cat.id !== targetId && cat.expanded) {
          cat.expanded = false;
          console.log('📉 Auto-closed sibling category:', cat.name);
        }
      });
      return true; // Found and processed
    }

    // Search in children levels
    for (const cat of categories) {
      if (cat.children && cat.children.length > 0) {
        const found = this.closeSiblingsOnly(cat.children, targetId);
        if (found) {
          return true; // Found in deeper level, stop searching
        }
      }
    }

    return false; // Not found in this branch
  }

  onCategorySelect(category: Category, event?: Event) {
    if (event) {
      event.stopPropagation(); // Prevent parent click
    }

    this.selectCategoryWithPath(category);
  }

  private selectCategoryById(categoryId: string) {
    const category = this.findCategoryInTree(this.categories, categoryId);
    if (category) {
      console.log('✅ Found category by ID:', category.name);
      this.selectCategoryWithPath(category);
    } else {
      console.warn('⚠️ Category not found for ID:', categoryId);
      // Fallback to auto-select first leaf
      this.autoSelectFirstLeafCategory();
    }
  }
}
