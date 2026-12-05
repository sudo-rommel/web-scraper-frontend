import { apiClient } from '../../../core/api/apiClient';
import type { AlertRule, AlertRuleFormData, AlertEvent, AlertLog } from '../types';

export const alertService = {
  getRules: async (): Promise<AlertRule[]> => {
    const res = await apiClient.get<AlertRule[]>('/alerts/rules');
    return res.data;
  },

  createRule: async (payload: AlertRuleFormData): Promise<AlertRule> => {
    const res = await apiClient.post<AlertRule>('/alerts/rules', payload);
    return res.data;
  },

  toggleRule: async (ruleId: number): Promise<AlertRule> => {
    const res = await apiClient.patch<AlertRule>(`/alerts/rules/${ruleId}/toggle`);
    return res.data;
  },

  snoozeRule: async (ruleId: number, duration: '24h' | '7d' | 'indefinite' | 'clear'): Promise<AlertRule> => {
    const res = await apiClient.post<AlertRule>(`/alerts/rules/${ruleId}/snooze`, { duration });
    return res.data;
  },

  deleteRule: async (ruleId: number): Promise<void> => {
    await apiClient.delete(`/alerts/rules/${ruleId}`);
  },

  getEvents: async (params?: { unread_only?: boolean; days?: number; limit?: number }): Promise<AlertEvent[]> => {
    const res = await apiClient.get<AlertEvent[]>('/alerts/events', { params });
    return res.data;
  },

  getUnreadCount: async (): Promise<{ unread_count: number }> => {
    const res = await apiClient.get<{ unread_count: number }>('/alerts/events/unread-count');
    return res.data;
  },

  markEventRead: async (eventId: number): Promise<AlertEvent> => {
    const res = await apiClient.patch<AlertEvent>(`/alerts/events/${eventId}/read`);
    return res.data;
  },

  markAllRead: async (): Promise<{ marked_read: number }> => {
    const res = await apiClient.post<{ marked_read: number }>('/alerts/events/read-all');
    return res.data;
  },

  getEventEmailPreview: async (eventId: number): Promise<string> => {
    const res = await apiClient.get<string>(`/alerts/events/${eventId}/email-preview`, {
      responseType: 'text' as any,
    });
    return res.data;
  },

  getLogs: async (params?: { days?: number; channel?: string; limit?: number }): Promise<AlertLog[]> => {
    const res = await apiClient.get<AlertLog[]>('/alerts/logs', { params });
    return res.data;
  },

  evaluateRules: async (): Promise<{ message: string; alerts_triggered: number }> => {
    const res = await apiClient.post<{ message: string; alerts_triggered: number }>('/alerts/evaluate');
    return res.data;
  },

  simulatePrice: async (payload: {
    product_id: number;
    vendor_id?: number;
    price_usd: number;
    stock_status?: string;
    product_url?: string;
    bypass_rate_limit?: boolean;
  }): Promise<{ message: string; alerts_triggered: number; events: AlertEvent[] }> => {
    const res = await apiClient.post('/alerts/simulate-price', payload);
    return res.data;
  },

  testTelegram: async (chatId?: string): Promise<any> => {
    const res = await apiClient.post('/alerts/test-telegram', { chat_id: chatId || null });
    return res.data;
  },

  testEmail: async (recipientEmail?: string): Promise<any> => {
    const res = await apiClient.post('/alerts/test-email', { recipient_email: recipientEmail || null });
    return res.data;
  },
};
