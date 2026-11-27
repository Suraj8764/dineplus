/** Money is always an integer number of paise. Rates are integer basis points (100 bps = 1%). */

export const CURRENCY = "INR";

export function assertPaise(value: number, label = "amount"): number {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${label} must be a non-negative integer number of paise`);
  }
  return value;
}

/** Converts a rupee amount (number or decimal string such as "199.50") to paise without float drift. */
export function rupeesToPaise(rupees: number | string): number {
  const text = typeof rupees === "number" ? rupees.toFixed(2) : rupees.trim();
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(text);
  if (!match) throw new RangeError(`Invalid rupee amount: ${String(rupees)}`);
  const paise = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0") || "0");
  return assertPaise(paise);
}

export function percentToBps(percent: number): number {
  if (!Number.isFinite(percent) || percent < 0 || percent > 100) {
    throw new RangeError("percent must be between 0 and 100");
  }
  return Math.round(percent * 100);
}

export function bpsToPercent(bps: number): number {
  return bps / 100;
}

/** Integer-only percentage of an amount, rounded half up. */
export function applyBps(amountPaise: number, bps: number): number {
  assertPaise(amountPaise);
  if (!Number.isSafeInteger(bps) || bps < 0) throw new RangeError("bps must be a non-negative integer");
  return Math.floor((amountPaise * bps + 5000) / 10000);
}

export function formatPaise(paise: number, locale = "en-IN"): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: CURRENCY,
    minimumFractionDigits: paise % 100 === 0 ? 0 : 2,
  }).format(paise / 100);
}

export interface BillInput {
  subtotalPaise: number;
  taxBps: number;
  serviceChargeBps: number;
  discountPaise?: number;
}

export interface BillTotals {
  subtotalPaise: number;
  discountPaise: number;
  serviceChargePaise: number;
  taxPaise: number;
  totalPaise: number;
}

/** Discount applies before service charge; tax is charged on (subtotal - discount + service charge). */
export function computeBill(input: BillInput): BillTotals {
  const subtotalPaise = assertPaise(input.subtotalPaise, "subtotal");
  const discountPaise = Math.min(assertPaise(input.discountPaise ?? 0, "discount"), subtotalPaise);
  const taxable = subtotalPaise - discountPaise;
  const serviceChargePaise = applyBps(taxable, input.serviceChargeBps);
  const taxPaise = applyBps(taxable + serviceChargePaise, input.taxBps);
  return {
    subtotalPaise,
    discountPaise,
    serviceChargePaise,
    taxPaise,
    totalPaise: taxable + serviceChargePaise + taxPaise,
  };
}
