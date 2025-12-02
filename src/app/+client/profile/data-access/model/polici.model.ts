export interface Policy {
  id: number;
  item: string;
  name: string;
}

export interface PolicyResponse {
  code: number;
  message: string;
  result: Policy[];
  status: number;
}
