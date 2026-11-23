import { Hono } from 'hono';
import { cors } from 'hono/cors';

type Bindings = {
  DB: D1Database;
  FILES: KVNamespace;
  ADMIN_PASSWORD: string;
  AUTH_SECRET: string;
  SHOP_NAME: string;
  SHOP_PHONE_CALLS_1: string;
  SHOP_PHONE_CALLS_2: string;
  SHOP_WHATSAPP: string;
  ALLOWED_ORIGIN: string;
};

const app = new Hono<{ Bindings: Bindings }>();

const MAX_FILE_BYTES = 20 * 1024 * 1024; // 20 MB
const RATE_KEYS = ['rate_bw_a4', 'rate_color_a4', 'rate_bw_a3', 'rate_color_a3'] as const;
const STATUSES = ['new', 'printing', 'ready', 'delivered', 'canceled'] as const;

app.use('*', async (c, next) => {
  const origin = c.env.ALLOWED_ORIGIN || '*';
  return cors({
    origin: origin === '*' ? '*' : [origin, 'http://localhost:5173'],
    allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'Authorization'],
    maxAge: 86400,
  })(c, next);
});

// ---------- helpers ----------

function normalizePhone(p: string): string {
  const digits = (p || '').replace(/\D/g, '');
  // Compare on the last 10 digits so 0100..., +20100... and 20100... all match.
  return digits.slice(-10);
}

function randomCode(): string {
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no ambiguous chars
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let out = '';
  for (const b of bytes) out += alphabet[b % alphabet.length];
  return `S-${out}`;
}

async function hmacSha256Hex(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function base64url(s: string): string {
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function unbase64url(s: string): string {
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  return atob(s);
}

async function issueToken(secret: string): Promise<string> {
  const payload = base64url(JSON.stringify({ exp: Date.now() + 12 * 60 * 60 * 1000 }));
  const sig = await hmacSha256Hex(secret, payload);
  return `${payload}.${sig}`;
}

async function verifyToken(secret: string, token: string): Promise<boolean> {
  const [payload, sig] = (token || '').split('.');
  if (!payload || !sig) return false;
  const expected = await hmacSha256Hex(secret, payload);
  if (expected !== sig) return false;
  try {
    const { exp } = JSON.parse(unbase64url(payload));
    return typeof exp === 'number' && Date.now() < exp;
  } catch {
    return false;
  }
}

async function requireAdmin(c: any): Promise<Response | null> {
  const header = c.req.header('Authorization') || '';
  const token = header.replace(/^Bearer\s+/i, '');
  if (!token || !(await verifyToken(c.env.AUTH_SECRET, token))) {
    return c.json({ error: 'unauthorized' }, 401);
  }
  return null;
}

async function getSettings(db: D1Database): Promise<Record<string, string>> {
  const { results } = await db.prepare('SELECT key, value FROM settings').all();
  const out: Record<string, string> = {};
  for (const row of results as any[]) out[row.key] = row.value;
  return out;
}

function rateFor(settings: Record<string, string>, size: string, color: string): number {
  const key = `rate_${color === 'color' ? 'color' : 'bw'}_${size === 'A3' ? 'a3' : 'a4'}`;
  const v = parseFloat(settings[key] || '0');
  return Number.isFinite(v) ? v : 0;
}

// Count pages with a tolerant regex over the raw bytes decoded as latin1.
// Works for typical exported PDFs; flagged as an estimate for the shop to confirm.
function estimatePdfPages(buf: ArrayBuffer): number {
  const bytes = new Uint8Array(buf).subarray(0, 5 * 1024 * 1024);
  let s = '';
  const CHUNK = 65536;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    s += String.fromCharCode(...bytes.subarray(i, Math.min(i + CHUNK, bytes.length)));
  }
  const matches = s.match(/\/Type\s*\/Page[^s]/g);
  return matches ? matches.length : 0;
}

// ---------- public routes ----------

app.get('/api/health', (c) => c.json({ ok: true }));

app.get('/api/config', async (c) => {
  const settings = await getSettings(c.env.DB);
  const rates: Record<string, number> = {};
  for (const k of RATE_KEYS) rates[k] = parseFloat(settings[k] || '0');
  return c.json({
    shop_name: c.env.SHOP_NAME,
    calls: [c.env.SHOP_PHONE_CALLS_1, c.env.SHOP_PHONE_CALLS_2].filter(Boolean),
    whatsapp: c.env.SHOP_WHATSAPP || '',
    shop_open: settings.shop_open !== '0',
    rates,
    prices_are_samples: true,
    max_file_mb: MAX_FILE_BYTES / (1024 * 1024),
  });
});

app.post('/api/orders', async (c) => {
  const settings = await getSettings(c.env.DB);
  if (settings.shop_open === '0') {
    return c.json({ error: 'shop_closed' }, 503);
  }

  const form = await c.req.parseBody();
  const file = form['file'];
  if (!(file instanceof File)) return c.json({ error: 'file_required' }, 400);
  if (file.size === 0) return c.json({ error: 'file_empty' }, 400);
  if (file.size > MAX_FILE_BYTES) return c.json({ error: 'file_too_large' }, 413);

  const buf = await file.arrayBuffer();
  const head = new Uint8Array(buf.slice(0, 5));
  const isPdf = head[0] === 0x25 && head[1] === 0x50 && head[2] === 0x44 && head[3] === 0x46 && head[4] === 0x2d; // %PDF-
  if (!isPdf) return c.json({ error: 'pdf_only' }, 415);

  const name = String(form['customer_name'] || '').trim();
  const phone = String(form['phone'] || '').trim();
  const notes = String(form['notes'] || '').slice(0, 500);
  const size = String(form['size'] || 'A4');
  const color = String(form['color'] || 'bw');
  const copies = Math.max(1, Math.min(1000, parseInt(String(form['copies'] || '1'), 10) || 1));
  const duplex = String(form['duplex'] || '0') === '1' ? 1 : 0;

  if (!name || name.length > 100) return c.json({ error: 'name_required' }, 400);
  if (normalizePhone(phone).length < 10) return c.json({ error: 'phone_invalid' }, 400);
  if (!['A4', 'A3'].includes(size)) return c.json({ error: 'size_invalid' }, 400);
  if (!['bw', 'color'].includes(color)) return c.json({ error: 'color_invalid' }, 400);

  const estimatedPages = estimatePdfPages(buf);
  let pages = estimatedPages;
  const clientPages = parseInt(String(form['pages'] || ''), 10);
  let pagesEstimated = 0;
  if (clientPages && clientPages > 0 && clientPages <= 5000) {
    pages = clientPages;
  } else if (estimatedPages === 0) {
    pages = 1;
    pagesEstimated = 1;
  }

  const rate = rateFor(settings, size, color);
  const estPrice = Math.round(pages * copies * rate * 100) / 100;

  // Unguessable code; retry on the (astronomically unlikely) collision.
  let code = randomCode();
  for (let i = 0; i < 3; i++) {
    const existing = await c.env.DB.prepare('SELECT 1 FROM orders WHERE code = ?').bind(code).first();
    if (!existing) break;
    code = randomCode();
  }

  const fileKey = `orders/${code}/${crypto.randomUUID()}.pdf`;
  await c.env.FILES.put(fileKey, buf, {
    metadata: { name: (file.name || 'document.pdf').slice(0, 200), size: file.size },
  });

  await c.env.DB.prepare(
    `INSERT INTO orders (code, customer_name, phone, notes, file_key, file_name, file_size, pages, pages_estimated, size, color, copies, duplex, est_price)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(code, name, phone, notes, fileKey, (file.name || 'document.pdf').slice(0, 200), file.size, pages, pagesEstimated, size, color, copies, duplex, estPrice)
    .run();

  return c.json({ code, est_price: estPrice, pages, pages_estimated: !!pagesEstimated });
});

app.get('/api/track', async (c) => {
  const code = (c.req.query('code') || '').trim().toUpperCase();
  const phone = normalizePhone(c.req.query('phone') || '');
  if (!code || phone.length < 10) return c.json({ error: 'code_and_phone_required' }, 400);

  const order: any = await c.env.DB.prepare(
    'SELECT code, customer_name, phone, pages, size, color, copies, duplex, est_price, final_price, status, created_at FROM orders WHERE code = ?'
  )
    .bind(code)
    .first();
  if (!order || normalizePhone(order.phone) !== phone) {
    // Same response either way so codes cannot be enumerated.
    return c.json({ error: 'not_found' }, 404);
  }
  const { phone: _p, ...pub } = order;
  return c.json(pub);
});

// ---------- admin routes ----------

app.post('/api/admin/login', async (c) => {
  const body = await c.req.json().catch(() => ({} as any));
  const password = String((body as any).password || '');
  if (!c.env.ADMIN_PASSWORD || password !== c.env.ADMIN_PASSWORD) {
    return c.json({ error: 'invalid_credentials' }, 401);
  }
  return c.json({ token: await issueToken(c.env.AUTH_SECRET) });
});

app.get('/api/admin/orders', async (c) => {
  const denied = await requireAdmin(c);
  if (denied) return denied;
  const status = c.req.query('status');
  let sql = 'SELECT id, code, customer_name, phone, notes, file_name, file_size, pages, pages_estimated, size, color, copies, duplex, est_price, final_price, status, created_at FROM orders';
  const params: any[] = [];
  if (status && (STATUSES as readonly string[]).includes(status)) {
    sql += ' WHERE status = ?';
    params.push(status);
  }
  sql += ' ORDER BY created_at DESC LIMIT 200';
  const { results } = await c.env.DB.prepare(sql).bind(...params).all();
  return c.json({ orders: results });
});

app.patch('/api/admin/orders/:code', async (c) => {
  const denied = await requireAdmin(c);
  if (denied) return denied;
  const code = c.req.param('code');
  const body = await c.req.json().catch(() => ({} as any));

  const sets: string[] = [];
  const params: any[] = [];
  if (typeof (body as any).status === 'string') {
    if (!(STATUSES as readonly string[]).includes((body as any).status)) {
      return c.json({ error: 'status_invalid' }, 400);
    }
    sets.push('status = ?');
    params.push((body as any).status);
  }
  if ((body as any).final_price !== undefined) {
    const p = parseFloat(String((body as any).final_price));
    if (!Number.isFinite(p) || p < 0 || p > 1_000_000) return c.json({ error: 'price_invalid' }, 400);
    sets.push('final_price = ?');
    params.push(p);
  }
  if (!sets.length) return c.json({ error: 'nothing_to_update' }, 400);

  sets.push("updated_at = datetime('now')");
  const res = await c.env.DB.prepare(`UPDATE orders SET ${sets.join(', ')} WHERE code = ?`)
    .bind(...params, code)
    .run();
  if (!res.meta.changes) return c.json({ error: 'not_found' }, 404);
  return c.json({ ok: true });
});

app.get('/api/admin/orders/:code/file', async (c) => {
  const denied = await requireAdmin(c);
  if (denied) return denied;
  const code = c.req.param('code');
  const order: any = await c.env.DB.prepare('SELECT file_key, file_name FROM orders WHERE code = ?').bind(code).first();
  if (!order || !order.file_key) return c.json({ error: 'not_found' }, 404);
  let obj: ArrayBuffer | null = null;
  try {
    obj = await c.env.FILES.get(order.file_key, 'arrayBuffer');
  } catch {
    obj = null;
  }
  if (!obj) return c.json({ error: 'file_missing' }, 404);
  return new Response(obj, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(order.file_name || 'document.pdf')}`,
      'Cache-Control': 'private, no-store',
    },
  });
});

// Delete the stored file once the order is done, to free space. Order row stays.
app.delete('/api/admin/orders/:code/file', async (c) => {
  const denied = await requireAdmin(c);
  if (denied) return denied;
  const code = c.req.param('code');
  const order: any = await c.env.DB.prepare('SELECT file_key FROM orders WHERE code = ?').bind(code).first();
  if (!order) return c.json({ error: 'not_found' }, 404);
  await c.env.FILES.delete(order.file_key);
  await c.env.DB.prepare("UPDATE orders SET file_key = '', updated_at = datetime('now') WHERE code = ?").bind(code).run();
  return c.json({ ok: true });
});

app.put('/api/admin/rates', async (c) => {
  const denied = await requireAdmin(c);
  if (denied) return denied;
  const body = await c.req.json().catch(() => ({} as any));
  const stmts: D1PreparedStatement[] = [];
  for (const k of RATE_KEYS) {
    if ((body as any)[k] !== undefined) {
      const v = parseFloat(String((body as any)[k]));
      if (!Number.isFinite(v) || v < 0 || v > 10000) return c.json({ error: 'rate_invalid', key: k }, 400);
      stmts.push(c.env.DB.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').bind(k, String(v)));
    }
  }
  if ((body as any).shop_open !== undefined) {
    const v = (body as any).shop_open ? '1' : '0';
    stmts.push(c.env.DB.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').bind('shop_open', v));
  }
  if (!stmts.length) return c.json({ error: 'nothing_to_update' }, 400);
  await c.env.DB.batch(stmts);
  return c.json({ ok: true });
});

export default app;
