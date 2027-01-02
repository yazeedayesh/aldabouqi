import type { Metadata, Viewport } from "next";
import { Alexandria } from "next/font/google";
import Script from "next/script";
import { ContactClickTracker } from "@/components/layout/contact-click-tracker";
import { ANALYTICS, SITE_URL } from "@/lib/constants";

/**
 * Root layout for the "عفش كاش" Google Ads landing page (site owner request,
 * 2027-01-02). Separate from app/[locale] on purpose: the page has its own
 * name, look and phone number, so it must not inherit the site's header,
 * footer or floating buttons. Arabic only, no /en counterpart.
 */
const landingFont = Alexandria({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-landing",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  robots: { index: true, follow: true },
};

export const viewport: Viewport = { themeColor: "#6b1730" };

export default function AfshCashLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar-JO" dir="rtl" className={landingFont.variable}>
      {/* globals.css isn't loaded here, so reset the default margin. */}
      <body style={{ margin: 0 }}>
        <ContactClickTracker />
        {children}

        {/* Same tags and IDs as app/[locale]/layout.tsx. */}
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
