// Only the packaged mobile pages load this module. The package importer pins
// its bytes, the inventory and the firmware to the hash of the same archive.
const profile = globalThis.allmiiboMobileProfile;
const root = new URL(profile.base, location.origin);
const stored = new Set(Object.keys(profile.downloads));
const firmware = new Set(profile.firmwareFiles);
const english = () => document.documentElement.lang.toLowerCase().startsWith('en');
const labels = {
  local: ['Offline verfügbar', 'Available offline'],
  full: ['Nur im Vollpaket', 'Full package required'],
  online: ['Internet erforderlich', 'Internet required']
};
const text = key => labels[key][Number(english())];

function localArchive(anchor) {
  const url = new URL(anchor.href, location.href);
  if (url.origin === root.origin && url.pathname.startsWith(root.pathname)) {
    return decodeURIComponent(url.pathname.slice(root.pathname.length));
  }
  const projectFile = url.origin === 'https://github.com' && (/^\/bluecyber81\/pixl\.js\/releases\/download\//.test(url.pathname) ||
      /^\/bluecyber81\/pixl\.js\/raw\/[^/]+\/fw\/releases\//.test(url.pathname)) ||
    url.origin === 'https://bluecyber81.github.io' && url.pathname.startsWith('/pixl.js/firmware/');
  const candidate = 'firmware/' + decodeURIComponent(url.pathname.split('/').pop());
  return projectFile && firmware.has(candidate) ? candidate : null;
}

function availability(anchor) {
  const url = new URL(anchor.href, location.href);
  if (url.protocol === 'blob:' || url.protocol === 'data:') return null;
  if (!anchor.hasAttribute('download') && !/\.(?:zip|gz|hex|bin|pdf)$/i.test(url.pathname)) return null;
  const path = localArchive(anchor);
  if (stored.has(path)) return 'local';
  return firmware.has(path) ? 'full' : 'online';
}

function mark(control, kind) {
  let label = control.nextElementSibling;
  if (!label?.hasAttribute('data-mobile-availability')) {
    label = document.createElement('small');
    label.dataset.mobileAvailability = '';
    label.style.marginInlineStart = '.35em';
    control.after(label);
  }
  const message = ' · ' + text(kind);
  if (!label.hasAttribute('role') && label.textContent !== message) label.textContent = message;
  control.dataset.mobileAvailabilityKind = kind;
  if (kind === 'full') control.setAttribute('aria-disabled', 'true');
  else if (control.getAttribute('aria-disabled') === 'true' && control.tagName === 'A') control.removeAttribute('aria-disabled');
}

function refresh() {
  for (const anchor of document.querySelectorAll('a[href]')) {
    const kind = availability(anchor);
    if (kind) mark(anchor, kind);
  }
  const app718 = document.querySelector('[data-testid="app718-download"]');
  if (app718) mark(app718, stored.has(profile.byId['de4.6-t1-lcd-app-test']) ? 'local' : 'full');
  const preview = document.getElementById('load-lcd-preview');
  if (preview && profile.byId['de4.4-lcd-app']) mark(preview, stored.has(profile.byId['de4.4-lcd-app']) ? 'local' : 'full');
  const select = document.getElementById('bundled');
  if (!select) return;
  for (const option of select.options) {
    const path = profile.byId[option.value];
    if (!path) continue;
    const kind = stored.has(path) ? 'local' : 'full';
    // The updater writes translated option names through data-en. Keep each
    // original label intact when changing languages and catalog selections.
    const raw = option.textContent.replace(/ · (Offline verfügbar|Available offline|Nur im Vollpaket|Full package required)$/, '');
    const title = raw + ' · ' + text(kind);
    if (option.textContent !== title) option.textContent = title;
    if (kind === 'full' && !option.disabled) option.disabled = true;
  }
  const selectedFile = profile.byId[select.value];
  if (selectedFile && !stored.has(selectedFile)) {
    const load = document.getElementById('load-bundled');
    if (load) {if (!load.disabled) load.disabled = true; mark(load, 'full');}
  } else {
    const load = document.getElementById('load-bundled');
    if (load?.nextElementSibling?.hasAttribute('data-mobile-availability')) {
      load.nextElementSibling.remove(); load.removeAttribute('aria-disabled');
      delete load.dataset.mobileAvailabilityKind;
    }
  }
}

// Chromium may start a regular download without the originating window's
// Service Worker client ID. Read through this pinned tab, verify, then save.
async function saveLocal(anchor) {
  const file = localArchive(anchor);
  const url = new URL(file, root);
  const expected = profile.downloads[file];
  const response = await fetch(url, {cache:'no-store'});
  if (!response.ok) throw Error('missing');
  const data = await response.arrayBuffer();
  if (data.byteLength !== expected.bytes) throw Error('size');
  const checksum = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', data)),
    byte => byte.toString(16).padStart(2,'0')).join('');
  if (checksum !== expected.sha256) throw Error('hash');
  const blob = URL.createObjectURL(new Blob([data], {type:response.headers.get('Content-Type') || 'application/octet-stream'}));
  const download = document.createElement('a');
  download.download = anchor.download || file.split('/').pop();
  download.href = blob;
  download.click();
  setTimeout(() => URL.revokeObjectURL(blob), 60000);
}

document.addEventListener('click', event => {
  if (event.target.closest?.('[data-mobile-availability-kind="full"]')) {
    event.preventDefault();
    event.stopImmediatePropagation();
    return;
  }
  const anchor = event.target.closest?.('a[data-mobile-availability-kind="local"]');
  if (anchor) {
    event.preventDefault();
    event.stopImmediatePropagation();
    saveLocal(anchor).catch(() => {
      const label = anchor.nextElementSibling;
      if (label) {
        label.setAttribute('role','alert');
        label.textContent = english() ? 'The cached file could not be verified. Import the package again.' :
          'Die gespeicherte Datei konnte nicht geprüft werden. Bitte das Paket erneut importieren.';
      }
    });
  }
}, true);
document.addEventListener('change', () => queueMicrotask(refresh));
new MutationObserver(refresh).observe(document.documentElement, {
  childList: true, subtree: true, attributes: true, attributeFilter: ['href', 'lang', 'disabled']
});
refresh();
