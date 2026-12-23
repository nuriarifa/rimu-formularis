// Anonta · Administradora: cobraments de les quotes (pestanya «Agències»).
//  - «Toca cobrar»: apps de pagament que renoven d'aquí a 10 dies (o ja han vençut) i encara no tenen pagament demanat.
//    Hi enganxes l'enllaç de pagament i l'agència rep un avís; ho veu a «El meu compte» i pot pagar amb targeta o per transferència.
//  - «Pendents»: els pagaments demanats. Quan l'agència diu que ha pagat, el confirmes (la renovació passa al període següent)
//    i hi penges la factura, que l'agència es pot descarregar.
(function(){
  if(DEMO) return;
  const NOMS = () => ({ anonta: "Anonta", formularis: L("Formulari", "Formulario"), itineraris: L("Itineraris", "Itinerarios") });
  const NOMS_ES = { anonta: "Anonta", formularis: "Formulario de viajeros", itineraris: "Itinerarios" };
  const eur = n => { const v = Math.round(n * 100) / 100; return v.toLocaleString(LANG === "es" ? "es-ES" : "ca-ES", { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 }) + " €"; };
  // Els pagaments que crea l'administradora porten l'import total a pagar (ja amb IVA)
  const metodeTxt = m => ({ targeta: L("targeta", "tarjeta"), transferencia: L("transferència", "transferencia"), bizum: "Bizum", efectiu: L("efectiu", "efectivo") }[m] || m || "");

  // Dies des que es va enviar l'enllaç; a partir de DIES_AVIS surt en vermell
  const DIES_AVIS = 2;
  const diesDes = iso => Math.floor((new Date(new Date().toDateString()) - new Date(new Date(iso).toDateString())) / 86400000);

  function preu(x){
    if(!window.TARIFES) return 0;
    const T = TARIFES[x.tarifa === "agent" ? "agent" : "web"];
    let b = x.app === "anonta" ? T.anonta[x.pla === "basic" ? "basic" : "premium"] : x.app === "itineraris" ? T.itineraris[x.pla === "premium" ? "premium" : "basic"] : T.formularis;
    if(x.n_pagades >= 3) b = b * (1 - (TARIFES.descomptePack || 0) / 100);
    return x.periode === "anual" ? b * (TARIFES.mesosAny || 10) : b;
  }
  const nomPla = x => x.app === "formularis" ? NOMS_ES.formularis : `${NOMS_ES[x.app]} ${x.pla === "premium" ? "Prémium" : "Básico"}`;

  async function veure(ruta){
    const w = window.open("", "_blank");
    const { data: s, error } = await sb.storage.from("comprovants").createSignedUrl(ruta, 300);
    if(error || !s){ w && w.close(); return avis(L("No s'ha pogut obrir el fitxer.", "No se ha podido abrir el archivo."), true); }
    if(w) w.location = s.signedUrl; else location.href = s.signedUrl;
  }

  // Penjar la factura d'un pagament (també des de «Pagaments i dades»)
  function pujarFactura(id, ag, fet){
    modal(`<h2>🧾 ${L("Penjar la factura", "Subir la factura")}</h2>
      <p class="meta" style="margin-top:0">${L("L'agència la podrà descarregar a «El meu compte» i li arribarà un avís.", "La agencia podrá descargarla en «Mi cuenta» y le llegará un aviso.")}</p>
      <div class="camp"><label for="fcFit">${L("Factura (PDF)", "Factura (PDF)")}</label><input id="fcFit" type="file" accept="application/pdf,image/*"></div>
      <div class="fila"><button class="boto" type="button" id="fcOk">${L("Penjar", "Subir")}</button><button class="boto sec" type="button" data-tanca>${L("Més tard", "Más tarde")}</button></div>
      <div class="error" id="fcErr"></div>`, m => {
      m.querySelector("#fcOk").onclick = async () => {
        const f = m.querySelector("#fcFit").files[0], err = m.querySelector("#fcErr"), b = m.querySelector("#fcOk");
        if(!f){ err.textContent = L("Tria el fitxer de la factura.", "Elige el archivo de la factura."); return; }
        if(f.size > 10 * 1024 * 1024){ err.textContent = L("El fitxer és massa gran (màxim 10 MB).", "El archivo es demasiado grande (máximo 10 MB)."); return; }
        b.disabled = true;
        const ruta = `${ag}/factura-${Date.now()}-${AN.nomFitxerSegur ? AN.nomFitxerSegur(f.name) : "factura.pdf"}`;
        const { error: eu } = await sb.storage.from("comprovants").upload(ruta, f, { contentType: f.type || "application/pdf" });
        if(eu){ b.disabled = false; err.textContent = errMsg(eu); return; }
        const { error } = await sb.rpc("ag_admin_factura", { p_id: id, p_ruta: ruta });
        if(error){ b.disabled = false; err.textContent = errMsg(error); return; }
        tancarModal(); avis(L("Factura penjada ✓", "Factura subida ✓"));
        fet && fet();
      };
    });
  }
  async function confirmar(id, ag, nom, fet){
    if(!confirm(L(`Confirmes que has cobrat «${nom}»? La renovació passarà al període següent.`, `¿Confirmas que has cobrado «${nom}»? La renovación pasará al periodo siguiente.`))) return false;
    const { error } = await sb.rpc("ag_admin_confirmar_pagament", { p_id: id });
    if(error){ avis(errMsg(error), true); return false; }
    avis(L("Cobrament confirmat ✓", "Cobro confirmado ✓"));
    pujarFactura(id, ag, fet);
    return true;
  }
  window.AN_FACTURA = { pujar: pujarFactura, confirmar, veure };

  const ag0 = window.vistaAgencies;
  if(ag0) window.vistaAgencies = async function(){
    await ag0();
    if(!A.superadmin || !$("anualLlista")) return;
    const { data, error } = await sb.rpc("ag_admin_cobraments");
    if(error || !data) return;
    // agrupa per agència + data de renovació + període
    const grups = {};
    (data.toca || []).forEach(x => { const k = `${x.agencia_id}|${x.renova}|${x.periode || "mensual"}`; (grups[k] = grups[k] || { ...x, apps: [] }).apps.push(x); });
    const toca = Object.values(grups);
    const oberts = data.oberts || [];
    if(!toca.length && !oberts.length) return;
    const avui = AN.avui ? AN.avui() : new Date().toISOString().slice(0, 10);
    const mes = d => new Date(d + "T12:00:00").toLocaleDateString("es-ES", { month: "long", year: "numeric" });
    $("anualLlista").insertAdjacentHTML("afterbegin", `<div class="targeta" id="cobraments"><h2>💶 ${L("Cobraments de les quotes", "Cobros de las cuotas")}</h2>
      ${toca.length ? `<h3 style="margin:4px 0 6px">${L("Toca cobrar", "Toca cobrar")}</h3>
        <p class="meta" style="margin:0 0 6px">${L("Renoven d'aquí a 10 dies o ja han vençut. Enganxa l'enllaç de pagament i prem «Enviar»: a l'agència li arriba un avís.", "Se renuevan en 10 días o ya han vencido. Pega el enlace de pago y pulsa «Enviar»: a la agencia le llega un aviso.")}</p>
        ${toca.map((g, i) => {
          const imp = Math.round(g.apps.reduce((s, x) => s + preu(x), 0) * (g.tarifa === "agent" ? 1.21 : 1) * 100) / 100;
          const conc = `${g.apps.map(nomPla).join(" + ")} · ${g.periode === "anual" ? "anual " + new Date(g.renova + "T12:00:00").getFullYear() : mes(g.renova)}`;
          const vencut = g.renova < avui;
          return `<div class="doc" style="display:block;padding:10px 0" data-toca="${i}">
            <div class="fila entre" style="gap:8px"><b>${esc(g.nom)}</b><span class="xip ${vencut ? "coral" : "blau"}">${vencut ? L("Va vèncer el", "Venció el") : L("Renova el", "Se renueva el")} ${dataCurta(g.renova)}</span></div>
            <div class="meta">${g.apps.map(x => NOMS()[x.app]).join(", ")} · ${g.periode === "anual" ? L("anual", "anual") : L("mensual", "mensual")}</div>
            <div class="graella" style="margin-top:6px">
              <div class="camp" style="margin:0"><label>${L("Concepte", "Concepto")}</label><input data-conc value="${esc(conc)}" maxlength="200"></div>
              <div class="camp" style="margin:0"><label>${L("Import a pagar (€, amb IVA)", "Importe a pagar (€, con IVA)")}</label><input data-imp type="number" step="0.01" min="0" value="${imp}"></div>
            </div>
            <div class="fila" style="margin:6px 0 0"><input data-enl placeholder="${L("Enganxa l'enllaç de pagament (https://…)", "Pega el enlace de pago (https://…)")}" style="flex:1">
              <button class="boto petit" type="button" data-envia>${L("Enviar", "Enviar")}</button></div>
          </div>`; }).join("")}` : ""}
      ${oberts.length ? `<h3 style="margin:14px 0 6px">${L("Pendents", "Pendientes")}</h3>
        ${oberts.map(p => `<div class="doc" style="display:block;padding:10px 0" data-obert="${p.id}">
          <div class="fila entre" style="gap:8px"><b>${esc(p.nom)}</b>
            ${p.estat === "pagat" ? `<span class="xip verd">✅ ${L("Diu que ha pagat", "Dice que ha pagado")} (${metodeTxt(p.metode)})</span>` : `<span class="xip blau">⌛ ${L("Pendent de pagar", "Pendiente de pago")}</span>`}</div>
          <div class="meta">${esc(p.concepte)} · ${eur(p.import)}</div>
          ${p.estat === "pendent" ? (() => { const d = diesDes(p.created_at); return `<div style="margin-top:4px"><span class="xip ${d >= DIES_AVIS ? "coral" : "blau"}">📨 ${d <= 0 ? L("Enviat avui", "Enviado hoy") : d === 1 ? L("Enviat ahir", "Enviado ayer") : L(`Enviat fa ${d} dies`, `Enviado hace ${d} días`)}${d >= DIES_AVIS ? " · " + L("encara no ha pagat", "todavía no ha pagado") : ""}</span></div>`; })() : ""}
          <div class="fila" style="gap:6px;margin-top:6px">
            ${p.comprovant ? `<button class="boto sec petit" type="button" data-vcomp="${esc(p.comprovant)}">📄 ${L("Justificant", "Justificante")}</button>` : ""}
            <button class="boto petit" type="button" data-conf>✓ ${L("Confirmar el cobrament", "Confirmar el cobro")}</button>
            <button class="mini perill" type="button" data-esb>${L("Anul·lar", "Anular")}</button></div>
        </div>`).join("")}` : ""}
    </div>`);
    const caixa = $("cobraments");
    caixa.querySelectorAll("[data-toca]").forEach(fila => {
      const g = toca[+fila.dataset.toca];
      fila.querySelector("[data-envia]").onclick = async () => {
        const enl = fila.querySelector("[data-enl]").value.trim(), conc = fila.querySelector("[data-conc]").value.trim(), imp = parseFloat(fila.querySelector("[data-imp]").value);
        if(!/^https?:\/\//i.test(enl)) return avis(L("Enganxa un enllaç que comenci per https://", "Pega un enlace que empiece por https://"), true);
        if(!conc || !(imp >= 0)) return avis(L("Revisa el concepte i l'import.", "Revisa el concepto y el importe."), true);
        const { error } = await sb.rpc("ag_admin_demanar_pagament", { p_ag: g.agencia_id, p_concepte: conc, p_import: Math.round(imp * 100) / 100, p_enllac: enl,
          p_apps: g.apps.map(x => x.app), p_periode: g.periode || "mensual", p_renova: g.renova });
        if(error) return avis(errMsg(error), true);
        avis(L(`Enllaç enviat a «${g.nom}» ✓`, `Enlace enviado a «${g.nom}» ✓`)); vistaAgencies();
      };
    });
    caixa.querySelectorAll("[data-obert]").forEach(fila => {
      const p = oberts.find(x => x.id === fila.dataset.obert);
      const vc = fila.querySelector("[data-vcomp]"); if(vc) vc.onclick = () => veure(vc.dataset.vcomp);
      fila.querySelector("[data-conf]").onclick = () => confirmar(p.id, p.agencia_id, p.concepte, () => vistaAgencies()).then(ok => { if(ok) vistaAgencies(); });
      fila.querySelector("[data-esb]").onclick = async () => {
        if(!confirm(L(`Anul·lar el pagament «${p.concepte}» de ${p.nom}?`, `¿Anular el pago «${p.concepte}» de ${p.nom}?`))) return;
        const { error } = await sb.rpc("ag_admin_esborrar_pagament", { p_id: p.id });
        if(error) return avis(errMsg(error), true);
        vistaAgencies();
      };
    });
  };
})();
