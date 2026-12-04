export function problem(status, message) {
  return Object.assign(new Error(message), { status });
}

function integer(value, min, max, field) {
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    throw problem(400, `Invalid ${field}`);
  }
  return value;
}

export function normalizeInvoice(input) {
  if (!Array.isArray(input?.items) || input.items.length < 1 || input.items.length > 100) {
    throw problem(400, 'Expected 1 to 100 invoice items');
  }
  const status = input.status === undefined ? 'draft' : input.status;
  if (!['draft', 'paid'].includes(status)) throw problem(400, 'Invalid status');
  const items = input.items.map(item => {
    const { unitPrice, qty } = item ?? {};
    if (typeof unitPrice !== 'number' || unitPrice < 0 || unitPrice > 1_000_000 ||
        !/^\d+(?:\.\d{1,4})?$/.test(String(unitPrice))) {
      throw problem(400, 'Invalid unitPrice');
    }
    return { unitPrice, qty: integer(qty, 1, 10_000, 'qty') };
  });
  return {
    items, status,
    discountBps: integer(input.discountBps ?? 0, 0, 10_000, 'discountBps'),
    taxBps: integer(input.taxBps ?? 0, 0, 10_000, 'taxBps'),
  };
}
