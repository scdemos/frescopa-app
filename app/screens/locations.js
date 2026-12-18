import { getRows } from '../eds.js';
import { el, format, icon } from '../ui.js';

const encoded = (row) => Object.fromEntries(Object.entries(row).map(([k, v]) => [k, encodeURIComponent(v)]));

export default async function locations(screen) {
  const rows = await getRows(screen.source);
  return el('div.screen', {},
    el('h1', {}, screen.title),
    el('p.screen-subtitle', {}, format(screen.subtitle, { n: rows.length })),
    el('ul.places', {}, rows.map((place) => el('li', {},
      // a place opens the screen's item link (e.g. booking for that place), else its own page
      el('button.place', { type: 'button', 'data-link': screen.itemLink ? format(screen.itemLink, encoded(place)) : place.url },
        el('span.place-name', {}, place.name),
        el('span.place-address', {}, [place.street, place.city].filter(Boolean).join(', ')),
        place.hours && el('span.place-hours', {}, icon('clock'), place.hours),
        icon('chevron'))))));
}
