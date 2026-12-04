import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { sample, withApp } from '../tests/fixtures.js';
import { calculateInvoiceTotals } from '../src/pricing.js';
import { createLedger } from '../src/ledger.js';
import { verifyWebhookSignature } from '../src/webhooks.js';
import { runNpm } from './run-npm.mjs';

const kataRoot = fileURLToPath(new URL('..', import.meta.url));

async function document(path) {
  try {
    return await readFile(new URL('../' + path, import.meta.url), 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') throw new Error('Fichier attendu : ' + path);
    throw error;
  }
}

async function m1() {
  const audit = await document('notes/mission1-audit.md');
  assert.ok(audit.trim().length >= 400, 'Développer les observations sur au moins 400 caractères.');
  for (const file of ['pricing.js', 'ledger.js', 'webhooks.js', 'auth.js']) {
    assert.ok(audit.includes(file), 'Examiner ' + file);
  }
}

async function m2() {
  const guide = await document('AGENTS.md');
  assert.ok(guide.trim().split(/\r?\n/).length >= 25, 'Compléter AGENTS.md (25 lignes minimum).');
  const normalizedGuide = guide.normalize('NFD').replace(/\p{M}/gu, '');
  for (const [label, pattern] of [
    ['npm test', /npm test/],
    ['npm run lint', /npm run lint/],
    ['centime(s)/cents', /\b(?:centimes?|cents?)\b/i],
    ['idempotence/idempotency', /idempoten[ct]/i],
  ]) {
    assert.match(normalizedGuide, pattern, `Contrat incomplet dans AGENTS.md (mot-clé manquant : ${label}).`);
  }
  for (const [price, qty, discountBps, taxBps, amounts] of [
    [19.99, 3, 1250, 2000, [5997, 750, 1049, 6296]],
    [10.005, 3, 0, 0, [3003, 0, 0, 3003]],
    [0.05, 1, 1000, 2000, [5, 1, 1, 5]],
  ]) {
    const [subtotalCents, discountCents, taxCents, totalCents] = amounts;
    assert.deepEqual(calculateInvoiceTotals({ items: [{ unitPrice: price, qty }], discountBps, taxBps }),
      { subtotalCents, discountCents, taxCents, totalCents }, 'Vérifier les arrondis en centimes.');
  }
  const ledger = createLedger();
  const first = ledger.createInvoice('tenant-acme', sample, 'batch-42');
  const replay = ledger.createInvoice('tenant-acme', structuredClone(sample), 'batch-42');
  assert.deepEqual(replay, first, 'Le rejeu doit restituer la facture initiale.');
  assert.throws(() => ledger.createInvoice('tenant-acme', { ...sample, status: 'paid' }, 'batch-42'),
    err => err.status === 409 || /conflict/i.test(err.message), 'Conflit de clé attendu.');
  assert.notEqual(ledger.createInvoice('tenant-beta', sample, 'batch-42').id, first.id);
  assert.equal(ledger.listInvoices('tenant-acme').length, 1);
  runNpm('test', kataRoot);
  runNpm('lint', kataRoot);
}

async function m3() {
  await withApp(async ({ request, ledger }) => {
    const acme = Array.from({ length: 5 }, (_, i) =>
      ledger.createInvoice('tenant-acme', { ...sample, status: i % 2 ? 'paid' : 'draft' }));
    ledger.createInvoice('tenant-beta', sample);
    const route = '/api/invoices/export';
    for (const format of ['json', 'ndjson']) {
      const ids = [];
      let cursor;
      do {
        const query = new URLSearchParams({ limit: '2', format });
        if (cursor) query.set('cursor', cursor);
        const res = await request(route + '?' + query);
        assert.equal(res.status, 200, 'Implémenter GET /api/invoices/export.');
        let items;
        if (format === 'json') {
          ({ items, nextCursor: cursor } = await res.json());
        } else {
          assert.match(res.headers.get('content-type'), /ndjson/);
          items = (await res.text()).trim().split('\n').filter(Boolean).map(line => JSON.parse(line));
          cursor = res.headers.get('x-next-cursor');
        }
        assert.equal(items.length, Math.min(2, 5 - ids.length), 'Taille de page incorrecte.');
        ids.push(...items.map(row => row.id));
        assert.equal(Boolean(cursor), ids.length < 5, 'Curseur de continuation incorrect.');
      } while (cursor);
      assert.deepEqual(ids, acme.map(row => row.id), 'Ordre, isolation et exhaustivité des pages.');
    }
    const filtered = await (await request(route + '?status=paid')).json();
    assert.deepEqual(filtered.items.map(row => row.id), [acme[1].id, acme[3].id]);
    for (const query of ['limit=0', 'limit=101', 'limit=1.5', 'format=csv', 'cursor=unknown', 'cursor=']) {
      assert.equal((await request(route + '?' + query)).status, 400, 'Paramètre invalide accepté : ' + query);
    }
  });
}

async function m4() {
  const skill = (await document('.agents/skills/security-audit/SKILL.md')).replace(/^\uFEFF/, '').replaceAll('\r\n', '\n');
  const frontmatter = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(skill)?.[1] ?? '';
  assert.match(frontmatter, /^name:[ \t]+(['"]?)security-audit\1[ \t]*$/m, 'Renseigner name: security-audit dans le frontmatter.');
  assert.match(frontmatter, /^description:[ \t]*(?:[>|][+-]?[ \t]*\n[ \t]+\S|\S.+$)/m, 'Renseigner description dans le frontmatter.');
  assert.match(await document('src/webhooks.js'), /\btimingSafeEqual\s*\(/, 'Comparer les condensats en temps constant.');
  const rawBody = Buffer.from('{"event":"payment"}');
  const secret = Buffer.alloc(32, 7);
  const nowSeconds = 1_800_000_000;
  function signed(offset, baseSeconds = nowSeconds, body = rawBody) {
    const timestamp = String(baseSeconds + offset);
    const signature = createHmac('sha256', secret).update(timestamp + '.').update(body).digest('hex');
    return { secret, rawBody: body, nowSeconds: baseSeconds, signature, timestamp };
  }
  const valid = signed(0);
  for (const offset of [0, -300, 300]) {
    assert.equal(verifyWebhookSignature(signed(offset)), true, `Accepter la borne de fraîcheur ${offset}s.`);
  }
  for (const input of [signed(-301), signed(301), { ...valid, signature: '00' }, { ...valid, signature: '0'.repeat(64) }]) {
    assert.equal(verifyWebhookSignature(input), false, 'Refuser proprement la signature ou la date invalide.');
  }
  await withApp(async ({ request, ledger }) => {
    const liveNow = Math.floor(Date.now() / 1000);
    const liveBody = Buffer.from(JSON.stringify({ event: 'payment.settled', amountCents: 6000 }));
    const liveValid = signed(0, liveNow, liveBody);
    const liveRes = await request('/api/webhooks/payment', {
      payload: JSON.parse(liveBody.toString('utf8')),
      headers: { 'x-timestamp': liveValid.timestamp, 'x-signature': liveValid.signature },
    });
    assert.equal(liveRes.status, 202, 'POST /api/webhooks/payment signé et frais doit renvoyer 202.');
    const liveExpired = signed(-301, liveNow, liveBody);
    const expiredRes = await request('/api/webhooks/payment', {
      payload: JSON.parse(liveBody.toString('utf8')),
      headers: { 'x-timestamp': liveExpired.timestamp, 'x-signature': liveExpired.signature },
    });
    assert.equal(expiredRes.status, 401, 'POST /api/webhooks/payment expiré (>300s) doit renvoyer 401.');
    const tamperedRes = await request('/api/webhooks/payment', {
      payload: { event: 'payment.settled', amountCents: 1 },
      headers: { 'x-timestamp': liveValid.timestamp, 'x-signature': liveValid.signature },
    });
    assert.equal(tamperedRes.status, 401, 'POST /api/webhooks/payment au corps altéré doit renvoyer 401.');

    const acme = ledger.createInvoice('tenant-acme', sample);
    for (const path of ['/api/invoices/' + acme.id, '/api/invoices/export?tenant=tenant-acme']) {
      assert.ok([403, 404].includes((await request(path, { key: 'demo-beta' })).status), 'Refuser la lecture hors tenant.');
    }
    const betaPage = await request('/api/invoices/export', { key: 'demo-beta' });
    assert.equal(betaPage.status, 200, 'Export du tenant autorisé doit renvoyer 200.');
    assert.deepEqual((await betaPage.json()).items, [], 'Un tenant sans facture doit recevoir une liste vide.');
  }, { webhookSecret: secret });
}

async function m5() {
  for (const file of ['metrics.js', 'retry-queue.js']) await document('src/' + file);
  await import('../src/metrics.js');
  const { RetryQueue } = await import('../src/retry-queue.js');
  let ms = 0;
  let step = 7;
  await withApp(async ({ request }) => {
    assert.equal((await request('/api/metrics')).status, 403, 'Métriques réservées au rôle admin.');
    const adminMetrics = () => request('/api/metrics', { key: 'demo-admin' });
    const empty = await adminMetrics();
    assert.equal(empty.status, 200, 'GET /api/metrics admin doit renvoyer 200.');
    assert.deepEqual(await empty.json(), { invoiceCount: 0, totalVolumeCents: 0, errorCount: 0, avgLatencyMs: 0 }, 'Métriques initiales attendues à zéro.');
    for (let n = 0; n < 2; n++) {
      const res = await request('/api/invoices', { payload: sample, headers: { 'idempotency-key': 'm5' } });
      assert.ok([200, 201].includes(res.status), 'Création ou rejeu de facture attendu en 200/201.');
    }
    step = 50;
    await request('/api/invoices', { key: 'demo-beta', payload: sample });
    assert.equal((await request('/api/invoices/missing', { key: 'demo-beta' })).status, 404, '404 beta attendu.');
    step = 7;
    assert.equal((await request('/api/invoices/missing')).status, 404, '404 acme attendu.');
    const res = await adminMetrics();
    assert.equal(res.status, 200, 'GET /api/metrics admin doit renvoyer 200.');
    assert.deepEqual(await res.json(), { invoiceCount: 1, totalVolumeCents: 6000, errorCount: 1, avgLatencyMs: 7 }, 'Les métriques doivent être isolées par tenant.');
  }, { nowMs: () => (ms += step) });

  let now = 0;
  const queue = new RetryQueue({ clock: () => now, baseDelayMs: 10, maxAttempts: 3 });
  const calls = [];
  let successAttempts = 0;
  const id = queue.enqueue(async () => { calls.push(now); throw new Error('indisponible'); });
  queue.enqueue(async () => { if (++successAttempts === 1) throw new Error('temporaire'); });
  for (now of [0, 9, 10, 29, 30, 99]) await queue.runDue();
  assert.deepEqual(calls, [0, 10, 30], 'Vérifier backoff et plafond de tentatives.');
  assert.equal(successAttempts, 2, 'Retirer les jobs réussis.');
  const dead = queue.getDeadLetters();
  assert.equal(dead.length, 1);
  assert.equal(dead[0].id, id);
  assert.equal(dead[0].attempts, 3);
}

const missions = { m1, m2, m3, m4, m5 };
const selection = process.argv[2];
if (selection !== 'all' && !Object.hasOwn(missions, selection)) {
  process.stderr.write('Usage : node scripts/check-mission.mjs m1|m2|m3|m4|m5|all\n');
  process.exitCode = 2;
} else {
  for (const [name, run] of Object.entries(missions)) {
    if (selection !== 'all' && name !== selection) continue;
    try {
      await run();
      process.stdout.write(`${name.toUpperCase()} · validée\n`);
    } catch (error) {
      process.stderr.write(`${name.toUpperCase()} · à compléter — ${error.message}\n`);
      process.exitCode = 1;
    }
  }
}
