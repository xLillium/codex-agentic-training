// Enabling this endpoint requires authenticating the signed body and timestamp.
export function verifyWebhookSignature({ rawBody, signature, timestamp, secret, nowSeconds }) {
  return false;
}
