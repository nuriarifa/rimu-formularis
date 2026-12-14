// Anonta · Agències noves: viatge d'exemple i llista de «Primers passos».
//  - El primer cop que entren, es crea un viatge d'exemple (Roma) a cada app que tenen en prova i on encara no han creat res:
//    a Anonta, als formularis (un formulari ja omplert) i als itineraris (un pressupost connectat amb el viatge).
//  - A dalt de «Viatges» surt la llista de passos, que es van marcant sols. Inclou com cobrar i com connectar
//    els formularis i els itineraris (o provar-los, si encara no els tenen).
(function(){
  if(DEMO) return;
  const ES_RIMU = () => A.agencia && A.agencia.id === "rimu";
  const clau = k => `anonta-primers-${k}-${(A.agencia && A.agencia.id) || ""}`;
  const llegeix = k => { try{ return localStorage.getItem(clau(k)); }catch{ return null; } };
  const desa = (k, v) => { try{ v == null ? localStorage.removeItem(clau(k)) : localStorage.setItem(clau(k), v); }catch{} };
  let ESTAT = null, OBERT = null;

  document.head.insertAdjacentHTML("beforeend", `<style>
    #primers .pas{display:flex;gap:10px;align-items:flex-start;padding:10px 0;border-top:1px solid var(--linia)}
    #primers .pas:first-of-type{border-top:0}
    #primers .marca{flex:none;width:24px;height:24px;border-radius:50%;border:2px solid var(--linia);display:grid;place-items:center;font-size:13px;margin-top:1px}
    #primers .pas.fet .marca{background:var(--verd, #2e8b57);border-color:var(--verd, #2e8b57);color:#fff}
    #primers .pas.fet .tit{text-decoration:line-through;opacity:.6}
    #primers .tit{font-weight:600;cursor:pointer}
    #primers .det{margin:6px 0 0}
    #primers .barra{height:8px;border-radius:99px;background:var(--linia);overflow:hidden;margin:8px 0 4px}
    #primers .barra > span{display:block;height:100%;background:var(--accent, var(--blau))}
  </style>`);

  // ---- 1) Viatge d'exemple: es demana un cop en entrar (el servidor decideix si cal) ----
  let sembrat = false;
  const prova0 = comprovarProva;
  comprovarProva = async function(){
    if(!sembrat && !ES_RIMU()){
      sembrat = true;
      try{
        const { data } = await sb.rpc("ag_exemple_inicial");
        // Primer cop que entra: la prova compta des d'avui
        if(data && data.primer){
          if(A.agencia && data.prova_an_fins) A.agencia.prova_fins = data.prova_an_fins;
          const ap = A.apps || {};
          if(ap.anonta && data.prova_an_fins) ap.anonta.prova_fins = data.prova_an_fins;
          if(ap.formularis && data.prova_fins) ap.formularis.prova_fins = data.prova_fins;
          if(ap.itineraris && data.prova_it_fins) ap.itineraris.prova_fins = data.prova_it_fins;
        }
      }catch(e){}
    }
    return prova0();
  };

  // ---- 2) Llista de primers passos, a dalt de «Viatges» ----
  const viatges0 = vistaViatges;
  vistaViatges = async function(){
    await viatges0();
    if(ES_RIMU() || A.nomesApps) return;
    const { data } = await sb.rpc("ag_primers_passos");
    const vista = location.hash.replace(/^#/, "").split("/")[0];
    if(!data || (vista && vista !== "viatges")) return;
    ESTAT = data;
    marcaExemple();
    pinta();
  };

  // En obrir el viatge d'exemple, el pas «Mira el viatge d'exemple» queda fet
  const viatge0 = vistaViatge;
  vistaViatge = async function(id, sub){
    if(ESTAT && id === ESTAT.exemple) desa("vist", "1");
    return viatge0(id, sub);
  };

  function marcaExemple(){
    if(!ESTAT.exemple) return;
    const b = pantalla.querySelector(`.llista-it[data-id="${ESTAT.exemple}"] .titol`);
    if(b && !b.querySelector(".xipEx")) b.insertAdjacentHTML("beforeend", ` <span class="xip blau xipEx">${L("Exemple", "Ejemplo")}</span>`);
  }

  const estatApp = k => {
    const a = (A.apps || {})[k] || {};
    if(!a.actiu) return (A.pendents || []).includes(k) ? "pendent" : "no";
    return "te";
  };

  function passos(){
    const e = ESTAT, P = [];
    if(e.exemple) P.push({
      id: "vist", fet: !!llegeix("vist") || e.viatges > 0,
      tit: L("Mira el viatge d'exemple", "Mira el viaje de ejemplo"),
      det: L("Hi tens un viatge a Roma ja preparat, amb vols, hotel, excursions, itinerari i pagaments. Obre'l i prem «Previsualitzar» per veure exactament què veurà el teu client a l'app.",
             "Tienes un viaje a Roma ya preparado, con vuelos, hotel, excursiones, itinerario y pagos. Ábrelo y pulsa «Previsualizar» para ver exactamente qué verá tu cliente en la app."),
      boto: [L("Obrir l'exemple", "Abrir el ejemplo"), () => ir("#viatge/" + e.exemple)]
    });
    P.push({
      id: "viatge", fet: e.viatges > 0,
      tit: L("Crea el teu primer viatge", "Crea tu primer viaje"),
      det: L("Amb «+ Nou viatge». Després hi afegeixes els serveis (vols, hotel, excursions…), l'itinerari dia a dia i els documents. Si tens el PDF d'una reserva, la IA t'omple el servei sola.",
             "Con «+ Nuevo viaje». Después le añades los servicios (vuelos, hotel, excursiones…), el itinerario día a día y los documentos. Si tienes el PDF de una reserva, la IA te rellena el servicio sola."),
      boto: A.potCrear ? [L("+ Nou viatge", "+ Nuevo viaje"), () => nouViatge()] : null
    });
    P.push({
      id: "viatgers", fet: e.amb_viatgers > 0,
      tit: L("Afegeix-hi els viatgers", "Añade los viajeros"),
      det: L("Dins del viatge, a la pestanya «Viatgers». Cada client té la seva fitxa, i el titular és qui rep els avisos.",
             "Dentro del viaje, en la pestaña «Viajeros». Cada cliente tiene su ficha, y el titular es quien recibe los avisos.")
    });
    if(typeof teIA !== "function" || teIA()) P.push({
      id: "pagaments", fet: e.dades_pagament,
      tit: L("Prepara com et paguen", "Prepara cómo te pagan"),
      det: L("Primer posa les teves maneres de cobrar (una sola vegada): el compte per a transferències i el número de Bizum. Després, a cada viatge, a la pestanya «Pagaments», hi poses els imports i les dates.<br><br><b>Com ho veu el client:</b> a l'app li surten els pagaments pendents i tria com pagar: per transferència (amb el teu IBAN i el concepte del viatge), per Bizum o amb targeta (hi enganxes l'enllaç de pagament del teu banc). Quan prem «Ja he pagat», t'arriba un avís i tu el marques com a pagat. També pot pagar una altra quantitat a compte.",
             "Primero pon tus formas de cobro (una sola vez): la cuenta para transferencias y el número de Bizum. Después, en cada viaje, en la pestaña «Pagos», pones los importes y las fechas.<br><br><b>Cómo lo ve el cliente:</b> en la app le salen los pagos pendientes y elige cómo pagar: por transferencia (con tu IBAN y el concepto del viaje), por Bizum o con tarjeta (pegas el enlace de pago de tu banco). Cuando pulsa «Ya he pagado», te llega un aviso y tú lo marcas como pagado. También puede pagar otra cantidad a cuenta."),
      boto: window.obrirDadesPagament ? [L("Posar les maneres de cobrar", "Poner las formas de cobro"), () => obrirDadesPagament(() => refresca())] : null
    });
    P.push({
      id: "publica", fet: e.publicats > 0,
      tit: L("Publica'l i envia-li l'accés al client", "Publícalo y envía el acceso al cliente"),
      det: L("A «Dades» del viatge, marca «Publicar el viatge». Després, a la fitxa del client, crea-li l'accés i envia-li les dades per WhatsApp: ja tindrà tot el viatge al mòbil.",
             "En «Datos» del viaje, marca «Publicar el viaje». Después, en la ficha del cliente, créale el acceso y envíale los datos por WhatsApp: ya tendrá todo el viaje en el móvil.")
    });
    // Formularis
    const fo = estatApp("formularis");
    P.push(fo === "te" ? {
      id: "formularis", fet: e.formularis > 0,
      tit: L("Connecta el formulari de viatgers", "Conecta el formulario de viajeros"),
      det: L("Envia l'enllaç del formulari pel WhatsApp i el client t'omple el nom, el DNI, el passaport i l'adreça. Quan te'l retorni, prem «Passar a Anonta» i els viatgers es creen sols dins del viatge, sense haver de copiar res. Tens un formulari d'exemple ja omplert per provar-ho.",
             "Envía el enlace del formulario por WhatsApp y el cliente te rellena el nombre, el DNI, el pasaporte y la dirección. Cuando te lo devuelva, pulsa «Pasar a Anonta» y los viajeros se crean solos dentro del viaje, sin tener que copiar nada. Tienes un formulario de ejemplo ya rellenado para probarlo."),
      boto: [L("Obrir els formularis", "Abrir los formularios"), () => location.href = "../admin.html"]
    } : {
      id: "formularis", fet: fo === "pendent", opcional: true,
      tit: L("Prova el formulari de viatgers", "Prueba el formulario de viajeros"),
      det: fo === "pendent" ? L("Ja l'has demanat: t'avisarem quan estigui activat.", "Ya lo has pedido: te avisaremos cuando esté activado.")
        : L("Perquè els clients t'omplin les seves dades (DNI, passaport, adreça) des del mòbil i passin a Anonta amb un clic. El pots provar 30 dies gratis.",
            "Para que los clientes te rellenen sus datos (DNI, pasaporte, dirección) desde el móvil y pasen a Anonta con un clic. Lo puedes probar 30 días gratis."),
      boto: fo === "pendent" ? null : [L("Provar-lo 30 dies", "Probarlo 30 días"), () => ir("#apps")]
    });
    // Itineraris
    const it = estatApp("itineraris");
    P.push(it === "te" ? {
      id: "itineraris", fet: e.convertits > 0,
      tit: L("Connecta els itineraris i pressupostos", "Conecta los itinerarios y presupuestos"),
      det: L("Prepara la proposta dia a dia amb preus i opcionals i envia-la al client. Quan l'accepta, la converteixes en viatge d'Anonta i els serveis i els dies hi passen sols. Tens un pressupost d'exemple de Roma, ja connectat amb el viatge d'exemple.",
             "Prepara la propuesta día a día con precios y opcionales y envíala al cliente. Cuando la acepta, la conviertes en viaje de Anonta y los servicios y los días pasan solos. Tienes un presupuesto de ejemplo de Roma, ya conectado con el viaje de ejemplo."),
      boto: [L("Obrir els itineraris", "Abrir los itinerarios"), () => location.href = "../itineraris/admin.html"]
    } : {
      id: "itineraris", fet: it === "pendent", opcional: true,
      tit: L("Prova els itineraris i pressupostos", "Prueba los itinerarios y presupuestos"),
      det: it === "pendent" ? L("Ja els has demanat: t'avisarem quan estiguin activats.", "Ya los has pedido: te avisaremos cuando estén activados.")
        : L("Per fer el pressupost dia a dia amb opcionals i, quan el client l'accepta, convertir-lo en viatge d'Anonta amb un clic. Els pots provar 30 dies gratis.",
            "Para hacer el presupuesto día a día con opcionales y, cuando el cliente lo acepta, convertirlo en viaje de Anonta con un clic. Los puedes probar 30 días gratis."),
      boto: it === "pendent" ? null : [L("Provar-los 30 dies", "Probarlos 30 días"), () => ir("#apps")]
    });
    return P;
  }

  async function refresca(){
    const { data } = await sb.rpc("ag_primers_passos");
    if(data){ ESTAT = data; pinta(); }
  }

  function pinta(){
    $("primers")?.remove();
    if(!ESTAT || llegeix("amagat")) return;
    const P = passos(), fets = P.filter(p => p.fet).length, tots = fets === P.length;
    if(OBERT === null || (OBERT && !P.some(p => p.id === OBERT && !p.fet))) OBERT = (P.find(p => !p.fet) || {}).id || null;
    pantalla.insertAdjacentHTML("afterbegin", `<div class="targeta" id="primers">
      <div class="fila entre" style="align-items:center;gap:10px">
        <h2 style="margin:0">${tots ? "🎉 " + L("Ho tens tot a punt!", "¡Lo tienes todo listo!") : "🚀 " + L("Primers passos", "Primeros pasos")}</h2>
        <button class="mini" type="button" id="bAmagaPrimers">${L("Amagar", "Ocultar")}</button></div>
      <div class="barra"><span style="width:${Math.round(fets / P.length * 100)}%"></span></div>
      <p class="meta" style="margin:0 0 6px">${L(`${fets} de ${P.length} fets`, `${fets} de ${P.length} hechos`)}</p>
      ${P.map((p, i) => `<div class="pas${p.fet ? " fet" : ""}" data-pas="${p.id}">
        <span class="marca">${p.fet ? "✓" : i + 1}</span>
        <div style="flex:1;min-width:0">
          <div class="tit" data-obre="${p.id}">${esc(p.tit)}${p.opcional ? ` <span class="meta" style="font-weight:400">(${L("opcional", "opcional")})</span>` : ""}</div>
          ${OBERT === p.id || (!p.fet && P.filter(q => !q.fet).length === 1) ? `<p class="meta det">${p.det}</p>
            ${p.boto ? `<button class="boto petit" type="button" data-fes="${p.id}" style="margin-top:8px">${esc(p.boto[0])}</button>` : ""}` : ""}
        </div></div>`).join("")}
    </div>`);
    $("bAmagaPrimers").onclick = () => {
      desa("amagat", "1"); $("primers")?.remove();
      avis(L("Llista amagada. La pots tornar a obrir des de «Les meves apps».", "Lista ocultada. La puedes volver a abrir desde «Mis apps»."));
    };
    $("primers").querySelectorAll("[data-obre]").forEach(t => t.onclick = () => { OBERT = OBERT === t.dataset.obre ? "" : t.dataset.obre; pinta(); });
    $("primers").querySelectorAll("[data-fes]").forEach(b => b.onclick = () => { const p = P.find(x => x.id === b.dataset.fes); p && p.boto && p.boto[1](); });
  }

  // A «Les meves apps», un enllaç per tornar a veure la llista si l'han amagada
  const apps0 = window.vistaApps;
  if(apps0) window.vistaApps = function(){
    apps0();
    if(ES_RIMU() || A.nomesApps || !llegeix("amagat")) return;
    pantalla.insertAdjacentHTML("beforeend", `<p class="meta" style="text-align:center"><a href="#" id="lnkPrimers">🚀 ${L("Tornar a veure els primers passos", "Volver a ver los primeros pasos")}</a></p>`);
    $("lnkPrimers").onclick = e => { e.preventDefault(); desa("amagat", null); ir("#viatges"); };
  };
})();
