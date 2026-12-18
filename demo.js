// Demo page: shows the app in a phone frame and lists the content it loads from the site.
// The page's query (e.g. ?site=) goes to the app. On a phone, open the app itself.
const appUrl = `app/${window.location.search}`;
const frame = document.getElementById('app');
if (window.matchMedia('(max-width: 599px)').matches) window.location.replace(appUrl);
else frame.src = appUrl;
const requests = document.getElementById('requests');

window.addEventListener('message', (event) => {
  if (event.origin !== window.location.origin || event.data?.type !== 'content-request') return;
  const { path, status, ms } = event.data;
  const item = document.createElement('li');
  item.append(
    Object.assign(document.createElement('span'), { className: 'status', textContent: status || '' }),
    Object.assign(document.createElement('span'), { className: 'path', textContent: path }),
    Object.assign(document.createElement('span'), { className: 'ms', textContent: `${ms} ms` }),
  );
  requests.prepend(item);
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
