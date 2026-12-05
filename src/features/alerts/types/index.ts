export type AlertConditionType = 'PRICE_BELOW' | 'PRICE_ABOVE' | 'PRICE_DROP_PCT' | 'STOCK_RECOVERY';

export interface AlertRule {
  rule_id: number;
  product_id: number;
  product_name?: string | null;
  part_number?: string | null;
  vendor_id?: number | null;
  vendor_name?: string | null;
  condition_type: AlertConditionType;
  threshold_value: number;
  is_percentage: boolean;
  notify_in_app: boolean;
  notify_email: boolean;
  notify_telegram: boolean;
  recipient_email?: string | null;
  telegram_chat_id?: string | null;
  email_frequency: 'IMMEDIATE' | 'DAILY_DIGEST';
  is_active: boolean;
  snoozed_until?: string | null;
  snooze_indefinite: boolean;
  last_triggered_at?: string | null;
  last_triggered_price_usd?: number | null;
  created_at: string;
}

export interface AlertRuleFormData {
  product_id: number;
  vendor_id?: number | null;
  condition_type: AlertConditionType;
  threshold_value: number;
  is_percentage?: boolean;
  notify_in_app: boolean;
  notify_email: boolean;
  notify_telegram: boolean;
  recipient_email?: string;
  telegram_chat_id?: string;
  email_frequency?: 'IMMEDIATE' | 'DAILY_DIGEST';
  is_active?: boolean;
}

export interface AlertEvent {
  event_id: number;
  rule_id: number;
  product_id: number;
  product_name?: string | null;
  part_number?: string | null;
  vendor_id?: number | null;
  vendor_name?: string | null;
  previous_price_usd?: number | null;
  detected_price_usd: number;
  savings_pct?: number | null;
  message: string;
  product_url?: string | null;
  is_read: boolean;
  triggered_at: string;
}

export interface AlertLog {
  alert_log_id: number;
  event_id: number;
  channel: 'IN_APP' | 'EMAIL' | 'TELEGRAM';
  recipient?: string | null;
  payload?: Record<string, any> | null;
  delivery_status: string;
  error_detail?: string | null;
  sent_at: string;
}
