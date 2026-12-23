// Anonta · Administradora: fitxa de cada agència, dins la seva fila de la pestanya «Agències» (quan l'obres).
// Té quatre pestanyes:
//  · Dades: contacte i facturació (les omple l'agència) i desactivar el compte.
//  · Pla: el pla de cada app, si paga mensual o anual, la renovació i si la té gratis (tot es pot canviar).
//  · Pagaments: la llista, crear un pagament perquè el pagui (ja omplert segons el pla) i apuntar-ne un de fet.
//  · Factures: totes les factures de l'agència i pujar-ne una de nova (li arriba un avís).
(function(){
  if(DEMO) return;
  const NOMS = () => ({ anonta: "🧳 Anonta", formularis: "📝 " + L("Formulari", "Formulario"), itineraris: "🗺️ " + L("Itineraris", "Itinerarios") });
  const eur = n => { const v = Math.round(n * 100) / 100; return v.toLocaleString(LANG === "es" ? "es-ES" : "ca-ES", { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 }) + " €"; };
  const METODES = () => [["transferencia", L("Transferència", "Transferencia")], ["targeta", L("Targeta", "Tarjeta")], ["bizum", "Bizum"], ["efectiu", L("Efectiu", "Efectivo")], ["altres", L("Altres", "Otros")]];
  const metodeTxt = m => (METODES().find(x => x[0] === m) || [, m || ""])[1];
  const descItems = items => (items || []).map(x => `${NOMS()[x.app]}${x.app === "formularis" ? "" : " · " + (x.pla === "premium" ? L("Prèmium", "Prémium") : L("Bàsic", "Básico"))}`).join(", ");
  const PEST = () => [["dades", "📇 " + L("Dades", "Datos")], ["pla", "📦 " + L("Pla", "Plan")], ["pagaments", "💶 " + L("Pagaments", "Pagos")], ["factures", "🧾 " + L("Factures", "Facturas")]];
  const pestanya = {};   // pestanya oberta de cada agència (es manté quan es torna a pintar)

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
    if(error || !s){ w && w.close(); return avis(L("No s'ha pogut obrir el fitxer.", "No se ha podido abrir el archivo."), true); }
    if(w) w.location = s.signedUrl; else location.href = s.signedUrl;
  }

  // ---- Pla: quina app paga, en prova o gratis ----
  const enProva = (k, x) => !!x && x.actiu && (k === "anonta" ? x.pla === "prova" : !!x.prova_fins);
  const nomPla = (k, x) => k === "formularis" ? L("Formulari", "Formulario")
    : k === "anonta" ? "Anonta " + (x.pla === "basic" ? L("Bàsic", "Básico") : L("Prèmium", "Prémium"))
    : L("Itineraris", "Itinerarios") + " " + (x.ia ? L("Prèmium", "Prémium") : L("Bàsic", "Básico"));
  // Concepte, import i data límit del pròxim pagament segons el que té contractat
  function proposta(F){
    const T = window.TARIFES; if(!T) return null;
    const tf = T[F.tarifa === "agent" ? "agent" : "web"], gr = F.gratuites || [], ap = F.apps || {};
    const actives = ["anonta", "formularis", "itineraris"].filter(k => ap[k] && ap[k].actiu && !gr.includes(k));
    let paga = actives.filter(k => !enProva(k, ap[k]));
    if(!paga.length) paga = actives;                    // encara en prova: proposa el que té
    if(!paga.length) return null;
    const preu = k => k === "formularis" ? tf.formularis : k === "anonta" ? tf.anonta[ap.anonta.pla === "basic" ? "basic" : "premium"] : tf.itineraris[ap.itineraris.ia ? "premium" : "basic"];
    let mes = paga.reduce((s, k) => s + preu(k), 0);
    if(paga.length === 3) mes *= 1 - (T.descomptePack || 10) / 100;
    const anual = paga.every(k => ap[k].periode === "anual");
    const renoves = paga.map(k => ap[k].renova).filter(Boolean).sort();
    const venc = renoves[0] || null;
    const ref = venc ? new Date(venc + "T12:00:00") : new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1, 12);
    const mesNom = ref.toLocaleDateString(LANG === "es" ? "es-ES" : "ca-ES", { month: "long", year: "numeric" });
    const conc = (anual ? L(`Quota anual ${ref.getFullYear()}`, `Cuota anual ${ref.getFullYear()}`) : L(`Quota de ${mesNom}`, `Cuota de ${mesNom}`)) + " · " + paga.map(k => nomPla(k, ap[k])).join(" + ");
    if(F.tarifa === "agent") mes *= 1.21;               // import a pagar, amb IVA
    return { conc, imp: Math.round((anual ? mes * (T.mesosAny || 10) : mes) * 100) / 100, venc };
  }

  async function obrir(ag, el){
    const { data: F, error } = await sb.rpc("ag_admin_fitxa", { p_ag: ag });
    if(error || !F){ el.innerHTML = `<p class="error">${esc(error ? errMsg(error) : L("No s'ha trobat l'agència.", "No se ha encontrado la agencia."))}</p>`; return; }
    const torna = () => obrir(ag, el);
    // Els pagaments porten el total a pagar (ja amb IVA); els plans triats per l'agència d'agents van sense IVA
    const ivaPla = F.tarifa === "agent" ? " + IVA" : "";
    const dada = (k, v) => `<div><dt>${k}</dt><dd>${esc(v || "—")}</dd></div>`;
    const tab = pestanya[ag] || "dades";
    const avui = new Date().toISOString().slice(0, 10);
    const ap = F.apps || {}, gr = F.gratuites || [];

    // ---- Dades ----
    const hDades = `
      <dl class="kv">${dada(L("Nom", "Nombre"), F.nom)}${dada(L("Correu d'avisos", "Correo de avisos"), F.email_avis)}${dada("WhatsApp", F.whatsapp)}</dl>
      <h3 style="margin:14px 0 6px">🧾 ${L("Dades fiscals", "Datos fiscales")}</h3>
      <dl class="kv">${dada(L("Raó social", "Razón social"), F.fact_rao)}${dada("NIF / CIF", F.fact_nif)}${dada(L("Adreça fiscal", "Dirección fiscal"), F.fact_adreca)}</dl>
      <p class="meta" style="margin:4px 0 12px">${L("Aquestes dades les omple l'agència a «El meu compte».", "Estos datos los rellena la agencia en «Mi cuenta».")}</p>
      ${ag === "rimu" ? "" : `<h3 style="margin:18px 0 6px">⏸️ ${L("Desactivar el compte", "Desactivar la cuenta")}</h3>
      ${F.tancada_at && !F.desactivada_fins
        ? `<p style="margin:0 0 8px"><span class="xip coral">🔒 ${L("Tancat", "Cerrada")}</span> ${L(`Es va tancar el ${dataCurta(String(F.tancada_at).slice(0, 10))}. Encara hi pot entrar per reactivar-lo: tria el pla, el paga i, quan premis «Activar el pla», torna a estar actiu.`, `Se cerró el ${dataCurta(String(F.tancada_at).slice(0, 10))}. Todavía puede entrar para reactivarla: elige el plan, lo paga y, cuando pulses «Activar el plan», vuelve a estar activa.`)}</p>`
        : F.desactivada_fins
        ? `<p style="margin:0 0 8px"><span class="xip coral">⏸️ ${L("Desactivada", "Desactivada")}</span> ${L(`Pot entrar a mirar fins al <b>${dataCurta(F.desactivada_fins)}</b>; després es tanca sola.`, `Puede entrar a mirar hasta el <b>${dataCurta(F.desactivada_fins)}</b>; después se cierra sola.`)}</p>
           <button class="boto sec petit" type="button" data-react>▶️ ${L("Reactivar el compte", "Reactivar la cuenta")}</button>`
        : `<p class="meta" style="margin:0 0 8px">${L("Durant 30 dies podrà entrar a mirar i descarregar-ho tot, però no crear res nou; els seus clients continuen veient els viatges. Rep un avís ara i un altre 5 dies abans. Passats els 30 dies es tanca: només hi pot entrar per reactivar-lo triant i pagant un pla (les dades es conserven).",
            "Durante 30 días podrá entrar a mirar y descargarlo todo, pero no crear nada nuevo; sus clientes siguen viendo los viajes. Recibe un aviso ahora y otro 5 días antes. Pasados los 30 días se cierra: solo puede entrar para reactivarla eligiendo y pagando un plan (los datos se conservan).")}</p>
           <button class="boto sec petit" type="button" data-desact style="color:var(--coral, #c0392b)">⏸️ ${L("Desactivar el compte", "Desactivar la cuenta")}</button>`}`}`;

    // ---- Pla ----
    const estatApp = k => { const x = ap[k] || {}; return !x.actiu ? "cap" : enProva(k, x) ? "prova" : k === "anonta" ? (x.pla === "basic" ? "basic" : "premium") : "activa"; };
    const opcions = k => k === "anonta"
      ? [["cap", L("No la té", "No la tiene")], ["prova", L("En prova", "En prueba")], ["basic", L("Bàsic", "Básico")], ["premium", L("Prèmium", "Prémium")]]
      : [["cap", L("No la té", "No la tiene")], ["prova", L("En prova", "En prueba")], ["activa", L("Activa", "Activa")]];
    const blocApp = k => {
      const x = ap[k] || {}, e = estatApp(k);
      return `<div class="targeta" data-app="${k}" style="margin:10px 0;padding:12px 14px">
        <div class="fila entre" style="gap:8px"><b>${NOMS()[k]}</b>${gr.includes(k) ? `<span class="xip blau">🎁 ${L("Gratuïta", "Gratuita")}</span>` : ""}</div>
        <div class="graella" style="margin-top:8px">
          <div class="camp" style="margin:0"><label>${L("Estat", "Estado")}</label><select data-estat>${opcions(k).map(([v, t]) => `<option value="${v}"${v === e ? " selected" : ""}>${t}</option>`).join("")}</select></div>
          ${k === "itineraris" ? `<div class="camp" style="margin:0"><label>${L("Pla", "Plan")}</label><select data-ia><option value="0"${!x.ia ? " selected" : ""}>${L("Bàsic", "Básico")}</option><option value="1"${x.ia ? " selected" : ""}>${L("Prèmium (amb IA)", "Prémium (con IA)")}</option></select></div>` : ""}
          <div class="camp" style="margin:0" data-provac><label>${L("Prova fins al", "Prueba hasta el")}</label><input data-prova type="date" value="${esc(x.prova_fins || "")}"></div>
          <div class="camp" style="margin:0"><label>${L("Pagament", "Pago")}</label><select data-periode><option value="mensual"${x.periode !== "anual" ? " selected" : ""}>${L("Mensual", "Mensual")}</option><option value="anual"${x.periode === "anual" ? " selected" : ""}>${L("Anual", "Anual")}</option></select></div>
          <div class="camp" style="margin:0"><label>${L("Pròxima renovació", "Próxima renovación")}</label><input data-renova type="date" value="${esc(x.renova || "")}"></div>
          <div class="camp" style="margin:0;align-self:end"><label class="check"><input type="checkbox" data-grat${gr.includes(k) ? " checked" : ""}> ${L("La té gratis", "La tiene gratis")}</label></div>
        </div>
        <div class="fila" style="margin:10px 0 0"><button class="boto petit" type="button" data-desapla>${L("Desar", "Guardar")}</button></div>
      </div>`;
    };
    const hPla = `
      <p class="meta" style="margin:0 0 4px">${F.tarifa === "agent" ? "⭐ " + L("Tarifa d'agents de Rimu Viatges (preus sense IVA)", "Tarifa de agentes de Rimu Viatges (precios sin IVA)") : L("Tarifa web (preus amb IVA)", "Tarifa web (precios con IVA)")}</p>
      ${["anonta", "formularis", "itineraris"].map(blocApp).join("")}
      <p class="meta" style="margin:4px 0 0">${L("«La té gratis»: no la paga i no compta per al descompte de les tres apps.", "«La tiene gratis»: no la paga y no cuenta para el descuento de las tres apps.")}</p>`;

    // ---- Pagaments ----
    const llista = [
      ...(F.pagaments || []).map(g => ({ manual: true, id: g.id, data: g.data, txt: esc(g.concepte), imp: g.import, metode: g.metode, comp: g.comprovant, nota: g.nota, estat: g.estat, factura: g.factura, venc: g.venciment, enllac: g.enllac })),
      ...(F.peticions || []).map(p => ({ manual: false, id: p.id, data: String(p.data).slice(0, 10), txt: descItems(p.items) + " · " + (p.periode === "anual" ? L("anual", "anual") : L("mensual", "mensual")), imp: p.import, pla: true, metode: p.metode, comp: p.comprovant, estat: p.estat }))
    ].sort((a, b) => String(b.data).localeCompare(String(a.data)));
    const pr = proposta(F) || {};
    const hPag = `
      ${llista.length ? llista.map(x => `<div class="doc" style="display:block;padding:8px 0">
          <div class="fila entre" style="gap:8px"><b>${dataCurta(String(x.data).slice(0, 10))} · ${eur(x.imp)}${x.pla ? ivaPla : ""}</b>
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
        <p class="meta" style="margin:4px 0 8px">${pr.conc ? L("Ja surt omplert segons el pla que té contractat. Ho pots canviar abans de crear-lo.", "Ya sale rellenado según el plan que tiene contratado. Puedes cambiarlo antes de crearlo.") + " " : ""}${L("L'agència el veurà a «El meu compte» i el podrà pagar des de l'enllaç (targeta o Bizum), per transferència o, si l'enllaç no li va bé, per Bizum al teu número.", "La agencia lo verá en «Mi cuenta» y podrá pagarlo desde el enlace (tarjeta o Bizum), por transferencia o, si el enlace no le va bien, por Bizum a tu número.")}</p>
        <div class="camp"><label>${L("Concepte", "Concepto")}</label><input data-crconc maxlength="200" required value="${esc(pr.conc || "")}" placeholder="${L("Ex.: Quota de gener · Anonta Prèmium", "Ej.: Cuota de enero · Anonta Prémium")}"></div>
        <div class="graella">
          <div class="camp"><label>${L("Import a pagar (€, amb IVA)", "Importe a pagar (€, con IVA)")}</label><input data-crimp type="number" step="0.01" min="0.01" required value="${pr.imp || ""}"></div>
          <div class="camp"><label>${L("Data límit", "Fecha límite")}</label><input data-crvenc type="date" value="${esc(pr.venc || "")}"></div>
        </div>
        <div class="camp"><label>${L("Enllaç per pagar amb targeta o Bizum (opcional)", "Enlace para pagar con tarjeta o Bizum (opcional)")}</label><input data-crenl type="url" placeholder="https://…"></div>
        <div class="fila"><button class="boto" type="submit">${L("Crear el pagament", "Crear el pago")}</button></div>
        <div class="error" data-crerr></div>
      </form>
      <details class="targeta" style="margin:12px 0 0;padding:12px 14px">
        <summary style="cursor:pointer"><b>➕ ${L("Apuntar un pagament que ja t'han fet", "Apuntar un pago que ya te han hecho")}</b></summary>
        <form data-fpag style="margin-top:8px">
          <div class="graella">
            <div class="camp"><label>${L("Data", "Fecha")}</label><input data-pgdata type="date" value="${avui}" required></div>
            <div class="camp"><label>${L("Import (€, amb IVA)", "Importe (€, con IVA)")}</label><input data-pgimp type="number" step="0.01" min="0" required></div>
          </div>
          <div class="camp"><label>${L("Concepte", "Concepto")}</label><input data-pgconc maxlength="200" required placeholder="${L("Ex.: Anonta Prèmium, gener 2027", "Ej.: Anonta Prémium, enero 2027")}"></div>
          <div class="camp"><label>${L("Com ha pagat", "Cómo ha pagado")}</label><select data-pgmet>${METODES().map(([v, t]) => `<option value="${v}">${t}</option>`).join("")}</select></div>
          <div class="camp"><label>${L("Justificant (opcional)", "Justificante (opcional)")}</label><input data-pgcomp type="file" accept="application/pdf,image/*"></div>
          <div class="camp"><label>${L("Nota (opcional)", "Nota (opcional)")}</label><input data-pgnota maxlength="500"></div>
          <p class="meta" style="margin:-4px 0 10px">${L("L'agència el veurà al seu «Historial de pagaments» (la nota no).", "La agencia lo verá en su «Historial de pagos» (la nota no).")}</p>
          <div class="fila"><button class="boto" type="submit">${L("Desar el pagament", "Guardar el pago")}</button></div>
          <div class="error" data-pgerr></div>
        </form>
      </details>`;

    // ---- Factures ----
    const fact = F.factures || [];
    const hFact = `
      ${fact.length ? fact.map(f => `<div class="doc" style="display:block;padding:8px 0">
          <div class="fila entre" style="gap:8px"><b>${f.numero ? esc(f.numero) + " · " : ""}${dataCurta(String(f.data).slice(0, 10))}</b>${f.import != null ? `<b>${eur(f.import)}</b>` : ""}</div>
          ${f.concepte ? `<div class="meta">${esc(f.concepte)}</div>` : ""}
          <div class="fila" style="gap:6px;margin-top:4px"><button class="mini" type="button" data-vcomp="${esc(f.fitxer)}">📄 ${L("Obrir", "Abrir")}</button>
            ${f.tipus === "solta" ? `<button class="mini perill" type="button" data-esbf="${f.id}">${L("Esborrar", "Borrar")}</button>` : `<span class="meta">${L("Lligada a un pagament", "Vinculada a un pago")}</span>`}</div>
        </div>`).join("") : `<p class="meta">${L("Encara no hi ha cap factura.", "Todavía no hay ninguna factura.")}</p>`}
      <form data-ffact class="targeta" style="margin:12px 0 0;padding:12px 14px">
        <b>⬆️ ${L("Pujar una factura", "Subir una factura")}</b>
        <div class="camp" style="margin-top:8px"><label>${L("Fitxer (PDF o foto)", "Archivo (PDF o foto)")}</label><input data-ffit type="file" accept="application/pdf,image/*" required></div>
        <div class="graella">
          <div class="camp"><label>${L("Número de factura", "Número de factura")}</label><input data-fnum maxlength="60" placeholder="2027-001"></div>
          <div class="camp"><label>${L("Data", "Fecha")}</label><input data-fdata type="date" value="${avui}" required></div>
          <div class="camp"><label>${L("Import total", "Importe total")} (€)</label><input data-fimp type="number" step="0.01" min="0"></div>
        </div>
        <p class="meta" style="margin:-4px 0 10px">${L("L'agència la veurà a «El meu compte», a Factures, i li arribarà un avís: «🧾 Tens una factura nova».", "La agencia la verá en «Mi cuenta», en Facturas, y le llegará un aviso: «🧾 Tienes una factura nueva».")}</p>
        <div class="fila"><button class="boto" type="submit">${L("Pujar la factura", "Subir la factura")}</button></div>
        <div class="error" data-ferr></div>
      </form>`;

    el.innerHTML = `<nav class="pestanyes" style="margin-bottom:10px">${PEST().map(([k, t]) => `<button type="button" data-pest="${k}" class="${k === tab ? "actiu" : ""}">${t}</button>`).join("")}</nav>
      <div data-cos="dades"${tab === "dades" ? "" : " hidden"}>${hDades}</div>
      <div data-cos="pla"${tab === "pla" ? "" : " hidden"}>${hPla}</div>
      <div data-cos="pagaments"${tab === "pagaments" ? "" : " hidden"}>${hPag}</div>
      <div data-cos="factures"${tab === "factures" ? "" : " hidden"}>${hFact}</div>`;

    const m = el;
    m.querySelectorAll("[data-pest]").forEach(b => b.onclick = e => {
      e.preventDefault();
      pestanya[ag] = b.dataset.pest;
      m.querySelectorAll("[data-pest]").forEach(x => x.classList.toggle("actiu", x === b));
      m.querySelectorAll("[data-cos]").forEach(c => c.hidden = c.dataset.cos !== b.dataset.pest);
    });
    m.querySelectorAll("[data-vcomp]").forEach(b => b.onclick = () => veureComp(b.dataset.vcomp));
    m.querySelectorAll("[data-conf]").forEach(b => b.onclick = async () => { if(window.AN_FACTURA && await AN_FACTURA.confirmar(b.dataset.conf, ag, F.nom, torna)) torna(); });
    m.querySelectorAll("[data-fact]").forEach(b => b.onclick = () => { window.AN_FACTURA && AN_FACTURA.pujar(b.dataset.fact, ag, torna); });

    // Dades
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

    // Pla
    m.querySelectorAll("[data-app]").forEach(c => {
      const k = c.dataset.app, x = ap[k] || {};
      const sel = c.querySelector("[data-estat]"), pc = c.querySelector("[data-provac]");
      const mostra = () => pc.style.display = sel.value === "prova" ? "" : "none"; sel.onchange = mostra; mostra();
      c.querySelector("[data-desapla]").onclick = async e => {
        const bt = e.target; bt.disabled = true;
        const estat = sel.value, prova = c.querySelector("[data-prova]").value || null;
        const periode = c.querySelector("[data-periode]").value, renova = c.querySelector("[data-renova]").value || null;
        const grat = c.querySelector("[data-grat]").checked, ia = c.querySelector("[data-ia]");
        const passos = [];
        if(estat !== estatApp(k) || (estat === "prova" && prova !== (x.prova_fins || null)))
          passos.push(["ag_canviar_app", { p_agencia: ag, p_app: k, p_estat: estat, p_fins: estat === "prova" ? prova : null }]);
        if(ia && (ia.value === "1") !== !!x.ia) passos.push(["ag_admin_pla_itineraris", { p_ag: ag, p_premium: ia.value === "1" }]);
        if(estat !== "cap" && (periode !== (x.periode || "mensual") || renova !== (x.renova || null)))
          passos.push(["ag_canviar_periode", { p_agencia: ag, p_app: k, p_periode: periode, p_renova: renova }]);
        if(grat !== gr.includes(k)) passos.push(["ag_admin_gratuites", { p_ag: ag, p_apps: grat ? [...gr, k] : gr.filter(a => a !== k) }]);
        if(!passos.length){ bt.disabled = false; return avis(L("No has canviat res.", "No has cambiado nada.")); }
        for(const [f, a] of passos){
          const { error } = await sb.rpc(f, a);
          if(error){ bt.disabled = false; return avis(errMsg(error), true); }
        }
        avis(L(`${NOMS()[k]}: canvis desats ✓`, `${NOMS()[k]}: cambios guardados ✓`));
        torna();
      };
    });

    // Pagaments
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

    // Factures
    m.querySelectorAll("[data-esbf]").forEach(b => b.onclick = async () => {
      if(!confirm(L("Esborrar aquesta factura? L'agència deixarà de veure-la.", "¿Borrar esta factura? La agencia dejará de verla."))) return;
      const { error } = await sb.rpc("ag_admin_esborrar_factura", { p_id: b.dataset.esbf });
      if(error) return avis(errMsg(error), true);
      torna();
    });
    m.querySelector("[data-ffact]").onsubmit = async e => {
      e.preventDefault();
      const err = m.querySelector("[data-ferr]"), boto = e.target.querySelector("button[type=submit]");
      const fitxer = m.querySelector("[data-ffit]").files[0];
      if(!fitxer){ err.textContent = L("Tria el fitxer de la factura.", "Elige el archivo de la factura."); return; }
      if(fitxer.size > 10 * 1024 * 1024){ err.textContent = L("El fitxer és massa gran (màxim 10 MB).", "El archivo es demasiado grande (máximo 10 MB)."); return; }
      const impTxt = m.querySelector("[data-fimp]").value, imp = impTxt === "" ? null : parseFloat(impTxt);
      boto.disabled = true; err.textContent = "";
      const ruta = `${ag}/factura-${Date.now()}-${AN.nomFitxerSegur ? AN.nomFitxerSegur(fitxer.name) : "factura.pdf"}`;
      const { error: eu } = await sb.storage.from("comprovants").upload(ruta, fitxer, { contentType: fitxer.type || "application/pdf" });
      if(eu){ boto.disabled = false; err.textContent = errMsg(eu); return; }
      const { error } = await sb.rpc("ag_admin_afegir_factura", { p_ag: ag, p_numero: m.querySelector("[data-fnum]").value.trim(),
        p_data: m.querySelector("[data-fdata]").value || null, p_import: imp == null ? null : Math.round(imp * 100) / 100, p_fitxer: ruta });
      if(error){ boto.disabled = false; err.textContent = errMsg(error); return; }
      avis(L("Factura pujada ✓ L'agència ja la pot descarregar.", "Factura subida ✓ La agencia ya puede descargarla."));
      torna();
    };
  }
})();
