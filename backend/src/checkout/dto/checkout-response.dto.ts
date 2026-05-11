export interface CheckoutItemResponse {
  name: string;
  unit_price: number;
  quantity: number;
  line_total: number;
}

export interface CheckoutResponse {
  id: string;
  subtotal: number;
  taxes: number;
  discount: number;
  total: number;
  items: CheckoutItemResponse[];
  created_at: string;
}
