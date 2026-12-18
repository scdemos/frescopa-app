# Frescopa App

A small installable web app (PWA) for Frescopa. It has no content of its own: everything comes from the Frescopa site on [AEM Edge Delivery Services](https://www.aem.live/), authored once in Document Authoring.

- App: https://scdemos.github.io/frescopa-app/app/ (open on a phone, then Add to Home Screen)
- Demo page (app in a phone frame, plus the content requests it makes): https://scdemos.github.io/frescopa-app/
- Site: the Frescopa site in [scdemos/demo](https://github.com/scdemos/demo)

The app reads published content from `https://main--demo--scdemos.aem.live/en/…`. With `?preview` (how Frescopa Studio opens it) it reads previewed content instead. `?site=demo-hlx6` shows the Helix 6 copy of the site instead (any other site in `scdemos` works the same way, see below). The demo page passes its query to the app, so `?site=` works there too. An installed app starts without it. `CONTENT_ROOT` and `BRANCH` in `app/eds.js` say where the content and site code live, if that ever moves (e.g. `/drafts/<name>` on a branch).

### Open a Frescopa clone

Use `?site=mywknd` on the app URL to read a compatible Frescopa clone in `scdemos`:

- Published: `https://scdemos.github.io/frescopa-app/app/?site=mywknd`
- Preview: `https://scdemos.github.io/frescopa-app/app/?site=mywknd&preview`
- Another app document: `https://scdemos.github.io/frescopa-app/app/?site=mywknd&preview&doc=/en/app/experience-next`

Without `site`, the app still reads `demo`. A supplied site must use up to 50 lowercase letters, numbers and single hyphens; invalid values are rejected. The clone must retain the app document, supporting content, scripts and CORS configuration. On `localhost`, site code and content still come from `localhost:3000` as described below.

This selects browser content only: it does not change app branding or the installed app's start URL, and it does not expand the trusted Studio origins.

## Two ways the app reuses site content

**Native screens from structured data.** The app reads JSON that the site already publishes and draws its own UI.

| Screen | Source |
|---|---|
| Offers | `/en/data/offers.json` (ended offers hidden, featured first, then ending soonest) |
| Shop | Edge Commerce product index, `/en/products/index.json` (products are managed in Edge Commerce) |
| Houses | `/en/data/locations.json` |

**Site experiences through [aem-embed](https://www.aem.live/docs/aem-embed).** Where the site already designs the experience, the app shows it with `<aem-embed>` and the site's own blocks render it.

| Where | Embedded |
|---|---|
| Home | the announcement and featured campaign fragments chosen in the app document |
| Book a visit, a House, the trial campaign button | the booking fragments, in a bottom sheet |
| Events, Help, any other site page the app links to | the page itself |

Links inside embedded content are handled by the app: fragments open in the bottom sheet, site pages open in the app, other sites open in the browser.

## Authoring the app

Authors run the app from one document in DA: [`/en/app/experience`](https://da.live/form#/scdemos/demo/en/app/experience). It's [structured content](https://www.aem.live/docs/ew/administering/structured-content) with the schema `frescopa-app`, and the app reads it as JSON:

- live: `https://da-sc.adobeaem.workers.dev/live/scdemos/demo/en/app/experience`
- preview: the same URL with `preview`, used in preview mode

On a Helix 6 site, structured content is stored as JSON and delivered as is, so with `?site=demo-hlx6` the app reads `https://main--demo-hlx6--scdemos.aem.live/en/app/experience.json` (`aem.page` in preview mode). The app asks the AEM admin's ping what kind of site it is (a Helix 6 site answers with `x-api-upgrade-available`) and reads the `.json` on a Helix 6 site and the worker on a DA site, so DA sites, Helix 6 sites and their clones all work. That needs the document saved as JSON: documents created as HTML before the site moved to Helix 6 have to be converted first, as demo-hlx6's were in [scdemos/demo#272](https://github.com/scdemos/demo/issues/272). The Shop tab needs the site's products in Edge Commerce.

**Other app documents:** `?doc=` names a different app document in an `/app` folder of the site, e.g. `?doc=/en/app/experience-next` for a next release. Studio passes it through the `{path}` token of a channel URL (`…/app/?{tier}&doc={path}`), so a release can be built and shown in Studio while it's only saved in DA, never previewed or published.

Edit it in **Frescopa Studio**, a DA app in the site repo: [`/tools/frescopa-studio`](https://da.live/app/scdemos/demo/tools/frescopa-studio/frescopa-studio#/scdemos/demo/en/app/experience). Studio shows the form next to the app on a phone, and the app updates as you type: it accepts drafts from Studio on `https://*--demo--scdemos.preview.da.live`, or `https://*--demo-hlx6--scdemos.preview.da.live` when Studio runs from the Helix 6 copy, and only for the document of the site it shows. A channel for another site passes it: `…/app/?{tier}&site={site}`. Preview updates what `?preview` shows; Publish updates the live app on its next start. Studio finds the app through the `channels` sheet of the site's DA config. DA's own form editor (link above) opens the same document.

| Field | Controls |
|---|---|
| Announcement | Path of an announcement fragment shown at the top of Home, e.g. `/fragments/announcements/member-week` (a `campaign` block works well). Empty hides it |
| Featured campaign | Path of the campaign fragment shown on Home |
| Quick actions, Bottom tabs | Label, icon and what it opens: an app screen (`home`, `offers`, `shop`, `houses`) or a site page path |
| Offers, Shop, Houses screen | Title and subtitle (`{n}` is the number of items) |
| Open in a bottom sheet | Links to a page that open a fragment over the app instead, e.g. `/en/booking` → `/fragments/booking-experience` |
| App text | Greetings, labels and messages |

Icons: `home`, `tag`, `bag`, `person`, `pin`, `calendar`, `clock`, `chat`. A new kind of screen (a new layout) or icon is the only change that needs code.

### One app for every demo site

The same app serves `scdemos/demo`, `scdemos/demo-sc` and their clones: `?site=<site>` picks the site (default `demo`). These optional fields of the app document fit it to any site's content and brand. Without them the app behaves as it always has for Frescopa.

| Field | Controls |
|---|---|
| Brand | App name, colours (accent, text, background, cards, secondary text, highlight) and font (family plus a Google Fonts, Adobe Fonts or Bunny Fonts stylesheet) |
| Member card on Home | The member Home shows (name, programme, tier, points), or hide it for a brand without a loyalty programme |
| Screens | List screens that tabs and quick actions open by id. An id of `offers`, `shop` or `houses` changes that screen; any other id adds one. Layout `cards`, `offers` (running offers, featured first), `places` (addresses and hours) or `products`. Optional *Item opens*, like `/en/booking?location={id}`; empty opens the item's own page |
| Rows on Home | Rows of cards under the featured campaign |

A *List* (a screen's or a row's source) is one of:

- a sheet or query index: `/en/data/offers.json`
- a Structured Content collection: `/en/data/collections/offers`. Its entries become cards and open their own page, which the site renders from the entry (JSON2HTML)
- the pages of a folder: `pages:/en/stories/` (from the query index)

`scdemos/demo-sc` keeps its app document at `/en/app/experience` (a Structured Content site serves it as JSON) and lists its collections; its `models/frescopa-app.json` is the schema with these fields.

**A site without an app document** still opens: Home and up to four tabs, one per main folder of its pages, from the query index.

**Network requests:** the demo page's checkbox (top right) hides or shows the request panel; `?network=off` or `on` sets it, and the browser remembers the choice.

## Code

No build step, no runtime dependencies.

```
index.html, demo.*   demo page: the app in a phone frame + content request list
app/
  index.html         the app
  app.js             app document, tabs, navigation, link handling, drafts from Studio
  eds.js             everything that talks to AEM: the app document, JSON, aem-embed
  sheet.js           bottom sheet for embedded fragments
  ui.js              el(), icons, format()
  screens/           one file per screen type
  sw.js              caches the app's own files; content always comes from the site
```

```sh
npm install
npm run lint
npm start            # http://localhost:4321
```

On `localhost` the app reads site code and content from `aem up` on localhost:3000, so run `aem up` in the site repo first (open the app on `127.0.0.1:4321` to use the real site instead).

## Site requirements

- `access-control-allow-origin: *` on the site (headers config, path `/**`), so the app can read content and load `aem-embed` and block code.
- Site styles declare design tokens on `:root, :host`, and the booking block supports embedding (both in `scdemos/demo`).
