import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { waNumber } from '../wa';

const STATUS_LABELS: Record<string, string> = {
  new: 'جديد',
  printing: 'قيد الطباعة',
  ready: 'جاهز',
  delivered: 'تم التسليم',
  canceled: 'ملغي',
};
const STATUS_COLORS: Record<string, string> = {
  new: 'bg-blue-100 text-blue-800',
  printing: 'bg-amber-100 text-amber-800',
  ready: 'bg-emerald-100 text-emerald-800',
  delivered: 'bg-slate-200 text-slate-600',
  canceled: 'bg-red-100 text-red-700',
};

export default function Admin() {
  const [token, setToken] = useState(() => sessionStorage.getItem('admin_token') || '');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [orders, setOrders] = useState<any[]>([]);
  const [filter, setFilter] = useState('');
  const [tab, setTab] = useState<'orders' | 'prices'>('orders');
  const [rates, setRates] = useState<Record<string, string>>({});
  const [shopOpen, setShopOpen] = useState(true);
  const [savedMsg, setSavedMsg] = useState('');

  const load = useCallback(
    async (t = token, f = filter) => {
      if (!t) return;
      try {
        const res = await api.adminOrders(t, f || undefined);
        setOrders(res.orders);
      } catch (e: any) {
        if (e.status === 401) {
          sessionStorage.removeItem('admin_token');
          setToken('');
        }
      }
    },
    [token, filter]
  );

  const loadConfig = useCallback(async () => {
    try {
      const cfg = await api.config();
      setRates({
        rate_bw_a4: String(cfg.rates.rate_bw_a4 ?? ''),
        rate_color_a4: String(cfg.rates.rate_color_a4 ?? ''),
        rate_bw_a3: String(cfg.rates.rate_bw_a3 ?? ''),
        rate_color_a3: String(cfg.rates.rate_color_a3 ?? ''),
      });
      setShopOpen(cfg.shop_open);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    load();
    loadConfig();
  }, [load, loadConfig]);

  const login = async () => {
    setLoginError('');
    try {
      const res = await api.login(password);
      sessionStorage.setItem('admin_token', res.token);
      setToken(res.token);
    } catch {
      setLoginError('كلمة السر غير صحيحة');
    }
  };

  const setStatus = async (code: string, status: string) => {
    await api.updateOrder(token, code, { status });
    load();
  };

  const setPrice = async (code: string, final_price: string) => {
    const p = parseFloat(final_price);
    if (!Number.isFinite(p)) return;
    await api.updateOrder(token, code, { final_price: p });
    load();
  };

  const downloadFile = async (code: string) => {
    const res = await fetch(api.fileUrl(code), { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${code}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const saveRates = async () => {
    setSavedMsg('');
    await api.updateRates(token, {
      rate_bw_a4: parseFloat(rates.rate_bw_a4),
      rate_color_a4: parseFloat(rates.rate_color_a4),
      rate_bw_a3: parseFloat(rates.rate_bw_a3),
      rate_color_a3: parseFloat(rates.rate_color_a3),
      shop_open: shopOpen,
    });
    setSavedMsg('اتحفظ ✅');
    setTimeout(() => setSavedMsg(''), 3000);
  };

  const removeFile = async (code: string) => {
    if (!confirm('مسح الملف المرفوع للطلب ده؟ (سجل الطلب هيفضل)')) return;
    await api.deleteFile(token, code);
    load();
  };

  if (!token) {
    return (
      <div className="min-h-screen grid place-items-center px-4">
        <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-sm border border-slate-100">
          <h1 className="text-xl font-extrabold mb-6 text-center">لوحة تحكم المكتبة</h1>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && login()}
            placeholder="كلمة السر"
            className="w-full rounded-lg border border-slate-300 p-3 mb-3"
          />
          {loginError && <p className="text-red-600 text-sm mb-3">{loginError}</p>}
          <button onClick={login} className="w-full rounded-xl bg-slate-800 py-3 font-bold text-white hover:bg-slate-900">
            دخول
          </button>
          <Link to="/" className="block text-center text-sm text-slate-500 mt-4 hover:underline">
            رجوع للموقع
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <header className="bg-white border-b border-slate-200">
        <div className="mx-auto max-w-5xl px-4 py-4 flex items-center justify-between">
          <h1 className="text-lg font-extrabold text-emerald-800">لوحة تحكم مكتبة السامي</h1>
          <div className="flex gap-3 text-sm font-bold">
            <button onClick={() => setTab('orders')} className={tab === 'orders' ? 'text-emerald-700' : 'text-slate-500'}>
              الطلبات
            </button>
            <button onClick={() => setTab('prices')} className={tab === 'prices' ? 'text-emerald-700' : 'text-slate-500'}>
              الأسعار والإعدادات
            </button>
            <button
              onClick={() => {
                sessionStorage.removeItem('admin_token');
                setToken('');
              }}
              className="text-red-500"
            >
              خروج
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        {tab === 'orders' && (
          <>
            <div className="flex flex-wrap gap-2 mb-4">
              {['', 'new', 'printing', 'ready', 'delivered', 'canceled'].map((s) => (
                <button
                  key={s}
                  onClick={() => {
                    setFilter(s);
                    load(token, s);
                  }}
                  className={`rounded-full px-4 py-1.5 text-sm font-bold ${
                    filter === s ? 'bg-slate-800 text-white' : 'bg-white border border-slate-300'
                  }`}
                >
                  {s === '' ? 'الكل' : STATUS_LABELS[s]}
                </button>
              ))}
              <button onClick={() => load()} className="mr-auto rounded-full px-4 py-1.5 text-sm font-bold bg-white border border-slate-300">
                تحديث 🔄
              </button>
            </div>

            {orders.length === 0 && <p className="text-center text-slate-500 py-10">مفيش طلبات هنا</p>}

            <div className="space-y-3">
              {orders.map((o) => (
                <div key={o.code} className="rounded-xl bg-white border border-slate-100 shadow-sm p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-3">
                      <span className="font-extrabold" dir="ltr">{o.code}</span>
                      <span className={`rounded-full px-3 py-0.5 text-xs font-bold ${STATUS_COLORS[o.status]}`}>
                        {STATUS_LABELS[o.status]}
                      </span>
                      {!!o.pages_estimated && <span className="text-xs text-amber-600">عدد الصفحات تقديري</span>}
                    </div>
                    <span className="text-xs text-slate-400" dir="ltr">{o.created_at}</span>
                  </div>
                  <div className="text-sm text-slate-600 mb-3">
                    <b className="text-slate-800">{o.customer_name}</b> — <span dir="ltr">{o.phone}</span>
                    <br />
                    {o.size} / {o.color === 'bw' ? 'أبيض وأسود' : 'ألوان'} / {o.pages} صفحة × {o.copies} نسخة
                    {o.duplex ? ' / وجهين' : ''} — {o.file_name} ({(o.file_size / 1024 / 1024).toFixed(2)} ميجا)
                    {o.notes && (
                      <>
                        <br />
                        ملاحظات: {o.notes}
                      </>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={o.status}
                      onChange={(e) => setStatus(o.code, e.target.value)}
                      className="rounded-lg border border-slate-300 p-2 text-sm font-bold"
                    >
                      {Object.entries(STATUS_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>{v}</option>
                      ))}
                    </select>
                    <input
                      type="number"
                      placeholder={`سعر نهائي (تقديري ${o.est_price})`}
                      defaultValue={o.final_price ?? ''}
                      onBlur={(e) => e.target.value && setPrice(o.code, e.target.value)}
                      className="w-44 rounded-lg border border-slate-300 p-2 text-sm"
                      dir="ltr"
                    />
                    <button onClick={() => downloadFile(o.code)} className="rounded-lg bg-slate-800 px-3 py-2 text-sm font-bold text-white">
                      تحميل الملف ⬇️
                    </button>
                    <a
                      href={`https://wa.me/${waNumber(o.phone)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg bg-green-600 px-3 py-2 text-sm font-bold text-white"
                    >
                      واتساب الزبون
                    </a>
                    {o.file_name && (
                      <button onClick={() => removeFile(o.code)} className="rounded-lg border border-red-300 px-3 py-2 text-sm font-bold text-red-600">
                        مسح الملف
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {tab === 'prices' && (
          <div className="max-w-md mx-auto rounded-2xl bg-white p-6 shadow-sm border border-slate-100 space-y-4">
            <h2 className="font-extrabold">أسعار الصفحة (جنيه)</h2>
            <p className="text-xs text-slate-500">الأسعار الحالية استرشادية — عدّلها بأسعارك الحقيقية قبل ما تعتمد على تقدير الموقع.</p>
            {(
              [
                ['rate_bw_a4', 'A4 أبيض وأسود'],
                ['rate_color_a4', 'A4 ألوان'],
                ['rate_bw_a3', 'A3 أبيض وأسود'],
                ['rate_color_a3', 'A3 ألوان'],
              ] as const
            ).map(([k, label]) => (
              <div key={k} className="flex items-center justify-between gap-3">
                <label className="font-bold text-sm">{label}</label>
                <input
                  type="number"
                  step="0.25"
                  min="0"
                  value={rates[k] ?? ''}
                  onChange={(e) => setRates({ ...rates, [k]: e.target.value })}
                  className="w-28 rounded-lg border border-slate-300 p-2 text-center"
                  dir="ltr"
                />
              </div>
            ))}
            <label className="flex items-center gap-2 font-bold cursor-pointer pt-2 border-t border-slate-100">
              <input type="checkbox" checked={shopOpen} onChange={(e) => setShopOpen(e.target.checked)} className="h-5 w-5 accent-emerald-600" />
              استقبال طلبات أونلاين مفتوح
            </label>
            <button onClick={saveRates} className="w-full rounded-xl bg-emerald-600 py-3 font-bold text-white hover:bg-emerald-700">
              حفظ
            </button>
            {savedMsg && <p className="text-center text-emerald-700 font-bold">{savedMsg}</p>}
          </div>
        )}
      </main>
    </div>
  );
}

