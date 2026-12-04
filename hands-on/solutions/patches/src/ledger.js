import { randomUUID } from 'node:crypto';
import { normalizeInvoice, problem } from './input.js';
import { calculateInvoiceTotals } from './pricing.js';

export function createLedger() {
  const invoices = new Map();
  const replays = new Map();

  function createInvoice(tenantId, payload, idempotencyKey) {
    const input = normalizeInvoice(payload);
    if (idempotencyKey !== undefined && idempotencyKey !== null && String(idempotencyKey).trim() === '') {
      throw problem(400, 'Invalid idempotency key');
    }
    const scope = JSON.stringify([tenantId, idempotencyKey]);
    const fingerprint = JSON.stringify(input);
    const previous = idempotencyKey && replays.get(scope);
    if (previous) {
      if (previous.fingerprint !== fingerprint) throw problem(409, 'Idempotency conflict');
      return getInvoice(previous.id);
    }
    const invoice = { id: randomUUID(), tenantId, ...input, ...calculateInvoiceTotals(input) };
    invoices.set(invoice.id, invoice);
    if (idempotencyKey) replays.set(scope, { fingerprint, id: invoice.id });
    return structuredClone(invoice);
  }

  function getInvoice(id) {
    return structuredClone(invoices.get(id));
  }

  function listInvoices(tenantId) {
    return structuredClone([...invoices.values()].filter(row => row.tenantId === tenantId));
  }

  function resetLedger() {
    invoices.clear();
    replays.clear();
  }
  return { createInvoice, getInvoice, listInvoices, resetLedger };
}

export const { createInvoice, getInvoice, listInvoices, resetLedger } = createLedger();
