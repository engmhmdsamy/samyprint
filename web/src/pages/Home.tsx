import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, Config } from '../api';
import { Icon, IconName } from '../components/Icons';
import { waNumber } from '../wa';

const PHONES = ['01009635517', '01041939406'];
const WHATSAPP = '01025634680';
const MAPS = 'https://www.google.com/maps/search/?api=1&query=31.0345625,30.4601875';
const ADDRESS = 'شارع صبحي البلكي، أمام مشويات ابن البلد، دمنهور';

const SERVICES: { icon: IconName; title: string; desc: string }[] = [
  { icon: 'printer', title: 'طباعة أبيض وأسود', desc: 'مستندات وأبحاث وورق رسمي، واضح وسريع.' },
  { icon: 'palette', title: 'طباعة ألوان', desc: 'بوسترات وصور وعروض، ألوانها مش بهتانة.' },
  { icon: 'doc', title: 'تصوير مستندات', desc: 'نسخ أي عدد من الورق، أبيض وأسود أو ألوان.' },
  { icon: 'spiral', title: 'تغليف حلزوني', desc: 'ملازم ومذكرات وأبحاث، تطلع جاهزة للتسليم.' },
  { icon: 'card', title: 'تغليف حراري ولامينيشن', desc: 'مستندات وكارنيهات، محفوظة من المية والاستعمال.' },
  { icon: 'pen', title: 'أدوات مكتبية ودفاتر', desc: 'أقلام وكشاكيل وملفات وكل اللي بيحتاجه المكتب.' },
  { icon: 'bag', title: 'لوازم مدرسية', desc: 'مستلزمات المدرسة للطلبة من أول السنة لآخرها.' },
  { icon: 'gift', title: 'ألعاب أطفال', desc: 'هدايا وحاجات للولاد تنور أي مناسبة.' },
];

export default function Home() {
  const [config, setConfig] = useState<Config | null>(null);

  useEffect(() => {
    api.config().then(setConfig).catch(() => {});
  }, []);

  const phones = config?.calls?.length ? config.calls : PHONES;
  const shopWa = config?.whatsapp || WHATSAPP;
  const wa = `https://wa.me/${waNumber(shopWa)}?text=${encodeURIComponent('السلام عليكم، عايز أستفسر عن خدمات مكتبة السامي')}`;

  return (
    <div className="min-h-screen bg-cream text-ink">
      {/* header */}
      <header className="sticky top-0 z-40 border-b border-black/5 bg-cream/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <Link to="/" className="font-display text-2xl leading-none text-brand-dark">
            مكتبة السامي
          </Link>
          <nav className="hidden items-center gap-6 text-sm font-bold text-ink/70 sm:flex">
            <a href="#services" className="hover:text-brand">خدماتنا</a>
            <a href="#location" className="hover:text-brand">المحل والمواعيد</a>
            <Link to="/track" className="hover:text-brand">تتبع طلبك</Link>
          </nav>
          <a
            href={wa}
            target="_blank"
            rel="noreferrer"
            className="rounded-full bg-brand px-4 py-2 text-sm font-extrabold text-white shadow-sm transition hover:bg-brand-dark"
          >
            كلمنا واتساب
          </a>
        </div>
      </header>

      {/* hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_10%,#e8f3ee_0%,transparent_55%),radial-gradient(circle_at_85%_0%,#f9ecd2_0%,transparent_50%)]" />
        <div className="relative mx-auto max-w-5xl px-4 pb-12 pt-10 sm:pb-16 sm:pt-16">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-bold text-brand-dark shadow-sm">
            <span className="h-2 w-2 rounded-full bg-brand" />
            فاتحين كل يوم من 10 الصبح لـ 11 بالليل
          </p>
          <h1 className="font-display text-4xl leading-[1.25] text-brand-dark sm:text-6xl">
            كل اللي بيتكتب
            <br />
            وبيتطبع في مكان واحد
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-ink/75 sm:text-lg">
            مكتبة السامي في دمنهور: طباعة وتصوير مستندات أبيض وأسود أو ألوان بأعلى جودة، تغليف حلزوني وحراري،
            وأدوات مكتبية ودفاتر ولوازم مدرسية وألعاب.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              to="/print"
              className="rounded-xl bg-brand px-6 py-3 text-base font-extrabold text-white shadow-md shadow-brand/20 transition hover:bg-brand-dark"
            >
              اطلب طباعة أونلاين
            </Link>
            <a
              href={wa}
              target="_blank"
              rel="noreferrer"
              className="rounded-xl border border-brand/20 bg-white px-6 py-3 text-base font-extrabold text-brand-dark transition hover:border-brand/40"
            >
              اسأل عن أي حاجة
            </a>
          </div>
          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm font-bold text-ink/60">
            <span className="inline-flex items-center gap-1.5"><Icon name="pin" className="h-4 w-4 text-brand" /> {ADDRESS}</span>
            <span className="inline-flex items-center gap-1.5"><Icon name="printer" className="h-4 w-4 text-brand" /> اطلب من البيت واستلم من المحل</span>
          </div>
        </div>
      </section>

      {/* services */}
      <section id="services" className="mx-auto max-w-5xl px-4 py-12 sm:py-16">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold sm:text-3xl">خدماتنا</h2>
            <p className="mt-1 text-ink/60">كل حاجة المكتبة محتاجاها، من الورقة للكشكول.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SERVICES.map((s) => (
            <div
              key={s.title}
              className="rounded-2xl border border-black/5 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="mb-3 grid h-11 w-11 place-items-center rounded-xl bg-brand-soft text-brand"><Icon name={s.icon} className="h-6 w-6" /></div>
              <h3 className="text-base font-extrabold">{s.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-ink/60">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* online order */}
      <section className="mx-auto max-w-5xl px-4 pb-4">
        <div className="overflow-hidden rounded-3xl bg-brand-dark text-white">
          <div className="px-6 py-10 sm:px-10 sm:py-12">
            <h2 className="font-display text-3xl sm:text-4xl">محتاج تطبع حاجة؟ ابعتها من هنا</h2>
            <p className="mt-2 max-w-lg text-white/75">
              ارفع ملف الـ PDF، حدد المقاس والألوان وعدد النسخ، وانتظر لما نأكدلك السعر على واتساب. بعدها هتلاقيها جاهزة تستلمها من المحل.
            </p>
            <ol className="mt-6 grid gap-3 sm:grid-cols-3">
              {[
                ['1', 'ارفع الملف', 'PDF لحد 20 ميجا'],
                ['2', 'حدد المواصفات', 'مقاس، ألوان، نسخ، وجهين'],
                ['3', 'استلم من المحل', 'بعد ما نأكدلك السعر'],
              ].map(([n, t, d]) => (
                <li key={n} className="rounded-2xl bg-white/10 p-4">
                  <div className="mb-1 text-xs font-extrabold text-white/60">خطوة {n}</div>
                  <div className="font-extrabold">{t}</div>
                  <div className="text-sm text-white/70">{d}</div>
                </li>
              ))}
            </ol>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to="/print"
                className="rounded-xl bg-white px-6 py-3 font-extrabold text-brand-dark transition hover:bg-brand-soft"
              >
                اطلب طباعة أونلاين
              </Link>
              <span className="text-sm text-white/60">مفيش دفع أونلاين، السعر بيتأكد قبل الطباعة.</span>
            </div>
          </div>
        </div>
      </section>

      {/* location & hours */}
      <section id="location" className="mx-auto max-w-5xl px-4 py-12 sm:py-16">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-black/5 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-extrabold">المحل</h2>
            <p className="mt-3 leading-relaxed text-ink/75">{ADDRESS}</p>
            <a
              href={MAPS}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-block rounded-xl border border-brand/20 px-4 py-2 text-sm font-extrabold text-brand-dark hover:border-brand/40"
            >
              افتح على الخريطة
            </a>
          </div>
          <div className="rounded-2xl border border-black/5 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-extrabold">المواعيد</h2>
            <p className="mt-3 text-ink/75">
              فاتحين كل يوم
              <br />
              <span className="text-2xl font-extrabold text-brand-dark">من 10:00 صباحًا لـ 11:00 مساءً</span>
            </p>
            {config && !config.shop_open && (
              <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm font-bold text-amber-800">
                استقبال الطلبات أونلاين واقف دلوقتي — كلمنا واتساب وهنظبطه.
              </p>
            )}
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-black/5 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-extrabold">كلمنا</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {phones.map((p) => (
              <a
                key={p}
                href={`tel:+2${p}`}
                dir="ltr"
                className="inline-flex items-center gap-2 rounded-lg border border-black/10 px-4 py-2 font-bold hover:bg-brand-soft"
              >
                <Icon name="phone" className="h-4 w-4" /> {p}
              </a>
            ))}
            <a
              href={wa}
              target="_blank"
              rel="noreferrer"
              dir="ltr"
              className="inline-flex items-center gap-2 rounded-lg bg-[#25D366] px-4 py-2 font-bold text-white hover:brightness-95"
            >
              <Icon name="chat" className="h-4 w-4" /> واتساب {shopWa}
            </a>
          </div>
        </div>
      </section>

      <footer className="border-t border-black/5 bg-white/60 py-8 text-center text-sm text-ink/50">
        <div className="font-display text-xl text-brand-dark">مكتبة السامي</div>
        <p className="mt-1">دمنهور — أدوات مكتبية ومدرسية وخدمات طباعة</p>
        <p className="mt-2" dir="ltr">
          {phones.join(' · ')}
        </p>
      </footer>

      {/* mobile whatsapp fab */}
      <a
        href={wa}
        target="_blank"
        rel="noreferrer"
        aria-label="واتساب"
        className="fixed bottom-5 left-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-lg sm:hidden"
      >
        <Icon name="chat" className="h-7 w-7" />
      </a>
    </div>
  );
}
