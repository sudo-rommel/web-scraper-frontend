import { apiClient } from '../../../core/api/apiClient';
import type { Product, Deal, ScrapeJob, ScrapingLogsPageResponse } from '../types';

export const dashboardService = {
  getProducts: async (): Promise<Product[]> => {
    const response = await apiClient.get<Product[]>('/products');
    return response.data;
  },

  getDeals: async (): Promise<Deal[]> => {
    const response = await apiClient.get<Deal[]>('/deals');
    return response.data;
  },

  triggerScraper: async (): Promise<{ message: string; job_id: string; status: string }> => {
    const response = await apiClient.post<{ message: string; job_id: string; status: string }>('/scrape/run');
    return response.data;
  },

  triggerVendorScrape: async (vendorId: number): Promise<{ message: string; job_id: string; status: string }> => {
    const response = await apiClient.post<{ message: string; job_id: string; status: string }>(`/scrape/vendor/${vendorId}`);
    return response.data;
  },

  triggerProductScrape: async (productId: number): Promise<{ message: string; job_id: string; status: string }> => {
    const response = await apiClient.post<{ message: string; job_id: string; status: string }>(`/scrape/product/${productId}`);
    return response.data;
  },

  getScrapeJobs: async (limit = 15): Promise<ScrapeJob[]> => {
    const response = await apiClient.get<ScrapeJob[]>('/scrape/jobs', { params: { limit } });
    return response.data;
  },

  getScrapeJob: async (jobId: string): Promise<ScrapeJob> => {
    const response = await apiClient.get<ScrapeJob>(`/scrape/jobs/${jobId}`);
    return response.data;
  },

  getScrapingLogs: async (params: {
    page?: number;
    page_size?: number;
    vendor_id?: number;
    http_status?: number;
    only_errors?: boolean;
    date_from?: string;
    date_to?: string;
  }): Promise<ScrapingLogsPageResponse> => {
    const response = await apiClient.get<ScrapingLogsPageResponse>('/scraping-logs', { params });
    return response.data;
  },
};
