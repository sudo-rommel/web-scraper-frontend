export interface QuoteItem {
  item_id: number;
  project_id: number;
  product_id?: number | null;
  log_id?: number | null;
  product_name: string;
  offer_title?: string | null;
  vendor_name?: string | null;
  product_url?: string | null;
  image_url?: string | null;
  quantity: number;
  unit_cost_usd: number;
  shipping_usd: number;
  margin_percentage: number;
  unit_price_usd: number;
  subtotal_usd: number;
  created_at: string;
}

export interface QuoteProject {
  project_id: number;
  project_name: string;
  client_name: string;
  status: 'DRAFT' | 'APPROVED' | 'SENT' | 'ARCHIVED';
  notes?: string | null;
  created_at: string;
  updated_at?: string | null;
  items: QuoteItem[];
  total_cost_usd: number;
  total_shipping_usd: number;
  subtotal_usd: number;
  tax_usd: number;
  total_usd: number;
}
