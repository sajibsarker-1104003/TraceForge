const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('tf_token');
}

export function setToken(token: string) {
  localStorage.setItem('tf_token', token);
}

export function clearToken() {
  localStorage.removeItem('tf_token');
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || `HTTP ${res.status}`);
  }

  return res.json();
}

export const api = {
  login: (email: string, password: string) =>
    request<{ accessToken: string; user: any }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  overview: (from?: string, to?: string) => {
    const params = new URLSearchParams();
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    return request<any>(`/metrics/overview?${params}`);
  },

  traces: (query: Record<string, string | number> = {}) => {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([k, v]) => {
      if (v !== '' && v !== undefined && v !== null) params.set(k, String(v));
    });
    return request<{ items: any[]; total: number }>(`/traces?${params}`);
  },

  trace: (id: string) => request<any>(`/traces/${id}`),

  datasets: () => request<any[]>('/evaluations/datasets'),
  runs: () => request<any[]>('/evaluations/runs'),
  run: (id: string) => request<any>(`/evaluations/runs/${id}`),

  listApiKeys: () => request<any[]>('/auth/api-keys'),
  createApiKey: (name: string) =>
    request<any>('/auth/api-keys', {
      method: 'POST',
      body: JSON.stringify({ name }),
    }),
  revokeApiKey: (id: string) =>
    request<any>(`/auth/api-keys/${id}`, { method: 'DELETE' }),
};
