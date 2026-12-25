// Panell · Viatge › Viatgers: què han fet els clients a l'app
//  (quan l'obren, quines pestanyes miren i quins documents obren). Es guarda des del 25/12/2026.
(function(){
  if(typeof DEMO !== "undefined" && DEMO) return;
  const PEST = () => ({ resum: L("Resum", "Resumen"), serveis: L("Serveis", "Servicios"), documents: L("Documents", "Documentos"),
    pagaments: L("Pagaments", "Pagos"), itinerari: L("Itinerari", "Itinerario"), desti: L("Destí", "Destino") });
  const quan = iso => {
    const d = new Date(iso), avui = new Date(), ahir = new Date(); ahir.setDate(avui.getDate() - 1);
    const h = d.toLocaleTimeString(LANG === "es" ? "es-ES" : "ca-ES", { hour: "2-digit", minute: "2-digit" });
    if(d.toDateString() === avui.toDateString()) return L("avui", "hoy") + " " + h;
    if(d.toDateString() === ahir.toDateString()) return L("ahir", "ayer") + " " + h;
    return d.toLocaleDateString(LANG === "es" ? "es-ES" : "ca-ES", { day: "2-digit", month: "2-digit" }) + " " + h;
  };
  const que = a => a.tipus === "obre" ? "📲 " + L("Ha obert l'app", "Ha abierto la app")
    : a.tipus === "document" ? "📄 " + L("Ha obert el document", "Ha abierto el documento") + ` <b>${esc(a.detall || "")}</b>`
    : "👀 " + L("Ha mirat", "Ha mirado") + ` <b>${esc(PEST()[a.detall] || a.detall || "")}</b>`;

  if(typeof subViatgers !== "function") return;
  const vg0 = subViatgers;
  subViatgers = async function(cont, v){
    await vg0(cont, v);
    let ll = [];
    try{ const { data } = await sb.rpc("ag_activitat_viatge", { p_viatge: v.id }); ll = data || []; }catch(e){ return; }
    const fila = a => `<div class="doc" style="display:block;padding:7px 0"><div class="fila entre" style="gap:8px;align-items:flex-start">
        <span><b>${esc(a.client)}</b> · ${que(a)}</span><span class="meta" style="white-space:nowrap">${quan(a.created_at)}</span></div></div>`;
    // L'últim moviment de cada client, a dalt
    const ultim = {}; ll.forEach(a => { if(!ultim[a.client]) ultim[a.client] = a; });
    const caixa = document.createElement("div");
    caixa.className = "targeta"; caixa.id = "actClients";
    caixa.innerHTML = `<h2 style="margin-top:0">👀 ${L("Què han fet a l'app", "Qué han hecho en la app")}</h2>
      ${ll.length ? `<p class="meta" style="margin:0 0 6px">${Object.values(ultim).map(a => `${esc(a.client)}: ${L("últim moviment", "último movimiento")} ${quan(a.created_at)}`).join(" · ")}</p>
        <div data-llista>${ll.slice(0, 15).map(fila).join("")}</div>
        ${ll.length > 15 ? `<button class="mini" type="button" data-mes>${L(`Veure'n més (${ll.length})`, `Ver más (${ll.length})`)}</button>` : ""}`
      : `<p class="meta" style="margin:0">${L("Encara no hi ha cap moviment. Aquí veuràs quan els clients obren l'app, quines pestanyes miren i quins documents obren.", "Todavía no hay ningún movimiento. Aquí verás cuándo los clientes abren la app, qué pestañas miran y qué documentos abren.")}</p>`}
      <p class="meta" style="margin:8px 0 0;font-size:12px">${L("Es guarda des del 25/12/2026. Si obren l'app sense connexió, no queda guardat.", "Se guarda desde el 25/12/2026. Si abren la app sin conexión, no queda guardado.")}</p>`;
    cont.appendChild(caixa);
    const mes = caixa.querySelector("[data-mes]");
    if(mes) mes.onclick = () => { caixa.querySelector("[data-llista]").innerHTML = ll.map(fila).join(""); mes.remove(); };
  };
})();
