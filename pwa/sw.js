/**
 * The service worker: keeps a copy of the game on the device, so that it also starts without a network.
 * The build (plugin.ts) puts the files and their hashes in the place of `__FILES__`.
 *
 * - The page itself comes from the network whenever there is one, so a visitor always gets the latest
 *   version, just like without a service worker. The copy is for a missing or very slow network.
 * - Everything else comes from the copy. A file is stored under its hash: an update only downloads what
 *   has changed, and the copies of the old and the new version do not get in each other's way.
 * - A new version waits until no page uses the old one. Nothing ever reloads a running game.
 */
const { core: CORE, music: MUSIC } = __FILES__; // path in the scope -> hash; '' and 'ja/' are pages
const FILES = { ...CORE, ...MUSIC };

const SCOPE = self.registration.scope;
// other sites may share the origin (GitHub Pages), so the name says whose cache this is
const CACHE = `ronin-mahjong:${SCOPE}`;
/** how long a slow network may take before the stored page is shown (ms) */
const PATIENCE = 4000;
const PARALLEL = 6;

const keyOf = (path) => `${SCOPE}${path}?v=${FILES[path]}`;
const openCache = () => caches.open(CACHE);
const stored = async (path) => (await openCache()).match(keyOf(path), { ignoreVary: true });

/** Downloads the files that are not stored yet. One that fails stops the rest. */
async function fill(files) {
  const cache = await openCache();
  const have = new Set((await cache.keys()).map((r) => r.url));
  const missing = Object.keys(files).filter((path) => !have.has(keyOf(path)));
  const work = async () => {
    for (let path = missing.shift(); path !== undefined; path = missing.shift()) {
      // ask the server: the browser may still hold the file of the last version
      const response = await fetch(SCOPE + path, { cache: 'no-cache' });
      if (response.status !== 200) throw new Error(`${response.status} for ${path}`);
      await cache.put(keyOf(path), response);
    }
  };
  await Promise.all(Array.from({ length: PARALLEL }, work));
}

async function removeOld() {
  const cache = await openCache();
  const current = new Set(Object.keys(FILES).map(keyOf));
  await Promise.all((await cache.keys()).filter((r) => !current.has(r.url)).map((r) => cache.delete(r)));
}

self.addEventListener('install', (e) => e.waitUntil(fill(CORE)));

self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      await removeOld();
      await self.clients.claim();
      // in case the version before this one has tidied up while this one was being installed
      await fill(CORE).catch(() => undefined);
    })(),
  ),
);

// the page asks for the music once the game itself is stored
self.addEventListener('message', (e) => {
  if (e.data === 'store-music') e.waitUntil(fill(MUSIC).catch(() => undefined));
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== 'GET' || !(url.origin + url.pathname).startsWith(SCOPE)) return;
  const path = (url.origin + url.pathname).slice(SCOPE.length);
  if (request.mode === 'navigate') {
    const name = path.replace(/(^|\/)index\.html$/, '$1');
    if (Object.hasOwn(FILES, name)) e.respondWith(page(request, name));
  } else if (path && Object.hasOwn(FILES, path)) {
    e.respondWith(file(request, path));
  }
});

async function page(request, name) {
  const network = fetch(request);
  const late = new Promise((resolve) => setTimeout(resolve, PATIENCE));
  const response = await Promise.race([network, late]).catch(() => undefined);
  if (response && response.status < 500) return response;
  return (await stored(name)) ?? response ?? network;
}

async function file(request, path) {
  const copy = await stored(path).catch(() => undefined);
  if (copy) return part(request, copy);
  const response = await fetch(request);
  // audio is often answered in parts (206), which cannot be stored
  if (response.status === 200) {
    const clone = response.clone();
    void openCache()
      .then((cache) => cache.put(keyOf(path), clone))
      .catch(() => undefined);
  }
  return response;
}

/** Safari asks for audio in parts and does not play it if it gets the whole file instead. */
async function part(request, response) {
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range') ?? '');
  if (!range || (!range[1] && !range[2])) return response;
  const body = await response.blob();
  const { size } = body;
  // `-n` asks for the last n bytes
  const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
  const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
  if (start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  return new Response(body.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': response.headers.get('Content-Type') ?? 'application/octet-stream',
      'Content-Range': `bytes ${start}-${end}/${size}`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}
