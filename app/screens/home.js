import { embed, getRows } from '../eds.js';
import { el, icon } from '../ui.js';
import card from './card.js';

// The signed-in member. Sign-in isn't built yet, so this is a fixed member; the app document's
// `member` changes it, or hides the card (a brand without a loyalty programme).
const MEMBER = { name: 'Alex', points: 2480, tier: 'Gold', programme: 'Frescopa Circle' };

function greeting(label) {
  const hour = new Date().getHours();
  if (hour < 12) return label('greeting-morning');
  return label(hour < 18 ? 'greeting-afternoon' : 'greeting-evening');
}

/** A site fragment, or nothing when the authored path isn't a site page. */
function fragment(path) {
  try {
    return embed(path);
  } catch (error) {
    console.error(error);
    return null;
  }
}

/** A row of cards on Home from any list source, e.g. a collection of featured hotels. */
async function highlight({ title, source, limit }) {
  try {
    const rows = await getRows(source, Math.min(Math.max(Number(limit) || 6, 1), 12));
    if (!rows.length) return null;
    return el('section.highlight', {},
      title && el('h2.section-label', {}, title),
      el('div.cards.cards-row', {}, rows.map((row) => card(row))));
  } catch (error) {
    console.error(error);
    return null;
  }
}

export default async function home(screen, { label, experience }) {
  const { announcement, featured, actions = [] } = experience;
  const member = { ...MEMBER, ...experience.member };
  const highlights = await Promise.all((experience.highlights ?? []).filter((h) => h?.source).map(highlight));
  return el('div.home', {},
    el('h1.greeting', {}, member.hide ? greeting(label) : `${greeting(label)}, ${member.name}`),
    // announcement and campaign fragments, exactly as the site renders them
    announcement && el('section.announcement', {}, fragment(announcement)),
    !member.hide && el('section.member', { 'aria-label': member.programme },
      el('p.member-programme', {}, member.programme),
      el('p.member-points', {}, el('strong', {}, Number(member.points || 0).toLocaleString()), ` ${label('points')}`),
      el('p.member-tier', {}, member.tier)),
    actions.length > 0 && el('nav.actions', { 'aria-label': label('actions') },
      actions.map((a) => el('button.action', { type: 'button', 'data-link': a.opens }, icon(a.icon), el('span', {}, a.label)))),
    featured && el('section.featured', {},
      el('h2.section-label', {}, label('featured')),
      fragment(featured)),
    ...highlights);
}
