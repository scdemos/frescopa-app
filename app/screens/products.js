import { getProducts, getRows } from '../eds.js';
import { el, format } from '../ui.js';
import card, { itemLink } from './card.js';

// Edge Commerce's product index (the Shop); any other list is read like other screens' lists
const COMMERCE_INDEX = /\/products\/index\.json$/;

export default async function products(screen) {
  const rows = COMMERCE_INDEX.test(screen.source) ? await getProducts(screen.source) : await getRows(screen.source);
  return el('div.screen', {},
    el('h1', {}, screen.title),
    el('p.screen-subtitle', {}, format(screen.subtitle, { n: rows.length })),
    el('div.cards', {}, rows.map((p) => card(p, {
      details: p.features ? p.features.split('|').map((f) => f.trim()).slice(0, 3) : [],
      link: itemLink(screen, p),
    }))));
}
