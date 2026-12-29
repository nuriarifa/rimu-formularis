// Funcions comunes de l'app d'itineraris (panell i pàgina del client)
window.IT = (function(){
  const TIPUS = {
    vol:         { ico: "✈️", ca: "Vol",          es: "Vuelo" },
    hotel:       { ico: "🏨", ca: "Allotjament",  es: "Alojamiento" },
    trasllat:    { ico: "🚐", ca: "Trasllat",     es: "Traslado" },
    excursio:    { ico: "🧭", ca: "Excursió",     es: "Excursión" },
    asseguranca: { ico: "🛡️", ca: "Assegurança",  es: "Seguro" },
    altre:       { ico: "⭐", ca: "Servei",       es: "Servicio" }
  };

  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const text = s => esc(s).replace(/\n/g, "<br>");
  const num = v => Math.round((Number(v) || 0) * 100) / 100;

  function euros(v, idioma){
    return new Intl.NumberFormat(idioma === "es" ? "es-ES" : "ca-ES", { style: "currency", currency: "EUR" }).format(num(v));
  }

  // ---- Règims d'un allotjament (pla prèmium): extra.regim és el base i extra.regims = { mp: 45, ti: 120 } els suplements ----
  // (el suplement va en la mateixa unitat que el preu de l'hotel: per persona o total)
  const regimsOpc = s => (s && s.tipus === "hotel" && s.extra && s.extra.regim && s.extra.regims && Object.keys(s.extra.regims).length) ? s.extra.regims : null;
  function regimTriat(s, seleccio){
    const o = regimsOpc(s); if(!o) return (s.extra || {}).regim || "";
    const t = ((seleccio || {})["r:" + s.id] || {}).regim;
    return t && (t === s.extra.regim || o[t] !== undefined) ? t : s.extra.regim;
  }
  function suplementRegim(s, seleccio){
    const o = regimsOpc(s); if(!o) return 0;
    const r = regimTriat(s, seleccio);
    return r === s.extra.regim ? 0 : (Number(o[r]) || 0);
  }
  // ---- Tarifa d'un hotel: el preu és el no reemborsable i extra.reemb = { preu, def: "si"|"no" } (el client tria) ----
  const tarifaOpc = s => !!(s && s.tipus === "hotel" && s.extra && s.extra.reemb && s.extra.reemb.preu !== "" && s.extra.reemb.preu != null && !isNaN(Number(s.extra.reemb.preu)));
  function esReemb(s, seleccio){
    if(!tarifaOpc(s)) return false;
    const t = (seleccio || {})["t:" + s.id];
    return t && typeof t.reemb === "boolean" ? t.reemb : s.extra.reemb.def === "si";
  }
  const preuTarifa = (s, seleccio) => esReemb(s, seleccio) ? (Number(s.extra.reemb.preu) || 0) : (Number(s.preu) || 0);
  const preuEf = (s, seleccio) => preuTarifa(s, seleccio) + suplementRegim(s, seleccio);

  // Preu d'un servei per a una persona
  function preuPersona(s, n, seleccio){
    const p = preuEf(s, seleccio);
    return s.preu_unitat === "grup" ? p / Math.max(1, n) : p;
  }

  // Estat d'un opcional segons la tria del client (per defecte: inclòs per a tothom)
  function estatOpcional(s, seleccio, n){
    const t = (seleccio || {})[s.id];
    if(s.opcional_per_persones){
      const p = t && typeof t.persones === "number" ? Math.max(0, Math.min(n, t.persones)) : n;
      return { actiu: p > 0, persones: p };
    }
    return { actiu: t ? t.actiu !== false : true, persones: n };
  }

  // ---- Alternatives (pla prèmium): serveis amb el mateix extra.grup; el client en tria un ----
  const grup = s => (s && s.extra && s.extra.grup) || null;
  // Quin servei està triat a cada grup: el que ha triat el client, si no el recomanat, si no el primer
  function triats(serveis, seleccio){
    const g = {};
    [...serveis].sort((a, b) => (a.ordre || 0) - (b.ordre || 0)).forEach(s => { const k = grup(s); if(k) (g[k] = g[k] || []).push(s); });
    const r = {};
    Object.entries(g).forEach(([k, l]) => {
      const t = ((seleccio || {})["g:" + k] || {}).tria;
      r[k] = (l.find(s => s.id === t) || l.find(s => s.extra.recomanat) || l[0]).id;
    });
    return r;
  }
  const descartat = (s, tr) => { const k = grup(s); return !!(k && tr && tr[k] !== s.id); };

  // Import d'un servei tenint en compte la tria (tr = resultat de triats(); les alternatives no triades valen 0)
  function importServei(s, seleccio, n, tr){
    if(descartat(s, tr)) return 0;
    const p = preuEf(s, seleccio);
    const base = s.preu_unitat === "grup" ? p : p * n;
    if(!s.opcional || grup(s)) return base;
    const e = estatOpcional(s, seleccio, n);
    if(!e.actiu) return 0;
    if(s.opcional_per_persones) return preuPersona(s, n, seleccio) * e.persones;
    return base;
  }

  function totals(serveis, seleccio, n){
    const tr = triats(serveis, seleccio);
    const total = num(serveis.reduce((a, s) => a + importServei(s, seleccio, n, tr), 0));
    return { total, perPersona: num(total / Math.max(1, n)) };
  }

  function dataDia(dataInici, index, idioma){
    if(!dataInici) return "";
    const d = new Date(dataInici + "T12:00:00");
    d.setDate(d.getDate() + index);
    return d.toLocaleDateString(idioma === "es" ? "es-ES" : "ca-ES", { weekday: "long", day: "numeric", month: "long" });
  }
  function dataCurta(iso){ if(!iso) return ""; const [a, m, d] = iso.split("-"); return `${d}/${m}/${a}`; }

  function aplicarColors(ag){
    if(!ag) return;
    const r = document.documentElement.style;
    if(ag.color) r.setProperty("--blau", ag.color);
    if(ag.color_fosc) r.setProperty("--blau-fosc", ag.color_fosc);
    if(ag.color_clar) r.setProperty("--blau-clar", ag.color_clar);
    if(ag.accent) r.setProperty("--coral", ag.accent);
    if(ag.accent_clar) r.setProperty("--coral-clar", ag.accent_clar);
  }

  // Apartats de la "Informació important" (l'apartat "altres" es desa a la columna notes)
  const INFO = [
    { k: "inclou",       ico: "✅", ca: "Què inclou",               es: "Qué incluye",              llista: true },
    { k: "no_inclou",    ico: "❌", ca: "Què no inclou",            es: "Qué no incluye",           llista: true },
    { k: "documentacio", ico: "🛂", ca: "Documentació necessària",  es: "Documentación necesaria" },
    { k: "pagament",     ico: "💳", ca: "Formes de pagament",       es: "Formas de pago" },
    { k: "cancelacio",   ico: "⚠️", ca: "Despeses de cancel·lació", es: "Gastos de cancelación" },
    { k: "altres",       ico: "ℹ️", ca: "Altres informacions",      es: "Otras informaciones" }
  ];
  // Avisos que surten sempre, a tots els itineraris
  const AVISOS = {
    ca: [
      "Els preus estan subjectes a disponibilitat i a les tarifes vigents en el moment de fer la reserva.",
      "És obligació de cada viatger complir els requisits d'entrada al país de destinació (documentació, visats, vacunes, etc.)."
    ],
    es: [
      "Los precios están sujetos a disponibilidad y a las tarifas vigentes en el momento de realizar la reserva.",
      "Es obligación de cada viajero cumplir los requisitos de entrada al país de destino (documentación, visados, vacunas, etc.)."
    ]
  };
  const valorInfo = (it, k) => k === "altres" ? (it.notes || "") : ((it.info || {})[k] || "");

  // Converteix un text en llista (una línia = un punt)
  function llista(s){
    const l = String(s || "").split("\n").map(x => x.replace(/^\s*[-•*·]\s*/, "").trim()).filter(Boolean);
    return "<ul>" + l.map(x => `<li>${esc(x)}</li>`).join("") + "</ul>";
  }

  // ---- Vols i allotjaments ----
  const REGIMS = {
    sa: { ca: "Només allotjament",       es: "Solo alojamiento" },
    ad: { ca: "Allotjament i esmorzar",  es: "Alojamiento y desayuno" },
    mp: { ca: "Mitja pensió",            es: "Media pensión" },
    pc: { ca: "Pensió completa",         es: "Pensión completa" },
    ti: { ca: "Tot inclòs",              es: "Todo incluido" }
  };
  const ALLOTJAMENTS = {
    hotel:      { ca: "Hotel",      es: "Hotel" },
    apartament: { ca: "Apartament", es: "Apartamento" },
    hostal:     { ca: "Hostal",     es: "Hostal" },
    alberg:     { ca: "Alberg",     es: "Albergue" },
    hostel:     { ca: "Hostel",     es: "Hostel" },
    casa_rural: { ca: "Casa rural", es: "Casa rural" },
    resort:     { ca: "Resort",     es: "Resort" },
    vaixell:    { ca: "Creuer / vaixell", es: "Crucero / barco" },
    altre:      { ca: "Altre",      es: "Otro" }
  };
  const TXT = {
    ca: { cabina: "Maleta de cabina", facturada: "Maleta facturada", totViatge: "Tot el viatge", allotjament: "Allotjament", inici: "Hora d'inici", recollida: "Hora de recollida", escala: n => n === 1 ? "1 escala" : n + " escales", a: "a", directe: "Directe" },
    es: { cabina: "Maleta de cabina", facturada: "Maleta facturada", totViatge: "Todo el viaje", allotjament: "Alojamiento", inici: "Hora de inicio", recollida: "Hora de recogida", escala: n => n === 1 ? "1 escala" : n + " escalas", a: "en", directe: "Directo" }
  };
  const ex = s => s.extra || {};
  // Vols amb escala: el primer tram són els camps normals i la resta van a extra.trams
  const trams = e => [e, ...(Array.isArray(e.trams) ? e.trams : [])];
  const darrer = e => { const t = trams(e); return t[t.length - 1]; };
  function rutaVol(e){ return [e.origen, darrer(e).desti].filter(Boolean).join(" → "); }
  // Minuts entre l'arribada d'un tram i la sortida del següent
  function minutsEscala(a, b){
    if(!a.arribada || !b.sortida) return null;
    const m = h => { const [x, y] = h.split(":").map(Number); return x * 60 + y; };
    let d = m(b.sortida) - m(a.arribada);
    if(a.data && b.data){
      const arr = new Date(a.data + "T12:00:00"); if(a.data_arribada) arr.setDate(arr.getDate() + 1);
      d += Math.round((new Date(b.data + "T12:00:00") - arr) / 86400000) * 1440;
    } else if(d < 0) d += 1440;
    return d >= 0 ? d : null;
  }
  const durada = m => Math.floor(m / 60) + " h" + (m % 60 ? " " + (m % 60) + " min" : "");
  // Dies que passen entre la sortida del primer tram i l'arribada de l'últim
  function diesArribada(e){
    const t = trams(e), u = t[t.length - 1];
    if(t.length === 1) return e.data_arribada ? 1 : 0;
    if(e.data && u.data) return Math.round((new Date(u.data + "T12:00:00") - new Date(e.data + "T12:00:00")) / 86400000) + (u.data_arribada ? 1 : 0);
    return t.filter(x => x.data_arribada).length;
  }
  // Nom que es mostra d'un servei (els vols sense nom fan servir la ruta)
  function nomServei(s){ return s.nom || (s.tipus === "vol" ? rutaVol(ex(s)) : "") || ""; }
  function dataLlarga(iso, idioma){
    if(!iso) return "";
    return new Date(iso + "T12:00:00").toLocaleDateString(idioma === "es" ? "es-ES" : "ca-ES", { weekday: "short", day: "numeric", month: "short" });
  }
  // Línies extra (vol / allotjament) per a la pàgina del client
  function htmlExtra(s, idioma){
    const e = ex(s), L = TXT[idioma] || TXT.ca, out = [];
    if(s.tipus === "vol"){
      const t = trams(e), u = t[t.length - 1], n = diesArribada(e);
      const nums = t.map(x => x.numero && x.numero.toUpperCase()).filter(Boolean).join(" + ");
      const cias = [...new Set(t.map(x => x.companyia).filter(Boolean))].join(" / ");
      const cap = [nums, cias].filter(Boolean).join(" · ");
      if(cap) out.push(`<div class="det"><strong>${esc(cap)}</strong></div>`);
      const ruta = e.sortida || u.arribada
        ? `${e.origen ? e.origen + " " : ""}${e.sortida || ""} → ${u.desti ? u.desti + " " : ""}${u.arribada || ""}${n ? ` (+${n})` : ""}` : "";
      const hores = [dataLlarga(e.data, idioma), ruta].filter(Boolean).join(" · ");
      if(hores) out.push(`<div class="det">🕑 ${esc(hores)}</div>`);
      if(t.length > 1){
        const esc_ = t.slice(0, -1).map((x, i) => { const m = minutsEscala(x, t[i + 1]); return `${x.desti || "?"}${m !== null ? " (" + durada(m) + ")" : ""}`; });
        out.push(`<div class="det">🔁 <strong>${esc(L.escala(t.length - 1))}</strong> ${esc(L.a)} ${esc(esc_.join(", "))}</div>`);
        out.push(`<div class="trams">${t.map(x => `<div>✈️ ${esc([x.numero && x.numero.toUpperCase(), x.companyia].filter(Boolean).join(" · "))}${x.numero || x.companyia ? " · " : ""}${esc(dataLlarga(x.data, idioma))}${x.data ? " · " : ""}${esc(x.origen || "")} ${esc(x.sortida || "")} → ${esc(x.desti || "")} ${esc(x.arribada || "")}${x.data_arribada ? " (+1)" : ""}</div>`).join("")}</div>`);
      }
      const mal = [];
      if(e.cabina) mal.push(`🎒 ${L.cabina}${e.cabina_kg ? " " + esc(e.cabina_kg) + " kg" : ""}`);
      if(e.facturada) mal.push(`🧳 ${L.facturada}${e.facturada_kg ? " " + esc(e.facturada_kg) + " kg" : ""}`);
      if(mal.length) out.push(`<div class="xips-srv">${mal.map(x => `<span>${x}</span>`).join("")}</div>`);
    }
    if((s.tipus === "excursio" || s.tipus === "trasllat") && e.hora){
      out.push(`<div class="det">🕑 <strong>${esc(s.tipus === "trasllat" ? L.recollida : L.inici)}: ${esc(e.hora)}</strong></div>`);
    }
    if(s.tipus === "hotel"){
      const parts = [];
      if(e.estrelles) parts.push(`<span class="estrelles">${"★".repeat(Math.min(5, e.estrelles))}</span>`);
      if(e.allotjament && ALLOTJAMENTS[e.allotjament]) parts.push(esc(ALLOTJAMENTS[e.allotjament][idioma] || ALLOTJAMENTS[e.allotjament].ca));
      if(e.regim && REGIMS[e.regim] && !regimsOpc(s)) parts.push(esc(REGIMS[e.regim][idioma] || REGIMS[e.regim].ca));
      if(e.tot_viatge) parts.push(esc(L.totViatge));
      if(parts.length) out.push(`<div class="xips-srv">${parts.map(x => `<span>${x}</span>`).join("")}</div>`);
    } else if(e.tot_viatge){
      out.push(`<div class="xips-srv"><span>🗓️ ${esc(L.totViatge)}</span></div>`);
    }
    return out.join("");
  }

  // Tipus de servei que es poden marcar com a "per a tot el viatge"
  const TOT_VIATGE = ["hotel", "asseguranca", "excursio", "trasllat", "altre"];

  // Carrega el logo de l'agència (els fitxers són a la carpeta de dalt: logo.js o logo-xxx-1.js, -2.js…)
  function carregarLogo(ag){
    // Agència sense logo: es mostra el nom en lletres
    if(ag && ag.logo_fitxer === "" && !ag.logo_url){
      document.querySelectorAll("img.logo").forEach(i => {
        i.style.display = "none";
        let t = i.nextElementSibling;
        if(!t || !t.classList.contains("logo-text")){ t = document.createElement("div"); t.className = "logo-text"; t.style.cssText = "font-size:24px;font-weight:800;color:var(--blau);padding:6px 0;text-align:center"; i.after(t); }
        t.textContent = ag.nom || "";
      });
      return;
    }
    // Logo pujat des del panell d'agències (una imatge normal)
    if(ag && ag.logo_url){
      document.querySelectorAll("img.logo").forEach(i => { i.src = ag.logo_url; i.alt = ag.nom || ""; i.style.visibility = "visible"; i.style.display = "";
        const t = i.nextElementSibling; if(t && t.classList.contains("logo-text")) t.remove(); });
      return;
    }
    const fitxers = String((ag && ag.logo_fitxer) || "logo.js").split(",").map(f => f.trim().replace(/[^a-z0-9._-]/gi, "")).filter(Boolean);
    window.LOGO_PARTS = [];
    let pendents = fitxers.length;
    const mostrar = () => {
      const src = window.LOGO_PARTS.length ? window.LOGO_PARTS.join("") : window.RIMU_LOGO;
      document.querySelectorAll("img.logo").forEach(i => { if(src) i.src = src; i.alt = (ag && ag.nom) || ""; i.style.visibility = "visible"; });
    };
    fitxers.forEach(f => {
      const s = document.createElement("script");
      s.src = "../" + f;
      s.onload = s.onerror = () => { if(--pendents === 0) mostrar(); };
      document.head.appendChild(s);
    });
  }

  return { carregarLogo, TOT_VIATGE, REGIMS, ALLOTJAMENTS, TXT, nomServei, rutaVol, htmlExtra, INFO, AVISOS, valorInfo, llista, TIPUS, esc, text, num, euros, preuPersona, estatOpcional, importServei, totals, grup, triats, descartat, regimsOpc, regimTriat, suplementRegim, tarifaOpc, esReemb, trams, darrer, minutsEscala, durada, dataDia, dataCurta, aplicarColors };
})();
