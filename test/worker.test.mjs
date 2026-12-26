import assert from 'node:assert/strict';
import test from 'node:test';
import worker from '../worker.mjs';

const host = 'www.rockfoxai.com';
const base = `https://${host}/products/camp`;
const assets = { ASSETS: { fetch: request => new Response(new URL(request.url).pathname) } };

function visit(path, country, cookie = '') {
  const request = new Request(`${base}${path}`, { headers: { Cookie: cookie } });
  request.cf = { country };
  return worker.fetch(request, assets);
}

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
    const response = await worker.fetch(new Request(`https://${host}/products/camp/${path}`), env);
    assert.equal(await response.text(), `GET /${asset}`);
  }
});

test('ignores browser language when Cloudflare location is unavailable', async () => {
  for (const path of ['', 'guide/', 'zh/', 'zh/guide/']) {
    const headers = { 'Accept-Language': path.startsWith('zh/') ? 'en' : 'zh-CN' };
    const response = await worker.fetch(new Request(`${base}/${path}`, { headers }), assets);
    assert.equal(await response.text(), `/${path}index.html`);
  }
});

test('only CN defaults to Chinese, without persisting or caching the region decision', async () => {
  for (const page of ['', '/guide']) {
    for (const suffix of ['', '/', '/index.html']) {
      const response = await visit(`${page}${suffix}?ref=share`, 'CN');
      assert.equal(response.status, 302);
      assert.equal(response.headers.get('location'), `${base}/zh${page}/?ref=share`);
      assert.match(response.headers.get('cache-control'), /no-store/);
      assert.equal(response.headers.get('set-cookie'), null);
    }
    for (const country of ['HK', 'MO', 'TW', 'SG', 'US', 'XX']) {
      const response = await visit(`${page}/`, country);
      assert.equal(await response.text(), `${page}/index.html`);
      assert.equal(response.headers.get('set-cookie'), null);
    }
  }
});

test('manual language switches override location and persist across the homepage and guide', async () => {
  const english = await visit('/guide/?lang=en', 'CN', 'camp_lang=zh');
  assert.equal(await english.text(), '/guide/index.html');
  const cookie = english.headers.get('set-cookie');
  assert.match(cookie, /^camp_lang=en; Path=\/products\/camp;/);
  assert.match(english.headers.get('cache-control'), /no-store/);
  const home = await visit('/', 'CN', `other=1; ${cookie.split(';')[0]}; more=2`);
  assert.equal(await home.text(), '/index.html');

  const chinese = await visit('/zh/?lang=zh', 'US', 'camp_lang=en');
  assert.equal(await chinese.text(), '/zh/index.html');
  const preference = chinese.headers.get('set-cookie').split(';')[0];
  assert.equal(preference, 'camp_lang=zh');
  const guide = await visit('/guide/', 'US', preference);
  assert.equal(guide.headers.get('location'), `${base}/zh/guide/`);
});

test('a shared Chinese URL stays in Chinese and does not change a saved English preference', async () => {
  const response = await visit('/zh/guide/', 'US', 'camp_lang=en');
  assert.equal(await response.text(), '/zh/guide/index.html');
  assert.equal(response.headers.get('set-cookie'), null);
});

test('invalid preferences do not override location, and static assets skip language negotiation', async () => {
  const response = await visit('/?lang=unknown', 'CN', 'other_camp_lang=en; camp_lang=english');
  assert.equal(response.headers.get('location'), `${base}/zh/?lang=unknown`);
  const css = await visit('/styles.css?lang=zh', 'CN');
  assert.equal(await css.text(), '/styles.css');
  assert.equal(css.headers.get('set-cookie'), null);
  assert.equal(css.headers.get('cache-control'), null);
});

test('leaves other products and similarly named paths to the origin', async t => {
  const origin = t.mock.method(globalThis, 'fetch', async () => new Response('origin'));
  for (const path of ['/', '/products/other', '/products/camping']) {
    const request = new Request(`https://${host}${path}`);
    assert.equal(await (await worker.fetch(request, {})).text(), 'origin');
    assert.equal(origin.mock.calls.at(-1).arguments[0], request);
  }
});
