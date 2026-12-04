import { randomUUID } from 'node:crypto';
import { normalizeInvoice } from './input.js';
import { calculateInvoiceTotals } from './pricing.js';

export function createLedger() {
  const invoices = new Map();

  function createInvoice(tenantId, payload, idempotencyKey) {
    const input = normalizeInvoice(payload);
    const invoice = { id: randomUUID(), tenantId, ...input, ...calculateInvoiceTotals(input) };
    invoices.set(invoice.id, invoice);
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
  }
  return { createInvoice, getInvoice, listInvoices, resetLedger };
}

export const { createInvoice, getInvoice, listInvoices, resetLedger } = createLedger();
