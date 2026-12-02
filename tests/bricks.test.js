import test from 'node:test';
import assert from 'node:assert/strict';
import { paymentPayload } from '../server/bricks.js';
import { buildOrder } from '../server/catalog.js';

const site = 'https://temporada.appvexa.online';
const catalogOrder = buildOrder(['lucro']);
const order = { id: 'pedido', items: JSON.stringify(catalogOrder.items), total_cents: catalogOrder.total };
const payer = { email: 'cliente@example.com', identification: { type: 'CPF', number: '12345678900' } };

test('Pix uses the saved order total and reference and forwards no client-supplied amount', () => {
  const payload = paymentPayload({ payment_method_id: 'pix', payer, transaction_amount: 0.01, external_reference: 'other', token: 'unneeded-token' }, order, site);
  assert.equal(payload.transaction_amount, 39.8);
  assert.equal(payload.external_reference, order.id);
  assert.equal(payload.notification_url, site + '/api/mercadopago/webhook?source_news=webhooks');
  assert.deepEqual(payload.payer, payer);
  assert.equal(payload.token, undefined);
});

test('card submission uses only the token and verified order fields', () => {
  const card = { payment_method_id: 'visa', token: 'token-de-exemplo', issuer_id: 1, installments: 2, payer, card_number: 'unknown', status: 'approved' };
  const payload = paymentPayload(card, order, site);
  assert.equal(payload.token, card.token);
  assert.equal(payload.installments, 2);
  assert.equal(payload.three_d_secure_mode, 'optional');
  assert.equal(payload.card_number, undefined);
  assert.equal(payload.status, undefined);
  assert.equal(paymentPayload({ ...card, token: undefined }, order, site), null);
  assert.equal(paymentPayload({ ...card, installments: 0 }, order, site), null);
});
