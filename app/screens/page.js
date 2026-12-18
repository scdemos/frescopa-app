import { embed } from '../eds.js';
import { el } from '../ui.js';

/** A site page shown in the app, rendered by the site's own blocks through aem-embed. */
export default async function page(screen) {
  // a link's query (e.g. ?location=austin) goes to the page's blocks, as for a bottom sheet
  const [path, query = ''] = screen.source.split('?');
  return el('div.page', {}, embed(path, query));
}
