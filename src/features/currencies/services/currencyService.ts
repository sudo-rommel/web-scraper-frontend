import { apiClient } from '../../../core/api/apiClient';
import type { 
  CurrencyRate, 
  ExchangeRateHistory, 
  ManualRatePayload, 
  CurrencySyncResponse 
} from '../types';

export const currencyService = {
  /**
   * Obtiene las cotizaciones vigentes más recientes de todas las monedas.
   */
  async getLatestRates(): Promise<CurrencyRate[]> {
    const response = await apiClient.get<CurrencyRate[]>('/currencies/rates/latest');
    return response.data;
  },

  /**
   * Obtiene el histórico de tasas de cambio para auditoría y visualización temporal.
   */
  async getRatesHistory(currencyCode?: string, limit: number = 30): Promise<ExchangeRateHistory[]> {
    const params: Record<string, string | number> = { limit };
    if (currencyCode) {
      params.currency_code = currencyCode;
    }
    const response = await apiClient.get<ExchangeRateHistory[]>('/currencies/rates/history', { params });
    return response.data;
  },

  /**
   * Dispara la sincronización en vivo con SUNAT (Perú) y Open Exchange (Global).
   */
  async syncRates(): Promise<CurrencySyncResponse> {
    const response = await apiClient.post<CurrencySyncResponse>('/currencies/sync');
    return response.data;
  },

  /**
   * Establece un ajuste o tasa contable manual para una divisa.
   */
  async setManualRate(payload: ManualRatePayload): Promise<CurrencyRate> {
    const response = await apiClient.post<CurrencyRate>('/currencies/rates', payload);
    return response.data;
  }
};
