import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequest } from '../functions/api/_middleware.js';

const ask = ip => onRequest({ request: new Request('https://x.test/api/film', { headers: { 'cf-connecting-ip': ip } }), next: () => new Response('ok') });

test('the 201st lookup in a minute is refused, other visitors are not', async () => {
  for (let i = 0; i < 200; i++) assert.equal((await ask('a')).status, 200);
  const refused = await ask('a');
  assert.equal(refused.status, 429);
  assert.ok(Number(refused.headers.get('retry-after')) > 0);
  assert.equal((await ask('b')).status, 200);
});
