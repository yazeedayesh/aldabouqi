import { STORE_WHATSAPP } from "@/lib/constants";

// Copy and links for the "عفش كاش" ads landing page. Claims (free inspection,
// cash on the same visit, free moving) are the ones the main site already
// publishes — don't add prices, ratings or policies without the owner.
export const BRAND = "عفش كاش";
export const PHONE_E164 = STORE_WHATSAPP.e164;
export const PHONE_LOCAL = "078 848 4091";
export const TEL_HREF = `tel:${PHONE_E164}`;

export function whatsappHref(message: string) {
  return `https://wa.me/${PHONE_E164.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;
}

export const DEFAULT_WHATSAPP_HREF = whatsappHref(`مرحبا ${BRAND}، بدي أبيع عفش. هاي الصور:`);
export const OFFICE_WHATSAPP_HREF = whatsappHref(`مرحبا ${BRAND}، عندي أثاث مكتبي للبيع`);

export const KINDS = [
  { value: "كنب", label: "كنب وصالونات" },
  { value: "غرفة نوم", label: "غرفة نوم" },
  { value: "أثاث مكتبي", label: "أثاث مكتبي" },
  { value: "سفرة وطاولات", label: "سفرة وطاولات" },
  { value: "عفش بيت كامل", label: "عفش بيت كامل" },
  { value: "قطعة ثانية", label: "قطعة ثانية" },
] as const;

export const PRICING = [
  { item: "كنب مستعمل", checks: "القماش أو الجلد، الحشوة، متانة الهيكل الخشبي، والحجم." },
  { item: "غرفة نوم", checks: "نوع الخشب، حالة الخزانة والأبواب، وإذا القطع كاملة أو ناقصة." },
  { item: "أثاث مكتبي", checks: "الخامة والماركة، العمر، وقديش عليه طلب بالسوق." },
  { item: "سفرة وطاولات", checks: "سطح الطاولة، ثبات الكراسي، وعددهم." },
] as const;

export const STEPS = [
  { name: "ابعث الصور", text: "صورتين أو ثلاث لكل قطعة على واتساب، مع منطقتك." },
  { name: "خذ سعر مبدئي", text: "بنرد عليك بسعر تقريبي، وإذا ناسبك بنحدد موعد." },
  { name: "بنعاين عندك", text: "المعاينة مجانية، وما بتلزمك تبيع." },
  { name: "اقبض كاش", text: "بندفع نقداً، وبنفك وبننقل بدون أي تكلفة عليك." },
] as const;

export const AREAS = [
  "خلدا", "دابوق", "تلاع العلي", "الجبيهة", "صويلح", "شفا بدران",
  "أبو نصير", "الرابية", "أم السماق", "الصويفية", "عبدون", "دير غبار",
  "الشميساني", "العبدلي", "جبل عمان", "جبل الحسين", "طبربور", "ماركا",
  "الهاشمي", "المقابلين", "أبو علندا", "البيادر", "وادي السير", "مرج الحمام",
] as const;

export const FAQ = [
  {
    question: "مين بيشتري أثاث مستعمل في عمان؟",
    answer: "إحنا. بنشتري من أصحاب البيوت والمكاتب بكل مناطق عمان، وبنيجي لعندك. ابدأ بصورة على واتساب 0788484091.",
  },
  {
    question: "بتشتروا قطعة وحدة؟",
    answer: "آه، قطعة وحدة أو بيت كامل. ابعث صورتها وبنحكيلك إذا بتناسبنا.",
  },
  { question: "بتشتروا كنب بده تنجيد؟", answer: "آه، والسعر بيختلف حسب الحالة." },
  {
    question: "مين بيدفع أجرة النقل؟",
    answer: "إحنا. لما نشتري منك، الفك والتحميل والنقل علينا.",
  },
  {
    question: "عندي سفر قريب، بتلحقوا؟",
    answer: "احكيلنا تاريخ السفر أو تسليم البيت من أول رسالة، وبننسّق الموعد عليه.",
  },
  {
    question: "كيف أصوّر العفش؟",
    answer: "ضو منيح، صورة للقطعة كاملة، وصورة قريبة لأي خدش أو كسر. الصورة الواضحة بتخلي السعر المبدئي أقرب للنهائي.",
  },
] as const;
