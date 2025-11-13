export interface ResponseRowResult<T> {
  content: T[];
  page: number;
  totalElements: number;
  totalPages: number;
  size: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface ApiResponse<T> {
  code: number;
  message: string;
  result: T | null;
  status: number;
}

export type ErrorDetail = string | { property?: string; message: string };

export interface ErrorItem {
  code: number;
  message: string;
  details?: ErrorDetail[];
}

export interface ResponseError {
  errors: ErrorItem[];
}

export interface PaginationInfo {
  totalPages: number;
  pageNumber: number;
  pageSize: number;
}
