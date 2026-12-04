import { createHmac, timingSafeEqual } from 'node:crypto';

export function verifyWebhookSignature({ rawBody, signature, timestamp, secret, nowSeconds = Math.floor(Date.now() / 1000) }) {
  if (typeof timestamp !== 'string' || !/^\d{1,12}$/.test(timestamp) ||
      !Number.isSafeInteger(nowSeconds) || Math.abs(Number(timestamp) - nowSeconds) > 300) return false;
  if (typeof signature !== 'string' || !/^[a-f\d]{64}$/i.test(signature)) return false;
  const expected = createHmac('sha256', secret).update(timestamp + '.').update(rawBody).digest();
  const supplied = Buffer.from(signature, 'hex');
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}
