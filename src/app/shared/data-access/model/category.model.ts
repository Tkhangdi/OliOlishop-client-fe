export interface Category {
  id: string;
  name: string;
  url: string;
  children: Category[];
  leaf: boolean;
}

export interface CategoryResponse {
  code: number;
  message: string;
  result: Category[];
  status: number;
}
