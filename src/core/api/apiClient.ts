import axios from 'axios';

export const AUTH_TOKEN_KEY = 'cirion_auth_token';
export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(AUTH_TOKEN_KEY);
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    if (status === 401 && !error.config?.url?.includes('/auth/login')) {
      localStorage.removeItem(AUTH_TOKEN_KEY);
      window.dispatchEvent(new CustomEvent('cirion-auth-expired'));
    } else if (status === 403) {
      const detail =
        error.response?.data?.detail ||
        'Acceso denegado: tu rol actual no cuenta con permisos para esta acción.';
      window.dispatchEvent(new CustomEvent('cirion-permission-denied', { detail }));
    }
    return Promise.reject(error);
  }
);
