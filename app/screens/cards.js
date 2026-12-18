import { getRows } from '../eds.js';
import { el, format } from '../ui.js';
import card, { itemLink } from './card.js';

/** Any list as cards, in the source's order: stories, events, a collection of anything. */
export default async function cards(screen) {
  const rows = await getRows(screen.source);
  return el('div.screen', {},
    el('h1', {}, screen.title),
    el('p.screen-subtitle', {}, format(screen.subtitle, { n: rows.length })),
    el('div.cards', {}, rows.map((row) => card(row, { highlight: row.featured === 'true', link: itemLink(screen, row) }))));
}
