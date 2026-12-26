import assert from 'node:assert/strict';
import test from 'node:test';
import worker from '../worker.mjs';

const host = 'www.rockfoxai.com';

test('canonicalizes the Camp entry URL without losing query parameters', () => {
  const response = worker.fetch(new Request(`http://${host}/products/camp?ref=home`), {});
  assert.equal(response.status, 308);
  assert.equal(response.headers.get('location'), `https://${host}/products/camp/?ref=home`);
});

test('canonicalizes both languages for relative links without losing query parameters', () => {
  for (const [path, canonical] of [
    ['guide', 'guide/'],
    ['guide/index.html', 'guide/'],
    ['index.html', ''],
    ['zh', 'zh/'],
    ['zh/index.html', 'zh/'],
    ['zh/guide', 'zh/guide/'],
    ['zh/guide/index.html', 'zh/guide/'],
  ]) {
    const response = worker.fetch(new Request(`https://${host}/products/camp/${path}?ref=home`), {});
    assert.equal(response.status, 308);
    assert.equal(response.headers.get('location'), `https://${host}/products/camp/${canonical}?ref=home`);
  }
});

test('maps the homepage and relative assets to the static binding', async () => {
  const env = { ASSETS: { fetch: request => new Response(`${request.method} ${new URL(request.url).pathname}`) } };
  for (const [path, asset] of [['', 'index.html'], ['downloads.js', 'downloads.js'], ['assets/camp.svg', 'assets/camp.svg']]) {
    const response = worker.fetch(new Request(`https://${host}/products/camp/${path}`), env);
    assert.equal(await response.text(), `GET /${asset}`);
  }
});

test('uses the URL to select a language regardless of browser preferences', async () => {
  const env = { ASSETS: { fetch: request => new Response(new URL(request.url).pathname) } };
  for (const path of ['', 'guide/', 'zh/', 'zh/guide/']) {
    const headers = { 'Accept-Language': path.startsWith('zh/') ? 'en' : 'zh-CN' };
    const response = worker.fetch(new Request(`https://${host}/products/camp/${path}`, { headers }), env);
    assert.equal(await response.text(), `/${path}index.html`);
  }
});

test('leaves other products and similarly named paths to the origin', async t => {
  const origin = t.mock.method(globalThis, 'fetch', async () => new Response('origin'));
  for (const path of ['/', '/products/other', '/products/camping']) {
    const request = new Request(`https://${host}${path}`);
    assert.equal(await (await worker.fetch(request, {})).text(), 'origin');
    assert.equal(origin.mock.calls.at(-1).arguments[0], request);
  }
});
