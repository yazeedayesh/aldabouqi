import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Phone } from "lucide-react";
import { BreadcrumbJsonLd, FaqJsonLd, JsonLd } from "@/components/seo/json-ld";
import { BUSINESS, SITE_URL } from "@/lib/constants";
import {
  AREAS,
  BRAND,
  DEFAULT_WHATSAPP_HREF,
  FAQ,
  OFFICE_WHATSAPP_HREF,
  PHONE_E164,
  PHONE_LOCAL,
  PRICING,
  STEPS,
  TEL_HREF,
} from "./content";
import { QuoteForm } from "./quote-form";
import styles from "./landing.module.css";

const PATH = "/afsh-cash";
const TITLE = "شراء أثاث مستعمل في عمان، الأردن | عفش كاش";
const DESCRIPTION =
  "بدك تبيع أثاث مستعمل أو عفش في عمان، الأردن؟ بنشتري كنب وغرف نوم وأثاث مكتبي وعفش بيت كامل. معاينة مجانية، دفع كاش، والنقل علينا. 0788484091";
const OG_IMAGE = `${SITE_URL}/img/afsh-cash/sofa.webp`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: `${SITE_URL}${PATH}` },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: `${SITE_URL}${PATH}`,
    siteName: BRAND,
    locale: "ar_JO",
    type: "website",
    images: [{ url: OG_IMAGE, alt: "طقم كنب مستعمل رمادي" }],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: [OG_IMAGE] },
};

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.39-1.47-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.91-2.21-.24-.58-.49-.5-.67-.51l-.57-.01c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.19 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.42-.07-.12-.27-.2-.57-.34M12.05 21.79h-.01a9.87 9.87 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88 2.64 0 5.12 1.03 6.99 2.9a9.83 9.83 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.88 9.88m8.41-18.3A11.81 11.81 0 0 0 12.05 0C5.5 0 .16 5.33.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.17-3.48-8.42" />
    </svg>
  );
}

function BrandMark() {
  return (
    <svg width="40" height="32" viewBox="0 0 40 32" fill="currentColor" aria-hidden="true">
      <path d="M6 0H34V13H28V8H12V13H6Z" />
      <path d="M0 10H8V17H32V10H40V28H36V32H31V28H9V32H4V28H0Z" />
    </svg>
  );
}

const CATEGORY_SIZES = "(min-width: 1200px) 560px, (min-width: 700px) 50vw, 100vw";

const CATEGORIES = [
  {
    title: "غرف نوم مستعملة",
    text: "غرفة كاملة، أو تخت وخزانة وتسريحة لحالهم. الفك علينا.",
    src: "/img/afsh-cash/bedroom.webp",
    alt: "غرفة نوم مستعملة خشب مع خزانة وتسريحة",
    wide: true,
  },
  {
    title: "كنب وصالونات",
    text: "أطقم أمريكي وتركي ومحلي، جلد أو قماش، حتى لو بدها تنجيد.",
    src: "/img/afsh-cash/chairs.webp",
    alt: "كرسيين كنب مستعمل قماش بني",
    wide: false,
  },
  {
    title: "سفر وطاولات ومفروشات",
    text: "طاولات سفرة وكراسي وبوفيهات وطرابيزات وقطع خشب.",
    src: "/img/afsh-cash/tables.webp",
    alt: "طقم طاولات خشب مستعمل",
    wide: false,
  },
  {
    title: "عفش بيت كامل",
    text: "مسافر أو بدك تسلّم البيت؟ بنسعّر كل المحتويات بزيارة وحدة، مع الأجهزة الكهربائية.",
    src: "/img/hero/furntuer.webp",
    alt: "فريق نقل بيحمّل عفش بيت كامل بسيارة النقل",
    wide: true,
  },
] as const;

export default function AfshCashPage() {
  return (
    <div className={styles.page} id="top">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Service",
          serviceType: "شراء أثاث مستعمل",
          name: BRAND,
          description: DESCRIPTION,
          url: `${SITE_URL}${PATH}`,
          provider: { "@type": "LocalBusiness", "@id": SITE_URL, name: BUSINESS.nameAr, url: SITE_URL },
          availableChannel: {
            "@type": "ServiceChannel",
            servicePhone: { "@type": "ContactPoint", telephone: PHONE_E164, contactType: "customer service" },
          },
          areaServed: {
            "@type": "City",
            name: BUSINESS.address.localityAr,
            address: { "@type": "PostalAddress", addressCountry: BUSINESS.address.countryCode },
          },
        }}
      />
      <FaqJsonLd items={FAQ} />
      <BreadcrumbJsonLd items={[{ name: BRAND, path: PATH }]} />

      <header className={styles.header}>
        <div className={`${styles.wrap} ${styles.headerRow}`}>
          <a className={styles.brand} href="#top">
            <BrandMark />
            {BRAND}
          </a>
          <nav className={styles.nav} aria-label="أقسام الصفحة">
            <a href="#buy">شو بنشتري</a>
            <a href="#how">طريقة البيع</a>
            <a href="#offices">للشركات</a>
            <a href="#areas">المناطق</a>
            <a href="#faq">أسئلة شائعة</a>
          </nav>
          <a className={styles.phone} href={TEL_HREF} dir="ltr">
            {PHONE_LOCAL}
          </a>
        </div>
      </header>

      <main>
        <section>
          <div className={`${styles.wrap} ${styles.hero}`}>
            <h1>بنشتري أثاثك المستعمل في عمان، وبندفع كاش</h1>
            <div className={styles.heroSide}>
              <p>
                قطعة وحدة أو بيت كامل. بنعاين العفش عندك مجاناً، بندفع بنفس الزيارة، وفريقنا بيفك
                وبينقل.
              </p>
              <div className={styles.heroButtons}>
                <a className={styles.button} href={DEFAULT_WHATSAPP_HREF}>
                  ابعث الصور واتساب
                </a>
                <a className={`${styles.button} ${styles.outline}`} href={TEL_HREF}>
                  اتصل
                </a>
              </div>
            </div>
          </div>
          <div className={styles.heroImage}>
            <Image
              src="/img/afsh-cash/sofa.webp"
              alt="طقم كنب مستعمل رمادي بحالة ممتازة"
              fill
              preload
              sizes="100vw"
            />
          </div>
          <div className={styles.wrap}>
            <QuoteForm />
          </div>
        </section>

        <section className={`${styles.wrap} ${styles.section} ${styles.split}`}>
          <h2>محل شراء أثاث مستعمل بيجي لعندك</h2>
          <div className={styles.prose}>
            <p>
              إذا عم تدور على محلات شراء أثاث مستعمل في عمان، ما في داعي تحمّل العفش وتلف فيه.
              ابعثلنا صوره، وبنحكيلك إذا بيناسبنا وكم سعره تقريباً، وبعدها بنيجي نشوفه ببيتك.
            </p>
            <p>
              بنشتري العفش المستعمل من أصحابه مباشرة، بدون وسيط. السعر بنتفق عليه قدام القطعة، ولما
              نتفق بتقبض نقداً وبنطلّع العفش بنفس الزيارة أو بموعد بيناسبك.
            </p>
          </div>
        </section>

        <section id="buy" className={`${styles.wrap} ${styles.categories}`}>
          <h2>شو بنشتري</h2>
          <div className={styles.categoryGrid}>
            {CATEGORIES.map((category) => (
              <article key={category.title} className={category.wide ? styles.wide : undefined}>
                <div className={styles.categoryImage}>
                  <Image src={category.src} alt={category.alt} fill sizes={CATEGORY_SIZES} />
                </div>
                <h3>{category.title}</h3>
                <p>{category.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className={styles.mist}>
          <div className={`${styles.wrap} ${styles.section} ${styles.split}`}>
            <div>
              <h2>على شو بنحسب السعر</h2>
              <p className={styles.lead}>
                بنشرحلك السعر على شو مبني، والتفاوض مفتوح. هاي الأشياء اللي بنشوفها بكل نوع، فصوّرها
                منيح.
              </p>
            </div>
            <dl className={styles.pricing}>
              {PRICING.map((row) => (
                <div key={row.item}>
                  <dt>{row.item}</dt>
                  <dd>{row.checks}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="how" className={`${styles.wrap} ${styles.section}`}>
          <h2>كيف تبيع عفشك</h2>
          <ol className={styles.steps}>
            {STEPS.map((step, index) => (
              <li key={step.name}>
                <h3>
                  {index + 1}. {step.name}
                </h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="offices" className={styles.offices}>
          <div className={styles.officesText}>
            <h2>شراء أثاث مكتبي مستعمل للشركات</h2>
            <p>
              بتنقلوا، بتجددوا، أو بتسكّروا فرع؟ بنشتري المكاتب والكراسي وخزائن الملفات وطاولات
              الاجتماعات والبارتيشن، من مكتب واحد لتجهيز شركة كاملة.
            </p>
            <p>بنجرد القطع بالموقع، وبنعطيكم عرض سعر واحد للكل.</p>
            <a className={`${styles.button} ${styles.light}`} href={OFFICE_WHATSAPP_HREF}>
              اطلب عرض لمكتبك
            </a>
          </div>
          <div className={styles.officesImage}>
            <Image
              src="/img/afsh-cash/office.webp"
              alt="أثاث مكتبي مستعمل، مكتب مدير مع خزانة وكراسي جلد"
              fill
              sizes="(min-width: 800px) 55vw, 100vw"
            />
          </div>
        </section>

        <section id="areas" className={`${styles.wrap} ${styles.section} ${styles.split}`}>
          <div>
            <h2>بنوصل كل عمان</h2>
            <p className={styles.lead}>
              شراء عفش مستعمل من غرب عمان لشرقها. ما لقيت منطقتك؟ اسألنا، الأغلب بنغطيها.
            </p>
          </div>
          <ul className={styles.areas}>
            {AREAS.map((area) => (
              <li key={area}>{area}</li>
            ))}
          </ul>
        </section>

        <section id="faq" className={styles.faq}>
          <div className={`${styles.wrap} ${styles.section} ${styles.split}`}>
            <h2>أسئلة عن بيع الأثاث المستعمل</h2>
            <div>
              {FAQ.map((item, index) => (
                <details key={item.question} open={index === 0}>
                  <summary>
                    {item.question}
                    <span aria-hidden="true">+</span>
                  </summary>
                  <p>{item.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className={styles.closing}>
          <div className={styles.closingImage}>
            <Image
              src="/img/afsh-cash/classic.webp"
              alt="طقم كنب كلاسيك مستعمل مع طاولة رخام"
              fill
              sizes="100vw"
            />
          </div>
          <div className={`${styles.wrap} ${styles.closingRow}`}>
            <h2>صوّر عفشك هلأ، واعرف كم بيسوى</h2>
            <div className={styles.closingButtons}>
              <a className={`${styles.button} ${styles.light}`} href={DEFAULT_WHATSAPP_HREF}>
                ابعث الصور واتساب
              </a>
              <a className={`${styles.button} ${styles.outlineLight}`} href={TEL_HREF}>
                اتصل
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={`${styles.wrap} ${styles.footerRow}`}>
          {/* Google Ads requires the advertiser's real identity on the page. */}
          <p>{BRAND}، خدمة من شركة الدابوقي للأثاث المستعمل، عمان</p>
          <div>
            <a href={TEL_HREF} dir="ltr">
              +962 {PHONE_LOCAL.slice(1)}
            </a>
            <Link href="/privacy-policy" prefetch={false}>
              سياسة الخصوصية
            </Link>
          </div>
        </div>
      </footer>

      <div className={styles.floating}>
        <a className={styles.floatCall} href={TEL_HREF} aria-label="اتصل فينا">
          <Phone aria-hidden="true" strokeWidth={2} />
        </a>
        <a className={styles.floatWhatsapp} href={DEFAULT_WHATSAPP_HREF} aria-label="راسلنا على واتساب">
          <WhatsAppIcon />
        </a>
      </div>
    </div>
  );
}
