const API_BASE = import.meta.env.VITE_API_URL || '/api';

async function request(path, options = {}) {
  const token = localStorage.getItem('token');
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.message || 'Something went wrong. Please try again.');
    error.status = response.status;
    throw error;
  }

  return data;
}

export const authApi = {
  signup: (payload) =>
    request('/auth/signup', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  getMe: () => request('/auth/me'),
  updateInterests: (interests) =>
    request('/auth/interests', {
      method: 'PUT',
      body: JSON.stringify({ interests }),
    }),
};

export const eventsApi = {
  list: (params = {}) => {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '' && value !== 'All') {
        searchParams.set(key, value);
      }
    });
    const qs = searchParams.toString();
    return request(`/events${qs ? `?${qs}` : ''}`);
  },
  recommended: () => request('/events/recommended'),
  getById: (id) => request(`/events/${id}`),
  create: (payload) =>
    request('/events', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id, payload) =>
    request(`/events/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  remove: (id) => request(`/events/${id}`, { method: 'DELETE' }),
};

export const registrationsApi = {
  register: (eventId) =>
    request('/registrations', {
      method: 'POST',
      body: JSON.stringify({ eventId }),
    }),
  my: () => request('/registrations/my'),
  cancel: (id) => request(`/registrations/${id}/cancel`, { method: 'PATCH' }),
};

export const adminApi = {
  dashboard: () => request('/admin/dashboard'),
  registrations: (params = {}) => {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '' && value !== 'All') {
        searchParams.set(key, value);
      }
    });
    const qs = searchParams.toString();
    return request(`/admin/registrations${qs ? `?${qs}` : ''}`);
  },
};
