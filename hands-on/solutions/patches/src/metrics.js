export class Metrics {
  #requests = new Map();

  record(tenantId, status, durationMs) {
    const stats = this.#requests.get(tenantId) ?? { count: 0, errors: 0, duration: 0 };
    stats.count += 1;
    if (status >= 400) stats.errors += 1;
    stats.duration += Math.max(0, durationMs);
    this.#requests.set(tenantId, stats);
  }

  snapshot(ledger, tenantId) {
    const stats = this.#requests.get(tenantId);
    const invoices = ledger.listInvoices(tenantId);
    return {
      invoiceCount: invoices.length,
      totalVolumeCents: invoices.reduce((sum, invoice) => sum + invoice.totalCents, 0),
      errorCount: stats?.errors ?? 0,
      avgLatencyMs: stats ? stats.duration / stats.count : 0,
    };
  }
}
