export interface B2BFilePreview {
  file_name: string;
  file_size: number;
  columns: string[];
  preview_rows: Record<string, string>[];
  total_estimated_rows: number;
  suggested_mapping: {
    part_number_col?: string | null;
    name_col?: string | null;
    price_col?: string | null;
    currency_col?: string | null;
    stock_col?: string | null;
    brand_col?: string | null;
    category_col?: string | null;
  };
}

export interface B2BColumnMapping {
  part_number_col: string;
  name_col: string;
  price_col: string;
  currency_col?: string;
  stock_col?: string;
  brand_col?: string;
  category_col?: string;
}

export interface B2BImportRecord {
  import_id: number;
  vendor_id: number;
  vendor_name: string;
  file_name: string;
  file_size: number;
  total_rows: number;
  matched_products: number;
  created_products: number;
  status: string;
  imported_at: string;
  raw_metadata?: {
    processed_items?: number;
    mapping?: Record<string, string>;
    vendor_name?: string;
    file_path?: string;
    stored_filename?: string;
  };
}
