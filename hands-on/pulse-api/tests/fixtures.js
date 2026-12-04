import { once } from 'node:events';
import { createApp } from '../src/server.js';

export const sample = { items: [{ unitPrice: 25, qty: 2 }], taxBps: 2000 };

export async function withApp(run, options) {
  const { server, ledger } = createApp(options);
  server.listen(0, '127.0.0.1');
  try {
    await once(server, 'listening');
    const base = `http://127.0.0.1:${server.address().port}`;
    function request(path, { key = 'demo-acme', payload, method, headers = {} } = {}) {
      return fetch(base + path, {
        method: method ?? (payload === undefined ? 'GET' : 'POST'),
        headers: { 'x-api-key': key, 'content-type': 'application/json', ...headers },
        body: payload === undefined ? undefined : JSON.stringify(payload),
        signal: AbortSignal.timeout(5000),
      });
    }
    return await run({ ledger, request });
  } finally {
    const closed = new Promise((resolve, reject) => server.close(err => err ? reject(err) : resolve()));
    server.closeAllConnections();
    await closed;
  }
}
