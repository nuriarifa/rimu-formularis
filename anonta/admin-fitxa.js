// Anonta · Administradora: a cada agència de la pestanya «Agències», botó «💳 Pagaments i dades».
// Hi veu les dades de contacte i de facturació, marca quines apps té gratis, i hi apunta els pagaments
// (data, concepte, import, com ha pagat i justificant). L'agència els veu al seu «Historial de pagaments».
(function(){
  if(DEMO) return;
  const NOMS = () => ({ anonta: "🧳 Anonta", formularis: "📝 " + L("Formulari", "Formulario"), itineraris: "🗺️ " + L("Itineraris", "Itinerarios") });
  const eur = n => { const v = Math.round(n * 100) / 100; return v.toLocaleString(LANG === "es" ? "es-ES" : "ca-ES", { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 }) + " €"; };
  const METODES = () => [["transferencia", L("Transferència", "Transferencia")], ["targeta", L("Targeta", "Tarjeta")], ["bizum", "Bizum"], ["efectiu", L("Efectiu", "Efectivo")], ["altres", L("Altres", "Otros")]];
  const metodeTxt = m => (METODES().find(x => x[0] === m) || [, m || ""])[1];
  const descItems = items => (items || []).map(x => `${NOMS()[x.app]}${x.app === "formularis" ? "" : " · " + (x.pla === "premium" ? L("Prèmium", "Prémium") : L("Bàsic", "Básico"))}`).join(", ");

  // Afegeix el botó a cada fitxa d'agència (la llista es torna a pintar sovint)
  function posaBotons(){
    if(!A.superadmin) return;
    document.querySelectorAll("details.agFila:not([data-fitxa])").forEach(d => {
      d.dataset.fitxa = "1";
      const cos = d.querySelector(":scope > div");
      if(!cos) return;
      cos.insertAdjacentHTML("afterbegin", `<div style="margin:0 0 10px"><button class="boto sec petit" type="button" data-fitxa-ag="${esc(d.dataset.agid)}">💳 ${L("Pagaments i dades", "Pagos y datos")}</button></div>`);
      cos.querySelector("[data-fitxa-ag]").onclick = () => obrir(d.dataset.agid);
    });
  }
  new MutationObserver(posaBotons).observe(document.body, { childList: true, subtree: true });

  async function veureComp(ruta){
    const w = window.open("", "_blank");
    const { data: s, error } = await sb.storage.from("comprovants").createSignedUrl(ruta, 300);
    if(error || !s){ w && w.close(); return avis(L("No s'ha pogut obrir el justificant.", "No se ha podido abrir el justificante."), true); }
    if(w) w.location = s.signedUrl; else location.href = s.signedUrl;
  }

  async function obrir(ag){
    const { data: F, error } = await sb.rpc("ag_admin_fitxa", { p_ag: ag });
    if(error || !F) return avis(error ? errMsg(error) : L("No s'ha trobat l'agència.", "No se ha encontrado la agencia."), true);
    const iva = F.tarifa === "agent" ? " + IVA" : L(" IVA inclòs", " IVA incluido");
    const dada = (k, v) => `<div><dt>${k}</dt><dd>${esc(v || "—")}</dd></div>`;
    const llista = [
      ...(F.pagaments || []).map(g => ({ manual: true, id: g.id, data: g.data, txt: esc(g.concepte), imp: g.import, metode: g.metode, comp: g.comprovant, nota: g.nota, estat: g.estat, factura: g.factura })),
      ...(F.peticions || []).map(p => ({ manual: false, id: p.id, data: String(p.data).slice(0, 10), txt: descItems(p.items) + " · " + (p.periode === "anual" ? L("anual", "anual") : L("mensual", "mensual")), imp: p.import, metode: p.metode, comp: p.comprovant, estat: p.estat }))
    ].sort((a, b) => String(b.data).localeCompare(String(a.data)));
    const avui = new Date().toISOString().slice(0, 10);
    modal(`<h2>💳 ${esc(F.nom)}</h2>
      <h3 style="margin:6px 0">${L("Contacte i facturació", "Contacto y facturación")}</h3>
      <dl class="kv">${dada(L("Correu d'avisos", "Correo de avisos"), F.email_avis)}${dada("WhatsApp", F.whatsapp)}${dada(L("Raó social", "Razón social"), F.fact_rao)}${dada("NIF / CIF", F.fact_nif)}${dada(L("Adreça fiscal", "Dirección fiscal"), F.fact_adreca)}</dl>
      <p class="meta" style="margin:4px 0 12px">${L("Aquestes dades les omple l'agència a «El meu compte».", "Estos datos los rellena la agencia en «Mi cuenta».")}</p>

      <h3 style="margin:14px 0 6px">🎁 ${L("Apps gratuïtes", "Apps gratuitas")}</h3>
      <p class="meta" style="margin:0 0 6px">${L("No les paga i no compten per al descompte de les tres apps.", "No las paga y no cuentan para el descuento de las tres apps.")}</p>
      <div class="fila" style="gap:14px;flex-wrap:wrap">${["anonta", "formularis", "itineraris"].map(k => `<label class="check"><input type="checkbox" data-grat="${k}"${(F.gratuites || []).includes(k) ? " checked" : ""}> ${NOMS()[k]}</label>`).join("")}</div>

      <h3 style="margin:16px 0 6px">🧾 ${L("Pagaments", "Pagos")}</h3>
      ${llista.length ? llista.map(x => `<div class="doc" style="display:block;padding:8px 0">
          <div class="fila entre" style="gap:8px"><b>${dataCurta(String(x.data).slice(0, 10))} · ${eur(x.imp)}${iva}</b>
            ${!x.manual ? `<span class="xip blau">⌛ ${L("Pla triat, per activar", "Plan elegido, por activar")}</span>`
              : x.estat === "pendent" ? `<span class="xip blau">⌛ ${L("Pendent de pagar", "Pendiente de pago")}</span>`
              : x.estat === "pagat" ? `<span class="xip verd">✅ ${L("Diu que ha pagat", "Dice que ha pagado")}</span>`
              : `<span class="xip verd">✓ ${L("Cobrat", "Cobrado")}</span>`}</div>
          <div class="meta">${x.txt}${x.metode ? " · " + metodeTxt(x.metode) : ""}${x.nota ? `<br>${esc(x.nota)}` : ""}</div>
          <div class="fila" style="gap:6px;margin-top:4px">${x.comp ? `<button class="mini" type="button" data-vcomp="${esc(x.comp)}">📄 ${L("Justificant", "Justificante")}</button>` : ""}
            ${x.manual && x.estat !== "confirmat" ? `<button class="mini" type="button" data-conf="${x.id}">✓ ${L("Confirmar el cobrament", "Confirmar el cobro")}</button>` : ""}
            ${x.manual && x.estat === "confirmat" ? (x.factura ? `<button class="mini" type="button" data-vcomp="${esc(x.factura)}">🧾 ${L("Factura", "Factura")}</button>` : "") + `<button class="mini" type="button" data-fact="${x.id}">🧾 ${x.factura ? L("Canviar la factura", "Cambiar la factura") : L("Penjar la factura", "Subir la factura")}</button>` : ""}
            ${x.manual ? `<button class="mini perill" type="button" data-esb="${x.id}">${L("Esborrar", "Borrar")}</button>` : ""}</div>
        </div>`).join("") : `<p class="meta">${L("Encara no hi ha cap pagament.", "Todavía no hay ningún pago.")}</p>`}

      <form id="fPag" class="targeta" style="margin:12px 0 0;padding:12px 14px">
        <b>➕ ${L("Apuntar un pagament", "Apuntar un pago")}</b>
        <div class="graella" style="margin-top:8px">
          <div class="camp"><label for="pgData">${L("Data", "Fecha")}</label><input id="pgData" type="date" value="${avui}" required></div>
          <div class="camp"><label for="pgImp">${L("Import", "Importe")} (€${iva})</label><input id="pgImp" type="number" step="0.01" min="0" required></div>
        </div>
        <div class="camp"><label for="pgConc">${L("Concepte", "Concepto")}</label><input id="pgConc" maxlength="200" required placeholder="${L("Ex.: Anonta Prèmium, gener 2027", "Ej.: Anonta Prémium, enero 2027")}"></div>
        <div class="camp"><label for="pgMet">${L("Com ha pagat", "Cómo ha pagado")}</label><select id="pgMet">${METODES().map(([v, t]) => `<option value="${v}">${t}</option>`).join("")}</select></div>
        <div class="camp"><label for="pgComp">${L("Justificant (opcional)", "Justificante (opcional)")}</label><input id="pgComp" type="file" accept="application/pdf,image/*"></div>
        <div class="camp"><label for="pgNota">${L("Nota (opcional)", "Nota (opcional)")}</label><input id="pgNota" maxlength="500"></div>
        <p class="meta" style="margin:-4px 0 10px">${L("L'agència el veurà al seu «Historial de pagaments» (la nota no).", "La agencia lo verá en su «Historial de pagos» (la nota no).")}</p>
        <div class="fila"><button class="boto" type="submit">${L("Desar el pagament", "Guardar el pago")}</button><button class="boto sec" type="button" data-tanca>${L("Tanca", "Cerrar")}</button></div>
        <div class="error" id="pgErr"></div>
      </form>`, m => {
      m.querySelectorAll("[data-vcomp]").forEach(b => b.onclick = () => veureComp(b.dataset.vcomp));
      m.querySelectorAll("[data-conf]").forEach(b => b.onclick = async () => { tancarModal(); if(window.AN_FACTURA) await AN_FACTURA.confirmar(b.dataset.conf, ag, F.nom, () => obrir(ag)); });
      m.querySelectorAll("[data-fact]").forEach(b => b.onclick = () => { tancarModal(); window.AN_FACTURA && AN_FACTURA.pujar(b.dataset.fact, ag, () => obrir(ag)); });
      m.querySelectorAll("[data-grat]").forEach(c => c.onchange = async () => {
        const apps = [...m.querySelectorAll("[data-grat]:checked")].map(x => x.dataset.grat);
        const { error } = await sb.rpc("ag_admin_gratuites", { p_ag: ag, p_apps: apps });
        if(error){ c.checked = !c.checked; return avis(errMsg(error), true); }
        avis(L("Desat ✓", "Guardado ✓"));
      });
      m.querySelectorAll("[data-esb]").forEach(b => b.onclick = async () => {
        if(!confirm(L("Esborrar aquest pagament?", "¿Borrar este pago?"))) return;
        const { error } = await sb.rpc("ag_admin_esborrar_pagament", { p_id: b.dataset.esb });
        if(error) return avis(errMsg(error), true);
        tancarModal(); obrir(ag);
      });
      m.querySelector("#fPag").onsubmit = async e => {
        e.preventDefault();
        const err = m.querySelector("#pgErr"), boto = e.target.querySelector("button[type=submit]");
        const imp = parseFloat(m.querySelector("#pgImp").value);
        if(!(imp >= 0)){ err.textContent = L("Posa l'import.", "Pon el importe."); return; }
        boto.disabled = true; err.textContent = "";
        let ruta = null;
        const fitxer = m.querySelector("#pgComp").files[0];
        if(fitxer){
          if(fitxer.size > 10 * 1024 * 1024){ boto.disabled = false; err.textContent = L("El fitxer és massa gran (màxim 10 MB).", "El archivo es demasiado grande (máximo 10 MB)."); return; }
          ruta = `${ag}/admin-${Date.now()}-${AN.nomFitxerSegur ? AN.nomFitxerSegur(fitxer.name) : "justificant"}`;
          const { error: eu } = await sb.storage.from("comprovants").upload(ruta, fitxer, { contentType: fitxer.type || "application/octet-stream" });
          if(eu){ boto.disabled = false; err.textContent = errMsg(eu); return; }
        }
        const { error } = await sb.rpc("ag_admin_afegir_pagament", { p_ag: ag, p_data: m.querySelector("#pgData").value, p_concepte: m.querySelector("#pgConc").value.trim(),
          p_import: Math.round(imp * 100) / 100, p_metode: m.querySelector("#pgMet").value, p_comprovant: ruta, p_nota: m.querySelector("#pgNota").value.trim() });
        if(error){ boto.disabled = false; err.textContent = errMsg(error); return; }
        avis(L("Pagament apuntat ✓", "Pago apuntado ✓"));
        tancarModal(); obrir(ag);
      };
    });
  }
})();
