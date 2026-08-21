let API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

// If accessing via a local network IP, rewrite localhost to match the current hostname 
// to prevent cross-origin cookie blocking (SameSite=Lax drops cookies across different hostnames)
if (typeof window !== 'undefined' && window.location.hostname !== 'localhost' && API_BASE_URL.includes('localhost')) {
  API_BASE_URL = API_BASE_URL.replace('localhost', window.location.hostname);
}

// ─── transformer ───
function snakeToCamel(str) {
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

/**
 * API client for the Admin Dashboard.
 * Handles authentication via httpOnly cookies.
 */
class ApiClient {
  constructor(baseURL) {
    this.baseURL = baseURL;
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const config = {
      headers: {
        'Content-Type': 'application/json',
        'X-App-Source': 'admin',
        ...options.headers,
      },
      credentials: 'include', // Send cookies
      ...options,
    };

    // Remove Content-Type for FormData (let browser set multipart boundary)
    if (options.body instanceof FormData) {
      delete config.headers['Content-Type'];
    }

    try {
      const response = await fetch(url, config);

      // Handle 401 — redirect to login
      if (response.status === 401) {
        // Do not attempt to refresh if we already retried or if it's a login attempt
        if (!options._retried && !endpoint.includes('/auth/login')) {
          const refreshed = await this.refreshToken();
          if (refreshed) {
            // Retry original request
            return this.request(endpoint, { ...options, _retried: true });
          }
        }

        if (!endpoint.includes('/auth/me') && !endpoint.includes('/auth/login')) {
          window.location.href = '/login?expired=true';
          return null;
        }
        // If it's a login or auth check, throw the error so the caller can catch it
        const errorData = await response.json().catch(() => ({}));
        throw {
          status: 401,
          message: errorData.message || 'Invalid credentials or session expired',
          errors: errorData.errors || [],
        };
      }

      const data = await response.json();

      if (!response.ok) {
        throw {
          status: response.status,
          message: data.message || 'Something went wrong',
          errors: data.errors || [],
        };
      }

      // Transform snake_case keys to camelCase
      return transformKeys(data);
    } catch (error) {
      if (error.status) throw error;
      throw {
        status: 0,
        message: 'Network error. Please check your connection.',
        errors: [],
      };
    }
  }

  async refreshToken() {
    if (!document.cookie.split(';').some(c => c.trim().startsWith('admin_isLoggedIn='))) return false;
    try {
      const response = await fetch(`${this.baseURL}/auth/refresh`, {
        method: 'POST',
        headers: {
          'X-App-Source': 'admin'
        },
        credentials: 'include',
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  get(endpoint, params = {}) {
    const cleanParams = Object.fromEntries(Object.entries(params).filter(([_, v]) => v !== undefined));
    const query = new URLSearchParams(cleanParams).toString();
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

const apiClient = new ApiClient(API_BASE_URL);
export default apiClient;
