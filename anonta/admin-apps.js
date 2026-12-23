// Anonta · Pestanya «Les meves apps»: totes les apps de Rimu en un sol panell.
// L'agència veu les que té (i les obre) i pot demanar provar les altres 30 dies; ho aprova l'administradora.
// Aquest fitxer també estén el panell (admin.js) sense tocar-lo:
//  - hi deixa entrar les agències que encara no tenen Anonta (només veuen «Les meves apps»);
//  - afegeix la pestanya «Les meves apps»;
//  - afegeix a la fitxa del client la targeta «Documentació i adreça» (dades que venen del formulari).
(function(){
  if(DEMO) return;

  // ---- Entrada: si no té Anonta però és d'una agència, entra igualment (ag_perfil) ----
  const rpc0 = sb.rpc.bind(sb);
  sb.rpc = async function(nom, args){
    if(nom !== "an_perfil") return rpc0(nom, args);
    const [r, c] = await Promise.all([rpc0("an_perfil"), rpc0("ag_perfil")]);
    A.apps = c.data ? c.data.apps : {}; A.pendents = c.data ? c.data.pendents : [];
    A.demanaAnual = (c.data && c.data.demana_anual) || []; A.demanaBaixa = (c.data && c.data.demana_baixa) || {}; A.tarifa = (c.data && c.data.agencia && c.data.agencia.tarifa) || "web";
    A.nomesApps = !r.data && !!c.data;
    return A.nomesApps ? { data: c.data, error: null } : r;
  };

  // ---- Pestanyes ----
  pintaNav = function(){
    const nav = $("navPrincipal");
    const items = A.nomesApps ? [] : [["viatges", "🧳 " + L("Viatges", "Viajes")], ["clients", "👤 " + L("Clients", "Clientes")]];
    items.push(["apps", "🧩 " + L("Les meves apps", "Mis apps")]);
    if(A.superadmin) items.push(["agencies", "🏢 " + L("Agències", "Agencias")]);
    nav.innerHTML = items.map(([k, t]) => `<button type="button" data-vista="${k}">${t}</button>`).join("");
    nav.querySelectorAll("button").forEach(b => b.onclick = () => ir("#" + b.dataset.vista));
    marcaNav();
  };
  marcaNav = function(){
    const v = location.hash.replace(/^#/, "").split("/")[0];
    const actiu = v === "client" || v === "clients" ? "clients" : v === "agencies" ? "agencies"
      : (v === "apps" || A.nomesApps) ? "apps" : "viatges";
    document.querySelectorAll("#navPrincipal button").forEach(b => b.classList.toggle("actiu", b.dataset.vista === actiu));
  };
  const route0 = route;
  window.removeEventListener("hashchange", route0);
  route = function(){
    const v = location.hash.replace(/^#/, "").split("/")[0];
    if(v === "apps" || (A.nomesApps && !(v === "agencies" && A.superadmin))){ marcaNav(); window.scrollTo(0, 0); return vistaApps(); }
    return route0();
  };
  window.addEventListener("hashchange", route);
  const prova0 = comprovarProva;
  comprovarProva = async function(){
    if(A.nomesApps){ $("bandaProva").classList.add("amagat"); A.potCrear = true; return; }
    return prova0();
  };

  // ---- Fitxa del client: documentació i adreça ----
  const client0 = vistaClient;
  vistaClient = async function(id){
    await client0(id);
    const acces = $("acces"); if(!acces) return;
    const { data: c } = await sb.from("an_clients").select("id,naixement,dni,passaport,caducitat_passaport,adreca").eq("id", id).maybeSingle();
    if(!c || $("docClient")) return;
    acces.insertAdjacentHTML("beforebegin", `<div class="targeta" id="docClient"></div>`);
    const pinta = () => {
      const res = [
        [L("Naixement", "Nacimiento"), c.naixement ? dataCurta(c.naixement) : ""], ["DNI", c.dni],
        [L("Passaport", "Pasaporte"), c.passaport ? c.passaport + (c.caducitat_passaport ? ` · ${L("caduca", "caduca")} ${dataCurta(c.caducitat_passaport)}` : "") : ""],
        [L("Adreça", "Dirección"), c.adreca]
      ];
      $("docClient").innerHTML = `<div class="fila entre"><h2 style="margin:0">🛂 ${L("Documentació i adreça", "Documentación y dirección")}</h2>
          <button class="mini" type="button" id="bEditaDoc">✎ ${L("Edita", "Editar")}</button></div>
        <p class="meta" style="margin:4px 0 10px">${L("Només la veu l'agència. Si el client ha omplert el formulari de viatgers, la pots passar d'allà amb «Passar a Anonta».",
          "Solo la ve la agencia. Si el cliente ha rellenado el formulario de viajeros, la puedes pasar desde allí con «Pasar a Anonta».")}</p>
        <dl class="kv">${res.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v || "—")}</dd></div>`).join("")}</dl>`;
      $("bEditaDoc").onclick = edita;
    };
    const edita = () => {
      $("docClient").innerHTML = `<h2>🛂 ${L("Documentació i adreça", "Documentación y dirección")}</h2>
        <form id="fDoc"><div class="graella">
          <div class="camp"><label>${L("Data de naixement", "Fecha de nacimiento")}</label><input name="naixement" type="date" value="${esc(c.naixement)}"></div>
          <div class="camp"><label>DNI</label><input name="dni" value="${esc(c.dni)}"></div>
          <div class="camp"><label>${L("Núm. passaport", "Nº pasaporte")}</label><input name="passaport" value="${esc(c.passaport)}"></div>
          <div class="camp"><label>${L("Caducitat del passaport", "Caducidad del pasaporte")}</label><input name="caducitat_passaport" type="date" value="${esc(c.caducitat_passaport)}"></div>
        </div>
        <div class="camp"><label>${L("Adreça", "Dirección")}</label><input name="adreca" value="${esc(c.adreca)}"></div>
        <div class="fila"><button class="boto" type="submit">${L("Desa", "Guardar")}</button><button class="boto sec" type="button" id="bCancelDoc">${L("Cancel·la", "Cancelar")}</button></div></form>`;
      $("bCancelDoc").onclick = pinta;
      $("fDoc").onsubmit = async e => {
        e.preventDefault();
        const d = Object.fromEntries(new FormData(e.target));
        const reg = { naixement: d.naixement || null, dni: d.dni.trim() || null, passaport: d.passaport.trim() || null,
                      caducitat_passaport: d.caducitat_passaport || null, adreca: d.adreca.trim() || null };
        const { error } = await sb.from("an_clients").update(reg).eq("id", c.id);
        if(error) return avis(errMsg(error), true);
        Object.assign(c, reg); avis(L("Desat ✓", "Guardado ✓")); pinta();
      };
    };
    pinta();
  };
})();

(function(){
  const APPS = () => ({
    anonta: {
      ico: "🧳", nom: "Anonta",
      desc: L("L'app de viatge per als teus clients: itinerari, serveis, documents i pagaments, amb el teu logo.",
              "La app de viaje para tus clientes: itinerario, servicios, documentos y pagos, con tu logo."),
      url: "#viatges"
    },
    formularis: {
      ico: "📝", nom: L("Formulari de viatgers", "Formulario de viajeros"),
      desc: L("Envia un enllaç per WhatsApp i el client t'omple el nom, el DNI, el passaport i l'adreça. Després ho passes a Anonta amb un clic.",
              "Envía un enlace por WhatsApp y el cliente te rellena el nombre, el DNI, el pasaporte y la dirección. Después lo pasas a Anonta con un clic."),
      url: "../admin.html"
    },
    itineraris: {
      ico: "🗺️", nom: L("Itineraris i pressupostos", "Itinerarios y presupuestos"),
      desc: L("Prepara la proposta dia a dia amb preus i opcionals. Quan el client l'accepta, la converteixes en viatge d'Anonta.",
              "Prepara la propuesta día a día con precios y opcionales. Cuando el cliente la acepta, la conviertes en viaje de Anonta."),
      url: "../itineraris/admin.html"
    }
  });

  function estatApp(k){
    const a = (A.apps || {})[k] || {};
    if(!a.actiu) return (A.pendents || []).includes(k) ? "pendent" : "no";
    if(k === "anonta" ? a.pla === "prova" && a.prova_fins : a.prova_fins) return diesFins(a.prova_fins) >= 0 ? "prova" : "acabada";
    return "activa";
  }

  window.vistaApps = function(){
    const apps = APPS();
    pantalla.innerHTML = `
      <h2 style="margin:0 0 6px">${L("Les meves apps", "Mis apps")}</h2>
      <p class="meta" style="margin:0 0 14px">${L("Totes funcionen amb el mateix correu i la mateixa contrasenya.", "Todas funcionan con el mismo correo y la misma contraseña.")}</p>
      ${Object.entries(apps).map(([k, a]) => {
        const e = estatApp(k), x = (A.apps || {})[k] || {};
        const xip = {
          activa: `<span class="xip verd">✓ ${L("Activa", "Activa")}</span>`,
          prova: `<span class="xip blau">🎁 ${L(`Prova: queden ${diesFins(x.prova_fins)} dies`, `Prueba: quedan ${diesFins(x.prova_fins)} días`)}</span>`,
          acabada: `<span class="xip coral">⏳ ${L("Prova acabada", "Prueba terminada")}</span>`,
          pendent: `<span class="xip blau">⌛ ${L("Sol·licitud enviada", "Solicitud enviada")}</span>`,
          no: ""
        }[e];
        const pla = e === "activa" ? blocPla(k, x) : "";
        const boto = (e === "activa" || e === "prova" || e === "acabada")
          ? `<a class="boto petit" href="${a.url}">${L("Obrir", "Abrir")} →</a>`
          : e === "pendent"
            ? `<p class="meta" style="margin:0">${L("Rebràs un correu quan estigui activada.", "Recibirás un correo cuando esté activada.")}</p>`
            : `<button class="boto petit" type="button" data-demana="${k}">🎁 ${L("Provar 30 dies gratis", "Probar 30 días gratis")}</button>`;
        return `<div class="targeta">
          <div class="fila entre" style="align-items:flex-start;gap:10px">
            <h2 style="margin:0">${a.ico} ${esc(a.nom)}</h2>${xip}</div>
          <p style="margin:8px 0 12px">${esc(a.desc)}</p>
          ${pla}
          ${boto}
          ${e === "activa" && (A.demanaBaixa || {})[k] ? blocBaixa(k) : ""}
        </div>`;
      }).join("")}
      <p class="ajuda">${L("Amb el pla anual pagues 10 mesos i en tens 12. Si tens les tres apps, també tens el descompte del pack. Per contractar una app o canviar de pla, escriu-nos a", "Con el plan anual pagas 10 meses y tienes 12. Si tienes las tres apps, también tienes el descuento del pack. Para contratar una app o cambiar de plan, escríbenos a")} <a href="mailto:admin@rimuviatges.com">admin@rimuviatges.com</a>.</p>`;
    pantalla.querySelectorAll("[data-demana]").forEach(b => b.onclick = () => demanar(b.dataset.demana, b));
    pantalla.querySelectorAll("[data-anual]").forEach(b => b.onclick = () => demanarAnual(b.dataset.anual, b));
    pantalla.querySelectorAll("[data-baixa]").forEach(b => b.onclick = () => demanarBaixa(b.dataset.baixa));
    pantalla.querySelectorAll("[data-nobaixa]").forEach(b => b.onclick = async () => {
      const { error } = await sb.rpc("ag_cancela_baixa", { p_app: b.dataset.nobaixa });
      if(error) return avis(errMsg(error), true);
      delete (A.demanaBaixa || {})[b.dataset.nobaixa];
      avis(L("Sol·licitud de baixa anul·lada. Continues tenint l'app.", "Solicitud de baja anulada. Sigues teniendo la app.")); vistaApps();
    });
    pantalla.querySelectorAll("[data-noanual]").forEach(b => b.onclick = async () => {
      const { error } = await sb.rpc("ag_cancela_anual", { p_app: b.dataset.noanual });
      if(error) return avis(errMsg(error), true);
      A.demanaAnual = (A.demanaAnual || []).filter(x => x !== b.dataset.noanual);
      avis(L("Sol·licitud anul·lada", "Solicitud anulada")); vistaApps();
    });
  };

  // ---- Baixa: l'agència la demana i l'administradora la fa efectiva ----
  function blocBaixa(k){
    if(A.agencia && A.agencia.id === "rimu") return "";
    const d = (A.demanaBaixa || {})[k];
    if(d) return `<div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--linia)"><span class="xip coral">⌛ ${L("Has demanat la baixa", "Has pedido la baja")}</span>
      <button class="mini" type="button" data-nobaixa="${k}">${L("M'ho he repensat", "Me lo he pensado mejor")}</button>
      <p class="meta" style="margin:6px 0 0">${L("Et confirmarem la data. Fins aleshores la pots continuar fent servir.", "Te confirmaremos la fecha. Hasta entonces la puedes seguir usando.")}</p></div>`;
    return `<div style="margin-top:12px;text-align:right"><button class="mini" type="button" data-baixa="${k}" style="opacity:.75">${L("Donar-me de baixa", "Darme de baja")}</button></div>`;
  }
  const MOTIUS = window.MOTIUS_BAIXA = () => [
    ["preu", L("El preu", "El precio")], ["no_ho_uso", L("No l'utilitzo prou", "No la uso lo suficiente")],
    ["falta", L("Li falta alguna cosa que necessito", "Le falta algo que necesito")], ["dificil", L("Em costa fer-la servir", "Me cuesta usarla")],
    ["altra_eina", L("Faig servir una altra eina", "Uso otra herramienta")], ["tanco", L("Deixo l'activitat o faig canvis a l'agència", "Dejo la actividad o hago cambios en la agencia")],
    ["altres", L("Altres", "Otros")]
  ];
  function demanarBaixa(k){
    const nom = APPS()[k].nom;
    modal(`<h2>${L("Donar-me de baixa", "Darme de baja")} · ${esc(nom)}</h2>
      <p class="meta" style="margin-top:0">${L("La baixa es fa efectiva al final del període que ja has pagat; fins aleshores la pots continuar fent servir. Després guardem les teves dades 30 dies, per si en vols una còpia.",
        "La baja se hace efectiva al final del periodo que ya has pagado; hasta entonces la puedes seguir usando. Después guardamos tus datos 30 días, por si quieres una copia.")}</p>
      <form id="fBaixa">
        <div class="camp"><label for="bxMotiu">${L("Per què marxes? (opcional)", "¿Por qué te vas? (opcional)")}</label>
          <select id="bxMotiu"><option value="">—</option>${MOTIUS().map(([v, t]) => `<option value="${v}">${t}</option>`).join("")}</select></div>
        <div class="camp"><label for="bxCom">${L("Ens vols dir alguna cosa més? (opcional)", "¿Nos quieres decir algo más? (opcional)")}</label><textarea id="bxCom" rows="3" maxlength="1000"></textarea></div>
        <div class="fila"><button class="boto perill" type="submit">${L("Demanar la baixa", "Pedir la baja")}</button><button class="boto sec" type="button" data-tanca>${L("Cancel·la", "Cancelar")}</button></div>
        <div class="error" id="bxErr"></div>
      </form>`, m => {
      m.querySelector("#fBaixa").onsubmit = async e => {
        e.preventDefault();
        const boto = m.querySelector("button[type=submit]"); boto.disabled = true;
        const motiu = m.querySelector("#bxMotiu").value, com = m.querySelector("#bxCom").value.trim();
        const { error } = await sb.rpc("ag_demanar_baixa", { p_app: k, p_motiu: motiu || null, p_comentari: com || null });
        if(error){ boto.disabled = false; m.querySelector("#bxErr").textContent = errMsg(error); return; }
        A.demanaBaixa = { ...(A.demanaBaixa || {}), [k]: { motiu, comentari: com, data: new Date().toISOString() } };
        const motiuTxt = (MOTIUS().find(x => x[0] === motiu) || [, "—"])[1];
        fetch("https://formsubmit.co/ajax/admin@rimuviatges.com", {
          method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify({ _subject: `Baixa: ${A.agencia.nom} vol donar-se de baixa de ${nom}`, _template: "table", _captcha: "false", _replyto: A.email,
            "Agència": A.agencia.nom, "Correu": A.email, "App": nom, "Motiu": motiuTxt, "Comentari": com || "—", "Gestiona-ho al panell": new URL("admin.html#agencies", location.href).href })
        }).catch(() => {});
        tancarModal();
        avis(L("Sol·licitud de baixa enviada. Et confirmarem la data.", "Solicitud de baja enviada. Te confirmaremos la fecha."));
        (location.hash || "").startsWith("#compte") && window.vistaCompte ? vistaCompte() : vistaApps();
      };
    });
  }

  // per a «El meu compte» (admin-compte.js)
  window.AN_BAIXA = { demanar: demanarBaixa, estat: estatApp, apps: APPS, provar: (k, b) => demanar(k, b) };

  // ---- Pla mensual o anual ----
  const MESOS = () => (window.TARIFES && TARIFES.mesosAny) || 10;
  const eur = n => (Math.round(n * 100) / 100).toLocaleString(LANG === "es" ? "es-ES" : "ca-ES", { minimumFractionDigits: Number.isInteger(Math.round(n * 100) / 100) ? 0 : 2, maximumFractionDigits: 2 }) + " €";
  const ivaTxt = () => A.tarifa === "agent" ? L(" + IVA", " + IVA") : L(" IVA inclòs", " IVA incluido");
  function preuMes(k, x){
    if(!window.TARIFES) return null;
    const T = TARIFES[A.tarifa === "agent" ? "agent" : "web"];
    const base = k === "anonta" ? T.anonta[x.pla === "basic" ? "basic" : "premium"]
      : k === "itineraris" ? T.itineraris[x.ia ? "premium" : "basic"] : T.formularis;
    // Amb les tres apps contractades (sense prova), descompte del pack
    const pack = ["anonta", "formularis", "itineraris"].every(a => estatApp(a) === "activa" && !(A.gratuites || []).includes(a));
    return pack ? base * (1 - (TARIFES.descomptePack || 0) / 100) : base;
  }
  function blocPla(k, x){
    if(A.agencia && A.agencia.id === "rimu") return "";
    if((A.gratuites || []).includes(k)) return `<p class="meta" style="margin:0 0 12px"><span class="xip blau">🎁 ${L("Gratuïta", "Gratuita")}</span></p>`;
    const m = preuMes(k, x);
    if(x.periode === "anual") return `<p class="meta" style="margin:0 0 12px">📅 <b>${L("Pla anual", "Plan anual")}</b>${m != null ? ` · ${eur(m * MESOS())}${L("/any", "/año")}${ivaTxt()}` : ""}${x.renova ? ` · ${L("renova el", "se renueva el")} ${dataCurta(x.renova)}` : ""}</p>`;
    const linia = `<p class="meta" style="margin:0 0 8px">${L("Pla mensual", "Plan mensual")}${m != null ? ` · ${eur(m)}${L("/mes", "/mes")}${ivaTxt()}` : ""}${x.renova ? ` · ${L("pròxim pagament", "próximo pago")} ${dataCurta(x.renova)}` : ""}</p>`;
    if((A.demanaAnual || []).includes(k)) return linia + `<p class="meta" style="margin:0 0 12px"><span class="xip blau">⌛ ${L("Has demanat passar al pla anual", "Has pedido pasar al plan anual")}</span>
      <button class="mini" type="button" data-noanual="${k}">${L("Anul·lar", "Anular")}</button></p>`;
    return linia + `<button class="boto sec petit" type="button" data-anual="${k}" style="margin:0 0 12px">📅 ${m != null
      ? L(`Passar al pla anual: ${eur(m * MESOS())}/any (2 mesos gratis)`, `Pasar al plan anual: ${eur(m * MESOS())}/año (2 meses gratis)`)
      : L("Passar al pla anual (2 mesos gratis)", "Pasar al plan anual (2 meses gratis)")}</button>`;
  }
  async function demanarAnual(k, boto){
    const nom = APPS()[k].nom, x = (A.apps || {})[k] || {}, m = preuMes(k, x);
    const preu = m != null ? ` (${eur(m * MESOS())}${ivaTxt()})` : "";
    if(!confirm(L(`Vols passar «${nom}» al pla anual${preu}? Pagues 10 mesos i en tens 12.\n\nEs paga per avançat i no es retorna si et dones de baixa abans; el pots fer servir fins que s'acabi l'any. Et contactarem per fer el pagament.`,
                  `¿Quieres pasar «${nom}» al plan anual${preu}? Pagas 10 meses y tienes 12.\n\nSe paga por adelantado y no se devuelve si te das de baja antes; puedes usarlo hasta que termine el año. Te contactaremos para hacer el pago.`))) return;
    boto.disabled = true;
    const { error } = await sb.rpc("ag_demanar_anual", { p_app: k });
    if(error && !/JA_ANUAL/.test(error.message)){ boto.disabled = false; return avis(errMsg(error), true); }
    A.demanaAnual = [...new Set([...(A.demanaAnual || []), k])];
    fetch("https://formsubmit.co/ajax/admin@rimuviatges.com", {
      method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({ _subject: `Pla anual: ${A.agencia.nom} vol passar ${nom} a anual`, _template: "table", _captcha: "false",
        "Agència": A.agencia.nom, "Correu": A.email, "App": nom, "Preu anual": m != null ? eur(m * MESOS()) + ivaTxt() : "", "Panell": new URL("admin.html#agencies", location.href).href })
    }).catch(() => {});
    avis(L("Sol·licitud enviada ✓ Et contactarem per fer el pagament.", "Solicitud enviada ✓ Te contactaremos para hacer el pago."));
    vistaApps();
  }

  async function demanar(k, boto){
    const nom = APPS()[k].nom;
    if(!confirm(L(`Vols provar «${nom}» gratis durant 30 dies? T'avisarem quan estigui activada.`,
                  `¿Quieres probar «${nom}» gratis durante 30 días? Te avisaremos cuando esté activada.`))) return;
    boto.disabled = true;
    const { error } = await sb.rpc("ag_demanar_app", { p_app: k });
    if(error && !/JA_SOLLICITAT/.test(error.message)){
      boto.disabled = false;
      return avis(/JA_TE_APP/.test(error.message) ? L("Ja tens aquesta app.", "Ya tienes esta app.") : errMsg(error), true);
    }
    A.pendents = [...new Set([...(A.pendents || []), k])];
    fetch("https://formsubmit.co/ajax/admin@rimuviatges.com", {
      method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({ _subject: `Nova sol·licitud: ${A.agencia.nom} vol provar ${nom}`, _template: "table", _captcha: "false",
        "Agència": A.agencia.nom, "Correu": A.email, "App": nom, "Aprova-ho al panell": new URL("admin.html#agencies", location.href).href })
    }).catch(() => {});
    avis(L("Sol·licitud enviada ✓", "Solicitud enviada ✓"));
    vistaApps();
  }
})();
