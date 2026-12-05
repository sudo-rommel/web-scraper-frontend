export interface CurrencyRate {
  currency_id: number;
  currency_code: string;
  currency_name: string;
  symbol: string;
  rate_to_usd: number;    // 1 [moneda] = X USD
  rate_from_usd: number;  // 1 USD = X [moneda]
  rate_date: string | null;
  source: string | null;
}

export interface ExchangeRateHistory {
  exchange_rate_id: number;
  currency_id: number;
  currency_code: string;
  currency_name: string;
  symbol: string;
  rate_to_usd: number;
  rate_from_usd: number;
  rate_date: string;
  source: string | null;
}

export interface ManualRatePayload {
  currency_code: string;
  rate_from_usd: number;
  source?: string;
}

export interface CurrencySyncResponse {
  success: boolean;
  message: string;
  synced_count: number;
  rates: CurrencyRate[];
}
