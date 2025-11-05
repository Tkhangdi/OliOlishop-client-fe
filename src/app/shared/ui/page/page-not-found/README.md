# Page Not Found Component

Component này được sử dụng để hiển thị thông báo lỗi khi không tìm thấy nội dung cụ thể (sản phẩm, danh mục, đơn hàng, v.v.) thay vì trả về trang 404 chung.

## Cách sử dụng

### 1. Navigate với state (Recommended - Clean URL)

```typescript
import { Router } from '@angular/router';
import { NotFoundAttribute } from '@shared/ui/page/not-found';

constructor(private router: Router) {}

// Sản phẩm không tồn tại
this.router.navigate(['/not-found'], {
  state: {
    message: 'Sản phẩm hiện tại không tồn tại hoặc chưa được cập nhật. Vui lòng ghé lại sau.',
    attribute: 'PRODUCT', // hoặc NotFoundAttribute.PRODUCT
  },
});

// Danh mục không tồn tại
this.router.navigate(['/not-found'], {
  state: {
    message: 'Danh mục không tồn tại hoặc đã bị xóa.',
    attribute: 'CATEGORY', // hoặc NotFoundAttribute.CATEGORY
  },
});

// Đơn hàng không tồn tại
this.router.navigate(['/not-found'], {
  state: {
    message: 'Đơn hàng không tồn tại.',
    attribute: 'ORDER', // hoặc NotFoundAttribute.ORDER
  },
});
```

**Kết quả**: URL sẽ là `http://localhost:4202/not-found` (clean, không có query params)

// Danh mục không tồn tại
this.router.navigate(['/not-found'], {
  queryParams: {
    message: 'Danh mục không tồn tại hoặc đã bị xóa.',
    attribute: 'CATEGORY', // hoặc NotFoundAttribute.CATEGORY
  },
});

// Đơn hàng không tồn tại
this.router.navigate(['/not-found'], {
  queryParams: {
    message: 'Đơn hàng không tồn tại.',
    attribute: 'ORDER', // hoặc NotFoundAttribute.ORDER
  },
});
```

### 2. Các attribute có sẵn

```typescript
export enum NotFoundAttribute {
  PRODUCT = 'PRODUCT',   // Sản phẩm
  CATEGORY = 'CATEGORY', // Danh mục
  ORDER = 'ORDER',       // Đơn hàng
  DEFAULT = 'DEFAULT',   // Mặc định
}
```

### 3. Behavior theo attribute

- **PRODUCT**: Hiển thị "Sản Phẩm Không Tồn Tại", nút "Về Danh Sách Sản Phẩm" → navigate đến `/category`
- **CATEGORY**: Hiển thị "Danh Mục Không Tồn Tại", nút "Về Danh Mục" → navigate đến `/category`
- **ORDER**: Hiển thị "Đơn Hàng Không Tồn Tại", nút "Về Đơn Hàng" → navigate đến `/profile/orders`
- **DEFAULT**: Hiển thị "Không Tìm Thấy", nút "Quay Lại" → navigate đến `/`

## Phân biệt với Page 404/500

- **Page Not-Found (`/not-found`)**: Sử dụng khi route hợp lệ nhưng không tìm thấy resource cụ thể (product, category, v.v.)
- **Page 404 (`/404`)**: Sử dụng khi route không tồn tại trong hệ thống (wildcard route `**`)
- **Page 500 (`/500`)**: Sử dụng khi có lỗi server

## Ví dụ thực tế

### Product Detail Component
```typescript
this.productService.getProductDetail(productId).subscribe({
  error: error => {
    this.router.navigate(['/not-found'], {
      queryParams: {
        message: 'Sản phẩm không tồn tại hoặc đã bị xóa.',
        attribute: 'PRODUCT',
      },
    });
  },
});
```

### Category Component
```typescript
const category = this.findCategoryInTree(this.categories, categoryId);
if (!category) {
  this.router.navigate(['/not-found'], {
    queryParams: {
      message: `Danh mục với ID "${categoryId}" không tồn tại.`,
      attribute: 'CATEGORY',
    },
  });
}
```