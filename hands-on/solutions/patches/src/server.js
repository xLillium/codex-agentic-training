import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { authenticateRequest, assertTenant, requireAdmin } from './auth.js';
import { json, parseJson, readBody } from './http.js';
import { problem } from './input.js';
import { createLedger } from './ledger.js';
import { Metrics } from './metrics.js';
import { verifyWebhookSignature } from './webhooks.js';

function exportPage(response, ledger, actor, query) {
  if (query.has('tenant')) assertTenant(actor, query.get('tenant'));
  const limitText = query.get('limit') ?? '25';
  const format = query.get('format') ?? 'json';
  const status = query.get('status');
  if (!/^[1-9]\d{0,2}$/.test(limitText) || Number(limitText) > 100) throw problem(400, 'Invalid limit');
  if (!['json', 'ndjson'].includes(format)) throw problem(400, 'Invalid format');
  if (status !== null && !['paid', 'draft'].includes(status)) throw problem(400, 'Invalid status');
  const rows = ledger.listInvoices(actor.tenantId).filter(row => status === null || row.status === status);
  let start = 0;
  if (query.has('cursor')) {
    const last = rows.findIndex(row => row.id === query.get('cursor'));
    if (last < 0) throw problem(400, 'Invalid cursor');
    start = last + 1;
  }
  const items = rows.slice(start, start + Number(limitText));
  const nextCursor = start + items.length < rows.length ? items.at(-1).id : null;
  if (format === 'json') return json(response, 200, { items, nextCursor });
  if (nextCursor) response.setHeader('x-next-cursor', nextCursor);
  response.writeHead(200, { 'content-type': 'application/x-ndjson' });
  response.end(items.map(row => JSON.stringify(row) + '\n').join(''));
}

export function createApp({ webhookSecret = randomBytes(32), nowMs = () => performance.now() } = {}) {
  const ledger = createLedger();
  const metrics = new Metrics();
  const server = createServer(async (request, response) => {
    const started = nowMs();
    let actor;
    let track = false;
    try {
      const url = new URL(request.url, 'http://localhost');
      const path = url.pathname;
      if (request.method === 'GET' && path === '/health') return json(response, 200, { ok: true });
      if (request.method === 'POST' && path === '/api/webhooks/payment') {
        const rawBody = await readBody(request);
        const valid = verifyWebhookSignature({
          rawBody, secret: webhookSecret, timestamp: request.headers['x-timestamp'],
          signature: request.headers['x-signature'],
        });
        if (!valid) throw problem(401, 'Unverified event');
        parseJson(rawBody);
        return json(response, 202, { accepted: true });
      }
      actor = authenticateRequest(request);
      if (request.method === 'GET' && path === '/api/metrics') {
        requireAdmin(actor);
        return json(response, 200, metrics.snapshot(ledger, actor.tenantId));
      }
      track = true;
      if (request.method === 'GET' && path === '/api/invoices/export') {
        return exportPage(response, ledger, actor, url.searchParams);
      }
      if (request.method === 'POST' && path === '/api/invoices') {
        const input = parseJson(await readBody(request));
        const invoice = ledger.createInvoice(actor.tenantId, input, request.headers['idempotency-key']);
        return json(response, 201, invoice);
      }
      if (request.method === 'GET' && /^\/api\/invoices\/[^/]+$/.test(path)) {
        const invoice = ledger.getInvoice(path.split('/').at(-1));
        if (!invoice) throw problem(404, 'Unknown invoice');
        assertTenant(actor, invoice.tenantId);
        return json(response, 200, invoice);
      }
      throw problem(404, 'Unknown route');
    } catch (error) {
      json(response, error.status ?? 500, { error: error.status ? error.message : 'Internal error' });
    } finally {
      if (track) metrics.record(actor.tenantId, response.statusCode, nowMs() - started);
    }
  });
  return { server, ledger, metrics };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const { server } = createApp();
  server.listen(3000, '127.0.0.1', () => console.log('PulseAPI http://127.0.0.1:3000'));
}
