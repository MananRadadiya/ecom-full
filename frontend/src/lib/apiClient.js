const getApiBaseUrl = () => {
  // Server-side (SSR) always needs the absolute backend URL
  if (typeof window === 'undefined') {
    return 'http://localhost:5000/api/v1';
  }
  // Client-side: use NEXT_PUBLIC_API_URL (relative in production, absolute in dev)
  return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';
};

const API_BASE_URL = getApiBaseUrl();

// ─── transformer ───
function snakeToCamel(str) {
  if (str === '_id') return '_id';
  return str.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
}

function transformKeys(obj) {
  if (Array.isArray(obj)) return obj.map(transformKeys);
  if (obj !== null && typeof obj === 'object' && !(obj instanceof Date)) {
    return Object.fromEntries(
      Object.entries(obj).map(([k, v]) => [snakeToCamel(k), transformKeys(v)])
    );
  }
  return obj;
}


class HttpClient {
  constructor(baseURL) {
    this.baseURL = baseURL;
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      credentials: 'include',
      ...options,
    };

    if (options.body instanceof FormData) {
      delete config.headers['Content-Type'];
    }

    try {
      const response = await fetch(url, config);

      if (response.status === 401 && !options._retried) {
        if (!endpoint.includes('/auth/login')) {
          const refreshed = await this.refreshToken();
          if (refreshed) {
            return this.request(endpoint, { ...options, _retried: true });
          }
          if (!endpoint.includes('/auth/me')) {
            if (typeof window !== 'undefined') window.location.href = '/login?expired=true';
            return null;
          }
        }
      }

      const data = await response.json();

      if (!response.ok) {
        const error = new Error(data.message || 'Something went wrong');
        error.status = response.status;
        error.errors = data.errors || [];
        throw error;
      }

      // Transform snake_case keys to camelCase
      return transformKeys(data);
    } catch (error) {
      if (error.status) throw error;
      const networkError = new Error('Network error. Please check your connection.');
      networkError.status = 0;
      throw networkError;
    }
  }

  async refreshToken() {
    if (!document.cookie.split(';').some(c => c.trim().startsWith('isLoggedIn='))) return false;
    try {
      const response = await fetch(`${this.baseURL}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  get(endpoint, params = {}) {
    const filtered = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
    );
    const query = new URLSearchParams(filtered).toString();
    const url = query ? `${endpoint}?${query}` : endpoint;
    return this.request(url, { method: 'GET' });
  }

  post(endpoint, body) {
    const isFormData = body instanceof FormData;
    return this.request(endpoint, {
      method: 'POST',
      body: isFormData ? body : JSON.stringify(body),
    });
  }

  put(endpoint, body) {
    const isFormData = body instanceof FormData;
    return this.request(endpoint, {
      method: 'PUT',
      body: isFormData ? body : JSON.stringify(body),
    });
  }

  patch(endpoint, body) {
    return this.request(endpoint, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  }

  delete(endpoint) {
    return this.request(endpoint, { method: 'DELETE' });
  }
}


const apiClient = new HttpClient(API_BASE_URL);
export default apiClient;
