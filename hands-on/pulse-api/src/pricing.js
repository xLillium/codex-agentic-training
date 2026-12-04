import { normalizeInvoice } from './input.js';

export function calculateInvoiceTotals(input) {
  const { items, discountBps, taxBps } = normalizeInvoice(input);
  const gross = items.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
  const discount = gross * discountBps / 10_000;
  const tax = (gross - discount) * taxBps / 10_000;
  return {
    subtotalCents: gross * 100,
    discountCents: discount * 100,
    taxCents: tax * 100,
    totalCents: (gross - discount + tax) * 100,
  };
}
