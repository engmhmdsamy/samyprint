import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, Config } from '../api';

const STEPS = ['الملف', 'المواصفات', 'بياناتك', 'تأكيد'];

export default function Home() {
  const [config, setConfig] = useState<Config | null>(null);
  const [step, setStep] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [size, setSize] = useState<'A4' | 'A3'>('A4');
  const [color, setColor] = useState<'bw' | 'color'>('bw');
  const [copies, setCopies] = useState(1);
  const [duplex, setDuplex] = useState(false);
  const [pages, setPages] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState<{ code: string; est: number } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api.config().then(setConfig).catch(() => setError('تعذر الاتصال بالخادم، حاول لاحقًا'));
  }, []);

  const rateKey = `rate_${color === 'color' ? 'color' : 'bw'}_${size === 'A3' ? 'a3' : 'a4'}`;
  const rate = config?.rates?.[rateKey] ?? 0;
  const pageCount = parseInt(pages, 10) || 0;
  const estimate = useMemo(
    () => (pageCount > 0 ? Math.round(pageCount * copies * rate * 100) / 100 : null),
    [pageCount, copies, rate]
  );

  const submit = async () => {
    if (!file || !name.trim() || !phone.trim()) return;
    setBusy(true);
    setError('');
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('customer_name', name.trim());
      form.append('phone', phone.trim());
      form.append('notes', notes);
      form.append('size', size);
      form.append('color', color);
      form.append('copies', String(copies));
      form.append('duplex', duplex ? '1' : '0');
      if (pageCount > 0) form.append('pages', String(pageCount));
      const res = await api.createOrder(form);
      setDone({ code: res.code, est: res.est_price });
    } catch (e: any) {
      const msgs: Record<string, string> = {
        pdf_only: 'الملف لازم يكون PDF',
        file_too_large: `حجم الملف أكبر من ${config?.max_file_mb ?? 20} ميجا`,
        phone_invalid: 'رقم الموبايل غير صحيح',
        shop_closed: 'المكتبة مش مستقبلة طلبات دلوقتي',
      };
      setError(msgs[e.message] || 'حصل خطأ، حاول تاني');
    } finally {
      setBusy(false);
    }
  };

  const wa = config?.whatsapp ? `https://wa.me/2${config.whatsapp}` : '';

  if (done) {
    return (
      <Shell config={config}>
        <div className="mx-auto max-w-lg rounded-2xl bg-white p-8 shadow-sm border border-slate-100 text-center">
          <div className="text-5xl mb-3">✅</div>
          <h2 className="text-2xl font-extrabold mb-2">طلبك وصل!</h2>
          <p className="text-slate-600 mb-1">كود التتبع بتاعك:</p>
          <p className="text-3xl font-extrabold tracking-widest text-emerald-700 mb-4" dir="ltr">{done.code}</p>
          <p className="text-slate-600 text-sm mb-6">
            السعر التقديري: <b>{done.est} جنيه</b> — السعر النهائي بيتحدد من المكتبة بعد مراجعة الملف.
          </p>
          <Link
            to={`/track?code=${done.code}`}
            className="block w-full rounded-xl bg-emerald-600 py-3 font-bold text-white hover:bg-emerald-700"
          >
            تابع حالة الطلب
          </Link>
          <p className="mt-4 text-xs text-slate-400">سجّل الكود ورقم موبايلك عشان تتابع الطلب</p>
        </div>
      </Shell>
    );
  }

  return (
    <Shell config={config}>
      {/* hero */}
      <div className="text-center mb-10">
        <h2 className="text-3xl md:text-4xl font-extrabold leading-snug">
          اطبع مستنداتك <span className="text-emerald-700">أونلاين</span>
        </h2>
        <p className="mt-3 text-slate-600 max-w-xl mx-auto">
          ارفع ملف الـ PDF، حدد مواصفات الطباعة، واستلم من المحل. من غير مكالمات ولا انتظار.
        </p>
      </div>

      {config && !config.shop_open && (
        <div className="mx-auto max-w-lg mb-6 rounded-xl bg-amber-50 border border-amber-200 p-4 text-center text-amber-800 font-bold">
          المكتبة مش مستقبلة طلبات أونلاين دلوقتي
        </div>
      )}

      {/* wizard */}
      <div className="mx-auto max-w-lg rounded-2xl bg-white p-6 shadow-sm border border-slate-100">
        {/* step indicator */}
        <div className="flex justify-between mb-6">
          {STEPS.map((s, i) => (
            <div key={s} className="flex-1 text-center">
              <div
                className={`mx-auto mb-1 h-8 w-8 rounded-full grid place-items-center text-sm font-bold ${
                  i <= step ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-500'
                }`}
              >
                {i + 1}
              </div>
              <div className={`text-xs ${i <= step ? 'text-emerald-700 font-bold' : 'text-slate-400'}`}>{s}</div>
            </div>
          ))}
        </div>

        {error && <div className="mb-4 rounded-lg bg-red-50 border border-red-200 p-3 text-red-700 text-sm">{error}</div>}

        {step === 0 && (
          <div>
            <button
              onClick={() => fileInput.current?.click()}
              className="w-full rounded-xl border-2 border-dashed border-slate-300 p-10 text-center hover:border-emerald-500 transition"
            >
              {file ? (
                <>
                  <div className="text-3xl mb-2">📄</div>
                  <div className="font-bold">{file.name}</div>
                  <div className="text-sm text-slate-500">{(file.size / 1024 / 1024).toFixed(2)} ميجا</div>
                </>
              ) : (
                <>
                  <div className="text-3xl mb-2">⬆️</div>
                  <div className="font-bold">اختار ملف PDF</div>
                  <div className="text-sm text-slate-500">بحد أقصى {config?.max_file_mb ?? 20} ميجا</div>
                </>
              )}
            </button>
            <input
              ref={fileInput}
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
            <Nav nextDisabled={!file} onNext={() => setStep(1)} />
          </div>
        )}

        {step === 1 && (
          <div className="space-y-5">
            <Field label="مقاس الورق">
              <div className="grid grid-cols-2 gap-2">
                {(['A4', 'A3'] as const).map((s) => (
                  <Choice key={s} active={size === s} onClick={() => setSize(s)} label={s} />
                ))}
              </div>
            </Field>
            <Field label="الألوان">
              <div className="grid grid-cols-2 gap-2">
                <Choice active={color === 'bw'} onClick={() => setColor('bw')} label="أبيض وأسود" />
                <Choice active={color === 'color'} onClick={() => setColor('color')} label="ألوان" />
              </div>
            </Field>
            <Field label="عدد النسخ">
              <input
                type="number"
                min={1}
                max={1000}
                value={copies}
                onChange={(e) => setCopies(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className="w-full rounded-lg border border-slate-300 p-3 text-center font-bold"
                dir="ltr"
              />
            </Field>
            <Field label="عدد صفحات الملف (لو تعرفه)">
              <input
                type="number"
                min={1}
                value={pages}
                onChange={(e) => setPages(e.target.value)}
                placeholder="هنحسبها تلقائي لو سيبتها فاضية"
                className="w-full rounded-lg border border-slate-300 p-3 text-center"
                dir="ltr"
              />
            </Field>
            <label className="flex items-center gap-2 font-bold cursor-pointer">
              <input type="checkbox" checked={duplex} onChange={(e) => setDuplex(e.target.checked)} className="h-5 w-5 accent-emerald-600" />
              طباعة على الوجهين
            </label>
            <Nav onBack={() => setStep(0)} onNext={() => setStep(2)} />
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <Field label="الاسم">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-3"
                placeholder="اسمك الكريم"
              />
            </Field>
            <Field label="رقم الموبايل (واتساب)">
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-3"
                placeholder="01xxxxxxxxx"
                dir="ltr"
                inputMode="tel"
              />
            </Field>
            <Field label="ملاحظات (اختياري)">
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-lg border border-slate-300 p-3"
                rows={3}
                placeholder="أي تفاصيل إضافية عن الطلب"
              />
            </Field>
            <Nav onBack={() => setStep(1)} nextDisabled={!name.trim() || !phone.trim()} onNext={() => setStep(3)} />
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="rounded-xl bg-slate-50 p-4 text-sm space-y-1">
              <Row k="الملف" v={file?.name || ''} />
              <Row k="المقاس" v={size} />
              <Row k="الألوان" v={color === 'bw' ? 'أبيض وأسود' : 'ألوان'} />
              <Row k="النسخ" v={String(copies)} />
              <Row k="الوجهين" v={duplex ? 'أيوه' : 'لا'} />
              <Row k="الاسم" v={name} />
              <Row k="الموبايل" v={phone} ltr />
            </div>
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-center">
              {estimate !== null ? (
                <>
                  <div className="text-sm text-emerald-800">السعر التقديري</div>
                  <div className="text-3xl font-extrabold text-emerald-700">{estimate} جنيه</div>
                </>
              ) : (
                <div className="text-sm text-emerald-800">هنحسب السعر بعد مراجعة عدد الصفحات</div>
              )}
              <div className="text-xs text-emerald-700 mt-1">سعر استرشادي — السعر النهائي بيتحدد من المكتبة</div>
            </div>
            <button
              onClick={submit}
              disabled={busy}
              className="w-full rounded-xl bg-emerald-600 py-3 font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {busy ? 'جاري رفع الطلب…' : 'ابعت الطلب 🚀'}
            </button>
            <Nav onBack={() => setStep(2)} hideNext />
          </div>
        )}
      </div>

      <p className="text-center mt-6 text-sm">
        <Link to="/track" className="text-emerald-700 font-bold hover:underline">
          عندك طلب قبل كده؟ تابعه من هنا
        </Link>
      </p>

      {/* contact */}
      {config && (
        <div className="mx-auto max-w-lg mt-10 rounded-2xl bg-white p-6 shadow-sm border border-slate-100 text-center">
          <h3 className="font-extrabold mb-3">كلمنا مباشرة</h3>
          <div className="flex flex-wrap justify-center gap-3">
            {config.calls.map((p) => (
              <a key={p} href={`tel:+2${p}`} className="rounded-lg border border-slate-300 px-4 py-2 font-bold hover:bg-slate-50" dir="ltr">
                📞 {p}
              </a>
            ))}
            {wa && (
              <a href={wa} target="_blank" rel="noreferrer" className="rounded-lg bg-green-600 px-4 py-2 font-bold text-white hover:bg-green-700" dir="ltr">
                واتساب {config.whatsapp}
              </a>
            )}
          </div>
        </div>
      )}
    </Shell>
  );
}

function Shell({ children, config }: { children: React.ReactNode; config: Config | null }) {
  return (
    <div className="min-h-screen">
      <header className="bg-white border-b border-slate-200">
        <div className="mx-auto max-w-3xl px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-extrabold text-emerald-800">{config?.shop_name || 'مكتبة السامي'}</h1>
          <Link to="/track" className="text-sm font-bold text-slate-600 hover:text-emerald-700">
            تتبع طلبك
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-10">{children}</main>
      <footer className="text-center text-xs text-slate-400 pb-8">مكتبة السامي — أدوات مدرسية ومكتبية وخدمات طباعة</footer>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-1 font-bold text-sm">{label}</div>
      {children}
    </div>
  );
}

function Choice({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-lg border p-3 font-bold transition ${
        active ? 'border-emerald-600 bg-emerald-50 text-emerald-800' : 'border-slate-300 hover:border-slate-400'
      }`}
    >
      {label}
    </button>
  );
}

function Nav({
  onBack,
  onNext,
  nextDisabled,
  hideNext,
}: {
  onBack?: () => void;
  onNext?: () => void;
  nextDisabled?: boolean;
  hideNext?: boolean;
}) {
  return (
    <div className="mt-6 flex gap-2">
      {onBack && (
        <button onClick={onBack} className="flex-1 rounded-xl border border-slate-300 py-3 font-bold hover:bg-slate-50">
          رجوع
        </button>
      )}
      {!hideNext && onNext && (
        <button
          onClick={onNext}
          disabled={nextDisabled}
          className="flex-1 rounded-xl bg-slate-800 py-3 font-bold text-white hover:bg-slate-900 disabled:opacity-40"
        >
          التالي
        </button>
      )}
    </div>
  );
}

function Row({ k, v, ltr }: { k: string; v: string; ltr?: boolean }) {
  return (
    <div className="flex justify-between">
      <span className="text-slate-500">{k}</span>
      <span className="font-bold" dir={ltr ? 'ltr' : 'rtl'}>
        {v}
      </span>
    </div>
  );
}
