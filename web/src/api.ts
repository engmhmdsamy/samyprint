const API_BASE: string = (import.meta as any).env?.VITE_API_URL || '';

export type Config = {
  shop_name: string;
  calls: string[];
  whatsapp: string;
  shop_open: boolean;
  rates: Record<string, number>;
  prices_are_samples: boolean;
  max_file_mb: number;
};

export type OrderResult = {
  code: string;
  est_price: number;
  pages: number;
  pages_estimated: boolean;
};

export type TrackedOrder = {
  code: string;
  customer_name: string;
  pages: number;
  size: string;
  color: string;
  copies: number;
  duplex: number;
  est_price: number;
  final_price: number | null;
  status: 'new' | 'printing' | 'ready' | 'delivered' | 'canceled';
  created_at: string;
};

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error((data as any).error || 'request_failed'), { status: res.status });
  return data as T;
}

export const api = {
  config: () => req<Config>('/api/config'),
  track: (code: string, phone: string) =>
    req<TrackedOrder>(`/api/track?code=${encodeURIComponent(code)}&phone=${encodeURIComponent(phone)}`),
  createOrder: (form: FormData) => req<OrderResult>('/api/orders', { method: 'POST', body: form }),
  login: (password: string) =>
    req<{ token: string }>('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    }),
  adminOrders: (token: string, status?: string) =>
    req<{ orders: any[] }>(`/api/admin/orders${status ? `?status=${status}` : ''}`, {
      headers: { Authorization: `Bearer ${token}` },
    }),
  updateOrder: (token: string, code: string, patch: any) =>
    req<{ ok: true }>(`/api/admin/orders/${encodeURIComponent(code)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(patch),
    }),
  updateRates: (token: string, body: any) =>
    req<{ ok: true }>('/api/admin/rates', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    }),
  deleteFile: (token: string, code: string) =>
    req<{ ok: true }>(`/api/admin/orders/${encodeURIComponent(code)}/file`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }),
  fileUrl: (code: string) => `${API_BASE}/api/admin/orders/${encodeURIComponent(code)}/file`,
};

