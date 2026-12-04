// Service worker: guarda o site no aparelho para ele abrir mesmo sem sinal na represa.
// - Arquivos do site: busca na rede primeiro (sempre a versão nova) e usa a cópia guardada se estiver sem sinal.
// - SDK do Firebase (endereço com versão fixa, nunca muda): usa a cópia guardada direto.
// - Os dados do Firestore não passam por aqui: o próprio Firebase guarda e sincroniza.
const CACHE = 'pescaria-v4';
const SHELL = [
  './', './index.html', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png', './icons/apple-touch-icon.png',
  './css/tokens.css', './css/base.css', './css/components.css',
  './js/main.js', './js/config/firebase.js', './js/core/format.js', './js/core/storage.js', './js/core/qrcode.js',
  './js/data/Repository.js', './js/data/LocalRepository.js', './js/data/FirestoreRepository.js', './js/data/groupLink.js', './js/data/WeatherService.js',
  './js/domain/catalog.js', './js/domain/cars.js', './js/domain/checklist.js', './js/domain/defaults.js', './js/domain/finance.js',
  './js/domain/fishing.js', './js/domain/license.js', './js/domain/model.js', './js/domain/people.js', './js/domain/pix.js',
  './js/domain/share.js', './js/domain/transfer.js', './js/domain/trip.js', './js/domain/weather.js',
  './js/state/AppStore.js', './js/state/GroupSession.js', './js/state/UiPrefs.js',
  './js/ui/App.js', './js/ui/FieldBinder.js', './js/ui/View.js', './js/ui/dom.js', './js/ui/html.js', './js/ui/image.js',
  './js/ui/components/dataCard.js', './js/ui/components/emptyGroupCard.js', './js/ui/components/installCard.js',
  './js/ui/components/licenseCard.js', './js/ui/components/syncCard.js', './js/ui/components/weatherCard.js',
  './js/ui/views/index.js', './js/ui/views/infoView.js', './js/ui/views/checklistView.js', './js/ui/views/shoppingView.js',
  './js/ui/views/ridesView.js', './js/ui/views/settlementView.js', './js/ui/views/fishingView.js', './js/ui/views/settingsView.js',
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    // no-cache: sempre confere com o servidor (resposta curta se nada mudou), para JS e CSS nunca ficarem misturados.
    const response = await fetch(request, {cache: 'no-cache'});
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch (err) {
    const cached = await cache.match(request, {ignoreSearch: true});
    if (cached) return cached;
    throw err;
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

self.addEventListener('fetch', event => {
  const {request} = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin === self.location.origin) event.respondWith(networkFirst(request));
  else if (url.hostname === 'www.gstatic.com' && url.pathname.startsWith('/firebasejs/')) event.respondWith(cacheFirst(request));
});
