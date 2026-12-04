import { normalizeInvoice } from './input.js';

function unitCents(price) {
  const [whole, fraction = ''] = String(price).split('.');
  // normalizeInvoice accepts at most four decimal places.
  const tenThousandths = BigInt(whole) * 10_000n + BigInt(fraction.padEnd(4, '0'));
  return (tenThousandths + 50n) / 100n;
}

function applyRate(cents, bps) {
  return (cents * BigInt(bps) + 5_000n) / 10_000n;
}

export function calculateInvoiceTotals(input) {
  const { items, discountBps, taxBps } = normalizeInvoice(input);
  const subtotal = items.reduce((sum, item) => sum + unitCents(item.unitPrice) * BigInt(item.qty), 0n);
  const discount = applyRate(subtotal, discountBps);
  const tax = applyRate(subtotal - discount, taxBps);
  // Input bounds keep all returned cent amounts within Number.MAX_SAFE_INTEGER.
  return {
    subtotalCents: Number(subtotal),
    discountCents: Number(discount),
    taxCents: Number(tax),
    totalCents: Number(subtotal - discount + tax),
  };
}
