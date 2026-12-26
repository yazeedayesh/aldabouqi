import type { Metadata } from "next";
import { hasLocale } from "next-intl";
import { NextIntlClientProvider } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import Script from "next/script";
import { routing } from "@/i18n/routing";
import { bodyFont, headingFont } from "@/lib/fonts";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { FloatingActions } from "@/components/layout/floating-actions";
import { ContactClickTracker } from "@/components/layout/contact-click-tracker";
import { InterestBar } from "@/components/store/interest-bar";
import { getStoreWhatsAppNumber } from "@/lib/business";
import { ANALYTICS, BUSINESS, SITE_URL } from "@/lib/constants";
import "../globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "home" });

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: t("heroTitle"),
      template: `%s | ${BUSINESS.nameAr}`,
    },
    description: t("heroSubtitle"),
    authors: [{ name: locale === "ar" ? BUSINESS.nameAr : BUSINESS.nameEn }],
    robots: { index: true, follow: true },
    verification: {
      google: "iTDj6VEGfAhLNZV0aVEiw5f0phW2sxmnNcUFnsXrFiE",
    },
    other: {
      "geo.region": "JO-AZ",
      "geo.placename": BUSINESS.address.localityAr,
      "geo.position": `${BUSINESS.geo.latitude};${BUSINESS.geo.longitude}`,
      ICBM: `${BUSINESS.geo.latitude}, ${BUSINESS.geo.longitude}`,
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  // Enables static rendering for this locale (next-intl requirement).
  setRequestLocale(locale);

  const dir = locale === "ar" ? "rtl" : "ltr";
  // Region-qualified, matching lib/seo.ts's hreflang (ar-JO/en-JO) — see
  // its comment for why plain "ar" is a missed geo-targeting signal here.
  const htmlLang = locale === "ar" ? "ar-JO" : "en-JO";
  // Cached, never throws (see getStoreWhatsAppNumber) — safe to read on
  // every page without risking the static shell on a DB outage.
  const storeWhatsapp = await getStoreWhatsAppNumber();

  return (
    <html
      lang={htmlLang}
      dir={dir}
      className={`${bodyFont.variable} ${headingFont.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <ContactClickTracker />
        <NextIntlClientProvider locale={locale}>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
          <FloatingActions locale={locale as "ar" | "en"} storeWhatsappPhoneE164={storeWhatsapp} />
          <InterestBar locale={locale as "ar" | "en"} whatsappPhoneE164={storeWhatsapp} />
        </NextIntlClientProvider>

        <Script
          src={`https://www.googletagmanager.com/gtag/js?id=${ANALYTICS.ga4MeasurementId}`}
          strategy="afterInteractive"
        />
        <Script id="ga4-init" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', '${ANALYTICS.ga4MeasurementId}');
            gtag('config', '${ANALYTICS.googleAdsId}');
          `}
        </Script>
        <Script id="meta-pixel-init" strategy="afterInteractive">
          {`
            !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
            n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
            document,'script','https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '${ANALYTICS.metaPixelId}');
            fbq('track', 'PageView');
          `}
        </Script>
      </body>
    </html>
  );
}
