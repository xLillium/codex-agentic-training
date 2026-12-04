import { problem } from './input.js';

// Public classroom identities; this process listens on loopback.
const identities = new Map([
  ['demo-acme', { tenantId: 'tenant-acme', role: 'member' }],
  ['demo-beta', { tenantId: 'tenant-beta', role: 'member' }],
  ['demo-admin', { tenantId: 'tenant-acme', role: 'admin' }],
]);

export function authenticateRequest(request) {
  const actor = identities.get(request.headers['x-api-key']);
  if (!actor) throw problem(401, 'Unknown identity');
  return { ...actor };
}

export function assertTenant(actor, tenantId) {
  if (actor.tenantId !== tenantId) throw problem(403, 'Forbidden');
}

export function requireAdmin(actor) {
  if (actor.role !== 'admin') throw problem(403, 'Forbidden');
}
