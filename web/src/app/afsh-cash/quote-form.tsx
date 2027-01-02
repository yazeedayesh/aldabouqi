"use client";

import { useState } from "react";
import { BRAND, KINDS, whatsappHref } from "./content";
import styles from "./landing.module.css";

/** Builds the WhatsApp message in the browser; nothing is sent to the site. */
export function QuoteForm() {
  const [kind, setKind] = useState<string>(KINDS[0].value);
  const [area, setArea] = useState("");
  const place = area.trim();
  const message = `مرحبا ${BRAND}، بدي أبيع ${kind}${place ? `. المنطقة: ${place}` : ""}. هاي الصور:`;

  return (
    <div className={styles.dock}>
      <h2 className={styles.dockTitle}>اطلب سعر لعفشك</h2>
      <div className={styles.fields}>
        <div className={styles.field}>
          <label htmlFor="kind">شو بدك تبيع؟</label>
          <select id="kind" value={kind} onChange={(event) => setKind(event.target.value)}>
            {KINDS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div className={styles.field}>
          <label htmlFor="area">منطقتك</label>
          <input
            id="area"
            type="text"
            value={area}
            onChange={(event) => setArea(event.target.value)}
            placeholder="مثلاً: الجبيهة"
            maxLength={60}
          />
        </div>
        <a className={`${styles.button} ${styles.fieldButton}`} href={whatsappHref(message)}>
          كمّل على واتساب
        </a>
      </div>
      <p className={styles.hint}>بيفتح واتساب ورسالتك مكتوبة. ضيف الصور وابعثها.</p>
    </div>
  );
}
