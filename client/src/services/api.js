import axios from 'axios';

let unauthorizedCallback = null;

/**
 * Register a handler to be invoked whenever an API response returns 401 Unauthorized.
 * Typically wired by AuthContext to clear client session state.
 */
export function registerUnauthorizedHandler(handler) {
  unauthorizedCallback = typeof handler === 'function' ? handler : null;
  return () => {
    if (unauthorizedCallback === handler) {
      unauthorizedCallback = null;
    }
  };
}

/**
 * Extract a normalized, human-readable error message from an Axios error.
 */
export function normalizeApiError(error) {
  if (!error) return 'An unexpected error occurred.';

  if (error.response) {
    const data = error.response.data;
    if (typeof data === 'string' && data.trim()) {
      return data;
    }
    if (data?.message) {
      return data.message;
    }
    if (data?.error) {
      return data.error;
    }
    if (Array.isArray(data?.errors) && data.errors.length > 0) {
      return data.errors.map((err) => err.message || String(err)).join(', ');
    }
    return `Request failed with status ${error.response.status}.`;
  }

  if (error.request) {
    return 'Unable to reach the server. Please check your connection or backend status.';
  }

  return error.message || 'An unexpected error occurred.';
}

const DEFAULT_API_URL = import.meta.env.PROD
  ? '/api'
  : 'http://localhost:5000/api';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || DEFAULT_API_URL,
  withCredentials: true,
  timeout: 15000,
});

api.interceptors.request.use(
  (config) => {
    config.headers = config.headers || {};
    config.headers['X-Requested-With'] = 'XMLHttpRequest';
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    if (status === 401 && unauthorizedCallback) {
      unauthorizedCallback(error);
    }

    const normalizedMessage = normalizeApiError(error);
    const enrichedError = error instanceof Error ? error : new Error(normalizedMessage);
    enrichedError.normalizedMessage = normalizedMessage;
    enrichedError.message = normalizedMessage;

    return Promise.reject(enrichedError);
  }
);

export default api;
