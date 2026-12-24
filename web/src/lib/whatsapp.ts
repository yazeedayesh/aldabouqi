// Pure wa.me link helper with no DB import — kept separate from
// lib/business.ts (which pulls in the Drizzle client and schema) so client
// components that only need this function, like
// components/store/product-whatsapp-cta.tsx, don't bundle server/DB code.
export function buildWhatsAppLinkFor(phoneE164: string, message: string) {
  return `https://wa.me/${phoneE164.replace(/^\+/, "")}?text=${encodeURIComponent(message)}`;
}
