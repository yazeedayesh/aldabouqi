import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { CheckCircle2, MessageCircle } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { getDb } from "@/db";
import { orders, products } from "@/db/schema";
import { getStoreWhatsAppNumber } from "@/lib/business";
import { buildWhatsAppLinkFor } from "@/lib/whatsapp";
import { Button } from "@/components/ui/button";

export function generateMetadata() {
  return {
    title: "تأكيد الطلب",
    robots: { index: false, follow: false },
  };
}

export default async function OrderConfirmationPage({
  params,
}: PageProps<"/[locale]/store/order-confirmation/[id]">) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  const [row] = await getDb()
    .select({ order: orders, product: products })
    .from(orders)
    .innerJoin(products, eq(products.id, orders.productId))
    .where(eq(orders.id, id));
  if (!row) notFound();
  const { order, product } = row;

  // Built here, server-side, from the saved order + product row instead of
  // a ?whatsapp= link forwarded from the checkout form (brief §1.5) — that
  // used to put the customer's name/phone/address in the URL (and GA4/
  // Pixel), and let anyone swap in a different number by editing the link.
  const title = locale === "en" ? product.titleEn : product.titleAr;
  const priceLine = product.price
    ? locale === "en"
      ? `Price: ${product.price} JOD`
      : `السعر: ${product.price} د.أ`
    : "";
  const message =
    locale === "en"
      ? `Hi, I'd like to order: ${title}\n${priceLine}\nName: ${order.customerName}\nPhone: ${order.customerPhone}\nAddress: ${order.deliveryAddress}`
      : `مرحباً، بدي أطلب: ${title}\n${priceLine}\nالاسم: ${order.customerName}\nالهاتف: ${order.customerPhone}\nالعنوان: ${order.deliveryAddress}`;
  const whatsappLink = buildWhatsAppLinkFor(await getStoreWhatsAppNumber(), message);

  return (
    <section className="mx-auto flex max-w-lg flex-col items-center px-4 py-24 text-center sm:px-6 lg:px-8">
      <CheckCircle2 className="size-16 text-primary" />
      <h1 className="mt-6 font-heading text-2xl font-bold text-foreground">
        {locale === "en" ? "Order received!" : "تم استلام طلبك!"}
      </h1>
      <p className="mt-3 text-muted-foreground">
        {locale === "en"
          ? "Please confirm the details with us on WhatsApp to finalize your cash-on-delivery order."
          : "أكّد التفاصيل معنا عبر واتساب لإتمام طلبك (الدفع نقداً عند الاستلام)."}
      </p>

      <Button
        size="lg"
        className="mt-8 bg-whatsapp text-whatsapp-foreground hover:bg-whatsapp-dark"
        nativeButton={false}
        render={<a href={whatsappLink} target="_blank" rel="noopener noreferrer" />}
      >
        <MessageCircle className="size-4" />
        {locale === "en" ? "Confirm on WhatsApp" : "تأكيد عبر واتساب"}
      </Button>

      <Link href="/store" className="mt-6 text-sm font-medium text-muted-foreground hover:text-primary">
        {locale === "en" ? "Back to store" : "الرجوع للمتجر"}
      </Link>
    </section>
  );
}
