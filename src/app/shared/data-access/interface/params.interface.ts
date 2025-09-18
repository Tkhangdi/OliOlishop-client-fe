export interface ParamsInterface {
  page?: number;
  per_page?: number;
  sort?: any;
  filter?: FilterInterface[];
  fields?: any;
  include?: string[] | string;
  extra_select?: string[] | string;
}

export interface FilterInterface {
  attr: string;
  associates?: string[];
  value: string | number;
  opt?: 'lt' | 'lte' | 'gt' | 'gte' | 'eq' | 'neq' | 'prefix' | 'match' | 'in';
}
