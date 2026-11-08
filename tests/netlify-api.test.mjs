import test from 'node:test';
import assert from 'node:assert/strict';
import handler, {config} from '../netlify/functions/api.mjs';

const base = 'https://aura-drive.netlify.app';
test('Netlify routes API requests without exposing server credentials', async () => {
  assert.equal(config.path, '/api/*');
  const response = await handler(new Request(base + '/api/config'));
  assert.equal(response.status, 200);
  assert.deepEqual(Object.keys(await response.json()).sort(), ['mapsKey', 'routes', 'weather']);
  assert.equal((await handler(new Request(base + '/api/missing'))).status, 404);
  assert.equal((await handler(new Request(base + '/api/weather?lat=invalid&lng=127'))).status, 400);
});
test('HTTPS production, preview and custom origins reach chat; foreign origins do not', async () => {
  for (const origin of [base, 'https://deploy-preview-1--aura-drive.netlify.app', 'https://drive.example.com']) {
    const response = await handler(new Request(origin + '/api/chat', {headers: {origin}}));
    assert.equal(response.status, 200);
    assert.deepEqual(Object.keys(await response.json()).sort(), ['configured', 'model']);
  }
  for (const headers of [{origin: 'https://evil.example'}, {origin: 'null'}, {'sec-fetch-site': 'cross-site'}]) {
    assert.equal((await handler(new Request(base + '/api/chat', {headers}))).status, 403);
  }
});
test('chat POST preserves authentication requirement and byte limit', async () => {
  const request = body => new Request(base + '/api/chat', {
    method: 'POST', headers: {origin: base, 'content-type': 'application/json'}, body,
  });
  assert.equal((await handler(request('{}'))).status, 401);
  assert.equal((await handler(request('가'.repeat(80001)))).status, 413);
  const declared = request('{}');
  declared.headers.set('content-length', '240001');
  assert.equal((await handler(declared)).status, 413);
});
