// Anonta: permet instal·lar l'app i fer-la servir sense connexió.
//  - Pàgines i fitxers de l'app: sempre la xarxa primer (dades al dia); sense connexió, l'última versió guardada.
//  - En instal·lar-se, ja guarda tot el que cal per obrir l'app del client sense internet (també la llibreria de Supabase).
//  - Els documents que el client guarda al mòbil són a una altra memòria («anonta-docs-v1») i no s'esborren en actualitzar.
const CACHE = "anonta-v3", DOCS = "anonta-docs-v1";
const APP = ["./", "index.html", "anonta.css", "../estil.css", "../config.js", "../logo.js", "comu.js", "serveis.js", "demo.js",
  "marca-fixa.js", "app.js", "app-sessio.js", "app-serveis.js", "app-docs-serveis.js", "app-plegar.js", "app-avui.js",
  "app-pagaments.js", "xat.js", "app-missatges.js", "app-instal.js", "app-impagat.js", "app-sense-connexio.js", "app-activitat.js", "icona-anonta.svg", "logo-anonta.svg",
  "manifest.webmanifest"];
const LLIBRERIA = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled([
    ...APP.map(f => c.add(new Request(f, { cache: "reload" }))),
    fetch(LLIBRERIA, { mode: "no-cors" }).then(r => c.put(LLIBRERIA, r))
  ])));
});
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== DOCS).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
self.addEventListener("fetch", e => {
  const req = e.request;
  if(req.method !== "GET") return;
  const url = new URL(req.url);
  const llibreria = url.href.startsWith("https://cdn.jsdelivr.net/npm/@supabase/supabase-js");
  if(url.origin !== location.origin && !llibreria) return; // Supabase i fitxers: sempre directes
  e.respondWith(
    fetch(req).then(res => {
      if(res.ok || res.type === "opaque"){ const c = res.clone(); caches.open(CACHE).then(cache => cache.put(llibreria ? LLIBRERIA : req, c)); }
      return res;
    }).catch(() => caches.match(llibreria ? LLIBRERIA : req).then(r => r || (req.mode === "navigate" ? caches.match(req, { ignoreSearch: true }).then(r2 => r2 || caches.match("index.html")) : undefined)))
  );
});

// Notificacions al mòbil (missatges del xat, documents nous, canvis, recordatoris)
self.addEventListener("push", e => {
  let d = {};
  try{ d = e.data ? e.data.json() : {}; }catch(_){ d = { titol: "Anonta", cos: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.titol || "Anonta", {
    body: d.cos || "", tag: d.tag || undefined, renotify: !!d.tag,
    data: { url: new URL(d.url || "./", self.registration.scope).href }
  }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || self.registration.scope;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(llista => {
    const cami = u => new URL(u).pathname.replace(/index\.html$/, "");
    for(const c of llista){
      if(cami(c.url) === cami(url) && "focus" in c){ if(c.navigate) c.navigate(url).catch(() => {}); return c.focus(); }
    }
    return self.clients.openWindow(url);
  }));
});
