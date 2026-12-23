// Anonta · Pestanya «Agències» (només per a l'administradora): totes les agències i totes les apps en un sol lloc.
// Sol·licituds de prova de les tres apps, i per a cada agència l'estat d'Anonta, dels formularis i dels itineraris.
(function(){
  const URL_LOGOS = RIMU.SUPABASE_URL + "/storage/v1/object/public/logos-agencies/";
  const NOM_APP = () => ({ anonta: "🧳 Anonta", formularis: "📝 " + L("Formularis", "Formularios"), itineraris: "🗺️ " + L("Itineraris", "Itinerarios") });
  // Els preus del pla depenen de si l'agència és agent de Rimu (sense IVA) o de fora (IVA inclòs)
  const ESTATS = (tarifa = "agent") => {
    const web = tarifa === "web", P = (window.TARIFES && TARIFES[web ? "web" : "agent"].anonta) || { basic: 20, premium: 25 };
    const iva = web ? L(" IVA incl.", " IVA incl.") : "";
    return {
    anonta: {
      prova:   L("🎁 Mes de prova (logo propi i IA)", "🎁 Mes de prueba (logo propio e IA)"),
      basic:   L(`Bàsic · ${P.basic} €/mes${iva} (logo Anonta, sense IA)`, `Básico · ${P.basic} €/mes${iva} (logo Anonta, sin IA)`),
      premium: L(`Prèmium · ${P.premium} €/mes${iva} (logo propi i IA)`, `Prémium · ${P.premium} €/mes${iva} (logo propio e IA)`)
    },
    formularis: { prova: L("🎁 Mes de prova", "🎁 Mes de prueba"), activa: L("✓ Activa (ha pagat)", "✓ Activa (ha pagado)") },
    itineraris: { prova: L("🎁 Mes de prova", "🎁 Mes de prueba"), activa: L("✓ Activa (ha pagat)", "✓ Activa (ha pagado)") }
    };
  };
  let SOLS = [], AGS = [], COBR = { toca: [], oberts: [] }, CERCA = "";
  if(!document.getElementById("estilAgFila")) document.head.insertAdjacentHTML("beforeend", `<style id="estilAgFila">
    .agFila summary::-webkit-details-marker{display:none}
    .agFila[open] summary{border-bottom:1px solid var(--linia);margin-bottom:12px}
    #pestAg button{flex:1 1 auto}
  </style>`);

  window.comptarSollicituds = async function(){
    const { data } = await sb.rpc("ag_admin_sollicituds");
    const n = (data || []).length;
    const b = document.querySelector('#navPrincipal [data-vista="agencies"]');
    if(b) b.innerHTML = `🏢 ${L("Agències", "Agencias")}${n ? ` <span class="xip coral" style="margin-left:4px">${n}</span>` : ""}`;
  };

  window.vistaAgencies = async function(){
    pantalla.innerHTML = `<p class="meta">${L("Carregant…", "Cargando…")}</p>`;
    const [s, a, tf, us, cb] = await Promise.all([sb.rpc("ag_admin_sollicituds"), sb.rpc("ag_admin_agencies"), sb.rpc("ag_admin_tarifes"), sb.rpc("ag_admin_us"), sb.rpc("ag_admin_cobraments")]);
    COBR = cb.data || { toca: [], oberts: [] };
    if(s.error || a.error){ pantalla.innerHTML = `<div class="error">${esc(errMsg(s.error || a.error))}</div>`; return; }
    SOLS = s.data || []; AGS = a.data || [];
    const tarifes = new Map((tf.data || []).map(x => [x.id, x.tarifa]));
    AGS.forEach(x => x.tarifa = tarifes.get(x.id) || "web");
    const usos = new Map((us.data || []).map(x => [x.id, x]));
    AGS.forEach(x => x.us = usos.get(x.id));
    pantalla.innerHTML = `
      <h2 style="margin:0 0 14px">${L("Agències", "Agencias")}</h2>
      <div id="agResum"></div>
      <div class="targeta">
        <h2>🎁 ${L("Sol·licituds de prova", "Solicitudes de prueba")}</h2>
        <div id="solLlista">${SOLS.length ? "" : `<p class="meta" style="margin:0">${L("No n'hi ha cap de pendent.", "No hay ninguna pendiente.")}</p>`}</div>
        <div id="benvinguda" class="amagat"></div>
      </div>
      <div id="anualLlista"></div>
      <div class="camp" style="margin:6px 0 4px"><input id="agCerca" type="search" placeholder="🔎 ${L("Busca una agència pel nom o el correu", "Busca una agencia por el nombre o el correo")}" value="${esc(CERCA)}"></div>
      <div id="agLlista"></div>
      <p class="ajuda">${L("Cada agència només té les apps que hi surten activades. <b>Mes de prova</b>: pot crear coses fins a la data; després només pot mirar. <b>Activa</b> o un pla: sense data de final. <b>Donar de baixa</b>: ja no hi entra, però les dades es conserven. <b>Desactivar el compte</b> (a la fitxa de l'agència): 30 dies només pot mirar i després es tanca sol. A Anonta, el pla decideix la marca: <b>Bàsic</b> amb la marca Anonta; <b>Prova</b> i <b>Prèmium</b> amb el logo de l'agència. Al costat de cada pla hi surt el preu que li toca: d'agent sense IVA, o de fora amb IVA inclòs. A cada agència tries si veu els preus d'agent o els de fora (els de la web, amb IVA inclòs).",
        "Cada agencia solo tiene las apps que salen activadas. <b>Mes de prueba</b>: puede crear cosas hasta la fecha; después solo puede mirar. <b>Activa</b> o un plan: sin fecha de final. <b>Dar de baja</b>: ya no entra, pero los datos se conservan. <b>Desactivar la cuenta</b> (en la ficha de la agencia): 30 días solo puede mirar y después se cierra sola. En Anonta, el plan decide la marca: <b>Básico</b> con la marca Anonta; <b>Prueba</b> y <b>Prémium</b> con el logo de la agencia. Junto a cada plan sale el precio que le corresponde: de agente sin IVA, o de fuera con IVA incluido. En cada agencia eliges si ve los precios de agente o los de fuera (los de la web, con IVA incluido).")}</p>`;
    $("agCerca").oninput = e => { CERCA = e.target.value; pintaAgs(); };
    pintaResum(); pintaSols(); pintaAgs(); pintaAnuals();
  };

  // Agències que han demanat la baixa o passar alguna app al pla anual
  function pintaAnuals(){
    const motiu = v => { const m = (window.MOTIUS_BAIXA ? MOTIUS_BAIXA() : []).find(x => x[0] === v); return m ? m[1] : v; };
    const bx = AGS.flatMap(a => Object.entries(a.demana_baixa || {}).map(([k, d]) => ({ a, k, d })));
    const htmlBx = bx.length ? `<div class="targeta"><h2>👋 ${L("Volen donar-se de baixa", "Quieren darse de baja")}</h2>
      ${bx.map(({ a, k, d }) => `<div class="doc" style="flex-wrap:wrap"><div class="n"><b>${esc(a.nom)}</b>
          <span class="meta">${NOM_APP()[k]} · ${L("demanada el", "pedida el")} ${d.data ? new Date(d.data).toLocaleDateString(LANG === "es" ? "es-ES" : "ca-ES") : "—"}</span>
          ${d.motiu ? `<span class="meta" style="display:block">${L("Motiu", "Motivo")}: ${esc(motiu(d.motiu))}</span>` : ""}
          ${d.comentari ? `<span class="meta" style="display:block">«${esc(d.comentari)}»</span>` : ""}</div></div>`).join("")}
      <p class="meta" style="margin:8px 0 0">${L("Quan s'acabi el període que ja han pagat, obre la seva fitxa i tria «Donar de baixa» a l'app. La petició desapareix sola.",
        "Cuando termine el periodo que ya han pagado, abre su ficha y elige «Dar de baja» en la app. La petición desaparece sola.")}</p></div>` : "";
    const ll = AGS.flatMap(a => (a.demana_anual || []).map(k => ({ a, k })));
    $("anualLlista").innerHTML = htmlBx + (ll.length ? `<div class="targeta"><h2>📅 ${L("Volen passar al pla anual", "Quieren pasar al plan anual")}</h2>
      ${ll.map(({ a, k }) => `<div class="doc" style="flex-wrap:wrap"><div class="n"><b>${esc(a.nom)}</b><span class="meta">${NOM_APP()[k]}</span></div></div>`).join("")}
      <p class="meta" style="margin:8px 0 0">${L("Quan t'hagin pagat l'any, posa-hi «Anual» i la data de renovació a la seva fitxa, aquí sota. La petició desapareix sola.",
        "Cuando te hayan pagado el año, pon «Anual» y la fecha de renovación en su ficha, aquí abajo. La petición desaparece sola.")}</p></div>` : "");
  }

  function pintaSols(){
    if(!SOLS.length) return;
    $("solLlista").innerHTML = SOLS.map(s => `<div class="doc" style="align-items:flex-start;flex-wrap:wrap">
        ${s.logo_path ? `<img src="${esc(URL_LOGOS + s.logo_path)}" alt="" style="width:64px;height:64px;object-fit:contain;border:1px solid var(--linia);border-radius:10px;background:#fff">` : ""}
        <div class="n" style="min-width:180px"><b>${esc(s.nom)}</b>
          <span class="meta">${esc(s.email)} · ${new Date(s.created_at).toLocaleDateString(LANG === "es" ? "es-ES" : "ca-ES")}</span>
          <span class="xip blau">${L("Vol provar", "Quiere probar")}: ${NOM_APP()[s.app]}</span>
          ${s.agencia_existent ? `<span class="xip verd">${L("Ja és agència vostra: ", "Ya es agencia vuestra: ")}${esc(s.agencia_existent)}</span>` : `<span class="xip">${L("Agència nova", "Agencia nueva")}</span>`}</div>
        <div class="fila">
          <button class="boto petit" type="button" data-aprova="${s.id}">✓ ${L("Aprovar (30 dies de prova)", "Aprobar (30 días de prueba)")}</button>
          <button class="mini perill" type="button" data-rebutja="${s.id}">${L("Rebutjar", "Rechazar")}</button>
        </div></div>`).join("");
    $("solLlista").querySelectorAll("[data-aprova]").forEach(b => b.onclick = () => aprovar(b.dataset.aprova, b));
    $("solLlista").querySelectorAll("[data-rebutja]").forEach(b => b.onclick = async () => {
      const s = SOLS.find(x => x.id === b.dataset.rebutja);
      if(!confirm(L(`Rebutjar la sol·licitud de «${s.nom}» (${NOM_APP()[s.app]})?`, `¿Rechazar la solicitud de «${s.nom}» (${NOM_APP()[s.app]})?`))) return;
      const taula = s.app === "anonta" ? "an_sollicituds" : "sollicituds";
      const { error } = await sb.from(taula).update({ estat: "rebutjada" }).eq("id", s.id);
      if(error) return avis(errMsg(error), true);
      avis(L("Sol·licitud rebutjada", "Solicitud rechazada"));
      vistaAgencies(); comptarSollicituds();
    });
  }

  function filaApp(a, k){
    const x = a[k] || {}, est = ESTATS(a.tarifa)[k];
    const actual = !x.actiu ? "cap" : k === "anonta" ? x.pla : (x.prova_fins ? "prova" : "activa");
    const enProva = x.actiu && x.prova_fins && (k !== "anonta" || x.pla === "prova");
    const dies = enProva ? diesFins(x.prova_fins) : null;
    const senseComencar = enProva && a.us && !a.us.ha_entrat;
    const estatTxt = !x.actiu ? `<span class="xip">${L("No la té", "No la tiene")}</span>`
      : senseComencar ? `<span class="xip blau">${L("30 dies des que entri per primer cop", "30 días desde que entre por primera vez")}</span>`
      : enProva ? `<span class="xip ${dies >= 0 ? "blau" : "coral"}">${dies >= 0 ? L(`queden ${dies} dies`, `quedan ${dies} días`) : L("prova acabada", "prueba terminada")}</span>`
      : `<span class="xip verd">✓ ${L("Activa", "Activa")}</span>`;
    const unitat = { anonta: L("viatges", "viajes"), formularis: L("formularis", "formularios"), itineraris: L("itineraris", "itinerarios") }[k];
    // Ja contractada (activa i fora de prova): només un resum; es canvia a la fitxa › «📦 Pla»
    if(x.actiu && !enProva) return `<div class="doc" style="flex-wrap:wrap;align-items:center">
      <div class="n" style="min-width:150px"><b>${NOM_APP()[k]}</b><span class="meta">${x.n || 0} ${unitat}</span></div>
      ${estatTxt}${resumPla(a, k, x)}
    </div>`;
    const opcions = Object.entries(est).map(([v, n]) => `<option value="${v}"${v === actual ? " selected" : ""}>${n}</option>`).join("")
      + (a.id === "rimu" ? "" : `<option value="cap"${actual === "cap" ? " selected" : ""}>${x.actiu ? L("Donar de baixa", "Dar de baja") : L("— No la té —", "— No la tiene —")}</option>`);
    return `<div class="doc" style="flex-wrap:wrap;align-items:center">
      <div class="n" style="min-width:150px"><b>${NOM_APP()[k]}</b><span class="meta">${x.n || 0} ${unitat}</span></div>
      ${estatTxt}
      <select data-ag="${esc(a.id)}" data-app="${k}" data-abans="${actual}" style="width:auto">${opcions}</select>
      ${enProva ? `<button class="mini" type="button" data-mes30="${esc(a.id)}" data-app="${k}" data-fins="${x.prova_fins}">+30 ${L("dies", "días")}</button>` : ""}
      ${x.actiu && !enProva ? filaPeriode(a, k, x) : ""}
    </div>`;
  }

  // Resum del pla contractat (sense desplegables): pla, mensual/anual, pròxim pagament i avisos
  function resumPla(a, k, x){
    if((a.gratuites || []).includes(k)) return `<span class="xip blau">🎁 ${L("Gratuïta", "Gratuita")}</span>`;
    const anual = x.periode === "anual", dies = x.renova ? diesFins(x.renova) : null;
    const pla = k === "anonta" ? (x.pla === "basic" ? L("Bàsic", "Básico") : L("Prèmium", "Prémium")) + " · " : "";
    const quan = x.renova ? ` · ${anual ? L("renova el", "renueva el") : L("pròxim pagament", "próximo pago")} ${dataCurta(x.renova)}` : "";
    const avisRen = x.renova == null ? "" : dies < 0 ? ` <span class="xip coral">⚠️ ${L("Venciment passat", "Vencimiento pasado")}</span>`
      : dies <= 15 ? ` <span class="xip coral">⏳ ${L(`Queden ${dies} dies`, `Quedan ${dies} días`)}</span>` : "";
    const demana = (a.demana_anual || []).includes(k) ? ` <span class="xip coral">📅 ${L("Vol passar a anual", "Quiere pasar a anual")}</span>` : "";
    return `<span class="meta" style="flex-basis:100%;margin-top:2px">${pla}${anual ? L("Anual", "Anual") : L("Mensual", "Mensual")}${quan}${avisRen}${demana}</span>`;
  }

  // Mensual o anual, i quan li toca pagar o renovar
  function filaPeriode(a, k, x){
    const anual = x.periode === "anual", dies = x.renova ? diesFins(x.renova) : null;
    const avisRen = x.renova == null ? "" : dies < 0 ? `<span class="xip coral">⚠️ ${L("Venciment passat", "Vencimiento pasado")}</span>`
      : dies <= 15 ? `<span class="xip coral">⏳ ${L(`Queden ${dies} dies`, `Quedan ${dies} días`)}</span>` : "";
    const demana = (a.demana_anual || []).includes(k) ? `<span class="xip coral">📅 ${L("Vol passar a anual", "Quiere pasar a anual")}</span>` : "";
    return `<div class="fila" style="flex-basis:100%;gap:8px;align-items:center;margin-top:4px">
      <select data-per="${esc(a.id)}" data-app="${k}" style="width:auto">
        <option value="mensual"${anual ? "" : " selected"}>${L("Paga cada mes", "Paga cada mes")}</option>
        <option value="anual"${anual ? " selected" : ""}>📅 ${L("Paga l'any (10 mesos)", "Paga el año (10 meses)")}</option></select>
      <label class="meta" style="display:flex;gap:6px;align-items:center;margin:0">${anual ? L("Renova el", "Renueva el") : L("Pròxim pagament", "Próximo pago")}
        <input type="date" data-ren="${esc(a.id)}" data-app="${k}" value="${esc(x.renova || "")}" style="width:auto"></label>
      ${avisRen}${demana}</div>`;
  }

  // Resum de com l'està fent servir: si ha entrat, quan, i què ha creat
  function resumUs(a){
    const u = a.us; if(!u) return "";
    const quan = d => {
      if(!d) return "";
      const dies = Math.floor((Date.now() - new Date(d)) / 864e5);
      return dies <= 0 ? L("avui", "hoy") : dies === 1 ? L("ahir", "ayer") : L(`fa ${dies} dies`, `hace ${dies} días`);
    };
    let estat;
    if(!u.te_compte) estat = `<span class="xip coral">⚠️ ${L("Encara no ha creat la contrasenya", "Todavía no ha creado la contraseña")}</span>`;
    else if(!u.ha_entrat) estat = `<span class="xip coral">⚠️ ${L("Encara no ha entrat mai", "Todavía no ha entrado nunca")}</span>`;
    else estat = `<span class="xip ${u.viatges ? "verd" : "blau"}">👤 ${L("Última entrada", "Última entrada")}: ${quan(u.ultima_entrada)}</span>`;
    if(a.id !== "rimu" && (!u.te_compte || !u.ha_entrat) && (a.usuaris || []).length)
      estat += ` <button class="mini" type="button" data-recorda="${esc(a.id)}">✉️ ${L("Enviar-li un recordatori", "Enviarle un recordatorio")}</button>`;
    const xifres = [
      [u.viatges, L(`${u.viatges} viatges (${u.publicats} publicats)`, `${u.viatges} viajes (${u.publicats} publicados)`)],
      [u.clients, L(`${u.clients} clients (${u.clients_app} han entrat a l'app)`, `${u.clients} clientes (${u.clients_app} han entrado en la app)`)],
      [u.documents, L(`${u.documents} documents`, `${u.documents} documentos`)],
      [u.missatges, L(`${u.missatges} missatges`, `${u.missatges} mensajes`)],
      [u.formularis, L(`${u.formularis} formularis`, `${u.formularis} formularios`)],
      [u.itineraris, L(`${u.itineraris} itineraris`, `${u.itineraris} itinerarios`)]
    ].filter(x => x[0]).map(x => x[1]);
    const canvi = u.ultim_canvi ? ` · ${L("Últim canvi en un viatge", "Último cambio en un viaje")}: ${quan(u.ultim_canvi)}` : "";
    const res = u.te_compte && u.ha_entrat && !xifres.length ? L("Encara no ha creat res.", "Todavía no ha creado nada.") : xifres.join(" · ");
    return `<div style="margin:0 0 10px;padding:10px 12px;border-radius:10px;background:var(--fons, #f6f7f9)">
      <div class="fila" style="gap:8px;align-items:center;flex-wrap:wrap">${estat}</div>
      ${res || canvi ? `<div class="meta" style="margin-top:6px">📊 ${res}${canvi}</div>` : ""}
      <div data-recbenv="${esc(a.id)}"></div></div>`;
  }

  // ---- Estat de cada agència (per a les pestanyes) ----
  const APPS_K = ["anonta", "formularis", "itineraris"];
  const enProvaApp = (a, k) => { const x = a[k] || {}; return x.actiu && x.prova_fins && (k !== "anonta" || x.pla === "prova"); };
  function estatAg(a){
    const actives = APPS_K.filter(k => (a[k] || {}).actiu);
    if(a.desactivada_fins) return "desactivada";
    if(!actives.length) return "baixa";
    if(actives.some(k => !enProvaApp(a, k))) return "paga";
    return actives.some(k => diesFins(a[k].prova_fins) >= 0) ? "prova" : "acabada";
  }
  // Coses que demanen la teva atenció (com més pes, més amunt)
  function atencio(a){
    const r = [], u = a.us || {};
    if(a.desactivada_fins) r.push([4, "coral", `⏸️ ${L("Desactivada · es tanca el", "Desactivada · se cierra el")} ${dataCurta(a.desactivada_fins)}`]);
    Object.keys(a.demana_baixa || {}).forEach(k => r.push([5, "coral", `👋 ${L("Vol la baixa", "Quiere la baja")} · ${NOM_APP()[k]}`]));
    (a.demana_anual || []).forEach(k => r.push([4, "coral", `📅 ${L("Vol l'anual", "Quiere el anual")} · ${NOM_APP()[k]}`]));
    if(a.id !== "rimu"){
      if(a.us && !u.te_compte) r.push([3, "coral", `⚠️ ${L("Sense contrasenya", "Sin contraseña")}`]);
      else if(a.us && !u.ha_entrat) r.push([3, "coral", `⚠️ ${L("No ha entrat mai", "No ha entrado nunca")}`]);
      else if(a.us && estatAg(a) === "prova" && !u.viatges && !u.formularis && !u.itineraris) r.push([2, "blau", `💤 ${L("No ha creat res", "No ha creado nada")}`]);
    }
    APPS_K.forEach(k => {
      const x = a[k] || {}; if(!x.actiu) return;
      if(enProvaApp(a, k)){
        if(a.us && !a.us.ha_entrat) return;
        const d = diesFins(x.prova_fins);
        if(d < 0) r.push([1, "coral", `⏳ ${NOM_APP()[k]}: ${L("prova acabada", "prueba terminada")}`]);
        else if(d <= 7) r.push([2, "coral", `⏳ ${NOM_APP()[k]}: ${L(`queden ${d} dies`, `quedan ${d} días`)}`]);
      }else if(x.renova){
        const d = diesFins(x.renova);
        if(d < 0) r.push([3, "coral", `💶 ${NOM_APP()[k]}: ${L("venciment passat", "vencimiento pasado")}`]);
        else if(d <= 15) r.push([2, "coral", `💶 ${NOM_APP()[k]}: ${L(`venç en ${d} dies`, `vence en ${d} días`)}`]);
      }
    });
    return r.sort((x, y) => y[0] - x[0]);
  }
  // Data més propera (prova o pagament) per desempatar
  const dataPropera = a => Math.min(...APPS_K.map(k => { const x = a[k] || {}; if(!x.actiu) return 1e9; const d = enProvaApp(a, k) ? x.prova_fins : x.renova; return d ? diesFins(d) : 1e9; }));
  // Resum curt de les apps per a la línia compacta
  function resumApps(a){
    return APPS_K.filter(k => (a[k] || {}).actiu).map(k => {
      const x = a[k], ic = NOM_APP()[k].split(" ")[0];
      if(enProvaApp(a, k) && a.us && !a.us.ha_entrat) return `${ic} ${L("prova (encara no ha començat)", "prueba (aún no ha empezado)")}`;
      if(enProvaApp(a, k)){ const d = diesFins(x.prova_fins); return `${ic} ${d >= 0 ? L(`prova (${d} d)`, `prueba (${d} d)`) : L("prova acabada", "prueba terminada")}`; }
      if(k === "anonta") return `${ic} ${x.pla === "basic" ? L("Bàsic", "Básico") : L("Prèmium", "Prémium")}${x.periode === "anual" ? " · " + L("anual", "anual") : ""}`;
      return `${ic} ${L("activa", "activa")}${x.periode === "anual" ? " · " + L("anual", "anual") : ""}`;
    }).join(" · ") || L("Cap app activa", "Ninguna app activa");
  }
  let PEST = null;
  const OBERTES = new Set();
  const PESTANYES = () => [["prova", "🎁 " + L("En prova", "En prueba")], ["paga", "💶 " + L("Paguen", "Pagan")], ["acabada", "⏳ " + L("Prova acabada", "Prueba terminada")], ["desactivada", "⏸️ " + L("Desactivades", "Desactivadas")], ["baixa", "🚪 " + L("Baixes", "Bajas")]];

  // ---- Resum a dalt: quantes n'hi ha de cada, quant cobres al mes i què tens pendent ----
  function preuMesBase(a, k){
    if(!window.TARIFES) return 0;
    const x = a[k] || {}, web = a.tarifa !== "agent", T = TARIFES[web ? "web" : "agent"];
    let p = k === "anonta" ? T.anonta[x.pla === "basic" ? "basic" : "premium"] : k === "itineraris" ? T.itineraris[x.ia ? "premium" : "basic"] : T.formularis;
    if(web) p = p / 1.21;                                     // sempre sense IVA
    if(x.periode === "anual") p = p * (TARIFES.mesosAny || 10) / 12;
    return p;
  }
  function pintaResum(){
    const n = {}; AGS.filter(a => a.id !== "rimu").forEach(a => n[estatAg(a)] = (n[estatAg(a)] || 0) + 1);
    let mes = 0;
    AGS.filter(a => a.id !== "rimu" && !a.desactivada_fins).forEach(a => {
      const pag = APPS_K.filter(k => (a[k] || {}).actiu && !enProvaApp(a, k) && !(a.gratuites || []).includes(k));
      const pack = pag.length === 3 ? 1 - ((window.TARIFES && TARIFES.descomptePack) || 0) / 100 : 1;
      mes += pag.reduce((s, k) => s + preuMesBase(a, k), 0) * pack;
    });
    const toca = new Set((COBR.toca || []).map(x => x.agencia_id + x.renova)).size;
    const pend = (COBR.oberts || []).filter(p => p.estat === "pendent"), pagats = (COBR.oberts || []).filter(p => p.estat === "pagat");
    const eurR = v => (Math.round(v * 100) / 100).toLocaleString(LANG === "es" ? "es-ES" : "ca-ES", { maximumFractionDigits: 0 }) + " €";
    const caixa = (ic, num, txt, coral) => `<div style="flex:1 1 120px;padding:10px 12px;border-radius:10px;background:${coral ? "var(--coral-clar, #fdecea)" : "var(--fons, #f6f7f9)"}"><div style="font-size:1.3em;font-weight:700">${ic} ${num}</div><div class="meta">${txt}</div></div>`;
    $("agResum").innerHTML = `<div class="targeta"><div class="fila" style="gap:8px;flex-wrap:wrap">
      ${caixa("🎁", n.prova || 0, L("en prova", "en prueba"))}
      ${caixa("💶", n.paga || 0, L("paguen", "pagan"))}
      ${caixa("⏳", n.acabada || 0, L("prova acabada", "prueba terminada"), n.acabada)}
      ${n.desactivada ? caixa("⏸️", n.desactivada, L("desactivades", "desactivadas"), true) : ""}
      ${caixa("📈", eurR(mes), L("al mes, sense IVA", "al mes, sin IVA"))}
      ${caixa("🔗", toca, L("toca enviar l'enllaç", "toca enviar el enlace"), toca)}
      ${caixa("⌛", pend.length, L("pendents de pagar", "pendientes de pago"), pend.some(p => (Date.now() - new Date(p.created_at)) / 864e5 >= 2))}
      ${pagats.length ? caixa("✅", pagats.length, L("per confirmar", "por confirmar"), true) : ""}
    </div></div>`;
  }

  function pintaAgs(){
    const grups = {}; AGS.forEach(a => (grups[estatAg(a)] = grups[estatAg(a)] || []).push(a));
    if(!PEST || !(grups[PEST] || []).length) PEST = (PESTANYES().find(([k]) => (grups[k] || []).length) || ["prova"])[0];
    const cerca = CERCA.trim().toLowerCase();
    const coincideix = a => [a.nom, a.id, a.email_avis, a.fact_rao, a.whatsapp, ...(a.usuaris || [])].some(v => v && String(v).toLowerCase().includes(cerca));
    const llista = (cerca ? AGS.filter(coincideix) : (grups[PEST] || [])).slice().sort((x, y) =>
      (x.id === "rimu") - (y.id === "rimu")
      || atencio(y).reduce((s, v) => s + v[0], 0) - atencio(x).reduce((s, v) => s + v[0], 0)
      || dataPropera(x) - dataPropera(y) || x.nom.localeCompare(y.nom));
    $("agLlista").innerHTML = `
      <nav class="pestanyes" id="pestAg" style="margin:4px 0 12px;flex-wrap:wrap">
        ${PESTANYES().map(([k, t]) => { const n = (grups[k] || []).length, av = (grups[k] || []).some(a => atencio(a).some(v => v[0] >= 3));
          return `<button type="button" data-pest="${k}" class="${k === PEST && !cerca ? "actiu" : ""}">${t} <span class="xip${av ? " coral" : ""}" style="margin-left:4px">${n}</span></button>`; }).join("")}
      </nav>
      ${llista.length ? llista.map(a => {
        const at = atencio(a);
        return `<details class="targeta agFila" data-agid="${esc(a.id)}" style="padding:0"${OBERTES.has(a.id) ? " open" : ""}>
          <summary style="list-style:none;cursor:pointer;padding:14px 16px;display:flex;gap:12px;align-items:center">
            ${a.logo_url ? `<img src="${esc(a.logo_url)}" alt="" style="width:40px;height:40px;object-fit:contain;border:1px solid var(--linia);border-radius:8px;background:#fff;flex:none">` : `<span style="width:40px;height:40px;border-radius:8px;background:var(--fons, #f1f3f6);display:grid;place-items:center;flex:none">🏢</span>`}
            <span style="flex:1;min-width:0">
              <b style="display:block">${esc(a.nom)}${a.id === "rimu" ? ` <span class="meta">(${L("la teva", "la tuya")})</span>` : ""}</b>
              <span class="meta" style="display:block">${resumApps(a)}</span>
              ${at.length ? `<span style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">${at.map(([, c, t]) => `<span class="xip ${c}">${t}</span>`).join("")}</span>` : ""}
            </span>
            <span class="meta agFletxa" style="flex:none">▾</span>
          </summary>
          <div style="padding:0 16px 14px">
            <div class="fila" style="gap:12px;align-items:center;margin-bottom:8px">
              <span class="meta" style="flex:1">${esc((a.usuaris || []).join(", ") || L("sense usuaris", "sin usuarios"))}</span>
              <label class="meta" style="display:flex;flex-direction:column;gap:2px">${L("Preus", "Precios")}
                <select data-tarifa="${esc(a.id)}" style="width:auto">
                  <option value="agent"${a.tarifa === "agent" ? " selected" : ""}>${L("Agent de Rimu", "Agente de Rimu")}</option>
                  <option value="web"${a.tarifa === "web" ? " selected" : ""}>${L("De fora (IVA inclòs)", "De fuera (IVA incluido)")}</option>
                </select></label>
            </div>
            ${resumUs(a)}
            ${APPS_K.map(k => filaApp(a, k)).join("")}
            ${APPS_K.some(k => (a[k] || {}).actiu && !enProvaApp(a, k)) ? `<p class="meta" style="margin:6px 0 0">${L("Per canviar el pla, si paga cada mes o l'any, la data o donar-la de baixa, ves a la pestanya «📦 Pla» d'aquí sota.", "Para cambiar el plan, si paga cada mes o el año, la fecha o darla de baja, ve a la pestaña «📦 Plan» de aquí abajo.")}</p>` : ""}
          </div>
        </details>`; }).join("") : `<p class="meta">${L("No n'hi ha cap.", "No hay ninguna.")}</p>`}`;
    $("pestAg").querySelectorAll("[data-pest]").forEach(b => b.onclick = () => { PEST = b.dataset.pest; CERCA = ""; if($("agCerca")) $("agCerca").value = ""; pintaAgs(); });
    $("agLlista").querySelectorAll("details.agFila").forEach(d => d.addEventListener("toggle", () => {
      d.open ? OBERTES.add(d.dataset.agid) : OBERTES.delete(d.dataset.agid);
      d.querySelector(".agFletxa").textContent = d.open ? "▴" : "▾";
    }));
    $("agLlista").querySelectorAll("details.agFila[open] .agFletxa").forEach(f => f.textContent = "▴");
    lligaAgs();
  }

  // Botons i desplegables de dins de cada fitxa
  function lligaAgs(){
    $("agLlista").querySelectorAll("[data-recorda]").forEach(b => b.onclick = () => {
      const a = AGS.find(x => x.id === b.dataset.recorda);
      const app = ["anonta", "formularis", "itineraris"].find(k => (a[k] || {}).actiu) || "anonta";
      benvinguda({ nom: a.nom, email: a.usuaris[0], app, idioma: "es", fins: (a[app] || {}).prova_fins || null,
                   recorda: true, dins: $("agLlista").querySelector(`[data-recbenv="${CSS.escape(a.id)}"]`) });
    });
    $("agLlista").querySelectorAll("select[data-tarifa]").forEach(sel => sel.onchange = async () => {
      const a = AGS.find(x => x.id === sel.dataset.tarifa);
      const { error } = await sb.rpc("ag_canviar_tarifa", { p_agencia: a.id, p_tarifa: sel.value });
      if(error){ sel.value = a.tarifa; return avis(errMsg(error), true); }
      a.tarifa = sel.value;
      pintaAgs();
      avis(sel.value === "agent" ? L(`«${a.nom}» veurà els preus d'agent ✓`, `«${a.nom}» verá los precios de agente ✓`) : L(`«${a.nom}» veurà els preus de fora ✓`, `«${a.nom}» verá los precios de fuera ✓`));
    });
    $("agLlista").querySelectorAll("select[data-ag]").forEach(sel => sel.onchange = async () => {
      const a = AGS.find(x => x.id === sel.dataset.ag), k = sel.dataset.app, nou = sel.value, abans = sel.dataset.abans;
      const nomApp = NOM_APP()[k];
      const msg = nou === "cap"
        ? L(`Donar de baixa «${a.nom}» de ${nomApp}? Ja no hi podrà entrar. Les dades es conserven i la pots tornar a activar quan vulguis.`,
            `¿Dar de baja «${a.nom}» de ${nomApp}? Ya no podrá entrar. Los datos se conservan y la puedes volver a activar cuando quieras.`)
        : nou === "prova"
          ? L(`Posar ${nomApp} de «${a.nom}» en mes de prova (30 dies des d'avui)?`, `¿Poner ${nomApp} de «${a.nom}» en mes de prueba (30 días desde hoy)?`)
          : L(`Activar ${nomApp} per a «${a.nom}» sense data de final?`, `¿Activar ${nomApp} para «${a.nom}» sin fecha de final?`);
      if(!confirm(msg)){ sel.value = abans; return; }
      const { error } = await sb.rpc("ag_canviar_app", { p_agencia: a.id, p_app: k, p_estat: nou, p_fins: null });
      if(error){ sel.value = abans; return avis(errMsg(error), true); }
      avis(nou === "cap" ? L("Donada de baixa", "Dada de baja") : L("Canviat ✓", "Cambiado ✓"));
      vistaAgencies();
    });
    const desaPeriode = async (agId, k) => {
      const per = $("agLlista").querySelector(`select[data-per="${CSS.escape(agId)}"][data-app="${k}"]`);
      const ren = $("agLlista").querySelector(`input[data-ren="${CSS.escape(agId)}"][data-app="${k}"]`);
      let data = ren.value || null;
      const a = AGS.find(x => x.id === agId), abans = a[k] || {};
      // En passar a anual sense data, proposa la renovació d'aquí a un any
      if(per.value === "anual" && abans.periode !== "anual" && !data){
        const d = new Date(); d.setFullYear(d.getFullYear() + 1);
        data = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
      }
      const { error } = await sb.rpc("ag_canviar_periode", { p_agencia: agId, p_app: k, p_periode: per.value, p_renova: data });
      if(error) return avis(errMsg(error), true);
      avis(per.value === "anual" ? L("Pla anual desat ✓", "Plan anual guardado ✓") : L("Desat ✓", "Guardado ✓"));
      vistaAgencies();
    };
    $("agLlista").querySelectorAll("select[data-per]").forEach(sel => sel.onchange = () => desaPeriode(sel.dataset.per, sel.dataset.app));
    $("agLlista").querySelectorAll("input[data-ren]").forEach(inp => inp.onchange = () => desaPeriode(inp.dataset.ren, inp.dataset.app));
    $("agLlista").querySelectorAll("[data-mes30]").forEach(b => b.onclick = async () => {
      const avui = AN.avui(), base = new Date(((b.dataset.fins && b.dataset.fins > avui) ? b.dataset.fins : avui) + "T12:00:00");
      base.setDate(base.getDate() + 30);
      const fins = `${base.getFullYear()}-${String(base.getMonth()+1).padStart(2,"0")}-${String(base.getDate()).padStart(2,"0")}`;
      const { error } = await sb.rpc("ag_canviar_app", { p_agencia: b.dataset.mes30, p_app: b.dataset.app, p_estat: "prova", p_fins: fins });
      if(error) return avis(errMsg(error), true);
      avis(L(`Prova allargada fins al ${dataCurta(fins)} ✓`, `Prueba alargada hasta el ${dataCurta(fins)} ✓`));
      vistaAgencies();
    });
  }

  // Colors principals del logo (per vestir l'app de l'agència amb els seus colors)
  function colorsDelLogo(src){
    return new Promise(resolve => {
      const img = new Image(); img.crossOrigin = "anonymous";
      img.onload = () => {
        try{
          const c = document.createElement("canvas"), n = 80; c.width = n; c.height = n;
          const x = c.getContext("2d"); x.drawImage(img, 0, 0, n, n);
          const px = x.getImageData(0, 0, n, n).data, cubs = {};
          for(let i = 0; i < px.length; i += 4){
            const [r, g, b, a] = [px[i], px[i+1], px[i+2], px[i+3]];
            if(a < 128) continue;
            const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
            if(mx > 235 && mn > 235) continue;
            if(mx - mn < 25 && mx > 60) continue;
            const k = [r >> 5, g >> 5, b >> 5].join(",");
            (cubs[k] = cubs[k] || { n: 0, r: 0, g: 0, b: 0 }).n++;
            cubs[k].r += r; cubs[k].g += g; cubs[k].b += b;
          }
          const llista = Object.values(cubs).sort((a, b) => b.n - a.n).map(c => [c.r / c.n, c.g / c.n, c.b / c.n]);
          if(!llista.length) return resolve({});
          const dist = (a, b) => Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]);
          const lum = c => (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;
          let prin = llista[0];
          while(lum(prin) > 0.55) prin = prin.map(v => v * 0.85);
          const acc = llista.find(c => dist(c, llista[0]) > 90) || prin;
          const hex = c => "#" + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("").toUpperCase();
          const fosc = c => c.map(v => v * 0.78), clar = c => c.map(v => v + (255 - v) * 0.9);
          resolve({ color: hex(prin), color_fosc: hex(fosc(prin)), color_clar: hex(clar(prin)), accent: hex(acc), accent_clar: hex(clar(acc)) });
        }catch(e){ resolve({}); }
      };
      img.onerror = () => resolve({});
      img.src = src + (src.includes("?") ? "&" : "?") + "v=" + Date.now();
    });
  }

  async function aprovar(id, boto){
    const s = SOLS.find(x => x.id === id); if(!s) return;
    if(!confirm(s.agencia_existent
      ? L(`Activar ${NOM_APP()[s.app]} per a «${s.agencia_existent}» amb 30 dies de prova?`, `¿Activar ${NOM_APP()[s.app]} para «${s.agencia_existent}» con 30 días de prueba?`)
      : L(`Crear l'agència «${s.nom}» amb ${NOM_APP()[s.app]} i 30 dies de prova?`, `¿Crear la agencia «${s.nom}» con ${NOM_APP()[s.app]} y 30 días de prueba?`))) return;
    boto.disabled = true; boto.textContent = L("Creant…", "Creando…");
    const colors = s.logo_path ? await colorsDelLogo(URL_LOGOS + s.logo_path) : {};
    const { error } = await sb.rpc(s.app === "anonta" ? "an_aprovar_sollicitud" : "aprovar_sollicitud", { p_id: id, p_colors: colors });
    if(error){
      avis(/JA_TE_APP/.test(error.message) ? L("Aquesta agència ja té l'app.", "Esta agencia ya tiene la app.") : L("No s'ha pogut aprovar: ", "No se ha podido aprobar: ") + error.message, true);
      boto.disabled = false; boto.textContent = "✓ " + L("Aprovar (30 dies de prova)", "Aprobar (30 días de prueba)");
      return;
    }
    const s2 = { ...s };
    await vistaAgencies();
    comptarSollicituds();
    benvinguda(s2);
  }

  // Missatge per enviar a l'agència quan ja té l'app activada (tothom entra pel panell d'Anonta)
  function benvinguda(s){
    const fins = s.fins ? new Date(s.fins + "T12:00:00") : new Date(); if(!s.fins) fins.setDate(fins.getDate() + 30);
    const url = new URL("admin.html", location.href).href.split("?")[0].split("#")[0];
    const es = s.idioma ? s.idioma !== "ca" : true;
    const data = fins.toLocaleDateString(es ? "es-ES" : "ca-ES");
    const app = { anonta: "Anonta", formularis: es ? "el formulario de datos de viajeros" : "el formulari de dades de viatgers",
                  itineraris: es ? "los itinerarios y presupuestos" : "els itineraris i pressupostos" }[s.app];
    const text = s.agencia_existent
      ? (es ? `¡Hola! Ya tienes activado ${app} para ${s.agencia_existent} en Anonta. Entra en tu panel con el mismo correo y la misma contraseña de siempre:\n${url}#apps\n\n`
              + `Tu prueba gratuita dura hasta el ${data}. Si tienes cualquier duda, responde a este correo o escríbenos desde anonta.es.\n\nUn saludo,\nEl equipo de Anonta`
            : `Hola! Ja tens activat ${app} per a ${s.agencia_existent} a Anonta. Entra al teu panell amb el mateix correu i la mateixa contrasenya de sempre:\n${url}#apps\n\n`
              + `La teva prova gratuïta dura fins al ${data}. Si tens qualsevol dubte, respon aquest correu o escriu-nos des d'anonta.es.\n\nUna abraçada,\nL'equip d'Anonta`)
      : es
        ? `¡Hola! Ya tienes listo el espacio de ${s.nom} en Anonta${s.app === "anonta" ? ", con" : `, con ${app},`} tu logo y tus colores. 🎉\n\n`
          + `Para entrar:\n`
          + `1. Ve a: ${url}\n`
          + `2. Escribe tu correo (${s.email}) y la contraseña que quieras, y pulsa «¿Primera vez? Crear la contraseña».\n`
          + `3. Te llegará un correo para confirmar la cuenta: confírmala y vuelve a entrar.\n\n`
          + `Si algún día no recuerdas la contraseña, pulsa «He olvidado la contraseña» en la misma pantalla.\n\n`
          + `Desde el panel, en «Mis apps», también puedes probar nuestras otras apps.\n\n`
          + `Tu prueba gratuita es de 30 días y empieza a contar el día que entres por primera vez. Si tienes cualquier duda, responde a este correo o escríbenos desde anonta.es.\n\nUn saludo,\nEl equipo de Anonta`
        : `Hola! Ja tens a punt l'espai de ${s.nom} a Anonta${s.app === "anonta" ? ", amb" : `, amb ${app},`} el teu logo i els teus colors. 🎉\n\n`
          + `Per entrar-hi:\n`
          + `1. Ves a: ${url}\n`
          + `2. Escriu el teu correu (${s.email}) i la contrasenya que vulguis, i prem «Primer cop? Crear la contrasenya».\n`
          + `3. T'arribarà un correu per confirmar el compte: confirma'l i torna a entrar.\n\n`
          + `Si algun dia no recordes la contrasenya, prem «He oblidat la contrasenya» a la mateixa pantalla.\n\n`
          + `Des del panell, a «Les meves apps», també pots provar les nostres altres apps.\n\n`
          + `La teva prova gratuïta és de 30 dies i comença a comptar el dia que entris per primer cop. Si tens qualsevol dubte, respon aquest correu o escriu-nos des d'anonta.es.\n\nUna abraçada,\nL'equip d'Anonta`;
    const b = s.dins || $("benvinguda");
    b.innerHTML = `<div style="margin-top:12px;border-top:1px solid var(--linia);padding-top:12px">
      ${s.recorda ? `<div class="fila" style="align-items:center;gap:8px"><b style="flex:1">✉️ ${L("Recordatori per entrar a la prova", "Recordatorio para entrar en la prueba")}</b>
          <select id="selIdBenv" style="width:auto"><option value="es"${es ? " selected" : ""}>Castellano</option><option value="ca"${es ? "" : " selected"}>Català</option></select></div>`
        : `<div class="ok"><strong>${L("Fet!", "¡Hecho!")}</strong> ${L("Envia-li aquest missatge perquè hi pugui entrar:", "Envíale este mensaje para que pueda entrar:")}</div>`}
      <textarea id="tBenv" rows="12" style="margin-top:10px;font-size:13.5px">${esc(text)}</textarea>
      <div class="ajuda">${L("Si vols, el pots retocar abans d'enviar-lo.", "Si quieres, puedes retocarlo antes de enviarlo.")}</div>
      <div class="fila" style="margin-top:10px">
        <button class="boto petit" type="button" id="bCorreuBenv">✉️ ${L("Enviar per correu", "Enviar por correo")}</button>
        <button class="boto sec petit" type="button" id="bCopiaBenv">${L("Copiar el missatge", "Copiar el mensaje")}</button></div></div>`;
    b.classList.remove("amagat");
    const assumpte = s.recorda ? (es ? "Recordatorio: tu prueba de Anonta te está esperando" : "Recordatori: la teva prova d'Anonta t'està esperant")
      : es ? "Tu prueba de Anonta ya está lista" : "La teva prova d'Anonta ja està a punt";
    if(s.recorda) $("selIdBenv").onchange = e => benvinguda({ ...s, idioma: e.target.value });
    $("bCorreuBenv").onclick = () => {
      location.href = `mailto:${s.email.trim()}?subject=${encodeURIComponent(assumpte)}&body=${encodeURIComponent($("tBenv").value)}`;
    };
    $("bCopiaBenv").onclick = async () => {
      try{ await navigator.clipboard.writeText($("tBenv").value); avis(L("Copiat ✓", "Copiado ✓")); }catch{ avis(L("No s'ha pogut copiar.", "No se ha podido copiar."), true); }
    };
  }
})();
