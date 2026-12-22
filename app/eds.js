// Everything the app reads comes from a Frescopa site on AEM Edge Delivery Services
// (scdemos/demo, unless ?site= picks another).
// It shows published content (previewed content while CONTENT_ROOT is under /drafts).
// With ?preview it shows previewed content: that's how Frescopa Studio shows authors
// their changes before they publish.
export const ORG = 'scdemos';
// ?site= picks another Frescopa site in scdemos, such as a clone (a Frescopa Studio
// channel can pass it as {site}); without it the app shows scdemos/demo.
const PARAMS = new URLSearchParams(window.location.search);
// `scdemos/<site>`, with or without a leading slash, works too.
export const SITE_NAME = (PARAMS.get('site') ?? 'demo').replace(new RegExp(`^/?${ORG}/`), '');
if (SITE_NAME.length > 50 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(SITE_NAME)) {
  const message = 'Invalid site parameter: use up to 50 lowercase letters, numbers and single hyphens.';
  document.getElementById('view').textContent = message; // nothing else can start without a site
  throw new Error(message);
}
// Where the Frescopa content lives in the site (a folder such as /drafts/frescopa while
// it's authored there), and the site branch that serves its code.
const CONTENT_ROOT = '';
const BRANCH = 'main';
// ?preview: Frescopa Studio opened the app, so it reads previewed content and takes
// the author's drafts from Studio.
export const STUDIO_PREVIEW = PARAMS.has('preview');
// Draft pages aren't published, so while the content lives under /drafts the app
// always reads previewed content.
export const PREVIEW = CONTENT_ROOT.startsWith('/drafts/') || STUDIO_PREVIEW;
// While developing (app on localhost), site code and content come from `aem up` on
// localhost:3000, so site changes can be tried with the app before they're pushed.
export const LOCAL = window.location.hostname === 'localhost';
export const SITE = LOCAL
  ? 'http://localhost:3000'
  : `https://${BRANCH}--${SITE_NAME}--${ORG}.aem.${PREVIEW ? 'page' : 'live'}`;
// The site's content is organised by language: /en, /de, …
export const LOCALE = `${CONTENT_ROOT}/en`;

/** Fragments live in the shared /fragments folder or in a language folder's own. */
export function isFragmentPath(path) {
  return [`${CONTENT_ROOT}/fragments/`, `${LOCALE}/fragments/`].some((root) => path.startsWith(root));
}

// The app document: tabs, quick actions, featured campaign, screen text and labels.
// Authored as structured content in DA. A Helix 6 site keeps it as JSON and delivers it
// as <path>.json; a DA site keeps it as HTML, which the structured content worker
// delivers as JSON. The AEM admin's ping tells the two apart (a Helix 6 site answers
// with x-api-upgrade-available, as in Frescopa Studio), so DA sites, Helix 6 sites and
// their clones all work, and the app only calls the worker for a DA site.
// See https://www.aem.live/docs/ew/administering/structured-content
// Which app document to show: ?doc= names one in an /app folder of the site (Frescopa
// Studio passes the document it edits, e.g. /en/app/experience-next for a next release).
const DOC_PARAM = PARAMS.get('doc') || '';
export const DOCUMENT = /^(\/[a-z0-9][a-z0-9-]*)*\/app\/[a-z0-9][a-z0-9-]*$/.test(DOC_PARAM)
  ? DOC_PARAM
  : `${LOCALE}/app/experience`;
export const EXPERIENCE = [
  `${SITE}${DOCUMENT}.json`,
  `https://da-sc.adobeaem.workers.dev/${PREVIEW ? 'preview' : 'live'}/${ORG}/${SITE_NAME}${DOCUMENT}`,
];
export const PING = `https://admin.hlx.page/ping/${ORG}/${SITE_NAME}`;

/**
 * Absolute URL on the site for a site path. Anything that resolves to another host
 * (e.g. `//host/x` or a full URL) is refused: aem-embed runs the code of the site it
 * embeds, so content must never be able to point the app at another site.
 */
export function siteUrl(path) {
  const url = new URL(path, SITE);
  if (url.origin !== SITE) throw new Error(`not a site path: ${path}`);
  return url.href;
}

// Edge Commerce serves the site's products (their pages, index and images) from aem.network. Its
// product index has no CORS, so the app reads it through the site's CloneIt worker, which adds it.
const NETWORK = `https://${BRANCH}--${SITE_NAME}--${ORG}.aem.network`;
// product images Edge Commerce hasn't copied yet still point at the site's published media
const LIVE = `https://${BRANCH}--${SITE_NAME}--${ORG}.aem.live`;
const PRODUCT_INDEX = `https://demo.bbird.live/cloneit/products/${ORG}/${SITE_NAME}`;

/** Absolute URL of an image from the site, or from its products (aem.network, or its published media). */
export function mediaUrl(path) {
  const url = new URL(path, SITE);
  if (![SITE, NETWORK, LIVE].includes(url.origin)) throw new Error(`not a site image: ${path}`);
  return url.href;
}

export async function getJSON(path) {
  const resp = await fetch(siteUrl(path));
  if (!resp.ok) throw new Error(`${path}: ${resp.status}`);
  return resp.json();
}

/** Rows of a single sheet, or of a query index. */
export async function getSheet(path) {
  return (await getJSON(path)).data;
}

const slug = (path) => path.split('/').pop();

// The Structured Content API's index of the site's entries, which it searches with GraphQL.
// See https://www.aem.live/docs/ew/developing/structured-content-api
export const QUERY_API = `https://sc-api.aem.services/${PREVIEW ? 'preview' : 'live'}/${ORG}/${SITE_NAME}/query.json`;

/**
 * A Structured Content entry as a row with the columns the screens read from sheets
 * (title, summary, image, badge, audience, priceLabel, url; name, street, city, hours
 * for places), so a screen shows a sheet or a collection the same way. Its url is the
 * entry's page, which the site renders from the entry (JSON2HTML).
 */
function entryRow(path, { data: d = {} }) {
  let image = '';
  if (d.image?.src) {
    // entries keep their images next to them: ./media_….jpg#width=…
    const url = new URL(d.image.src, `${SITE}${path}`);
    url.hash = '';
    // the site's media: a card-sized, compressed copy
    if (url.origin === SITE) url.search = '?width=750&format=webply&optimize=medium';
    image = url.href;
  }
  return {
    id: slug(path),
    url: path,
    title: d.title ?? d.name ?? '',
    name: d.name ?? d.title ?? '',
    // a place without a summary shows its address
    summary: d.summary ?? d.teaser ?? d.intro ?? [d.street, d.city].filter(Boolean).join(', '),
    image,
    badge: d.badge?.label ?? '',
    audience: Array.isArray(d.audience) ? d.audience[0] : (d.eyebrow ?? d.category ?? ''),
    priceLabel: typeof d.price === 'string' ? d.price : (d.price?.label ?? ''),
    featured: d.featured ? 'true' : '',
    start: d.start ?? '',
    end: d.end ?? '',
    street: d.street ?? '',
    city: d.city ?? '',
    hours: d.hours ?? '',
  };
}

/**
 * The rows a screen lists, from its source: a sheet or query index (`/en/data/offers.json`)
 * or a Structured Content collection (`/en/data/collections/offers`), whose entries are read
 * in the collection's order. Entries that can't be read are left out.
 */
// A list shows at most this many items, and a collection's entries load this many at a time,
// so a big collection can't make every visitor fetch hundreds of documents.
export const MAX_ROWS = 60;
const PARALLEL = 6;

export async function getRows(source, limit) {
  // a sheet or the pages of a folder are one request: all their rows unless a limit is given;
  // a collection costs a request per entry, so it never loads more than MAX_ROWS
  const max = Math.min(Math.max(Number(limit) || MAX_ROWS, 1), MAX_ROWS);
  const some = (rows) => (limit ? rows.slice(0, max) : rows);
  if (source.startsWith('pages:')) return some(await pageRows(source.slice(6)));
  if (source.startsWith('query:')) return queryRows(source.slice(6).trim(), max);
  const json = await getJSON(/\.json$/.test(source) ? source : `${source}.json`);
  if (json.metadata?.schemaName !== 'collection') return some(json.data ?? []);
  const paths = [...new Set((json.data?.items ?? [])
    .filter((item) => typeof item === 'string' && /^\/[a-z0-9]/.test(item))
    .map((item) => item.replace(/\.json$/, '')))].slice(0, max);
  const rows = new Array(paths.length).fill(null);
  let next = 0;
  const worker = async () => {
    while (next < paths.length) {
      const i = next;
      next += 1;
      try {
        rows[i] = entryRow(paths[i], await getJSON(`${paths[i]}.json`));
      } catch (error) {
        console.error(error);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(PARALLEL, paths.length) }, worker));
  return rows.filter(Boolean);
}

/**
 * The site's products, in the order of its products sheet, from Edge Commerce's product index (published
 * products). Rows have the sheet's columns; url is the product page and image an absolute URL.
 */
export async function getProducts(index) {
  const resp = await fetch(`${PRODUCT_INDEX}${index}`);
  if (!resp.ok) throw new Error(`${index}: ${resp.status}`);
  return ((await resp.json()).data ?? [])
    .map((row) => ({
      ...row,
      url: row.path,
      image: row.image ? new URL(row.image, `${NETWORK}${row.path.replace(/[^/]*$/, '')}`).href : '',
    }))
    .sort((a, b) => (Number(a.position) || 0) - (Number(b.position) || 0));
}

/** The site's pages from its query index (all slices), for sites without an app document. */
export async function getPages() {
  const rows = [];
  for (let offset = 0; offset < 10000; offset += 1000) {
    // the index answers 1000 rows at most per request
    const json = await getJSON(`/query-index.json?offset=${offset}&limit=1000`);
    rows.push(...(json.data ?? []));
    if (!json.data?.length || rows.length >= (json.total ?? 0)) break;
  }
  return rows;
}

/**
 * The pages under a folder (`/en/stories/`), from the query index, as card rows: their
 * title, description and image. Pages marked noindex are left out.
 */
async function pageRows(prefix) {
  if (!/^\/[a-z0-9/-]*$/.test(prefix)) return [];
  return (await getPages())
    .filter((p) => typeof p.path === 'string' && p.path.startsWith(prefix) && p.path !== prefix)
    .filter((p) => !/noindex/i.test(p.robots ?? ''))
    .map((p) => ({
      id: slug(p.path.replace(/\/$/, '')),
      url: p.path,
      title: p.title ?? '',
      name: p.title ?? '',
      summary: p.description ?? '',
      image: p.image && !p.image.includes('default-meta-image') ? p.image : '',
    }));
}

/**
 * The entries that match a query (`schemaName:event price:"Free for members"`), found with
 * GraphQL in one request. The index also holds rendered pages, which have no `data`, and can hold
 * settings documents (/data/, /app/) and other languages: they're left out before the limit applies, so they don't use it up.
 */
async function queryRows(q, limit) {
  if (!q) return [];
  const graphql = `{ results(q: ${JSON.stringify(q)}) { data { path data } } }`;
  const resp = await fetch(`${QUERY_API}?q=${encodeURIComponent(graphql)}`, { signal: AbortSignal.timeout(8000) }); // Home waits for its rows
  if (!resp.ok) throw new Error(`query ${q}: ${resp.status}`);
  const json = await resp.json();
  if (json.errors?.length) throw new Error(`query ${q}: ${json.errors[0].message}`);
  return (json.data?.results?.data ?? json.data ?? [])
    .filter(({ path, data }) => data && path?.startsWith(`${LOCALE}/`) && !/\/(data|app)\//.test(path))
    .slice(0, limit)
    .flatMap((entry) => {
      try {
        return [entryRow(entry.path.replace(/\.json$/, ''), entry)];
      } catch (error) {
        console.error(error); // one bad entry doesn't hide the others
        return [];
      }
    });
}

/** The app document's data. Fails with { missing: true } when the site has none. */
export async function getExperience() {
  const [json, worker] = EXPERIENCE;
  const ping = await fetch(PING);
  if (!ping.ok) throw new Error(`site check: ${ping.status}`);
  const helix6 = ping.headers.has('x-api-upgrade-available');
  const resp = await fetch(helix6 ? json : worker, { cache: 'no-cache' });
  if (resp.status === 404) throw Object.assign(new Error('no app document'), { missing: true });
  if (!resp.ok) throw new Error(`app document: ${resp.status}`);
  return (await resp.json()).data;
}

let embedReady;
/**
 * Loads the aem-embed web component and the site's fonts, once.
 * See https://www.aem.live/docs/aem-embed
 */
export function loadEmbed() {
  if (!embedReady) {
    // @font-face does not apply inside shadow DOM, so the host page loads the site fonts
    const fonts = document.createElement('link');
    fonts.rel = 'stylesheet';
    fonts.href = siteUrl('/styles/fonts.css');
    document.head.append(fonts);
    embedReady = import(siteUrl('/scripts/aem-embed.js'));
  }
  return embedReady;
}

/**
 * An <aem-embed> for a site page or fragment, rendered by the site's own code.
 * @param {string} path site path, e.g. /fragments/booking-experience
 * @param {string} [query] prefill values for blocks that read them (booking)
 */
export function embed(path, query = '') {
  const url = siteUrl(path);
  loadEmbed();
  const node = document.createElement('aem-embed');
  node.setAttribute('url', url);
  if (query) node.dataset.query = query;
  return node;
}
