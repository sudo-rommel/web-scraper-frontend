export interface Brand {
  brand_id: number;
  brand_name: string;
}

export interface Category {
  category_id: number;
  category_name: string;
}

export interface Product {
  product_id: number;
  product_name: string;
  brand: Brand | null;
  category: Category | null;
  part_number: string | null;
  model_number: string | null;
  description: string | null;
}

export interface Deal {
  log_id: number;
  scraped_at: string;
  price_original: number;
  currency_code: string;
  currency_symbol: string;
  price_usd: number;
  stock_status: string;
  stock_quantity?: number | null;
  product_id?: number;
  product_name?: string;
  vendor_id?: number;
  vendor_name?: string;
  product_url?: string;
  offer_title?: string | null;
  image_url?: string | null;
  condition?: string | null;
  warranty?: string | null;
  rating?: number | null;
  http_status_code?: number | null;
  scraping_ms?: number | null;
}

export interface ScrapeJob {
  job_id: string;
  scope: 'ALL' | 'VENDOR' | 'PRODUCT';
  target_label: string;
  status: 'QUEUED' | 'RUNNING' | 'COMPLETED' | 'FAILED';
  created_at: string;
  started_at?: string | null;
  finished_at?: string | null;
  total_tasks: number;
  completed_tasks: number;
  offers_found: number;
  alerts_triggered: number;
  errors_count: number;
  logs: string[];
}

export interface ScrapingLogItem {
  log_id: number;
  scraped_at: string;
  product_id: number;
  product_name: string;
  part_number?: string | null;
  vendor_id: number;
  vendor_name: string;
  price_original: number;
  currency_code: string;
  price_usd: number;
  stock_status: string;
  stock_quantity?: number | null;
  http_status_code?: number | null;
  scraping_ms?: number | null;
  error_message?: string | null;
  condition?: string | null;
  image_url?: string | null;
  product_url?: string | null;
}

export interface ScrapingLogsPageResponse {
  items: ScrapingLogItem[];
  total: number;
  page: number;
  page_size: number;
  summary: {
    scans_today: number;
    success_rate_pct: number;
    avg_scraping_ms: number;
    online_vendors: number;
    total_vendors: number;
  };
}
