export interface BannerResponse {
  id: string;
  name: string;
  content: string;
  image: string;
  category: Category;
  createDate: string;
}

export interface Category {
  id: string;
  name: string;
  url: string;
  children: Children[];
  leaf: boolean;
}

export interface Children {
  id: string;
  name: string;
  url: string;
  children: Children[];
  leaf: boolean;
}
