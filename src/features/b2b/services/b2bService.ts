import { apiClient } from '../../../core/api/apiClient';
import type { B2BFilePreview, B2BColumnMapping, B2BImportRecord } from '../types';

export const b2bService = {
  /**
   * Previsualiza un archivo .xlsx o .csv y analiza sus columnas.
   */
  async previewFile(file: File): Promise<B2BFilePreview> {
    const formData = new FormData();
    formData.append('file', file);

    const response = await apiClient.post<B2BFilePreview>('/b2b/preview', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  /**
   * Ejecuta la ingesta e importación masiva del archivo B2B.
   */
  async importList(
    file: File,
    vendorId: number,
    mapping: B2BColumnMapping,
    defaultCurrency: string = 'USD'
  ): Promise<B2BImportRecord> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('vendor_id', vendorId.toString());
    formData.append('mapping_json', JSON.stringify(mapping));
    formData.append('default_currency', defaultCurrency);

    const response = await apiClient.post<B2BImportRecord>('/b2b/import', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  /**
   * Obtiene el historial de archivos mayoristas importados.
   */
  async getHistory(): Promise<B2BImportRecord[]> {
    const response = await apiClient.get<B2BImportRecord[]>('/b2b/history');
    return response.data;
  },

  /**
   * Genera la URL de descarga del archivo original guardado en el servidor.
   */
  getDownloadUrl(importId: number): string {
    const base = apiClient.defaults.baseURL || 'http://127.0.0.1:8000/api';
    return `${base}/b2b/imports/${importId}/download`;
  }
};
