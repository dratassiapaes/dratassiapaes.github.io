const CACHE = 'clinica-studio-v1798313480';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];
const boa = r => r && r.ok && r.type === 'basic' && !r.redirected; // nunca guarda erro, redirecionamento nem resposta de outra origem
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))); });
// a versão nova espera: só assume quando a pessoa toca em "Atualizar" ou fecha o app
self.addEventListener('message', e => { if (e.data === 'atualizar') self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('clinica-studio-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  if (u.pathname.startsWith(new URL('ficha/', self.registration.scope).pathname)) return; // página do paciente: não é o app e não pode tomar o lugar dele na memória
  const pagina = e.request.mode === 'navigate', chave = pagina ? './index.html' : e.request;
  const guardado = () => caches.open(CACHE).then(c => c.match(chave, { ignoreSearch: true }));
  // rede primeiro; com internet ruim, abre o que já está guardado em 4 segundos
  const rede = fetch(pagina ? u.href : e.request, pagina ? { cache: 'no-cache' } : undefined).then(async r => {
    if (boa(r) && !u.search) { const cp = r.clone(); await caches.open(CACHE).then(c => c.put(chave, cp)).catch(() => {}); }
    return r;
  });
  e.waitUntil(rede.catch(() => {}));
  e.respondWith((async () => {
    try {
      const r = await Promise.race([rede, new Promise(s => setTimeout(s, 4000))]);
      if (r?.ok) return r;
      return (await guardado()) || r || (await rede);
    } catch { return (await guardado()) || Response.error(); }
  })());
});
