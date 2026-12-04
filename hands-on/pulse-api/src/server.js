import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { authenticateRequest, assertTenant } from './auth.js';
import { json, parseJson, readBody } from './http.js';
import { problem } from './input.js';
import { createLedger } from './ledger.js';
import { verifyWebhookSignature } from './webhooks.js';

export function createApp({ webhookSecret = randomBytes(32) } = {}) {
  const ledger = createLedger();
  const server = createServer(async (request, response) => {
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
      const actor = authenticateRequest(request);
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
    }
  });
  return { server, ledger };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const { server } = createApp();
  server.listen(3000, '127.0.0.1', () => console.log('PulseAPI http://127.0.0.1:3000'));
}
