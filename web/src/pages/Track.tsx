import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, TrackedOrder } from '../api';

const STATUS_FLOW: { key: TrackedOrder['status']; label: string; icon: string }[] = [
  { key: 'new', label: 'الطلب وصل', icon: '📥' },
  { key: 'printing', label: 'قيد الطباعة', icon: '🖨️' },
  { key: 'ready', label: 'جاهز للاستلام', icon: '🎉' },
  { key: 'delivered', label: 'تم التسليم', icon: '✅' },
];

export default function Track() {
  const [params] = useSearchParams();
  const [code, setCode] = useState(params.get('code') || '');
  const [phone, setPhone] = useState('');
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const search = async (c = code, p = phone) => {
    if (!c.trim() || !p.trim()) return;
    setBusy(true);
    setError('');
    setOrder(null);
    try {
      setOrder(await api.track(c.trim(), p.trim()));
    } catch (e: any) {
      setError(e.message === 'not_found' ? 'الكود أو رقم الموبايل غير صحيح' : 'حصل خطأ، حاول تاني');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (params.get('code') && phone) search();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeIdx = order ? STATUS_FLOW.findIndex((s) => s.key === order.status) : -1;

  return (
    <div className="min-h-screen">
      <header className="bg-white border-b border-slate-200">
        <div className="mx-auto max-w-3xl px-4 py-4 flex items-center justify-between">
          <Link to="/" className="text-xl font-extrabold text-emerald-800">مكتبة السامي</Link>
          <Link to="/" className="text-sm font-bold text-slate-600 hover:text-emerald-700">طلب جديد</Link>
        </div>
      </header>
      <main className="mx-auto max-w-lg px-4 py-10">
        <h2 className="text-2xl font-extrabold mb-6 text-center">تتبع طلبك</h2>
        <div className="rounded-2xl bg-white p-6 shadow-sm border border-slate-100 space-y-4">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="كود الطلب (مثال: S-ABC123)"
            className="w-full rounded-lg border border-slate-300 p-3 text-center font-bold"
            dir="ltr"
          />
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="رقم الموبايل اللي اتطلب بيه"
            className="w-full rounded-lg border border-slate-300 p-3 text-center"
            dir="ltr"
            inputMode="tel"
          />
          {error && <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-red-700 text-sm">{error}</div>}
          <button
            onClick={() => search()}
            disabled={busy || !code.trim() || !phone.trim()}
            className="w-full rounded-xl bg-emerald-600 py-3 font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {busy ? 'بنبحث…' : 'تابع الطلب'}
          </button>
        </div>

        {order && (
          <div className="mt-6 rounded-2xl bg-white p-6 shadow-sm border border-slate-100">
            {order.status === 'canceled' ? (
              <div className="text-center">
                <div className="text-4xl mb-2">❌</div>
                <p className="font-bold text-red-600">الطلب متلغي — كلم المكتبة لو عندك استفسار</p>
              </div>
            ) : (
              <div className="flex justify-between mb-6">
                {STATUS_FLOW.map((s, i) => (
                  <div key={s.key} className="flex-1 text-center">
                    <div
                      className={`mx-auto mb-1 h-10 w-10 rounded-full grid place-items-center text-lg ${
                        i <= activeIdx ? 'bg-emerald-600' : 'bg-slate-200 grayscale opacity-50'
                      }`}
                    >
                      {s.icon}
                    </div>
                    <div className={`text-xs ${i <= activeIdx ? 'font-bold text-emerald-700' : 'text-slate-400'}`}>{s.label}</div>
                  </div>
                ))}
              </div>
            )}
            <div className="rounded-xl bg-slate-50 p-4 text-sm space-y-1">
              <Row k="كود الطلب" v={order.code} ltr />
              <Row k="الاسم" v={order.customer_name} />
              <Row k="الصفحات" v={`${order.pages} × ${order.copies} نسخة`} />
              <Row k="المواصفات" v={`${order.size} — ${order.color === 'bw' ? 'أبيض وأسود' : 'ألوان'}${order.duplex ? ' — وجهين' : ''}`} />
              <Row
                k={order.final_price !== null ? 'السعر النهائي' : 'السعر التقديري'}
                v={`${order.final_price ?? order.est_price} جنيه`}
              />
            </div>
            <p className="text-xs text-slate-400 mt-3 text-center">الاستلام من المحل — هنكلمك لما الطلب يجهز</p>
          </div>
        )}
      </main>
    </div>
  );
}

function Row({ k, v, ltr }: { k: string; v: string; ltr?: boolean }) {
  return (
    <div className="flex justify-between">
      <span className="text-slate-500">{k}</span>
      <span className="font-bold" dir={ltr ? 'ltr' : 'rtl'}>{v}</span>
    </div>
  );
}
