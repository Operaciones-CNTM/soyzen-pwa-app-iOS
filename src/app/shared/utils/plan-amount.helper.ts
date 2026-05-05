import type { StripeProduct } from "@shared/services/payment.service";

/** Quita textos tipo “/ mes” del string de precio (metadata o display). */
export function stripPlanPriceTextSuffixes(raw: string): string {
  return String(raw)
    .replace(/\s*\/\s*mes/gi, "")
    .replace(/\s+al\s+mes/gi, "")
    .replace(/\s*\/\s*month/gi, "")
    .replace(/\s+per\s+month/gi, "")
    .trim();
}

function parseNumericAmountFromString(raw: string): number | null {
  const s = stripPlanPriceTextSuffixes(raw);
  const match = s.match(/-?\d[\d.,]*/);
  if (!match) {
    return null;
  }
  let numStr = match[0];
  if (numStr.includes(",") && numStr.includes(".")) {
    if (numStr.lastIndexOf(",") > numStr.lastIndexOf(".")) {
      numStr = numStr.replace(/\./g, "").replace(",", ".");
    } else {
      numStr = numStr.replace(/,/g, "");
    }
  } else if (numStr.includes(",")) {
    numStr = numStr.replace(",", ".");
  }
  const v = parseFloat(numStr);
  return Number.isFinite(v) ? v : null;
}

/** Ej. `$3.99` o `$1,234.56` — solo símbolo `$`, sin código ISO (USD, US$, etc.). */
function formatDollarDisplay(value: number): string {
  const n = value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `$${n}`;
}

/**
 * Precio solo como monto tipo `$3.99` (sin “/ mes” ni texto extra; sin prefijo USD).
 * Usa `metadata.monto` parseable; si no, `price.amount`.
 */
export function getFormattedPlanAmount(plan: StripeProduct): string {
  let value: number | null = null;
  if (plan.metadata?.monto) {
    value = parseNumericAmountFromString(plan.metadata.monto);
  }
  if (value === null && plan.price?.amount != null) {
    const n = Number(plan.price.amount);
    value = Number.isFinite(n) ? n : null;
  }

  if (value === null) {
    if (plan.metadata?.monto) {
      return stripPlanPriceTextSuffixes(plan.metadata.monto);
    }
    if (plan.price?.amount != null) {
      const n = Number(plan.price.amount);
      return Number.isFinite(n) ? formatDollarDisplay(n) : `$${plan.price.amount}`;
    }
    return "";
  }

  return formatDollarDisplay(value);
}
