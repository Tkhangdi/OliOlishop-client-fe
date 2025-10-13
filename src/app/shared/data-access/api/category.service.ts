import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Category, CategoryResponse } from '../model/category.model';

@Injectable({
  providedIn: 'root',
})
export class CategoryService {
  private http = inject(HttpClient);
  private readonly API_URL = environment.API_DOMAIN;

  // TODO: Xác nhận endpoint đúng với user
  getCategories(): Observable<CategoryResponse> {
    const url = `${this.API_URL}/category`;
    console.log('🌐 Making API call to:', url);
    console.log('🔧 API_URL from environment:', this.API_URL);
    return this.http.get<CategoryResponse>(url);
  }

  // Get children categories by parent ID
  getCategoryChildren(parentId: string): Observable<CategoryResponse> {
    const url = `${this.API_URL}/category/${parentId}`;
    console.log('🌿 Getting children for category:', parentId, 'URL:', url);
    return this.http.get<CategoryResponse>(url);
  }

  // Helper methods để xử lý category tree
  getAllLeafCategories(categories: Category[]): Category[] {
    const leafCategories: Category[] = [];

    const extractLeafCategories = (cats: Category[]) => {
      cats.forEach(cat => {
        if (cat.leaf) {
          leafCategories.push(cat);
        } else if (cat.children && cat.children.length > 0) {
          extractLeafCategories(cat.children);
        }
      });
    };

    extractLeafCategories(categories);
    return leafCategories;
  }

  findCategoryById(categories: Category[], id: string): Category | null {
    for (const category of categories) {
      if (category.id === id) {
        return category;
      }
      if (category.children && category.children.length > 0) {
        const found = this.findCategoryById(category.children, id);
        if (found) return found;
      }
    }
    return null;
  }
}
