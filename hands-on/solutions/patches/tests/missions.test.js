import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac, randomBytes } from 'node:crypto';
import { calculateInvoiceTotals } from '../src/pricing.js';
import { createLedger } from '../src/ledger.js';
import { RetryQueue } from '../src/retry-queue.js';
import { verifyWebhookSignature } from '../src/webhooks.js';
import { sample, withApp } from './fixtures.js';

test('round unit price, then invoice discount, then VAT', () => {
  const totals = calculateInvoiceTotals({
    items: [{ unitPrice: 10.005, qty: 3 }, { unitPrice: 0.1, qty: 3 }], discountBps: 1250, taxBps: 2000,
  });
  assert.deepEqual(totals, { subtotalCents: 3033, discountCents: 379, taxCents: 531, totalCents: 3185 });
  const free = calculateInvoiceTotals({ ...sample, discountBps: 10000 });
  assert.equal(free.totalCents, 0);
});

test('idempotency uses normalized fields and clears on reset', () => {
  const ledger = createLedger();
  const first = ledger.createInvoice('tenant-acme', sample, 'upload');
  const reordered = { taxBps: 2000, discountBps: 0, items: [{ qty: 2, unitPrice: 25 }] };
  assert.deepEqual(ledger.createInvoice('tenant-acme', reordered, 'upload'), first);
  ledger.resetLedger();
  assert.notEqual(ledger.createInvoice('tenant-acme', sample, 'upload').id, first.id);
});

test('HTTP retries create one invoice per tenant and preserve the original on conflict', () => withApp(async ({ request }) => {
  const create = (payload, key = 'demo-acme') => request('/api/invoices', {
    key, payload, headers: { 'idempotency-key': 'import' },
  });
  const [a, b] = await Promise.all([create(sample), create(sample)]);
  const first = await a.json();
  assert.deepEqual(await b.json(), first);
  assert.equal((await create({ ...sample, status: 'paid' })).status, 409);
  assert.notEqual((await (await create(sample, 'demo-beta')).json()).id, first.id);
  assert.deepEqual(await (await request('/api/invoices/' + first.id)).json(), first);
}));

test('export cursor belongs to the filtered result and NDJSON continues', () => withApp(async ({ request, ledger }) => {
  const a = ledger.createInvoice('tenant-acme', sample);
  const b = ledger.createInvoice('tenant-acme', { ...sample, status: 'paid' });
  const page = await request('/api/invoices/export?limit=1&format=ndjson');
  assert.equal(page.headers.get('x-next-cursor'), a.id);
  assert.deepEqual(JSON.parse(await page.text()), a);
  const last = await request('/api/invoices/export?format=ndjson&cursor=' + a.id);
  assert.equal(last.headers.get('x-next-cursor'), null);
  assert.deepEqual(JSON.parse(await last.text()), b);
  assert.equal((await request('/api/invoices/export?status=paid&cursor=' + a.id)).status, 400);
  const empty = await request('/api/invoices/export?format=ndjson', { key: 'demo-beta' });
  assert.equal(await empty.text(), '');
}));

test('HTTP uses authenticated tenant on create, reads and exports', () => withApp(async ({ request }) => {
  const row = await (await request('/api/invoices', { payload: { ...sample, tenantId: 'tenant-beta' } })).json();
  assert.equal(row.tenantId, 'tenant-acme');
  assert.ok([403, 404].includes((await request('/api/invoices/' + row.id, { key: 'demo-beta' })).status));
  assert.equal((await request('/api/invoices/export?tenant=tenant-beta', { key: 'demo-admin' })).status, 403);
}));

test('verifies raw webhook bytes, freshness boundaries, and malformed signatures', async () => {
  const secret = randomBytes(32);
  const nowSeconds = Math.floor(Date.now() / 1000);
  const payload = { event: 'payment.received' };
  const rawBody = Buffer.from(JSON.stringify(payload));
  function signed(offset) {
    const timestamp = String(nowSeconds + offset);
    const signature = createHmac('sha256', secret).update(timestamp + '.').update(rawBody).digest('hex');
    return { secret, rawBody, nowSeconds, timestamp, signature };
  }
  for (const drift of [-300, 0, 300]) assert.ok(verifyWebhookSignature(signed(drift)));
  for (const drift of [-301, 301]) assert.equal(verifyWebhookSignature(signed(drift)), false);
  for (const signature of [undefined, 'ab', 'g'.repeat(64), 'ab'.repeat(32)]) {
    assert.equal(verifyWebhookSignature({ ...signed(0), signature }), false);
  }
  assert.equal(verifyWebhookSignature({ ...signed(0), rawBody: Buffer.from('{}') }), false);
  const { signature, timestamp } = signed(0);
  await withApp(async ({ request }) => {
    const headers = { 'x-timestamp': timestamp, 'x-signature': signature };
    assert.equal((await request('/api/webhooks/payment', { headers, payload })).status, 202);
    assert.equal((await request('/api/webhooks/payment', { headers, payload: {} })).status, 401);
  }, { webhookSecret: secret });
});

test('metrics average completed requests of this tenant, including errors', async () => {
  const ticks = [1, 5, 6, 14, 20, 40, 45, 50, 55];
  await withApp(async ({ request }) => {
    await request('/api/invoices', { payload: sample });
    await request('/api/invoices/missing');
    await request('/api/invoices/missing', { key: 'demo-beta' });
    assert.equal((await request('/api/metrics')).status, 403);
    const view = await request('/api/metrics', { key: 'demo-admin' });
    assert.equal(view.status, 200);
    assert.deepEqual(await view.json(), { invoiceCount: 1, totalVolumeCents: 6000, errorCount: 1, avgLatencyMs: 6 });
  }, { nowMs: () => ticks.shift() });
});

test('concurrent drains claim jobs once, successful retries leave no dead letter', async () => {
  let now = 100;
  let calls = 0;
  const queue = new RetryQueue({ clock: () => now, baseDelayMs: 10, maxAttempts: 2 });
  queue.enqueue(async () => { if (++calls === 1) throw new Error('again'); });
  await Promise.all([queue.runDue(), queue.runDue()]);
  now = 109;
  await queue.runDue();
  assert.equal(calls, 1);
  now = 110;
  await Promise.all([queue.runDue(), queue.runDue()]);
  now = 1000;
  await queue.runDue();
  assert.equal(calls, 2);
  assert.deepEqual(queue.getDeadLetters(), []);
});

test('permanently failing jobs exhaust the exponential schedule exactly once', async () => {
  let now = 0;
  const queue = new RetryQueue({ clock: () => now, baseDelayMs: 5, maxAttempts: 4 });
  const times = [];
  const id = queue.enqueue(() => { times.push(now); throw new Error('offline'); });
  for (now = 0; now <= 40; now++) await queue.runDue();
  assert.deepEqual(times, [0, 5, 15, 35]);
  assert.deepEqual(queue.getDeadLetters(), [{ id, reason: 'offline', attempts: 4 }]);
});
