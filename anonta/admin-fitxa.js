// Anonta · Administradora: fitxa de cada agència, dins la seva fila de la pestanya «Agències» (quan l'obres).
// Hi veu les dades de contacte i de facturació, marca quines apps té gratis, hi apunta els pagaments
// (data, concepte, import, com ha pagat i justificant; l'agència els veu al seu «Historial de pagaments»)
// i hi pot desactivar el compte: 30 dies només mirar i, després, tancat (les dades es conserven).
(function(){
  if(DEMO) return;
  const NOMS = () => ({ anonta: "🧳 Anonta", formularis: "📝 " + L("Formulari", "Formulario"), itineraris: "🗺️ " + L("Itineraris", "Itinerarios") });
  const eur = n => { const v = Math.round(n * 100) / 100; return v.toLocaleString(LANG === "es" ? "es-ES" : "ca-ES", { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 }) + " €"; };
  const METODES = () => [["transferencia", L("Transferència", "Transferencia")], ["targeta", L("Targeta", "Tarjeta")], ["bizum", "Bizum"], ["efectiu", L("Efectiu", "Efectivo")], ["altres", L("Altres", "Otros")]];
  const metodeTxt = m => (METODES().find(x => x[0] === m) || [, m || ""])[1];
  const descItems = items => (items || []).map(x => `${NOMS()[x.app]}${x.app === "formularis" ? "" : " · " + (x.pla === "premium" ? L("Prèmium", "Prémium") : L("Bàsic", "Básico"))}`).join(", ");

  // Afegeix la fitxa al final de cada fila d'agència i la carrega quan s'obre (la llista es torna a pintar sovint)
  function posaBotons(){
    if(!A.superadmin) return;
    document.querySelectorAll("details.agFila:not([data-fitxa])").forEach(d => {
      d.dataset.fitxa = "1";
      const cos = d.querySelector(":scope > div");
      if(!cos) return;
      cos.insertAdjacentHTML("beforeend", `<div class="fitxaAg" style="margin-top:14px;padding-top:12px;border-top:1px solid var(--linia)"><p class="meta">${L("Carregant…", "Cargando…")}</p></div>`);
      const el = cos.querySelector(".fitxaAg");
      const carrega = () => { if(!el.dataset.carregat){ el.dataset.carregat = "1"; obrir(d.dataset.agid, el); } };
      if(d.open) carrega();
      d.addEventListener("toggle", () => { if(d.open) carrega(); });
    });
  }
  new MutationObserver(posaBotons).observe(document.body, { childList: true, subtree: true });

  async function veureComp(ruta){
    const w = window.open("", "_blank");
    const { data: s, error } = await sb.storage.from("comprovants").createSignedUrl(ruta, 300);
    if(error || !s){ w && w.close(); return avis(L("No s'ha pogut obrir el justificant.", "No se ha podido abrir el justificante."), true); }
    if(w) w.location = s.signedUrl; else location.href = s.signedUrl;
  }

  async function obrir(ag, el){
    const { data: F, error } = await sb.rpc("ag_admin_fitxa", { p_ag: ag });
    if(error || !F){ el.innerHTML = `<p class="error">${esc(error ? errMsg(error) : L("No s'ha trobat l'agència.", "No se ha encontrado la agencia."))}</p>`; return; }
    const torna = () => obrir(ag, el);
    const iva = F.tarifa === "agent" ? " + IVA" : L(" IVA inclòs", " IVA incluido");
    const dada = (k, v) => `<div><dt>${k}</dt><dd>${esc(v || "—")}</dd></div>`;
    const llista = [
      ...(F.pagaments || []).map(g => ({ manual: true, id: g.id, data: g.data, txt: esc(g.concepte), imp: g.import, metode: g.metode, comp: g.comprovant, nota: g.nota, estat: g.estat, factura: g.factura, venc: g.venciment, enllac: g.enllac })),
      ...(F.peticions || []).map(p => ({ manual: false, id: p.id, data: String(p.data).slice(0, 10), txt: descItems(p.items) + " · " + (p.periode === "anual" ? L("anual", "anual") : L("mensual", "mensual")), imp: p.import, metode: p.metode, comp: p.comprovant, estat: p.estat }))
    ].sort((a, b) => String(b.data).localeCompare(String(a.data)));
    const avui = new Date().toISOString().slice(0, 10);
    el.innerHTML = `
      <h3 style="margin:0 0 6px">📇 ${L("Contacte i facturació", "Contacto y facturación")}</h3>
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
          <div class="meta">${x.txt}${x.metode ? " · " + metodeTxt(x.metode) : ""}${x.venc && x.estat === "pendent" ? ` · ${L("abans del", "antes del")} ${dataCurta(x.venc)}` : ""}${x.enllac && x.estat === "pendent" ? ` · 💳 ${L("amb enllaç de pagament", "con enlace de pago")}` : ""}${x.nota ? `<br>${esc(x.nota)}` : ""}</div>
          <div class="fila" style="gap:6px;margin-top:4px">${x.comp ? `<button class="mini" type="button" data-vcomp="${esc(x.comp)}">📄 ${L("Justificant", "Justificante")}</button>` : ""}
            ${x.manual && x.estat !== "confirmat" ? `<button class="mini" type="button" data-conf="${x.id}">✓ ${L("Confirmar el cobrament", "Confirmar el cobro")}</button>` : ""}
            ${x.manual && x.estat === "confirmat" ? (x.factura ? `<button class="mini" type="button" data-vcomp="${esc(x.factura)}">🧾 ${L("Factura", "Factura")}</button>` : "") + `<button class="mini" type="button" data-fact="${x.id}">🧾 ${x.factura ? L("Canviar la factura", "Cambiar la factura") : L("Penjar la factura", "Subir la factura")}</button>` : ""}
            ${x.manual ? `<button class="mini perill" type="button" data-esb="${x.id}">${L("Esborrar", "Borrar")}</button>` : ""}</div>
        </div>`).join("") : `<p class="meta">${L("Encara no hi ha cap pagament.", "Todavía no hay ningún pago.")}</p>`}

      <form data-fcrear class="targeta" style="margin:12px 0 0;padding:12px 14px">
        <b>💳 ${L("Crear un pagament perquè el pagui", "Crear un pago para que lo pague")}</b>
        <p class="meta" style="margin:4px 0 8px">${L("L'agència el veurà a «El meu compte» i el podrà pagar des de l'enllaç (targeta o Bizum), per transferència o, si l'enllaç no li va bé, per Bizum al teu número. Després t'avisa que ja ho ha fet.", "La agencia lo verá en «Mi cuenta» y podrá pagarlo desde el enlace (tarjeta o Bizum), por transferencia o, si el enlace no le va bien, por Bizum a tu número. Después te avisa de que ya lo ha hecho.")}</p>
        <div class="camp"><label>${L("Concepte", "Concepto")}</label><input data-crconc maxlength="200" required placeholder="${L("Ex.: Quota de gener · Anonta Prèmium", "Ej.: Cuota de enero · Anonta Prémium")}"></div>
        <div class="graella">
          <div class="camp"><label>${L("Import", "Importe")} (€${iva})</label><input data-crimp type="number" step="0.01" min="0.01" required></div>
          <div class="camp"><label>${L("Data límit", "Fecha límite")}</label><input data-crvenc type="date"></div>
        </div>
        <div class="camp"><label>${L("Enllaç per pagar amb targeta o Bizum (opcional)", "Enlace para pagar con tarjeta o Bizum (opcional)")}</label><input data-crenl type="url" placeholder="https://…"></div>
        <div class="fila"><button class="boto" type="submit">${L("Crear el pagament", "Crear el pago")}</button></div>
        <div class="error" data-crerr></div>
      </form>
      <form data-fpag class="targeta" style="margin:12px 0 0;padding:12px 14px">
        <b>➕ ${L("Apuntar un pagament", "Apuntar un pago")}</b>
        <div class="graella" style="margin-top:8px">
          <div class="camp"><label>${L("Data", "Fecha")}</label><input data-pgdata type="date" value="${avui}" required></div>
          <div class="camp"><label>${L("Import", "Importe")} (€${iva})</label><input data-pgimp type="number" step="0.01" min="0" required></div>
        </div>
        <div class="camp"><label>${L("Concepte", "Concepto")}</label><input data-pgconc maxlength="200" required placeholder="${L("Ex.: Anonta Prèmium, gener 2027", "Ej.: Anonta Prémium, enero 2027")}"></div>
        <div class="camp"><label>${L("Com ha pagat", "Cómo ha pagado")}</label><select data-pgmet>${METODES().map(([v, t]) => `<option value="${v}">${t}</option>`).join("")}</select></div>
        <div class="camp"><label>${L("Justificant (opcional)", "Justificante (opcional)")}</label><input data-pgcomp type="file" accept="application/pdf,image/*"></div>
        <div class="camp"><label>${L("Nota (opcional)", "Nota (opcional)")}</label><input data-pgnota maxlength="500"></div>
        <p class="meta" style="margin:-4px 0 10px">${L("L'agència el veurà al seu «Historial de pagaments» (la nota no).", "La agencia lo verá en su «Historial de pagos» (la nota no).")}</p>
        <div class="fila"><button class="boto" type="submit">${L("Desar el pagament", "Guardar el pago")}</button></div>
        <div class="error" data-pgerr></div>
      </form>
      ${ag === "rimu" ? "" : `<h3 style="margin:18px 0 6px">⏸️ ${L("Desactivar el compte", "Desactivar la cuenta")}</h3>
      ${F.tancada_at && !F.desactivada_fins
        ? `<p style="margin:0 0 8px"><span class="xip coral">🔒 ${L("Tancat", "Cerrada")}</span> ${L(`Es va tancar el ${dataCurta(String(F.tancada_at).slice(0, 10))}. Encara hi pot entrar per reactivar-lo: tria el pla, el paga i, quan premis «Activar el pla», torna a estar actiu.`, `Se cerró el ${dataCurta(String(F.tancada_at).slice(0, 10))}. Todavía puede entrar para reactivarla: elige el plan, lo paga y, cuando pulses «Activar el plan», vuelve a estar activa.`)}</p>`
        : F.desactivada_fins
        ? `<p style="margin:0 0 8px"><span class="xip coral">⏸️ ${L("Desactivada", "Desactivada")}</span> ${L(`Pot entrar a mirar fins al <b>${dataCurta(F.desactivada_fins)}</b>; després es tanca sola.`, `Puede entrar a mirar hasta el <b>${dataCurta(F.desactivada_fins)}</b>; después se cierra sola.`)}</p>
           <button class="boto sec petit" type="button" data-react>▶️ ${L("Reactivar el compte", "Reactivar la cuenta")}</button>`
        : `<p class="meta" style="margin:0 0 8px">${L("Durant 30 dies podrà entrar a mirar i descarregar-ho tot, però no crear res nou; els seus clients continuen veient els viatges. Rep un avís ara i un altre 5 dies abans. Passats els 30 dies es tanca: només hi pot entrar per reactivar-lo triant i pagant un pla (les dades es conserven).",
            "Durante 30 días podrá entrar a mirar y descargarlo todo, pero no crear nada nuevo; sus clientes siguen viendo los viajes. Recibe un aviso ahora y otro 5 días antes. Pasados los 30 días se cierra: solo puede entrar para reactivarla eligiendo y pagando un plan (los datos se conservan).")}</p>
           <button class="boto sec petit" type="button" data-desact style="color:var(--coral, #c0392b)">⏸️ ${L("Desactivar el compte", "Desactivar la cuenta")}</button>`}`}`;
    {
      const m = el;
      m.querySelectorAll("[data-vcomp]").forEach(b => b.onclick = () => veureComp(b.dataset.vcomp));
      m.querySelectorAll("[data-conf]").forEach(b => b.onclick = async () => { if(window.AN_FACTURA && await AN_FACTURA.confirmar(b.dataset.conf, ag, F.nom, torna)) torna(); });
      m.querySelectorAll("[data-fact]").forEach(b => b.onclick = () => { window.AN_FACTURA && AN_FACTURA.pujar(b.dataset.fact, ag, torna); });
      const bd = m.querySelector("[data-desact]");
      if(bd) bd.onclick = async () => {
        if(!confirm(L(`Desactivar «${F.nom}»?\n\nDurant 30 dies podrà mirar però no crear res nou, i després es tancarà. Li arribarà un avís.`, `¿Desactivar «${F.nom}»?\n\nDurante 30 días podrá mirar pero no crear nada nuevo, y después se cerrará. Le llegará un aviso.`))) return;
        const { data: fins, error } = await sb.rpc("ag_admin_desactivar", { p_ag: ag });
        if(error) return avis(errMsg(error), true);
        avis(L(`Desactivada fins al ${dataCurta(fins)} ✓`, `Desactivada hasta el ${dataCurta(fins)} ✓`)); vistaAgencies();
      };
      const br = m.querySelector("[data-react]");
      if(br) br.onclick = async () => {
        if(!confirm(L(`Reactivar «${F.nom}»? Podrà tornar a crear coses.`, `¿Reactivar «${F.nom}»? Podrá volver a crear cosas.`))) return;
        const { error } = await sb.rpc("ag_admin_reactivar", { p_ag: ag });
        if(error) return avis(errMsg(error), true);
        avis(L("Compte reactivat ✓", "Cuenta reactivada ✓")); vistaAgencies();
      };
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
        torna();
      });
      m.querySelector("[data-fcrear]").onsubmit = async e => {
        e.preventDefault();
        const err = m.querySelector("[data-crerr]"), boto = e.target.querySelector("button[type=submit]");
        const imp = parseFloat(m.querySelector("[data-crimp]").value), enl = m.querySelector("[data-crenl]").value.trim();
        if(!(imp > 0)){ err.textContent = L("Posa l'import.", "Pon el importe."); return; }
        if(enl && !/^https?:\/\//i.test(enl)){ err.textContent = L("L'enllaç ha de començar per https://", "El enlace debe empezar por https://"); return; }
        boto.disabled = true; err.textContent = "";
        const { error } = await sb.rpc("ag_admin_crear_pagament", { p_ag: ag, p_concepte: m.querySelector("[data-crconc]").value.trim(),
          p_import: Math.round(imp * 100) / 100, p_venciment: m.querySelector("[data-crvenc]").value || null, p_enllac: enl || null });
        if(error){ boto.disabled = false; err.textContent = errMsg(error); return; }
        avis(L("Pagament creat ✓ Ja el veu a «El meu compte».", "Pago creado ✓ Ya lo ve en «Mi cuenta»."));
        torna();
      };
      m.querySelector("[data-fpag]").onsubmit = async e => {
        e.preventDefault();
        const err = m.querySelector("[data-pgerr]"), boto = e.target.querySelector("button[type=submit]");
        const imp = parseFloat(m.querySelector("[data-pgimp]").value);
        if(!(imp >= 0)){ err.textContent = L("Posa l'import.", "Pon el importe."); return; }
        boto.disabled = true; err.textContent = "";
        let ruta = null;
        const fitxer = m.querySelector("[data-pgcomp]").files[0];
        if(fitxer){
          if(fitxer.size > 10 * 1024 * 1024){ boto.disabled = false; err.textContent = L("El fitxer és massa gran (màxim 10 MB).", "El archivo es demasiado grande (máximo 10 MB)."); return; }
          ruta = `${ag}/admin-${Date.now()}-${AN.nomFitxerSegur ? AN.nomFitxerSegur(fitxer.name) : "justificant"}`;
          const { error: eu } = await sb.storage.from("comprovants").upload(ruta, fitxer, { contentType: fitxer.type || "application/octet-stream" });
          if(eu){ boto.disabled = false; err.textContent = errMsg(eu); return; }
        }
        const { error } = await sb.rpc("ag_admin_afegir_pagament", { p_ag: ag, p_data: m.querySelector("[data-pgdata]").value, p_concepte: m.querySelector("[data-pgconc]").value.trim(),
          p_import: Math.round(imp * 100) / 100, p_metode: m.querySelector("[data-pgmet]").value, p_comprovant: ruta, p_nota: m.querySelector("[data-pgnota]").value.trim() });
        if(error){ boto.disabled = false; err.textContent = errMsg(error); return; }
        avis(L("Pagament apuntat ✓", "Pago apuntado ✓"));
        torna();
      };
    }
  }
})();
