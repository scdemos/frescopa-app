# Frescopa App

An installable web app (PWA) for the demo sites on [AEM Edge Delivery Services](https://www.aem.live/). It has no content of its own: everything it shows comes from a site in `scdemos`, authored in Experience Workspace (DA). One app serves every demo site and its clones: [scdemos/demo](https://github.com/scdemos/demo) (Frescopa, sheets), [scdemos/demo-sc](https://github.com/scdemos/demo-sc) (Frescopa on Structured Content) and any site cloned from them in CloneIt.

- App: https://scdemos.github.io/frescopa-app/app/ (open on a phone, then Add to Home Screen)
- Demo page (the app in a phone frame, plus the content requests it makes; open a request to see its address and response, and for a GraphQL list the query): https://scdemos.github.io/frescopa-app/

## Open the app for a site

Add parameters to the app URL or the demo page URL (the demo page passes them to the app):

| Parameter | Default | What it does |
|---|---|---|
| `site` | `demo` | The site in `scdemos` to read: `demo`, `demo-sc`, `demo-hlx6` (the Helix 6 copy of `demo`) or a clone such as `mywknd`. `scdemos/mywknd` works too. Lowercase letters, numbers and single hyphens, up to 50; anything else is refused with a message |
| `preview` | off | Read previewed content (`aem.page`) instead of published content (`aem.live`). Frescopa Studio opens the app this way |
| `doc` | `/en/app/experience` | Another app document in an `/app` folder of the site, e.g. `/en/app/experience-next` for a next release. Anything else falls back to the default |
| `network` | `on` | Demo page only: `off` hides the request panel. The *Network requests* checkbox (top right) does the same, and the browser remembers the choice |

Examples:

- `demo`, previewed (as Frescopa Studio opens it): https://scdemos.github.io/frescopa-app/app/?preview
- A clone: `https://scdemos.github.io/frescopa-app/app/?site=mywknd` (`&preview` for its previewed content)
- `demo-sc`, published: https://scdemos.github.io/frescopa-app/?site=demo-sc
- A clone, previewed, in the phone frame without the request panel: `https://scdemos.github.io/frescopa-app/?site=<clone>&preview&network=off`
- A next release: `https://scdemos.github.io/frescopa-app/app/?site=<site>&preview&doc=/en/app/experience-next`

An installed app starts without parameters, so it opens `demo`.

## What the app shows

The app mixes two ways of reusing site content.

**Native screens from the site's data.** The app reads JSON the site publishes and draws its own cards and lists: offers, products, places, stories, events. Which data, in which layout, is set in the site's app document (below).

**Site experiences through [aem-embed](https://www.aem.live/docs/aem-embed).** Where the site already designs the experience, the app shows it with `<aem-embed>` and the site's own blocks render it:

| Where | Embedded |
|---|---|
| Home | The announcement and featured campaign fragments named in the app document |
| Book a visit, a House, the trial campaign button: any link listed under *Open in a bottom sheet* | That fragment (in `demo`, the booking fragments), in a bottom sheet over the app |
| Any other site page the app opens (Events, Help, an item's own page) | The page itself, in the app |

Links in embedded content are handled by the app: fragments open in the bottom sheet, site pages open in the app (with their query, e.g. `?location=austin`), other sites open in the browser.

A Structured Content entry (a hotel, an offer, a story) opens its own page, which the site renders from the entry with JSON2HTML. So the detail view in the app is the website's detail page.

## Set the app up for a site

Each site has one app document, `/en/app/experience`, with the schema `frescopa-app`. Everything site-specific lives there: tabs, screens and their data, brand, Home. The app needs no code per site.

| Site | What you get |
|---|---|
| `demo` and its clones | Its app document as it is: Offers, Shop, Houses from the sheets, Frescopa brand |
| `demo-sc` and its clones | Its app document lists the Structured Content collections: Offers, Events, Houses, Journal |
| A site without an app document | Home and up to four tabs, one per main folder of its pages, from the query index. Good enough to open; write an app document for a real demo |

**To fit the app to a rebranded demo** (a clone that now holds a customer's content):

1. Open `/en/app/experience` in the site's form editor: `https://da.live/form#/scdemos/<site>/en/app/experience`, or in Frescopa Studio to see the app next to the form.
2. **Brand:** the customer's name, colours and font.
3. **Member card on Home:** the programme, tier and member name, or tick *Hide* when the brand has no loyalty programme.
4. **Screens:** one per list the app shows. Point each at the customer's content, e.g. a `places` screen `hotels` on `/en/data/collections/locations`.
5. **Bottom tabs and Quick actions:** what they open, a screen id or a site page, in the customer's words.
6. **Rows on Home**, **Announcement**, **Featured campaign**, **App text**: as needed.
7. Preview (for `?preview` and Studio), then publish (for the live app). Open `https://scdemos.github.io/frescopa-app/?site=<site>`.

An app document for a hotel brand on a Structured Content site:

```json
{
  "metadata": { "schemaName": "frescopa-app", "title": "experience" },
  "data": {
    "brand": {
      "name": "Four Seasons",
      "theme": { "accent": "#1c1c1a", "ink": "#1c1c1a", "surface": "#fffdf8", "sunken": "#f3efe5", "muted": "#6b665c", "highlight": "#c9b98f" },
      "font": { "family": "EB Garamond", "url": "https://fonts.googleapis.com/css2?family=EB+Garamond:wght@400;600&display=swap" }
    },
    "member": { "hide": true },
    "tabs": [
      { "icon": "home", "label": "Home", "opens": "home" },
      { "icon": "tag", "label": "Offers", "opens": "offers" },
      { "icon": "pin", "label": "Hotels", "opens": "hotels" },
      { "icon": "chat", "label": "Magazine", "opens": "magazine" }
    ],
    "screens": [
      { "id": "offers", "layout": "offers", "title": "Offers", "subtitle": "{n} packages", "source": "/en/data/collections/offers" },
      { "id": "hotels", "layout": "places", "title": "Hotels & Resorts", "subtitle": "{n} hotels", "source": "/en/data/collections/locations" },
      { "id": "magazine", "layout": "cards", "title": "Magazine", "source": "/en/data/collections/stories" }
    ],
    "highlights": [{ "title": "Our hotels", "source": "/en/data/collections/locations", "limit": 4 }]
  }
}
```

## The app document

Every field is optional except the bottom tabs. Without the newer fields (Brand, Member card, Screens, Rows on Home) the app behaves as it always has for Frescopa.

| Field | Controls |
|---|---|
| Bottom tabs | 2–5 tabs: label, icon and what each opens, an app screen (`home`, `offers`, `shop`, `houses` or the id of one of your screens) or a site page path like `/en/experiences` |
| Quick actions | Up to 4 buttons on Home, like the tabs |
| Announcement | Path of a fragment shown at the top of Home, e.g. `/fragments/announcements/member-week` (a `campaign` block works well). Empty hides it |
| Featured campaign | Path of the campaign fragment shown on Home |
| Rows on Home | Up to 4 rows of cards under the featured campaign: heading, list and how many cards (at most 12) |
| Member card on Home | The member Home shows (name, programme, tier, points), or *Hide* it. Sign-in isn't built, so this is a fixed member. Default: Alex, Gold, Frescopa Circle |
| Screens | Up to 6 list screens, see below |
| Offers, Shop, Houses screen | Title and subtitle of the built-in screens (`{n}` is the number of items). A screen with the same id can set them too |
| Open in a bottom sheet | Links to a page that open a fragment over the app instead, e.g. `/en/booking` → `/fragments/booking-experience` |
| Brand | App name (top bar and browser title), colours and font. Default: Frescopa's |
| App text | Greetings, labels and messages (loading, error, back, close…) |

### Screens

A screen lists items from one list in one layout. Tabs and quick actions open it by its id.

| Field | |
|---|---|
| Id | What tabs open, like `hotels`. `offers`, `shop` or `houses` changes that built-in screen; any other id adds a screen |
| Layout | `cards` (default: any list), `offers` (only offers running today, by their start and end dates, featured first), `places` (name, address, hours), `products` (cards with up to 3 features) |
| Title, Subtitle | `{n}` in the subtitle is the number of items |
| List | Where the items come from, see below |
| Item opens | Optional. A page each item opens, filled from the item, like `/en/booking?location={id}` (`{id}` is the item's slug, or a sheet's `id` column; any other field of the item works too, like `{city}`). Empty: the item's own page |

The built-in screens, as `demo` has them: `offers` (layout `offers`, `/en/data/offers.json`), `shop` (layout `products`, the Edge Commerce product index `/en/products/index.json`), `houses` (layout `places`, `/en/data/locations.json`, opens `/en/booking?location={id}`).

### Lists

A screen's or a row's *List* is one of:

| List | Example | Items |
|---|---|---|
| A sheet or query index | `/en/data/offers.json` | Its rows. Columns the cards read: `title`, `summary`, `image`, `badge`, `audience` or `category`, `priceLabel`, `period`, `url`; places read `name`, `street`, `city`, `hours`; offers also `start`, `end`, `featured` |
| A Structured Content collection | `/en/data/collections/offers` | Its entries, in the collection's order. The app maps their fields (`title` or `name`, `summary`, `teaser` or `intro`, `image`, `badge.label`, `audience`, `price` or `price.label`, `street`, `city`, `hours`, `featured`, `start`, `end`), and each opens its own page. At most 60 entries |
| The pages of a folder | `pages:/en/stories/` | The folder's pages from the query index: title, description, image. Pages marked `noindex` are left out |
| A query on Structured Content | `query:schemaName:event price:free` | Every entry that matches, found with GraphQL in one request. See [GraphQL lists](#graphql-lists). At most 60 entries |
| Edge Commerce products | `/en/products/index.json` (layout `products`) | The site's published products in Edge Commerce |

Icons: `home`, `tag`, `bag`, `person`, `pin`, `calendar`, `clock`, `chat`. A new layout or icon is the only change that needs code.

### GraphQL lists

A collection is a list an author curates. A query finds entries by their fields, so an entry that matches shows up without anyone editing a list, once it's in the query index (below). Type it in *List* after `query:`; the app sends it to the [Structured Content API](https://www.aem.live/docs/ew/developing/structured-content-api) as GraphQL, and the request panel shows it as *GraphQL*:

| List | Finds |
|---|---|
| `query:schemaName:event price:free` | Events whose price says free |
| `query:schemaName:event location:"/en/locations/new-york"` | Events at that location |
| `query:austin` | Any entry that mentions Austin |

- Terms are combined with AND; quote a phrase. It's a text search, so there's no greater-than, no date range and no sorting: entries come back ordered by path.
- It needs a Structured Content site (`demo-sc` and its clones) whose entries are in the API's query index. `?preview` searches the preview index, the live app the published one.
- **Previewing or publishing an entry in the editor doesn't update the index.** Reindex the entry after a change: `POST https://sc-api.aem.services/{preview|live}/scdemos/<site>/query.json` with `{"paths":["en/events/open-house.json"]}` and an Adobe IMS token (`Authorization: Bearer …`).
- An entry shares its path with its page, and a site-wide index job can replace the entry with the page, which has no fields to query. Then the row is hidden, or the screen is empty. Put all entries back with `node tools/sc-setup/sc-setup.mjs --org scdemos --site <site> --steps index,verify` from the site repo. Check this before a demo.
- To try a query first, use the [API Explorer](https://sc-api.aem.services/explorer/).

### Where the schema lives

The form comes from the `frescopa-app` schema in the site's `/.da/forms/schemas/`. In [scdemos/demo-sc](https://github.com/scdemos/demo-sc) it's [models/frescopa-app.json](https://github.com/scdemos/demo-sc/blob/main/models/frescopa-app.json), installed by its `tools/sc-setup`, and it has every field above. A site whose schema predates Brand, Member card, Screens and Rows on Home still works, but its form doesn't offer those fields until the schema is updated from that file.

## Frescopa Studio

Studio is a DA app in the site repo, `/tools/frescopa-studio`, e.g. for demo: [Frescopa Studio](https://da.live/app/scdemos/demo/tools/frescopa-studio/frescopa-studio#/scdemos/demo/en/app/experience). It shows the form next to the app on a phone, and the app updates as you type.

- Studio finds the app through the `channels` sheet of the site's DA config. Studio fills a channel's URL template with `{tier}` (`preview`), `{path}` (the document), `{site}` and `{org}`: `https://scdemos.github.io/frescopa-app/app/?{tier}&site={site}&doc={path}`. `&site={site}` is needed for any site but `demo`. `&doc={path}` lets Studio show a release that is only saved in DA, never previewed or published. Clones copy this config from their template.
- The app and Studio talk with two messages: the app sends `{ type: 'structured-content-ready' }` when it can take changes, and Studio sends `{ type: 'structured-content', org, site, path, data }` as the author types. The app takes them only from Studio on the preview host of `demo`, `demo-hlx6` or the site it shows (`https://*--<site>--scdemos.preview.da.live`; also `http://localhost:3000` while the app runs on `localhost`), only for the site and document it shows, and only when the draft has tabs.
- Preview updates what `?preview` shows; Publish updates the live app on its next start.
- DA's form editor opens the same document.

## How the app reads a site

- Data, pages and fragments come from `https://main--<site>--scdemos.aem.live` (`aem.page` with `?preview`).
- The app document: a Helix 6 site (like `demo-sc`, `demo-hlx6` and their clones) serves it as JSON at `/en/app/experience.json`, e.g. `https://main--demo-hlx6--scdemos.aem.live/en/app/experience.json`. A DA site (like `demo`) keeps it as HTML, and the app reads it through the structured content worker: `https://da-sc.adobeaem.workers.dev/live/scdemos/<site>/en/app/experience` (`preview` instead of `live` in preview). The app asks the AEM admin's ping which kind of site it is (a Helix 6 site answers with `x-api-upgrade-available`). Documents created as HTML before a site moved to Helix 6 have to be converted to JSON first, as in [scdemos/demo#272](https://github.com/scdemos/demo/issues/272).
- Products: the Edge Commerce index through the CloneIt worker, which adds CORS.
- `CONTENT_ROOT` and `BRANCH` in `app/eds.js` say where the content and site code live, if that ever moves (e.g. `/drafts/<name>` on a branch).

## Site requirements

- `access-control-allow-origin: *` on the site (headers config, path `/**`), so the app can read content and load `aem-embed` and block code. CloneIt copies it from the template.
- `scripts/aem-embed.js` in the site code, design tokens declared on `:root, :host`, and blocks that work embedded (the booking block does). All in `demo` and `demo-sc`.
- An app document at `/en/app/experience`, previewed for `?preview` and published for the live app. Without one the app falls back to the page index.
- For the Shop tab, the site's products in Edge Commerce.

## Troubleshooting

| What you see | Why, and what to do |
|---|---|
| "Frescopa can't load right now" | The app couldn't read its document: check `?site=` and that the document is published (or use `?preview`), and the browser console for the error. Only a missing document (404) falls back to the page index, and that fallback needs at least two folders of indexed pages |
| Tabs built from folders, not your tabs | The site has no app document at that path: create `/en/app/experience` and preview or publish it |
| A screen or row is empty | Its list is wrong or not published. Open it on the site (`aem.page` with `?preview`, else `aem.live`): a sheet at its path (`/en/data/offers.json`), a collection with `.json` added (`/en/data/collections/offers.json`), a `pages:` list in `/query-index.json`. A collection needs its entries published too. A `query:` list needs the entries in the query index: see [GraphQL lists](#graphql-lists) |
| An item opens the wrong page | Set or clear the screen's *Item opens*. Empty opens the item's own page |
| Offers missing | The `offers` layout hides offers outside their start and end dates |
| No brand colours or font | Colours must be `#rrggbb`; the font stylesheet must come from Google Fonts, Adobe Fonts (`use.typekit.net`) or Bunny Fonts |
| Studio changes don't show | Studio must run from `demo`, `demo-hlx6` or the site the app shows, and edit the document the app shows (`doc=`) |
| The request panel covers the page | Untick *Network requests* or add `&network=off` |

## Code

No build step, no runtime dependencies.

```
index.html, demo.*   demo page: the app in a phone frame, the request list and its toggle
app/
  index.html         the app
  app.js             app document, screens, brand, tabs, navigation, link handling, Studio drafts, page-index fallback
  eds.js             everything that talks to AEM: the app document, lists (sheets, collections, pages, GraphQL queries), products, aem-embed
  sheet.js           bottom sheet for embedded fragments
  ui.js              el(), icons, format()
  screens/           one file per layout: home, offers, products, locations (places), cards, page; card.js draws a card
  sw.js              caches the app's own files; content always comes from the site
```

```sh
npm install
npm run lint
npm start            # http://localhost:4321
```

On `localhost` the app reads site code and content from `aem up` on localhost:3000, so run `aem up` in the site repo first. Open the app on `127.0.0.1:4321` to use the real site instead, e.g. `http://127.0.0.1:4321/?site=demo-sc`.

Adding a file to `app/`? Add it to `FILES` in `app/sw.js` and raise the cache version, or the installed app can't start offline.
