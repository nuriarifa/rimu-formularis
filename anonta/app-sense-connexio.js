// App del client · Viatges i documents sense connexió
//  - Amb internet: cada cop que es carrega un viatge, se'n guarda una còpia al mòbil (serveis, itinerari, pagaments, destí…).
//    En obrir l'app, es guarden sols els viatges que encara no han acabat.
//  - Documents: el client tria si es guarden tots sols al mòbil («automàticament») o només els que ell triï.
//  - Sense internet: l'app obre la còpia guardada, amb una banda que diu de quan són les dades.
//    Els documents guardats s'obren des del mòbil; els altres avisen que no estan guardats.
//  - En tancar la sessió, s'esborra tot el que s'havia guardat.
(function(){
  const X = (ca, es) => (typeof S !== "undefined" && S.idioma === "es") ? es : ca;
  const CLAU = "anonta-offline-v1", CLAU_LOGO = "anonta-offline-logo", MODE = "anonta-docs-mode", DOCS = "anonta-docs-v1";
  const hiHaCaches = "caches" in window;
  let OFF = false;          // s'està mirant la còpia guardada
  let baixant = null;       // baixada de documents en curs

  document.head.insertAdjacentHTML("beforeend", `<style>
    #senseXarxa{position:sticky;top:0;z-index:50;background:#fff4d6;color:#5a4300;border-bottom:1px solid #f0d27a;padding:10px 14px;font-size:14px;line-height:1.35;text-align:center}
    .offDocs{background:var(--blau-clar,#eef4fb);border-radius:12px;padding:12px 14px;margin:0 0 12px;font-size:14px;line-height:1.4}
    .offDocs label{display:flex;gap:8px;align-items:flex-start;margin:6px 0;cursor:pointer}
    .offDocs input{margin-top:3px;width:auto;flex:none}
    .offDocs .estat{margin-top:8px;display:flex;flex-wrap:wrap;gap:8px;align-items:center}
    .alMobil{color:#1c7c45;font-weight:600;white-space:nowrap}
    .doc .guardaU{margin-right:6px}
  </style>`);

  // ---------- còpia guardada ----------
  const llegeix = () => { try{ return JSON.parse(localStorage.getItem(CLAU)) || null; }catch{ return null; } };
  const desa = o => { try{ localStorage.setItem(CLAU, JSON.stringify(o)); return true; }catch{ return false; } };
  const mode = () => { try{ return localStorage.getItem(MODE) || "auto"; }catch{ return "auto"; } };
  const senseXarxa = () => !navigator.onLine;
  const actiu = v => !v.data_fi || v.data_fi >= AN.avui();

  function desaBase(){
    const ant = llegeix() || {};
    const ids = new Set(S.viatges.map(v => v.id));
    const trips = {}; Object.keys(ant.trips || {}).forEach(id => { if(ids.has(id)) trips[id] = ant.trips[id]; });
    desa({ t: Date.now(), client: S.client, email: S.email,
      viatges: S.viatges.map(v => { const c = { ...v }; delete c._portada; return c; }),
      marca: S.marca || null, tr: S.trCache || {}, trips });
    desaLogo();
  }
  function desaViatge(id, d){
    const s = llegeix(); if(!s) return;
    const c = JSON.parse(JSON.stringify(d)); delete c.fotos;
    s.trips = s.trips || {}; s.trips[id] = { t: Date.now(), d: c }; s.t = Date.now(); s.tr = S.trCache || s.tr;
    if(!desa(s)){ delete s.trips[id]; desa(s); }   // si no hi cap, no es guarda aquest viatge
  }
  async function desaLogo(){
    const m = S.marca; if(!m || !m.logo_url || /^data:/.test(m.logo_url)) return;
    try{
      const r = await fetch(m.logo_url); if(!r.ok) return;
      const b = await r.blob(); if(b.size > 300000) return;
      const url = await new Promise(ok => { const f = new FileReader(); f.onload = () => ok(f.result); f.readAsDataURL(b); });
      localStorage.setItem(CLAU_LOGO, url);
    }catch{}
  }
  function esborraTot(){
    try{ localStorage.removeItem(CLAU); localStorage.removeItem(CLAU_LOGO); }catch{}
    if(hiHaCaches) caches.delete(DOCS).catch(() => {});
  }
  if(sb && sb.auth && sb.auth.signOut){
    const sortir0 = sb.auth.signOut.bind(sb.auth);
    sb.auth.signOut = async (...a) => { esborraTot(); return sortir0(...a); };
  }

  // ---------- banda de dalt ----------
  const quan = t => { const d = new Date(t); return d.toLocaleDateString(X("ca-ES", "es-ES"), { day: "numeric", month: "numeric" }) + " " + X("a les", "a las") + " " + d.toLocaleTimeString(X("ca-ES", "es-ES"), { hour: "2-digit", minute: "2-digit" }); };
  function banda(){
    const ja = document.getElementById("senseXarxa");
    if(!senseXarxa() && !OFF){ ja && ja.remove(); return; }
    const s = llegeix();
    const txt = OFF && s ? "📵 " + X(`Sense connexió. Veus el viatge tal com estava el ${quan(s.t)}.`, `Sin conexión. Ves el viaje tal como estaba el ${quan(s.t)}.`)
      : "📵 " + X("Ara no tens connexió. Pots veure el que tens guardat al mòbil.", "Ahora no tienes conexión. Puedes ver lo que tienes guardado en el móvil.");
    if(ja){ ja.textContent = txt; return; }
    const d = document.createElement("div"); d.id = "senseXarxa"; d.setAttribute("role", "status"); d.textContent = txt;
    document.body.prepend(d);
  }
  window.addEventListener("offline", banda);
  window.addEventListener("online", () => {
    banda();
    if(OFF){ OFF = false; try{ for(const k in cache) delete cache[k]; }catch{} inici(); }
  });
  banda();

  // ---------- obrir la còpia guardada ----------
  function obreDesat(){
    const s = llegeix(); if(!s || !s.viatges) return false;
    OFF = true;
    S.client = s.client; S.email = s.email || ""; S.viatges = s.viatges;
    S.trCache = s.tr || {}; S.tr = S.trCache[S.idioma] || {};
    if(s.marca){ const m = { ...s.marca }; try{ const l = localStorage.getItem(CLAU_LOGO); if(l) m.logo_url = l; }catch{} S.marca = undefined; aplicarMarca(m);
      setTimeout(() => { if(S.marca === m) AN.posarMarca(m); }, 50); }   // per si el logo d'Anonta s'hi ha posat mentre carregava
    document.getElementById("menu").classList.remove("amagat");
    if(!location.hash && S.viatges.length === 1) location.replace("#viatge/" + S.viatges[0].id);
    banda(); route();
    return true;
  }

  const inici0 = inici;
  inici = async function(){
    if(senseXarxa() && llegeix()){ obreDesat(); return; }
    if(!sb){ if(!obreDesat()) main.innerHTML = `<div class="targeta centre">${esc(t("err"))}</div>`; return; }
    OFF = false;
    await inici0();
    const ok = !document.getElementById("menu").classList.contains("amagat");
    if(ok){ desaBase(); banda(); setTimeout(guardaActius, 1500); return; }
    // no ha anat bé: sense connexió (o el servidor no respon) i hi ha còpia → s'obre la còpia
    if(llegeix() && (senseXarxa() || !document.getElementById("fLogin"))) obreDesat();
  };

  // ---------- viatges ----------
  const carrega0 = carregarViatge;
  carregarViatge = async function(v){
    if(!OFF){
      try{
        const d = await carrega0(v);
        desaViatge(v.id, d);
        if(mode() === "auto") guardaDocs(d.docs);
        return d;
      }catch(e){
        const s = llegeix();
        if(s && s.trips && s.trips[v.id]){ OFF = true; banda(); return s.trips[v.id].d; }
        throw e;
      }
    }
    const s = llegeix();
    if(s && s.trips && s.trips[v.id]) return s.trips[v.id].d;
    throw new Error("no-desat");
  };
  const viatge0 = pantallaViatge;
  pantallaViatge = async function(id, tab){
    await viatge0(id, tab);
    const s = llegeix();
    if(OFF && !(s && s.trips && s.trips[id]))
      main.innerHTML = `${S.viatges.length > 1 ? `<button class="tornar" type="button" onclick="location.hash=''">${esc(t("tornar"))}</button>` : ""}
        <div class="targeta centre">📵 <b>${X("Aquest viatge no està guardat al mòbil.", "Este viaje no está guardado en el móvil.")}</b><br>
        <span class="meta">${X("Quan tinguis internet, obre'l un cop i després el podràs veure sense connexió.", "Cuando tengas internet, ábrelo una vez y después podrás verlo sin conexión.")}</span></div>`;
  };
  // en obrir l'app, guarda els viatges que encara no han acabat (sense fer esperar ningú)
  async function guardaActius(){
    if(OFF || senseXarxa()) return;
    for(const v of S.viatges.filter(actiu)){ try{ await carregarViatge(v); }catch{} }
    if(baixant) await baixant;
    netejaDocs();
  }

  // ---------- documents ----------
  const clauDoc = p => new URL("__doc/" + encodeURIComponent(p), location.href).href;
  async function teDoc(p){ if(!hiHaCaches) return false; try{ const c = await caches.open(DOCS); return !!(await c.match(clauDoc(p))); }catch{ return false; } }
  async function guardaDoc(p){
    if(!hiHaCaches || OFF || senseXarxa()) return false;
    if(await teDoc(p)) return true;
    const { data, error } = await sb.storage.from(AN.BUCKET).createSignedUrl(p, 600);
    if(error || !data) return false;
    const r = await fetch(data.signedUrl); if(!r.ok) return false;
    const b = await r.blob();
    const c = await caches.open(DOCS);
    await c.put(clauDoc(p), new Response(b, { headers: { "Content-Type": r.headers.get("Content-Type") || b.type || "application/octet-stream" } }));
    return true;
  }
  function guardaDocs(docs){
    const ll = (docs || []).map(x => x.path).filter(Boolean);
    baixant = (baixant || Promise.resolve()).then(async () => {
      for(const p of ll){ try{ await guardaDoc(p); }catch{} }
      refrescaEstat();
    });
    return baixant;
  }
  async function netejaDocs(){
    if(!hiHaCaches) return;
    const s = llegeix(); if(!s) return;
    const bons = new Set(); Object.values(s.trips || {}).forEach(x => ((x.d && x.d.docs) || []).forEach(dd => bons.add(clauDoc(dd.path))));
    try{ const c = await caches.open(DOCS); for(const r of await c.keys()) if(!bons.has(r.url)) await c.delete(r); }catch{}
  }
  async function obreDocDesat(p, w){
    const c = await caches.open(DOCS); const r = await c.match(clauDoc(p)); if(!r){ w && w.close(); return false; }
    const url = URL.createObjectURL(await r.blob());
    if(w) w.location = url; else location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    return true;
  }
  // tots els botons de document (pestanya Documents i dins dels serveis) passen per aquí
  document.addEventListener("click", async e => {
    const b = e.target.closest("[data-doc]"); if(!b) return;
    e.preventDefault(); e.stopPropagation();
    const p = b.dataset.doc;
    if(b.classList.contains("guardaU")){
      b.disabled = true; b.textContent = "…";
      const ok = await guardaDoc(p).catch(() => false);
      if(!ok){ b.disabled = false; b.textContent = "📥"; return avis(X("No s'ha pogut guardar. Torna-ho a provar amb internet.", "No se ha podido guardar. Vuelve a probarlo con internet."), true); }
      refrescaEstat(); return;
    }
    const w = window.open("", "_blank");
    if(await teDoc(p)){ await obreDocDesat(p, w); return; }
    if(OFF || senseXarxa() || !sb){
      w && w.close();
      return avis(X("Aquest document no està guardat al mòbil. Obre'l quan tinguis internet.", "Este documento no está guardado en el móvil. Ábrelo cuando tengas internet."), true);
    }
    const { data, error } = await sb.storage.from(AN.BUCKET).createSignedUrl(p, 600);
    if(error || !data){ w && w.close(); return avis(t("errDoc"), true); }
    if(w) w.location = data.signedUrl; else location.href = data.signedUrl;
  }, true);

  // Pestanya Documents: com es guarden + estat de cada document
  let docsActuals = [];
  async function refrescaEstat(){
    const caixa = document.getElementById("offDocs"); if(!caixa) return;
    let n = 0;
    for(const x of docsActuals){
      const guardat = await teDoc(x.path); if(guardat) n++;
      const fila = document.querySelector(`#cos .doc [data-doc="${CSS.escape(x.path)}"]:not(.guardaU)`)?.closest(".doc"); if(!fila) continue;
      fila.querySelector(".alMobil")?.remove(); fila.querySelector(".guardaU")?.remove();
      if(guardat) fila.querySelector(".n .meta")?.insertAdjacentHTML("beforeend", ` · <span class="alMobil">✓ ${X("Al mòbil", "En el móvil")}</span>`);
      else if(mode() === "manual" && !OFF && !senseXarxa())
        fila.querySelector("[data-doc]")?.insertAdjacentHTML("beforebegin", `<button class="mini guardaU" type="button" data-doc="${esc(x.path)}" title="${X("Guarda al mòbil", "Guarda en el móvil")}">📥</button>`);
    }
    const tots = docsActuals.length, falten = tots - n;
    caixa.querySelector(".estat").innerHTML = `<span>${X(`${n} de ${tots} guardats al mòbil`, `${n} de ${tots} guardados en el móvil`)}</span>
      ${falten && !OFF && !senseXarxa() ? `<button class="boto petit sec" type="button" id="offTots">📥 ${X("Guarda'ls tots ara", "Guárdalos todos ahora")}</button>` : ""}`;
    const bt = caixa.querySelector("#offTots");
    if(bt) bt.onclick = async () => { bt.disabled = true; bt.textContent = X("Guardant…", "Guardando…"); await guardaDocs(docsActuals); };
  }

  if(typeof tabDocuments === "function"){
    const docs0 = tabDocuments;
    tabDocuments = function(cos, v, d){
      docs0(cos, v, d);
      docsActuals = (d && d.docs) || [];
      if(!docsActuals.length) return;
      const m = mode();
      cos.insertAdjacentHTML("afterbegin", `<div class="offDocs" id="offDocs">📶 <b>${X("Documents sense connexió", "Documentos sin conexión")}</b><br>
        <span class="meta">${X("Els documents guardats al mòbil es poden obrir a l'avió o a l'estranger, encara que no hi hagi internet.", "Los documentos guardados en el móvil se pueden abrir en el avión o en el extranjero, aunque no haya internet.")}</span>
        <label><input type="radio" name="offMode" value="auto"${m === "auto" ? " checked" : ""}><span>${X("Guardar-los tots al mòbil automàticament", "Guardarlos todos en el móvil automáticamente")}</span></label>
        <label><input type="radio" name="offMode" value="manual"${m === "manual" ? " checked" : ""}><span>${X("Només els que jo triï (amb el botó 📥)", "Solo los que yo elija (con el botón 📥)")}<br><span class="meta">${X("Millor si tens poques dades: guarda'ls quan tinguis wifi.", "Mejor si tienes pocos datos: guárdalos cuando tengas wifi.")}</span></span></label>
        <div class="estat"></div></div>`);
      cos.querySelectorAll('input[name="offMode"]').forEach(r => r.onchange = () => {
        try{ localStorage.setItem(MODE, r.value); }catch{}
        if(r.value === "auto") guardaDocs(docsActuals); else refrescaEstat();
      });
      refrescaEstat();
      if(m === "auto" && !OFF && !senseXarxa()) guardaDocs(docsActuals);
    };
  }

  window.AN_OFFLINE = { obreDesat, esborraTot, guardaDocs, teDoc, llegeix, estat: () => ({ OFF }) };
})();
