# Frescopa App

A small installable web app (PWA) for Frescopa. It has no content of its own: everything comes from the Frescopa site on [AEM Edge Delivery Services](https://www.aem.live/), authored once in Document Authoring.

- App: https://scdemos.github.io/frescopa-app/app/ (open on a phone, then Add to Home Screen)
- Demo page (app in a phone frame, plus the content requests it makes): https://scdemos.github.io/frescopa-app/
- Site: the Frescopa site in [scdemos/demo](https://github.com/scdemos/demo)

The app reads published content from `https://main--demo--scdemos.aem.live/en/…`. With `?preview` (how Frescopa Studio opens it) it reads previewed content instead. `?site=scdemos/demo-hlx6` shows the Helix 6 copy of the site instead; `SITES` in `app/eds.js` lists the sites it can show. The demo page passes its query to the app, so `?site=` works there too. An installed app starts without it. `CONTENT_ROOT` and `BRANCH` in `app/eds.js` say where the content and site code live, if that ever moves (e.g. `/drafts/<name>` on a branch).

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

On a Helix 6 site, structured content is stored as JSON and delivered as is, so with `?site=scdemos/demo-hlx6` the app reads `https://main--demo-hlx6--scdemos.aem.live/en/app/experience.json` (`aem.page` in preview mode). That needs the document saved as JSON: documents created as HTML before the site moved to Helix 6 have to be converted first, and until demo-hlx6's app document is converted ([scdemos/demo#272](https://github.com/scdemos/demo/issues/272)) the app shows its start error there. The site must also send `access-control-allow-origin` (its headers config), and the Shop tab needs the site's products in Edge Commerce.

**Other app documents:** `?doc=` names a different app document in an `/app` folder of the site, e.g. `?doc=/en/app/experience-next` for a next release. Studio passes it through the `{path}` token of a channel URL (`…/app/?{tier}&doc={path}`), so a release can be built and shown in Studio while it's only saved in DA, never previewed or published.

Edit it in **Frescopa Studio**, a DA app in the site repo: [`/tools/frescopa-studio`](https://da.live/app/scdemos/demo/tools/frescopa-studio/frescopa-studio#/scdemos/demo/en/app/experience). Studio shows the form next to the app on a phone, and the app updates as you type: it accepts drafts from Studio on `https://*--demo--scdemos.preview.da.live`, or `https://*--demo-hlx6--scdemos.preview.da.live` when Studio runs from the Helix 6 copy, and only for the document of the site it shows. A channel for the Helix 6 copy passes the site: `…/app/?{tier}&site={org}/{site}`. Preview updates what `?preview` shows; Publish updates the live app on its next start. Studio finds the app through the `channels` sheet of the site's DA config. DA's own form editor (link above) opens the same document.

| Field | Controls |
|---|---|
| Announcement | Path of an announcement fragment shown at the top of Home, e.g. `/fragments/announcements/member-week` (a `campaign` block works well). Empty hides it |
| Featured campaign | Path of the campaign fragment shown on Home |
| Quick actions, Bottom tabs | Label, icon and what it opens: an app screen (`home`, `offers`, `shop`, `houses`) or a site page path |
| Offers, Shop, Houses screen | Title and subtitle (`{n}` is the number of items) |
| Open in a bottom sheet | Links to a page that open a fragment over the app instead, e.g. `/en/booking` → `/fragments/booking-experience` |
| App text | Greetings, labels and messages |

Icons: `home`, `tag`, `bag`, `person`, `pin`, `calendar`, `clock`, `chat`. A new kind of screen (a new layout) or icon is the only change that needs code.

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
