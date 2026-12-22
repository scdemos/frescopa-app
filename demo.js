// Demo page: shows the app in a phone frame and lists the content it loads from the site.
// The page's query (e.g. ?site=) goes to the app. On a phone, open the app itself.
const appUrl = `app/${window.location.search}`;
const frame = document.getElementById('app');
if (window.matchMedia('(max-width: 599px)').matches) window.location.replace(appUrl);
else frame.src = appUrl;
const requests = document.getElementById('requests');

const node = (tag, props, ...children) => {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...children);
  return el;
};

/** What a request returned, read again from the same address when it's opened: JSON indented, long answers cut. */
async function response(url) {
  try {
    const text = await (await fetch(url)).text();
    let shown = text;
    try { shown = JSON.stringify(JSON.parse(text), null, 2); } catch { /* HTML: as it is */ }
    return shown.length > 6000 ? `${shown.slice(0, 6000)}\n…` : shown;
  } catch (error) {
    return String(error);
  }
}

/** The address, the GraphQL query if it's one, and the response. */
function detail(url) {
  const graphql = new URL(url).searchParams.get('q');
  const body = node('pre', { textContent: '…', tabIndex: 0 });
  response(url).then((text) => { body.textContent = text; });
  return [
    node('a', {
      href: url, target: '_blank', rel: 'noopener', textContent: url,
    }),
    ...(graphql ? [node('pre', { className: 'query', textContent: graphql, tabIndex: 0 })] : []),
    body,
  ];
}

window.addEventListener('message', (event) => {
  if (event.origin !== window.location.origin || event.data?.type !== 'content-request') return;
  const {
    path, url, status, ms,
  } = event.data;
  if (!/^https?:/.test(url)) return;
  const summary = node(
    'summary',
    {},
    Object.assign(document.createElement('span'), { className: 'status', textContent: status || '' }),
    Object.assign(document.createElement('span'), { className: 'path', textContent: path }),
    Object.assign(document.createElement('span'), { className: 'ms', textContent: `${ms} ms` }),
  );
  const details = node('details', {}, summary);
  // loaded the first time it's opened, so the list itself makes no requests
  details.addEventListener('toggle', () => details.append(...detail(url)), { once: true });
  requests.prepend(node('li', {}, details));
  while (requests.children.length > 20) requests.lastElementChild.remove();
});

// The request panel: shown by default; ?network=off or the checkbox hides it, and the browser
// remembers the choice.
const networkToggle = document.getElementById('network-toggle');
const NETWORK_KEY = 'frescopa-app-network';
function showNetwork(on) {
  document.body.classList.toggle('no-network', !on);
  networkToggle.checked = on;
}
let networkPref = null;
try { networkPref = window.localStorage.getItem(NETWORK_KEY); } catch { /* storage blocked */ }
const networkParam = new URLSearchParams(window.location.search).get('network');
showNetwork(networkParam ? networkParam !== 'off' : networkPref !== 'off');
networkToggle.addEventListener('change', () => {
  showNetwork(networkToggle.checked);
  try { window.localStorage.setItem(NETWORK_KEY, networkToggle.checked ? 'on' : 'off'); } catch { /* storage blocked */ }
});

document.getElementById('reload').addEventListener('click', () => {
  requests.replaceChildren();
  frame.contentWindow.location.reload();
});
