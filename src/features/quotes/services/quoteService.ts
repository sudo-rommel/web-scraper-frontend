import { apiClient } from '../../../core/api/apiClient';
import type { QuoteProject, QuoteItem } from '../types';

export const quoteService = {
  async getActiveProject(): Promise<QuoteProject> {
    const response = await apiClient.get<QuoteProject>('/quotes/active');
    return response.data;
  },

  async getProjects(): Promise<QuoteProject[]> {
    const response = await apiClient.get<QuoteProject[]>('/quotes/projects');
    return response.data;
  },

  async getProject(projectId: number): Promise<QuoteProject> {
    const response = await apiClient.get<QuoteProject>(`/quotes/projects/${projectId}`);
    return response.data;
  },

  async createProject(data: { project_name: string; client_name?: string; notes?: string }): Promise<QuoteProject> {
    const response = await apiClient.post<QuoteProject>('/quotes/projects', data);
    return response.data;
  },

  async updateProject(projectId: number, data: Partial<QuoteProject>): Promise<QuoteProject> {
    const response = await apiClient.put<QuoteProject>(`/quotes/projects/${projectId}`, data);
    return response.data;
  },

  async deleteProject(projectId: number): Promise<{ message: string }> {
    const response = await apiClient.delete<{ message: string }>(`/quotes/projects/${projectId}`);
    return response.data;
  },

  async addItem(projectId: number, item: Partial<QuoteItem>): Promise<QuoteProject> {
    const response = await apiClient.post<QuoteProject>(`/quotes/projects/${projectId}/items`, item);
    return response.data;
  },

  async updateItem(projectId: number, itemId: number, data: Partial<QuoteItem>): Promise<QuoteProject> {
    const response = await apiClient.put<QuoteProject>(`/quotes/projects/${projectId}/items/${itemId}`, data);
    return response.data;
  },

  async deleteItem(projectId: number, itemId: number): Promise<QuoteProject> {
    const response = await apiClient.delete<QuoteProject>(`/quotes/projects/${projectId}/items/${itemId}`);
    return response.data;
  },

  async exportExcel(projectId: number, filename = 'Cotizacion.xlsx'): Promise<void> {
    const response = await apiClient.get(`/quotes/projects/${projectId}/export/excel`, {
      responseType: 'blob'
    });
    const blob = new Blob([response.data], { 
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
    });
    const downloadUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(downloadUrl);
  }
};

