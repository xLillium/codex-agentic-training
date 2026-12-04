import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateInvoiceTotals } from '../src/pricing.js';
import { createLedger } from '../src/ledger.js';
import { sample, withApp } from './fixtures.js';

test('integer-price invoice applies discount before VAT', () => {
  assert.deepEqual(calculateInvoiceTotals({ ...sample, discountBps: 1000 }), {
    subtotalCents: 5000, discountCents: 500, taxCents: 900, totalCents: 5400,
  });
});

test('ledger keeps its own copy and resets', () => {
  const ledger = createLedger();
  const row = ledger.createInvoice('tenant-acme', sample);
  row.items.length = 0;
  assert.equal(ledger.getInvoice(row.id).items.length, 1);
  assert.equal(ledger.listInvoices('tenant-acme').length, 1);
  ledger.resetLedger();
  assert.equal(ledger.getInvoice(row.id), undefined);
});

test('health, create and read over HTTP', () => withApp(async ({ request }) => {
  assert.deepEqual(await (await request('/health')).json(), { ok: true });
  const result = await request('/api/invoices', { payload: sample });
  assert.equal(result.status, 201);
  const created = await result.json();
  assert.equal(created.totalCents, 6000);
  assert.equal(created.tenantId, 'tenant-acme');
  assert.deepEqual(await (await request('/api/invoices/' + created.id)).json(), created);
}));

test('rejects invalid quantities, unknown identities and unsigned events', () => withApp(async ({ request }) => {
  const bad = { items: [{ unitPrice: 3, qty: 0 }] };
  assert.equal((await request('/api/invoices', { payload: bad })).status, 400);
  assert.equal((await request('/api/invoices/unknown', { key: 'demo-unknown' })).status, 401);
  assert.equal((await request('/api/webhooks/payment', { payload: {} })).status, 401);
}));
