import {
  DOCUMENT, EXPERIENCE, LOCAL, LOCALE, ORG, QUERY_API, SITE, SITE_NAME, STUDIO_PREVIEW, getExperience,
  getPages, isFragmentPath, loadEmbed,
} from './eds.js';
import { el, icon } from './ui.js';
import { closeSheet, openSheet } from './sheet.js';
import home from './screens/home.js';
import offers from './screens/offers.js';
import products from './screens/products.js';
import locations from './screens/locations.js';
import cards from './screens/cards.js';
import page from './screens/page.js';

// How a list screen looks. The app document's `screens` pick one by name.
const LAYOUTS = {
  offers, products, places: locations, cards,
};

// The built-in screens, as the Frescopa site (scdemos/demo) has them. The app document's
// `screens` can change their source or layout, or add screens (a collection of hotels, the
// pages of a folder), so any site's content fills the app; their text, the tabs and the
// quick actions come from the app document authors edit in DA (Frescopa Studio).
const BUILT_IN = {
  home: { layout: home },
  offers: { layout: offers, source: `${LOCALE}/data/offers.json` },
  shop: { layout: products, source: `${LOCALE}/products/index.json` },
  houses: {
    layout: locations,
    source: `${LOCALE}/data/locations.json`,
    itemLink: `${LOCALE}/booking?location={id}`,
  },
};

// Text the app shows when the app document doesn't set it (e.g. a site without one).
const DEFAULT_LABELS = {
  'greeting-morning': 'Good morning',
  'greeting-afternoon': 'Good afternoon',
  'greeting-evening': 'Good evening',
  points: 'points',
  actions: 'Quick actions',
  featured: 'Featured',
  loading: 'Loading…',
  error: 'Something went wrong loading this.',
  retry: 'Try again',
  back: 'Back',
  close: 'Close',
};

const SCREEN_ID = /^[a-z][a-z0-9-]*$/;
let SCREENS = BUILT_IN;

/** The built-in screens with the app document's changes and additions. */
function buildScreens() {
  SCREENS = { ...BUILT_IN };
  (experience.screens ?? []).forEach((s) => {
    if (!SCREEN_ID.test(s?.id ?? '') || s.id === 'home') return;
    const base = BUILT_IN[s.id] ?? {};
    // a new screen without a layout shows cards; a built-in one keeps its own
    const layout = LAYOUTS[s.layout] ?? base.layout ?? LAYOUTS.cards;
    const source = typeof s.source === 'string' && /^(\/|pages:\/|query:)/.test(s.source) ? s.source : base.source;
    if (!layout || !source) return;
    SCREENS[s.id] = {
      layout,
      source,
      itemLink: typeof s.itemLink === 'string' ? s.itemLink : base.itemLink,
      title: s.title,
      subtitle: s.subtitle,
    };
  });
}

// Frescopa Studio is a DA app: DA serves it from its preview host for the branch of
// demo or demo-hlx6, whichever site's code runs it (and from `aem up` on localhost:3000
// with ?ref=local while developing it). Drafts for another site's document are ignored
// (see listenToStudio).
// A clone runs Studio from its own site's code, so its own preview host counts too (SITE_NAME
// is checked to be lowercase letters, numbers and hyphens).
const STUDIO_ORIGIN = new RegExp(`^https://[a-z0-9-]+--(demo|demo-hlx6|${SITE_NAME})--scdemos\\.preview\\.da\\.live$`);
const fromStudio = (event) => event.source === window.parent && window.parent !== window
  && (STUDIO_ORIGIN.test(event.origin) || (LOCAL && event.origin === 'http://localhost:3000'));

const view = document.getElementById('view');
const backButton = document.getElementById('back');
const tabBar = document.getElementById('tabs');
const trail = [];
let experience;
let latestRender = 0;

const label = (key) => experience.labels?.[key] ?? DEFAULT_LABELS[key] ?? '';

/** An app screen (its title and subtitle come from content), or a site page shown in the app. */
function screenFor(opens) {
  if (SCREENS[opens]) {
    const { title, subtitle } = experience[opens] ?? {};
    return { ...SCREENS[opens], title: SCREENS[opens].title ?? title, subtitle: SCREENS[opens].subtitle ?? subtitle };
  }
  return { layout: page, source: opens };
}

const HEX = /^#[0-9a-f]{6}$/i;
const FONT = /^[a-z0-9 '-]{1,60}$/i;
// font stylesheets a brand may name (the site's own fonts.css is always loaded for embeds)
const FONT_HOSTS = ['fonts.googleapis.com', 'use.typekit.net', 'fonts.bunny.net'];
// brand colour → the app's design tokens
const THEME = {
  accent: ['--flame', '--flame-dark'], ink: ['--ink'], surface: ['--surface'], sunken: ['--surface-sunken'], muted: ['--muted'], highlight: ['--lime'],
};

/** The app's name, colours and font from the app document's `brand`; Frescopa's without one. */
// Frescopa's name in the shell, restored when a Studio draft drops the brand
const DEFAULT_TITLE = document.title;
const DEFAULT_LOGO = document.querySelector('.logo').textContent;
const DEFAULT_THEME_COLOR = document.querySelector('meta[name="theme-color"]')?.getAttribute('content');

function applyBrand() {
  const { name, theme = {}, font = {} } = experience.brand ?? {};
  const root = document.documentElement.style;
  Object.entries(THEME).forEach(([key, props]) => props.forEach((prop) => {
    if (HEX.test(theme[key] ?? '')) root.setProperty(prop, theme[key]);
    else root.removeProperty(prop);
  }));
  document.querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', HEX.test(theme.surface ?? '') ? theme.surface : DEFAULT_THEME_COLOR);
  if (FONT.test(font.family ?? '')) root.setProperty('font-family', `'${font.family}', system-ui, sans-serif`);
  else root.removeProperty('font-family');
  let fontUrl = '';
  try {
    const url = new URL(font.url ?? '');
    if (url.protocol === 'https:' && FONT_HOSTS.includes(url.hostname)) fontUrl = url.href;
  } catch { /* no brand font */ }
  const link = document.getElementById('brand-font');
  if (!fontUrl) link?.remove();
  else if (!link) document.head.append(el('link', { id: 'brand-font', rel: 'stylesheet', href: fontUrl }));
  else if (link.getAttribute('href') !== fontUrl) link.setAttribute('href', fontUrl);
  const brandName = typeof name === 'string' && name.trim() ? name.trim() : '';
  document.title = brandName || DEFAULT_TITLE;
  document.querySelector('.logo').textContent = brandName || DEFAULT_LOGO;
}

/**
 * A site with no app document still gets an app: Home and one tab per main folder of its
 * pages (up to 4, the biggest first), from the query index.
 */
async function experienceFromPages() {
  const folders = new Map();
  (await getPages()).forEach(({ path, robots }) => {
    if (typeof path !== 'string' || /noindex/i.test(robots ?? '')) return;
    const match = path.match(new RegExp(`^${LOCALE}/([a-z0-9-]+)/[^/]+`));
    if (!match || ['data', 'fragments', 'app', 'drafts', 'docs', 'tools', 'archive'].includes(match[1])) return;
    folders.set(match[1], (folders.get(match[1]) ?? 0) + 1);
  });
  const top = [...folders].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([folder]) => folder);
  const title = (folder) => folder.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase());
  // an icon that fits the folder's name, else a tag
  const iconFor = (folder) => [
    [/event|experience|class|workshop/, 'calendar'], [/location|store|house|hotel|branch|office/, 'pin'],
    [/product|shop|plan/, 'bag'], [/stor|journal|blog|news|article|magazine|help|support/, 'chat'],
  ].find(([re]) => re.test(folder))?.[1] ?? 'tag';
  return {
    member: { hide: true },
    highlights: top.map((folder) => ({ title: title(folder), source: `pages:${LOCALE}/${folder}/`, limit: 6 })),
    screens: top.map((folder) => ({ id: folder, layout: 'cards', title: title(folder), source: `pages:${LOCALE}/${folder}/` })),
    tabs: [{ icon: 'home', label: 'Home', opens: 'home' }, ...top.map((folder) => ({ icon: iconFor(folder), label: title(folder), opens: folder }))],
  };
}

async function render(opens) {
  // a slower, older render must not replace a newer screen
  const id = latestRender + 1;
  latestRender = id;
  backButton.hidden = trail.length < 2;
  view.replaceChildren(el('p.status', { role: 'status' }, label('loading')));
  try {
    const screen = screenFor(opens);
    const content = await screen.layout(screen, { label, experience });
    if (id !== latestRender) return;
    view.replaceChildren(content);
    view.scrollTo(0, 0);
  } catch (error) {
    if (id !== latestRender) return;
    console.error(error);
    const retry = el('button.button', { type: 'button' }, label('retry'));
    retry.addEventListener('click', () => render(opens));
    view.replaceChildren(el('div.status', { role: 'alert' }, el('p', {}, label('error')), retry));
  }
}

function markTab() {
  tabBar.querySelectorAll('button').forEach((b) => {
    if (b.dataset.opens === trail[0]) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
}

function go(opens, { fromTab = false } = {}) {
  if (fromTab) trail.length = 0;
  trail.push(opens);
  markTab();
  render(opens);
}

/**
 * Opens a link from a screen or from embedded site content.
 * - an app screen → that screen
 * - a page listed under "Open in a bottom sheet", or any fragment → bottom sheet (aem-embed)
 * - any other site page → in-app page (aem-embed)
 * - another site → the browser
 */
function open(link, name = '', { fromTab = false } = {}) {
  if (SCREENS[link]) {
    closeSheet();
    go(link, { fromTab });
    return;
  }
  const url = new URL(link, SITE);
  if (url.origin !== SITE) {
    if (/^https?:$/.test(url.protocol)) window.open(url.href, '_blank', 'noopener');
    return;
  }
  const path = url.pathname;
  const sheet = experience.sheets?.find((s) => s.page === path)?.fragment
    ?? (isFragmentPath(path) ? path : null);
  if (sheet) {
    openSheet(sheet, url.search.slice(1), { name, closeLabel: label('close') });
    return;
  }
  closeSheet();
  go(`${path}${url.search}`, { fromTab });
}

// One click handler for app links and links inside embedded site content.
// Links in an embed are root-relative to the site, so they are resolved against SITE
// here instead of the app's own address. Runs in the capture phase so embedded
// site code (e.g. its fragment modal) doesn't also handle the click.
document.addEventListener('click', (event) => {
  const target = event.composedPath()
    .find((node) => node instanceof Element && (node.matches('a[href]') || node.dataset.link));
  if (!target) return;
  const link = target.dataset.link ?? target.getAttribute('href');
  if (!link || /^(#|mailto:|tel:)/.test(link)) return;
  event.preventDefault();
  event.stopPropagation();
  open(link, target.textContent.trim());
}, true);

backButton.addEventListener('click', () => {
  trail.pop();
  markTab();
  render(trail[trail.length - 1]);
});

function renderChrome() {
  backButton.replaceChildren(icon('back'));
  backButton.setAttribute('aria-label', label('back'));
  tabBar.replaceChildren(...experience.tabs.map((tab) => {
    const button = el('button', { type: 'button', 'data-opens': tab.opens }, icon(tab.icon), el('span', {}, tab.label));
    button.addEventListener('click', () => open(tab.opens, tab.label, { fromTab: true }));
    return button;
  }));
  markTab();
}

function start() {
  buildScreens();
  applyBrand();
  renderChrome();
  open(experience.tabs[0].opens, experience.tabs[0].label, { fromTab: true });
}

/**
 * In preview, Frescopa Studio sends the author's unsaved changes so the app updates as
 * they type: { type: 'structured-content', org, site, path, data } for the document it edits.
 * Studio's draft also starts the app when the document isn't previewed yet.
 */
function listenToStudio() {
  window.addEventListener('message', (event) => {
    const {
      type, org, site, path, data,
    } = event.data ?? {};
    if (!fromStudio(event) || type !== 'structured-content') return;
    if (org !== ORG || site !== SITE_NAME || path !== DOCUMENT) return;
    // a draft without tabs is mid-edit (the schema requires them): keep showing the last one
    if (!data?.tabs?.length) return;
    const first = !experience;
    experience = data;
    if (first) {
      start();
      return;
    }
    buildScreens();
    applyBrand();
    renderChrome();
    render(trail[trail.length - 1]);
  });
  // tell Studio the app is ready for changes (no data in this message)
  window.parent.postMessage({ type: 'structured-content-ready' }, '*');
}

/** The demo page (same origin) that frames the app, if any; not Studio. */
function demoPage() {
  try {
    return window.parent !== window && window.parent.location.origin === window.location.origin;
  } catch {
    return false; // a parent on another origin, e.g. Frescopa Studio
  }
}

// When shown inside the demo page, report each content request so it can list them.
function reportRequests() {
  if (!demoPage()) return;
  new PerformanceObserver((list) => {
    list.getEntries()
      .map((e) => {
        if (EXPERIENCE.some((url) => e.name.startsWith(url))) return { e, path: `${DOCUMENT} (app document)` };
        if (e.name.startsWith(QUERY_API)) {
          // the query as authored, without the GraphQL around it
          const graphql = new URL(e.name).searchParams.get('q') ?? '';
          const [, q] = graphql.match(/q: ("(?:[^"\\]|\\.)*")/) ?? [];
          return { e, path: `GraphQL ${q ? JSON.parse(q) : ''}` };
        }
        if (e.name.startsWith(SITE) && /\.(json|plain\.html)(\?|$)/.test(e.name)) return { e, path: e.name.slice(SITE.length) };
        return null;
      })
      .filter(Boolean)
      .forEach(({ e, path }) => window.parent.postMessage({
        type: 'content-request',
        path,
        url: e.name,
        status: e.responseStatus,
        ms: Math.round(e.duration),
      }, window.location.origin));
  }).observe({ type: 'resource', buffered: true });
}

reportRequests();
loadEmbed();
if (STUDIO_PREVIEW) listenToStudio();
try {
  const saved = await getExperience();
  // in preview, Studio's draft may have arrived first: it's newer, so keep it
  if (!experience) {
    experience = saved;
    start();
  }
} catch (error) {
  console.error(error);
  // a site without an app document: build one from its pages
  if (error.missing && !experience) {
    try {
      experience = await experienceFromPages();
      if (experience.tabs.length > 1) start();
      else experience = undefined;
    } catch (pagesError) {
      console.error(pagesError);
      experience = undefined;
    }
  }
  if (!experience) {
    view.replaceChildren(document.getElementById('start-error').content.cloneNode(true));
    view.querySelector('button').addEventListener('click', () => window.location.reload());
  }
}

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
