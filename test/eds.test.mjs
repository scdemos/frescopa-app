import assert from 'node:assert/strict';
import { test } from 'node:test';

let run = 0;
async function load(search = '', hostname = 'scdemos.github.io') {
  const previous = globalThis.window;
  globalThis.window = { location: { search, hostname } };
  const url = new URL('../app/eds.js', import.meta.url);
  url.searchParams.set('test', String(run += 1));
  try {
    return await import(url.href);
  } finally {
    if (previous === undefined) delete globalThis.window;
    else globalThis.window = previous;
  }
}

test('keeps demo and live content as the default', async () => {
  const eds = await load();
  assert.equal(eds.SITE_NAME, 'demo');
  assert.equal(eds.SITE, 'https://main--demo--scdemos.aem.live');
  assert.equal(eds.EXPERIENCE, 'https://da-sc.adobeaem.workers.dev/live/scdemos/demo/en/app/experience');
});

test('routes clone content, products and media to the selected site', async (t) => {
  const eds = await load('?site=mywknd');
  assert.equal(eds.SITE, 'https://main--mywknd--scdemos.aem.live');
  assert.equal(eds.EXPERIENCE, 'https://da-sc.adobeaem.workers.dev/live/scdemos/mywknd/en/app/experience');
  assert.equal(eds.siteUrl('/en/help'), 'https://main--mywknd--scdemos.aem.live/en/help');
  assert.equal(eds.mediaUrl('https://main--mywknd--scdemos.aem.network/image.jpg'), 'https://main--mywknd--scdemos.aem.network/image.jpg');
  assert.throws(() => eds.siteUrl('https://other.example/en/help'), /not a site path/);
  assert.throws(() => eds.mediaUrl('https://main--demo--scdemos.aem.live/image.jpg'), /not a site image/);
  t.mock.method(globalThis, 'fetch', async (url) => {
    assert.equal(url, 'https://demo.bbird.live/cloneit/products/scdemos/mywknd/en/products/index.json');
    return Response.json({ data: [] });
  });
  assert.deepEqual(await eds.getProducts('/en/products/index.json'), []);
});

test('combines clone selection with preview and another app document', async () => {
  const eds = await load('?site=mywknd&preview&doc=/en/app/experience-next');
  assert.equal(eds.SITE, 'https://main--mywknd--scdemos.aem.page');
  assert.equal(eds.EXPERIENCE, 'https://da-sc.adobeaem.workers.dev/preview/scdemos/mywknd/en/app/experience-next');
});

test('preserves local development routing', async () => {
  const eds = await load('?site=mywknd', 'localhost');
  assert.equal(eds.SITE, 'http://localhost:3000');
});

test('rejects invalid site parameters instead of using another site', async () => {
  for (const site of ['', 'MySite', 'a--b', '-a', 'a-', '../demo', 'demo.example', 'a'.repeat(51)]) {
    await assert.rejects(load(`?site=${encodeURIComponent(site)}`), /Invalid site parameter/);
  }
});
