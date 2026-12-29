// Anonta · Triar el pla des del panell (quan s'acaba la prova) i pagar-lo.
//  Agència: tria el pla de cada app que té en prova (i mensual o anual) → rep l'enllaç de pagament (targeta)
//           o paga per transferència i puja el comprovant → «Ja he pagat».
//  Administradora (pestanya Agències): veu les peticions, hi enganxa l'enllaç de pagament, mira el comprovant i activa el pla.
(function(){
  if(DEMO) return;
  const NOMS = () => ({ anonta: "🧳 Anonta", formularis: "📝 " + L("Formulari de viatgers", "Formulario de viajeros"), itineraris: "🗺️ " + L("Itineraris i pressupostos", "Itinerarios y presupuestos") });
  const ES_RIMU = () => A.agencia && A.agencia.id === "rimu";
  const eur = n => { const v = Math.round(n * 100) / 100; return v.toLocaleString(LANG === "es" ? "es-ES" : "ca-ES", { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 }) + " €"; };
  const ibanBonic = s => String(s || "").replace(/\s/g, "").replace(/(.{4})/g, "$1 ").trim();
  const avisaNuria = (assumpte, camps) => fetch("https://formsubmit.co/ajax/admin@rimuviatges.com", {
    method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" },
    body: JSON.stringify({ _subject: assumpte, _template: "table", _captcha: "false", _replyto: A.email, ...camps,
      "Gestiona-ho al panell": new URL("admin.html#agencies", location.href).href })
  }).catch(() => {});
  let ESTAT = null;

  // ---------- Preus ----------
  const T = () => (window.TARIFES || {})[A.tarifa === "agent" ? "agent" : "web"] || { formularis: 5, anonta: { basic: 20, premium: 25 }, itineraris: { basic: 10, premium: 15 } };
  const preuApp = (app, pla) => app === "formularis" ? T().formularis : (T()[app] || {})[pla] || 0;
  const iva = () => A.tarifa === "agent" ? L(" + IVA", " + IVA") : L(" IVA inclòs", " IVA incluido");
  // Preu sense IVA i, entre parèntesis, amb IVA (tarifa d'agents); a la web, IVA inclòs
  const preuTxt = (n, mes) => A.tarifa === "agent"
    ? `${eur(n)}${mes ? "/mes" : ""} + IVA (${eur(n * 1.21)} ${L("amb IVA", "con IVA")})`
    : `${eur(n)}${mes ? "/mes" : ""}${L(" IVA inclòs", " IVA incluido")}`;
  function total(items, periode, nomesTria){
    // descompte del pack si, amb aquesta tria, tindrà les tres apps contractades (les gratuïtes no compten)
    const gr = A.gratuites || [], apps = A.apps || {};
    const tindra = ["anonta", "formularis", "itineraris"].every(k => items.some(x => x.app === k) || (!nomesTria && apps[k] && apps[k].actiu && !enProva(k) && !gr.includes(k)));
    let t = items.reduce((s, x) => s + preuApp(x.app, x.pla), 0);
    if(tindra) t = t * (1 - ((window.TARIFES && TARIFES.descomptePack) || 10) / 100);
    return { mes: t, total: periode === "anual" ? t * ((window.TARIFES && TARIFES.mesosAny) || 10) : t, pack: tindra };
  }
  function enProva(k){
    const a = (A.apps || {})[k] || {};
    if(!a.actiu) return false;
    return k === "anonta" ? a.pla === "prova" : !!a.prova_fins;
  }
  const appsEnProva = () => ["anonta", "formularis", "itineraris"].filter(enProva);
  const descItems = items => items.map(x => `${NOMS()[x.app]}${x.app === "formularis" ? "" : " · " + (x.pla === "premium" ? L("Prèmium", "Prémium") : L("Bàsic", "Básico"))}`).join("<br>");

  // ---------- Què inclou cada pla (taula comparativa) ----------
  const LIMIT_BASIC = 10;
  function taulaPlans(apps, oberta){
    const si = "✓", no = `<span style="opacity:.45">—</span>`;
    const files = {
      anonta: [
        [L("Viatges actius alhora", "Viajes activos a la vez"), L(`Fins a ${LIMIT_BASIC}`, `Hasta ${LIMIT_BASIC}`), L("Il·limitats", "Ilimitados")],
        [L("App per als clients: itinerari, serveis, documents i «Avui»", "App para los clientes: itinerario, servicios, documentos y «Hoy»"), si, si],
        [L("Xat amb els clients i notificacions al mòbil", "Chat con los clientes y notificaciones en el móvil"), si, si],
        [L("Duplicar viatges", "Duplicar viajes"), si, si],
        [L("El teu logo i els teus colors a l'app", "Tu logo y tus colores en la app"), L("Marca Anonta", "Marca Anonta"), si],
        [L("IA: omplir els serveis des del PDF i fer l'itinerari", "IA: rellenar los servicios desde el PDF y hacer el itinerario"), no, si],
        [L("Pagaments pendents i avís al mòbil abans de cada venciment", "Pagos pendientes y aviso en el móvil antes de cada vencimiento"), si, si],
        [L("Cobraments a l'app: com pagar (transferència, Bizum, targeta) i «Ja he pagat»", "Cobros en la app: cómo pagar (transferencia, Bizum, tarjeta) y «Ya he pagado»"), no, si],
        [L("Recordatori de pagament per correu als clients sense notificacions", "Recordatorio de pago por correo a los clientes sin notificaciones"), no, si]
      ],
      itineraris: [
        [L("Itineraris il·limitats, opcionals, total i preu per persona", "Itinerarios ilimitados, opcionales, total y precio por persona"), si, si],
        [L("PDF i passar-los a viatge d'Anonta", "PDF y pasarlos a viaje de Anonta"), si, si],
        [L("Redactar amb IA", "Redactar con IA"), no, si],
        [L("Alternatives perquè el client triï", "Alternativas para que el cliente elija"), no, si],
        [L("Preu net i benefici (només el veus tu)", "Precio neto y beneficio (solo lo ves tú)"), no, si]
      ]
    };
    const ll = (apps || ["anonta", "itineraris"]).filter(k => files[k]);
    if(!ll.length) return "";
    const th = `style="text-align:center;padding:6px 4px;font-size:.85em"`, td = `style="padding:6px 4px;border-top:1px solid var(--linia)"`, tc = `style="padding:6px 4px;border-top:1px solid var(--linia);text-align:center;white-space:nowrap"`;
    return `<details class="targeta" style="margin:10px 0;padding:10px 14px"${oberta ? " open" : ""}><summary style="cursor:pointer;font-weight:600">📋 ${L("Què inclou cada pla?", "¿Qué incluye cada plan?")}</summary>
      ${ll.map(k => `<div style="margin-top:10px"><b>${NOMS()[k]}</b><table style="width:100%;border-collapse:collapse;margin-top:4px;font-size:.92em">
        <tr><th></th><th ${th}>${L("Bàsic", "Básico")}</th><th ${th}>⭐ ${L("Prèmium", "Prémium")}</th></tr>
        ${files[k].map(([t, b, p]) => `<tr><td ${td}>${t}</td><td ${tc}>${b}</td><td ${tc}>${p}</td></tr>`).join("")}</table></div>`).join("")}
      ${(apps || []).includes("formularis") ? `<p class="meta" style="margin:8px 0 0">${NOMS().formularis}: ${L("una sola tarifa, amb formularis il·limitats.", "una sola tarifa, con formularios ilimitados.")}</p>` : ""}
    </details>`;
  }

  async function carrega(){
    const { data } = await sb.rpc("ag_pla_estat");
    ESTAT = data || {};
    return ESTAT;
  }

  // ---------- Bloc d'estat (banda de la prova i «Les meves apps») ----------
  function blocEstat(petit){
    const p = ESTAT && ESTAT.peticio;
    const obert = p && ["demanat", "enllac", "pagat"].includes(p.estat);
    if(!obert && !appsEnProva().length) return "";
    if(!obert) return petit
      ? `<div style="margin-top:8px"><button class="boto petit" type="button" data-pla="triar">💳 ${L("Tria el teu pla", "Elige tu plan")}</button></div>`
      : `<p style="margin:0 0 10px">${L("Quan s'acabi la prova, tria quin pla vols i el pagues des d'aquí mateix.", "Cuando termine la prueba, elige qué plan quieres y págalo desde aquí mismo.")}</p>
         <button class="boto" type="button" data-pla="triar">💳 ${L("Tria el teu pla", "Elige tu plan")}</button>`;
    const cap = `<b>${L("El teu pla", "Tu plan")}:</b> ${descItems(p.items).replace(/<br>/g, " · ")} · ${p.periode === "anual" ? L("anual", "anual") : L("mensual", "mensual")} · ${preuTxt(p.import)}`;
    if(p.estat === "pagat") return `<div style="margin-top:8px"><span class="xip verd">✓ ${L("Pagament enviat", "Pago enviado")}</span> <span class="meta">${L("Activarem el pla en breu.", "Activaremos el plan en breve.")}</span><div class="meta" style="margin-top:4px">${cap}</div></div>`;
    return `<div style="margin-top:8px">
      ${p.estat === "enllac" ? `<span class="xip verd">💳 ${L("Ja pots pagar", "Ya puedes pagar")}</span>` : `<span class="xip blau">⌛ ${L("Hem rebut la teva tria", "Hemos recibido tu elección")}</span>`}
      <div class="meta" style="margin:4px 0 8px">${cap}${p.estat === "demanat" ? "<br>" + L("T'enviarem l'enllaç per pagar amb targeta o Bizum. Si ho prefereixes, ja pots pagar per transferència.", "Te enviaremos el enlace para pagar con tarjeta o Bizum. Si lo prefieres, ya puedes pagar por transferencia.") : ""}</div>
      <button class="boto petit" type="button" data-pla="pagar">💳 ${L("Pagar", "Pagar")}</button>
      <button class="mini" type="button" data-pla="triar">${L("Canviar la tria", "Cambiar la elección")}</button></div>`;
  }
  function lliga(arrel){
    arrel.querySelectorAll('[data-pla="triar"]').forEach(b => b.onclick = triar);
    arrel.querySelectorAll('[data-pla="pagar"]').forEach(b => b.onclick = pagar);
  }
  function refresca(){
    $("plaBanda")?.remove();
    const banda = $("bandaProva"), rb = $("reactBanda");
    if(rb){ const h = blocEstat(true); if(h){ rb.innerHTML = `<div id="plaBanda">${h}</div>`; lliga(rb); } }
    else if(banda && !banda.classList.contains("amagat")){
      const h = blocEstat(true);
      if(h){ banda.insertAdjacentHTML("beforeend", `<div id="plaBanda">${h}</div>`); lliga($("plaBanda")); }
    }
    if($("plaApps")){ const h = blocEstat(false); $("plaApps").querySelector(".cos").innerHTML = h; lliga($("plaApps")); if(!h) $("plaApps").remove(); }
  }

  // per a «El meu compte» (admin-compte.js)
  window.PLA_ANONTA = { bloc: blocEstat, lliga, carrega, preuTxt, taula: taulaPlans, LIMIT_BASIC, triar: (apps, o) => triar(apps, o), obert: () => { const p = ESTAT && ESTAT.peticio; return !!(p && ["demanat", "enllac", "pagat"].includes(p.estat)); } };

  const prova0 = comprovarProva;
  comprovarProva = async function(){
    const r = await prova0();
    if(ES_RIMU() || A.superadmin && ES_RIMU()) return r;
    try{ await carrega(); refresca(); }catch(e){}
    return r;
  };

  const apps0 = window.vistaApps;
  if(apps0) window.vistaApps = function(){
    apps0();
    if(ES_RIMU() || !ESTAT) return;
    const h = blocEstat(false);
    if(!h) return;
    const tit = pantalla.querySelector("h2");
    (tit ? tit.nextElementSibling || tit : pantalla).insertAdjacentHTML("afterend", `<div class="targeta" id="plaApps" style="border-left:4px solid var(--accent, var(--blau))"><h2 style="margin-top:0">💳 ${L("El teu pla", "Tu plan")}</h2><div class="cos">${h}</div></div>`);
    lliga($("plaApps"));
  };

  // ---------- Triar el pla ----------
  // forca: apps que es poden triar (per reactivar un compte desactivat, totes tres); o.reactivar: textos de reactivació
  function triar(forca, o = {}){
    if(forca && forca.target) forca = null;          // quan ve d'un clic
    const apps = forca ? forca.filter(k => !(A.gratuites || []).includes(k)) : appsEnProva(), p = ESTAT && ESTAT.peticio;
    const ant = {}; ((p && ["demanat", "enllac"].includes(p.estat)) ? p.items : []).forEach(x => ant[x.app] = x.pla);
    if(o.reactivar && !Object.keys(ant).length){
      // proposa el que ja tenia; el que no tenia, «No el vull»
      const x = A.apps || {};
      ant.anonta = x.anonta && x.anonta.actiu ? (x.anonta.pla === "basic" ? "basic" : "premium") : "";
      ant.formularis = x.formularis && x.formularis.actiu ? "activa" : "";
      ant.itineraris = x.itineraris && x.itineraris.actiu ? (x.itineraris.ia ? "premium" : "basic") : "";
    }
    if(!apps.length) return avis(L("No tens cap app en prova.", "No tienes ninguna app en prueba."), true);
    const noTe = o.reactivar ? [] : ["anonta", "formularis", "itineraris"].filter(k => !((A.apps || {})[k] || {}).actiu);
    const opc = (app, val, tit, desc, preu, def) => `<label class="check" style="margin:6px 0;align-items:flex-start"><input type="radio" name="pl_${app}" value="${val}"${def ? " checked" : ""}>
      <span><b>${tit}</b>${preu != null ? ` · ${preuTxt(preu, true)}` : ""}${desc ? `<br><span class="meta">${desc}</span>` : ""}</span></label>`;
    const blocs = apps.map(app => {
      const d = ant[app];
      if(app === "anonta") return `<div class="targeta" style="margin:10px 0;padding:12px 14px"><b>${NOMS().anonta}</b>
        ${opc(app, "basic", L("Bàsic", "Básico"), L(`Fins a ${LIMIT_BASIC} viatges actius alhora i l'app per als clients, amb la marca Anonta.`, `Hasta ${LIMIT_BASIC} viajes activos a la vez y la app para los clientes, con la marca Anonta.`), preuApp("anonta", "basic"), d === "basic")}
        ${opc(app, "premium", L("Prèmium", "Prémium"), L("Viatges il·limitats, el teu logo i colors, la IA que omple els serveis des del PDF, els cobraments des de l'app i el recordatori de pagament per correu.", "Viajes ilimitados, tu logo y colores, la IA que rellena los servicios desde el PDF, los cobros desde la app y el recordatorio de pago por correo."), preuApp("anonta", "premium"), d === "premium" || !d)}
        ${opc(app, "", L("No el vull", "No lo quiero"), "", null, d === "")}</div>`;
      if(app === "formularis") return `<div class="targeta" style="margin:10px 0;padding:12px 14px"><b>${NOMS().formularis}</b>
        ${opc(app, "activa", L("El vull", "Lo quiero"), "", preuApp("formularis"), d === "activa" || !d)}
        ${opc(app, "", L("No el vull", "No lo quiero"), "", null, d === "")}</div>`;
      return `<div class="targeta" style="margin:10px 0;padding:12px 14px"><b>${NOMS().itineraris}</b>
        ${opc(app, "basic", L("Bàsic", "Básico"), L("Itineraris il·limitats, opcionals i PDF.", "Itinerarios ilimitados, opcionales y PDF."), preuApp("itineraris", "basic"), d === "basic")}
        ${opc(app, "premium", L("Prèmium", "Prémium"), L("A més, redactar amb IA, alternatives perquè el client triï i el preu net amb el teu benefici (només el veus tu).", "Además, redactar con IA, alternativas para que el cliente elija y el precio neto con tu beneficio (solo lo ves tú)."), preuApp("itineraris", "premium"), d === "premium" || !d)}
        ${opc(app, "", L("No els vull", "No los quiero"), "", null, d === "")}</div>`;
    }).join("");
    modal(`<h2>${o.millora ? "⭐ " + L("Passar a Prèmium", "Pasar a Prémium") : o.reactivar ? "▶️ " + L("Reactivar el meu compte", "Reactivar mi cuenta") : "💳 " + L("Tria el teu pla", "Elige tu plan")}</h2>
      <p class="meta" style="margin-top:0">${o.millora
        ? L("Amb el Prèmium tens viatges il·limitats, el teu logo i colors, la IA i els cobraments des de l'app. Et farem arribar l'enllaç de pagament (o pots pagar per transferència) i, quan l'haguem rebut, el pla canvia.", "Con el Prémium tienes viajes ilimitados, tu logo y colores, la IA y los cobros desde la app. Te haremos llegar el enlace de pago (o puedes pagar por transferencia) y, cuando lo hayamos recibido, el plan cambia.")
        : o.reactivar
        ? L("Tria el pla que vols. Et farem arribar l'enllaç de pagament (o pots pagar per transferència) i, quan haguem rebut el pagament, el teu compte tornarà a estar actiu.", "Elige el plan que quieres. Te haremos llegar el enlace de pago (o puedes pagar por transferencia) y, cuando hayamos recibido el pago, tu cuenta volverá a estar activa.")
        : L("Tria què vols mantenir quan s'acabi la prova. Després et farem arribar l'enllaç de pagament, o pots pagar per transferència.", "Elige qué quieres mantener cuando termine la prueba. Después te haremos llegar el enlace de pago, o puedes pagar por transferencia.")}</p>
      ${A.tarifa === "agent" ? `<p style="margin:0 0 6px"><span class="xip verd">⭐ ${L("Preu especial per a agents de Rimu Viatges", "Precio especial para agentes de Rimu Viatges")}</span></p>` : ""}
      ${(A.gratuites || []).length ? "" : `<p class="meta" style="margin:0 0 6px">${L("Si tens les tres apps contractades (no en prova), tens un 10 % de descompte.", "Si tienes las tres apps contratadas (no en prueba), tienes un 10 % de descuento.")}</p>`}
      ${noTe.length ? `<div class="targeta" style="margin:10px 0;padding:12px 14px;background:var(--blau-clar)"><b>🎁 ${L("També pots provar gratis 30 dies:", "También puedes probar gratis 30 días:")}</b>
        ${noTe.map(k => (A.pendents || []).includes(k)
          ? `<div class="meta" style="margin-top:6px">${NOMS()[k]} · ⌛ ${L("sol·licitud enviada", "solicitud enviada")}</div>`
          : `<div class="fila entre" style="margin-top:6px;gap:8px"><span>${NOMS()[k]}</span><button class="boto sec petit" type="button" data-provar="${k}">${L("Provar-la", "Probarla")}</button></div>`).join("")}</div>` : ""}
      ${taulaPlans(apps)}
      <form id="fPla">${blocs}
        <div class="targeta" style="margin:10px 0;padding:12px 14px"><b>📅 ${L("Com vols pagar?", "¿Cómo quieres pagar?")}</b>
          ${opc("periode", "mensual", L("Cada mes", "Cada mes"), "", null, !p || p.periode !== "anual")}
          ${opc("periode", "anual", L("L'any sencer", "El año entero"), L("Pagues 10 mesos i en tens 12.", "Pagas 10 meses y tienes 12."), null, p && p.periode === "anual")}</div>
        <div id="plTotal" class="avis" style="margin:10px 0"></div>
        <div class="fila"><button class="boto" type="submit">${L("Enviar la tria", "Enviar la elección")}</button><button class="boto sec" type="button" data-tanca>${L("Cancel·la", "Cancelar")}</button></div>
        <div class="error" id="plErr"></div>
      </form>`, m => {
      m.querySelectorAll("[data-provar]").forEach(b => b.onclick = () => { tancarModal(); window.AN_BAIXA && AN_BAIXA.provar(b.dataset.provar, b); });
      const f = m.querySelector("#fPla");
      const llegeix = () => ({
        items: apps.map(app => ({ app, pla: (f.querySelector(`input[name="pl_${app}"]:checked`) || {}).value || "" })).filter(x => x.pla),
        periode: (f.querySelector('input[name="pl_periode"]:checked') || {}).value || "mensual" });
      const pinta = () => {
        const { items, periode } = llegeix(), t = total(items, periode, o.reactivar || o.millora);
        m.querySelector("#plTotal").innerHTML = !items.length ? L("No has triat cap app.", "No has elegido ninguna app.")
          : `<b>${L("Total", "Total")}: ${preuTxt(t.total)}${periode === "anual" ? L(" l'any", " al año") : L(" al mes", " al mes")}</b>${t.pack ? `<br><span class="meta">${L("Inclou el 10 % de descompte per tenir les tres apps.", "Incluye el 10 % de descuento por tener las tres apps.")}</span>` : ""}${periode === "anual" ? `<br><span class="meta">${L(`Equival a ${eur(t.total / 12)} al mes.`, `Equivale a ${eur(t.total / 12)} al mes.`)}</span>` : ""}`;
      };
      f.addEventListener("change", pinta); pinta();
      f.onsubmit = async e => {
        e.preventDefault();
        const { items, periode } = llegeix();
        if(!items.length){ m.querySelector("#plErr").textContent = L("Tria almenys una app.", "Elige al menos una app."); return; }
        const t = total(items, periode, o.reactivar || o.millora), boto = f.querySelector("button[type=submit]"); boto.disabled = true;
        const { error } = await sb.rpc("ag_demanar_pla", { p_items: items, p_periode: periode, p_import: Math.round(t.total * 100) / 100 });
        if(error){ boto.disabled = false; m.querySelector("#plErr").textContent = errMsg(error); return; }
        avisaNuria(`${o.millora ? "Vol passar a Prèmium" : o.reactivar ? "Vol reactivar el compte" : "Pla triat"}: ${A.agencia.nom}`, { "Agència": A.agencia.nom, "Correu": A.email,
          "Tria": items.map(x => `${x.app}${x.app === "formularis" ? "" : " " + x.pla}`).join(", "), "Pagament": periode, "Import": preuTxt(t.total),
          "Què has de fer": o.reactivar ? "Enganxa l'enllaç de pagament a «Volen contractar» (pestanya Agències). Quan premis «Activar el pla», el compte es reactiva sol." : "Enganxa l'enllaç de pagament a la seva fitxa (pestanya Agències)" });
        tancarModal();
        avis(L("Tria enviada ✓ T'enviarem l'enllaç de pagament aviat.", "Elección enviada ✓ Te enviaremos el enlace de pago pronto."));
        await carrega(); refresca();
        if((location.hash || "").startsWith("#apps")) window.vistaApps && window.vistaApps(); else if((location.hash || "").startsWith("#compte")) window.vistaCompte && window.vistaCompte();
      };
    });
  }

  // ---------- Pagar ----------
  function pagar(){
    const p = ESTAT.peticio, b = ESTAT.banc || {};
    const concepte = `Anonta ${A.agencia.nom}`;
    const linia = (etiq, valor, copiable) => `<div class="pag" style="align-items:center"><span><span class="meta">${esc(etiq)}</span><br><b style="word-break:break-all">${esc(valor)}</b></span>${copiable ? `<button class="boto sec petit" type="button" data-copia="${esc(copiable)}">${L("Copia", "Copiar")}</button>` : ""}</div>`;
    modal(`<h2>💳 ${L("Pagar el teu pla", "Pagar tu plan")}</h2>
      <p style="margin-top:0">${descItems(p.items)}<br><b>${preuTxt(p.import)}</b> · ${p.periode === "anual" ? L("pagament anual", "pago anual") : L("pagament mensual", "pago mensual")}</p>
      ${p.enllac ? `<div class="targeta" style="margin:10px 0;padding:12px 14px"><b>💳 ${L("Amb targeta o Bizum", "Con tarjeta o Bizum")}</b>
          <p class="meta" style="margin:6px 0 10px">${L("Pagament segur a la pàgina del banc. Quan hagis pagat, torna aquí i prem «Ja he pagat».", "Pago seguro en la página del banco. Cuando hayas pagado, vuelve aquí y pulsa «Ya he pagado».")}</p>
          <a class="boto ample" href="${esc(p.enllac)}" target="_blank" rel="noopener">💳 ${L("Pagar amb targeta o Bizum", "Pagar con tarjeta o Bizum")}</a>
          <button class="boto sec ample" type="button" id="plTargOk" style="margin-top:8px">✅ ${L("Ja he pagat des de l'enllaç", "Ya he pagado desde el enlace")}</button></div>`
        : `<p class="meta">${L("Aviat et farem arribar l'enllaç per pagar amb targeta o Bizum. Si vols, ja pots pagar per transferència:", "Pronto te haremos llegar el enlace para pagar con tarjeta o Bizum. Si quieres, ya puedes pagar por transferencia:")}</p>`}
      ${b.iban ? `<div class="targeta" style="margin:10px 0;padding:12px 14px"><b>🏦 ${L("Per transferència", "Por transferencia")}</b>
          ${b.titular ? linia(L("Titular", "Titular"), b.titular) : ""}${linia("IBAN", ibanBonic(b.iban), b.iban)}
          ${linia(L("Import", "Importe"), preuTxt(p.import))}${linia(L("Concepte", "Concepto"), concepte, concepte)}
          <div class="camp" style="margin-top:10px"><label for="plComp">${L("Puja el comprovant (PDF o foto)", "Sube el justificante (PDF o foto)")}</label><input id="plComp" type="file" accept="application/pdf,image/*"></div>
          <button class="boto ample" type="button" id="plTransfOk">✅ ${L("Ja he fet la transferència", "Ya he hecho la transferencia")}</button></div>` : ""}
      ${b.bizum ? `<div class="targeta" style="margin:10px 0;padding:12px 14px"><b>📱 ${p.enllac ? L("Si des de l'enllaç no pots pagar", "Si desde el enlace no puedes pagar") : L("Per Bizum", "Por Bizum")}</b>
          ${p.enllac ? `<p class="meta" style="margin:4px 0 0">${L("Fes un Bizum a aquest número:", "Haz un Bizum a este número:")}</p>` : ""}
          ${linia(L("Número", "Número"), String(b.bizum).replace(/(\d{3})(\d{3})(\d{3})/, "$1 $2 $3"), b.bizum)}
          ${linia(L("Import", "Importe"), preuTxt(p.import))}${linia(L("Concepte", "Concepto"), concepte, concepte)}
          <div class="camp" style="margin-top:10px"><label for="plBizComp">${L("Captura del Bizum (opcional)", "Captura del Bizum (opcional)")}</label><input id="plBizComp" type="file" accept="application/pdf,image/*"></div>
          <button class="boto ample" type="button" id="plBizOk">✅ ${L("Ja he fet el Bizum", "Ya he hecho el Bizum")}</button></div>` : ""}
      <div class="error" id="plErr"></div>
      <p style="text-align:center;margin:10px 0 0"><button class="boto sec" type="button" data-tanca>${L("Tanca", "Cerrar")}</button></p>`, m => {
      m.addEventListener("click", async e => {
        const c = e.target.closest("[data-copia]"); if(!c) return;
        try{ await navigator.clipboard.writeText(c.dataset.copia); c.textContent = "✓"; }catch{}
      });
      const fet = async (metode, comprovant) => {
        const { error } = await sb.rpc("ag_pla_pagat", { p_id: p.id, p_metode: metode, p_comprovant: comprovant || null });
        if(error){ m.querySelector("#plErr").textContent = errMsg(error); return false; }
        avisaNuria(`Pla pagat: ${A.agencia.nom}`, { "Agència": A.agencia.nom, "Correu": A.email, "Com": metode === "targeta" ? "Des de l'enllaç (targeta o Bizum)" : metode === "bizum" ? "Bizum al teu número" : "Transferència",
          "Import": preuTxt(p.import), "Comprovant": comprovant ? "Sí, el tens a la seva fitxa" : "—", "Què has de fer": "Comprova el cobrament i prem «Activar el pla»" });
        tancarModal();
        avis(L("Gràcies! Activarem el pla en breu.", "¡Gracias! Activaremos el plan en breve."));
        await carrega(); refresca();
        if((location.hash || "").startsWith("#apps")) window.vistaApps && window.vistaApps(); else if((location.hash || "").startsWith("#compte")) window.vistaCompte && window.vistaCompte();
        return true;
      };
      const bt = m.querySelector("#plTargOk"); if(bt) bt.onclick = async () => { bt.disabled = true; if(!await fet("targeta")) bt.disabled = false; };
      const bbz = m.querySelector("#plBizOk");
      if(bbz) bbz.onclick = async () => {
        const fitxer = m.querySelector("#plBizComp").files[0];
        if(fitxer && fitxer.size > 10 * 1024 * 1024){ m.querySelector("#plErr").textContent = L("El fitxer és massa gran (màxim 10 MB).", "El archivo es demasiado grande (máximo 10 MB)."); return; }
        bbz.disabled = true;
        let ruta = null;
        if(fitxer){
          ruta = `${A.agencia.id}/${Date.now()}-${AN.nomFitxerSegur ? AN.nomFitxerSegur(fitxer.name) : "bizum"}`;
          const { error } = await sb.storage.from("comprovants").upload(ruta, fitxer, { contentType: fitxer.type || "application/octet-stream" });
          if(error){ bbz.disabled = false; m.querySelector("#plErr").textContent = errMsg(error); return; }
        }
        if(!await fet("bizum", ruta)) bbz.disabled = false;
      };
      const btr = m.querySelector("#plTransfOk");
      if(btr) btr.onclick = async () => {
        const fitxer = m.querySelector("#plComp").files[0];
        if(!fitxer){ m.querySelector("#plErr").textContent = L("Puja el comprovant de la transferència.", "Sube el justificante de la transferencia."); return; }
        if(fitxer.size > 10 * 1024 * 1024){ m.querySelector("#plErr").textContent = L("El fitxer és massa gran (màxim 10 MB).", "El archivo es demasiado grande (máximo 10 MB)."); return; }
        btr.disabled = true; btr.textContent = L("Pujant…", "Subiendo…");
        const ruta = `${A.agencia.id}/${Date.now()}-${AN.nomFitxerSegur ? AN.nomFitxerSegur(fitxer.name) : "comprovant"}`;
        const { error } = await sb.storage.from("comprovants").upload(ruta, fitxer, { contentType: fitxer.type || "application/octet-stream" });
        if(error){ btr.disabled = false; btr.textContent = "✅ " + L("Ja he fet la transferència", "Ya he hecho la transferencia"); m.querySelector("#plErr").textContent = errMsg(error); return; }
        if(!await fet("transferencia", ruta)){ btr.disabled = false; btr.textContent = "✅ " + L("Ja he fet la transferència", "Ya he hecho la transferencia"); }
      };
    });
  }

  // ---------- Administradora: peticions a la pestanya Agències ----------
  const ag0 = window.vistaAgencies;
  if(ag0) window.vistaAgencies = async function(){
    await ag0();
    if(!A.superadmin || !$("anualLlista")) return;
    const { data } = await sb.rpc("ag_admin_peticions");
    const ll = data || [];
    if(!ll.length) return;
    const estat = p => p.estat === "pagat" ? `<span class="xip verd">✅ ${L("Diu que ha pagat", "Dice que ha pagado")} (${p.metode === "targeta" ? L("enllaç", "enlace") : p.metode === "bizum" ? "Bizum" : L("transferència", "transferencia")})</span>`
      : p.estat === "enllac" ? `<span class="xip blau">💳 ${L("Enllaç enviat, pendent de pagar", "Enlace enviado, pendiente de pago")}</span>`
      : `<span class="xip coral">🔗 ${L("Falta l'enllaç de pagament", "Falta el enlace de pago")}</span>`;
    $("anualLlista").insertAdjacentHTML("afterbegin", `<div class="targeta" id="peticionsPla"><h2>💳 ${L("Volen contractar", "Quieren contratar")}</h2>
      ${ll.map(p => `<div class="doc" style="flex-wrap:wrap;align-items:flex-start" data-pet="${p.id}">
        <div class="n" style="min-width:200px"><b>${esc(p.nom)}</b>${p.desactivada ? ` <span class="xip coral">▶️ ${L("Vol reactivar el compte", "Quiere reactivar la cuenta")}</span>` : ""}
          <span class="meta" style="display:block">${descItems(p.items)}</span>
          <span class="meta" style="display:block">${p.periode === "anual" ? L("Anual", "Anual") : L("Mensual", "Mensual")} · ${eur(p.import)}${p.tarifa === "agent" ? " + IVA" : L(" IVA inclòs", " IVA incluido")} · ${new Date(p.created_at).toLocaleDateString(LANG === "es" ? "es-ES" : "ca-ES")}</span>
          ${estat(p)}</div>
        <div style="flex:1 1 260px">
          <div class="fila" style="margin:0 0 6px"><input data-enllac placeholder="${L("Enganxa l'enllaç de pagament (https://…)", "Pega el enlace de pago (https://…)")}" value="${esc(p.enllac || "")}" style="flex:1">
            <button class="boto petit" type="button" data-desa>${p.enllac ? L("Canviar", "Cambiar") : L("Enviar", "Enviar")}</button></div>
          <div class="fila" style="margin:0">
            ${p.comprovant ? `<button class="boto sec petit" type="button" data-comp="${esc(p.comprovant)}">📄 ${L("Veure el comprovant", "Ver el justificante")}</button>` : ""}
            <button class="boto petit" type="button" data-activa>✓ ${L("Activar el pla", "Activar el plan")}</button>
            <button class="mini perill" type="button" data-anulla>${L("Anul·lar", "Anular")}</button></div>
        </div></div>`).join("")}
      <p class="meta" style="margin:8px 0 0">${L("Quan enganxes l'enllaç, a l'agència li arriba una notificació i el veu al seu panell. Quan hagis comprovat el cobrament, prem «Activar el pla»: el pla queda actiu i la data de renovació comença quan s'acaba la prova.",
        "Cuando pegas el enlace, a la agencia le llega una notificación y lo ve en su panel. Cuando hayas comprobado el cobro, pulsa «Activar el plan»: el plan queda activo y la fecha de renovación empieza cuando termina la prueba.")}</p></div>`);
    const caixa = $("peticionsPla");
    caixa.querySelectorAll("[data-pet]").forEach(fila => {
      const id = fila.dataset.pet, p = ll.find(x => x.id === id);
      fila.querySelector("[data-desa]").onclick = async () => {
        const v = fila.querySelector("[data-enllac]").value.trim();
        if(!/^https?:\/\//i.test(v)) return avis(L("Enganxa un enllaç que comenci per https://", "Pega un enlace que empiece por https://"), true);
        const { error } = await sb.rpc("ag_admin_peticio_enllac", { p_id: id, p_enllac: v });
        if(error) return avis(errMsg(error), true);
        avis(L(`Enllaç enviat a «${p.nom}» ✓`, `Enlace enviado a «${p.nom}» ✓`)); vistaAgencies();
      };
      const bc = fila.querySelector("[data-comp]");
      if(bc) bc.onclick = async () => {
        const w = window.open("", "_blank");
        const { data: s, error } = await sb.storage.from("comprovants").createSignedUrl(bc.dataset.comp, 300);
        if(error || !s){ w && w.close(); return avis(L("No s'ha pogut obrir el comprovant.", "No se ha podido abrir el justificante."), true); }
        if(w) w.location = s.signedUrl; else location.href = s.signedUrl;
      };
      fila.querySelector("[data-activa]").onclick = async () => {
        if(!confirm(L(`Activar el pla de «${p.nom}»? Fes-ho quan hagis comprovat que t'ha arribat el pagament.`, `¿Activar el plan de «${p.nom}»? Hazlo cuando hayas comprobado que te ha llegado el pago.`))) return;
        const { error } = await sb.rpc("ag_admin_activar_peticio", { p_id: id });
        if(error) return avis(errMsg(error), true);
        avis(L("Pla activat ✓", "Plan activado ✓")); vistaAgencies();
      };
      fila.querySelector("[data-anulla]").onclick = async () => {
        if(!confirm(L(`Anul·lar la petició de «${p.nom}»?`, `¿Anular la petición de «${p.nom}»?`))) return;
        const { error } = await sb.rpc("ag_admin_anullar_peticio", { p_id: id });
        if(error) return avis(errMsg(error), true);
        vistaAgencies();
      };
    });
  };
})();
