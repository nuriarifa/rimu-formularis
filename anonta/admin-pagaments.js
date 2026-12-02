// Panell · Pagaments amb maneres de pagar
//  - Dades de pagament de l'agència (una vegada): titular i compte per a transferència, número de Bizum.
//  - A cada viatge: el concepte que el client ha de posar a la transferència i al Bizum.
//  - A cada pagament: l'enllaç de pagament amb targeta (opcional) i l'avís quan el client diu que ja ha pagat.
//  - 🔗 Pagaments « a compte » que el client ha demanat amb targeta: falta enganxar-hi l'enllaç.
//  - Tot això és del pla Prèmium (i del mes de prova); amb el Bàsic surt l'avís per canviar de pla.
(function(){
  let DADES = null; // { titular, iban, bizum } de l'agència
  // A la llista de pagaments, el concepte a dalt i els detalls a sota (perquè no es tallin al mòbil)
  document.head.insertAdjacentHTML("beforeend", `<style>#llistaPag details.el > summary{flex-wrap:wrap;row-gap:2px}#llistaPag details.el > summary .n{flex-basis:100%}</style>`);

  async function carregaDades(){
    const { data } = await sb.rpc("an_dades_pagament");
    DADES = data || {};
    return DADES;
  }
  const ibanBonic = s => String(s || "").replace(/\s/g, "").replace(/(.{4})/g, "$1 ").trim();
  const conceptePerDefecte = v => [v.referencia, ...(v._titulars || [])].filter(Boolean).join(" ");

  function editaDades(enDesar){
    const d = DADES || {};
    modal(`<h2>💳 ${L("Maneres de pagar de l'agència", "Formas de pago de la agencia")}</h2>
      <p class="meta" style="margin-top:0">${L("Es posen una sola vegada i surten a tots els viatges, als pagaments pendents dels clients.", "Se ponen una sola vez y salen en todos los viajes, en los pagos pendientes de los clientes.")}</p>
      <form id="fDadesPag">
        <h3 style="margin:14px 0 6px">🏦 ${L("Transferència", "Transferencia")}</h3>
        <div class="camp"><label for="dpTit">${L("Titular del compte", "Titular de la cuenta")}</label><input id="dpTit" maxlength="120" value="${esc(d.titular || "")}"></div>
        <div class="camp"><label for="dpIban">IBAN</label><input id="dpIban" maxlength="60" value="${esc(ibanBonic(d.iban))}" placeholder="ES00 0000 0000 0000 0000 0000" autocapitalize="characters"></div>
        <h3 style="margin:14px 0 6px">📱 Bizum</h3>
        <div class="camp"><label for="dpBiz">${L("Número de Bizum", "Número de Bizum")}</label><input id="dpBiz" maxlength="30" inputmode="tel" value="${esc(d.bizum || "")}" placeholder="600 000 000"></div>
        <p class="ajuda">${L("Deixa en blanc la manera de pagar que no vulguis oferir. L'enllaç de targeta es posa a cada pagament.", "Deja en blanco la forma de pago que no quieras ofrecer. El enlace de tarjeta se pone en cada pago.")}</p>
        <div class="fila"><button class="boto" type="submit">${L("Desa", "Guardar")}</button><button class="boto sec" type="button" data-tanca>${L("Cancel·la", "Cancelar")}</button></div>
        <div class="error" id="dpErr"></div>
      </form>`, m => {
      m.querySelector("#fDadesPag").onsubmit = async e => {
        e.preventDefault();
        const tit = m.querySelector("#dpTit").value.trim(), iban = m.querySelector("#dpIban").value.replace(/\s/g, "").toUpperCase(), biz = m.querySelector("#dpBiz").value.trim();
        if(iban && !/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(iban)){ m.querySelector("#dpErr").textContent = L("Revisa l'IBAN: ha de començar per ES i els números.", "Revisa el IBAN: debe empezar por ES y los números."); return; }
        if(iban && !tit){ m.querySelector("#dpErr").textContent = L("Posa també el titular del compte.", "Pon también el titular de la cuenta."); return; }
        const { error } = await sb.rpc("an_desa_dades_pagament", { p_titular: tit, p_iban: iban, p_bizum: biz });
        if(error){ m.querySelector("#dpErr").textContent = errMsg(error); return; }
        DADES = { titular: tit || null, iban: iban || null, bizum: biz || null };
        tancarModal(); avis(L("Desat ✓", "Guardado ✓")); enDesar && enDesar();
      };
    });
  }

  // Per obrir-les des d'altres llocs (p. ex. «Primers passos»)
  window.obrirDadesPagament = async enDesar => { await carregaDades(); editaDades(enDesar); };

  subPagaments = async function(cont, v){
    const [{ data: pags }, dades, { data: tits }] = await Promise.all([
      sb.from("an_pagaments").select("import, data_pagament").eq("viatge_id", v.id),
      carregaDades(),
      sb.from("an_viatge_clients").select("titular, an_clients(nom, cognoms)").eq("viatge_id", v.id)
    ]);
    v._titulars = (tits || []).filter(x => x.titular && x.an_clients).map(x => [x.an_clients.nom, x.an_clients.cognoms].filter(Boolean).join(" ")).slice(0, 1);
    const pagat = (pags || []).filter(p => p.data_pagament).reduce((a, p) => a + Number(p.import || 0), 0);
    const total = v.import_total == null ? null : Number(v.import_total);
    const maneres = [dades.iban && "🏦 " + L("Transferència", "Transferencia"), dades.bizum && "📱 Bizum"].filter(Boolean);
    const premium = teIA(); // pla Prèmium o mes de prova
    cont.innerHTML = `
      <div class="targeta">
        <div class="kv">
          <div><dt>${L("Preu total", "Precio total")}</dt><dd>${total == null ? `<span class="meta">${L("Posa'l a «Dades»", "Ponlo en «Datos»")}</span>` : euros(total, LANG)}</dd></div>
          <div><dt>${L("Pagat", "Pagado")}</dt><dd>${euros(pagat, LANG)}</dd></div>
          <div><dt>${L("Pendent", "Pendiente")}</dt><dd>${total == null ? "—" : euros(Math.max(0, total - pagat), LANG)}</dd></div>
          <div><dt>${L("El client ho veu?", "¿Lo ve el cliente?")}</dt><dd>${v.mostrar_pagaments ? L("Sí, només els titulars", "Sí, solo los titulares") : "No"}</dd></div>
        </div>
      </div>
      ${!premium ? `<div class="targeta"><div><b>💳 ${L("Cobraments des de l'app", "Cobros desde la app")}</b><div class="meta">${L(`Amb el pla <b>Prèmium</b> (${PREU.premium} €/mes + IVA) els clients veuen com pagar cada import (transferència, Bizum o targeta), poden pagar una altra quantitat i t'avisen quan han pagat. Escriu-nos a admin@rimuviatges.com per canviar de pla.`,
        `Con el plan <b>Prémium</b> (${PREU.premium} €/mes + IVA) los clientes ven cómo pagar cada importe (transferencia, Bizum o tarjeta), pueden pagar otra cantidad y te avisan cuando han pagado. Escríbenos a admin@rimuviatges.com para cambiar de plan.`)}</div></div></div>` : `
      <div class="targeta">
        <h2 style="margin-top:0">💳 ${L("Com poden pagar els clients", "Cómo pueden pagar los clientes")}</h2>
        <p style="margin:0 0 8px">${maneres.length ? maneres.map(x => `<span class="xip blau">${x}</span>`).join(" ") + ` <span class="xip">💳 ${L("Targeta: enllaç a cada pagament", "Tarjeta: enlace en cada pago")}</span>`
          : `<span class="meta">${L("Encara no has posat les dades de transferència ni de Bizum.", "Todavía no has puesto los datos de transferencia ni de Bizum.")}</span>`}</p>
        <button class="boto sec petit" type="button" id="bDadesPag">${maneres.length ? L("Canvia les dades de l'agència", "Cambiar los datos de la agencia") : L("Posa les dades de l'agència", "Poner los datos de la agencia")}</button>
        <div class="camp" style="margin-top:14px"><label for="vConcPag">${L("Concepte de la transferència i del Bizum (en aquest viatge)", "Concepto de la transferencia y del Bizum (en este viaje)")}</label>
          <div class="fila" style="margin:0"><input id="vConcPag" maxlength="140" value="${esc(v.concepte_pagament || "")}" placeholder="${esc(conceptePerDefecte(v) || L("Ex.: NIL-2027 Daniel Carreras", "Ej.: NIL-2027 Daniel Carreras"))}" style="flex:1">
          <button class="boto petit" type="button" id="bConcPag">${L("Desa", "Guardar")}</button></div>
          <div class="ajuda">${L("Si el deixes en blanc, el client veurà el que surt en gris (referència i nom del titular).", "Si lo dejas en blanco, el cliente verá lo que sale en gris (referencia y nombre del titular).")}</div></div>
      </div>`}
      <div id="llistaPag"></div>`;
    if(premium){
    $("bDadesPag").onclick = () => editaDades(() => subPagaments(cont, v));
    $("bConcPag").onclick = async () => {
      const val = $("vConcPag").value.trim() || null;
      const { error } = await sb.from("an_viatges").update({ concepte_pagament: val }).eq("id", v.id);
      if(error) return avis(errMsg(error), true);
      v.concepte_pagament = val; avis(L("Desat ✓", "Guardado ✓"));
    };
    }
    seccio($("llistaPag"), {
      titol: L("Pagaments i venciments", "Pagos y vencimientos"), taula: "an_pagaments", pare: { viatge_id: v.id }, viatge: v,
      ordenar: [["data_venciment", true], ["created_at", true]],
      nouText: "+ " + L("Afegeix un pagament", "Añadir un pago"),
      buit: L("Afegeix-hi la paga i senyal, els terminis… Deixa la data de pagament buida mentre estigui pendent.",
        "Añade la paga y señal, los plazos… Deja la fecha de pago vacía mientras esté pendiente."),
      camps: [
        { k: "concepte", l: L("Concepte", "Concepto") + " *", req: true, ph: L("Ex.: Paga i senyal", "Ej.: Paga y señal") },
        { k: "import", l: L("Import (€)", "Importe (€)") + " *", t: "num", req: true },
        { k: "data_venciment", l: L("Data límit", "Fecha límite"), t: "date" },
        ...(!premium ? [] : [{ k: "enllac_targeta", l: L("Enllaç de pagament amb targeta (opcional)", "Enlace de pago con tarjeta (opcional)"), ph: "https://…", ample: true,
          ajuda: L("L'enllaç del TPV virtual o de Stripe per a aquest import. Si el poses, el client veurà el botó «Paga amb targeta» (i, si l'havia demanat ell, li arriba un avís).", "El enlace del TPV virtual o de Stripe para este importe. Si lo pones, el cliente verá el botón «Pagar con tarjeta» (y, si lo había pedido él, le llega un aviso).") }]),
        { k: "data_pagament", l: L("Data en què s'ha pagat", "Fecha en que se ha pagado"), t: "date", ajuda: L("Buida = pendent de pagar. Si el client t'avisa que ja ha pagat (🔔), comprova-ho i posa-hi la data.", "Vacía = pendiente de pagar. Si el cliente te avisa de que ya ha pagado (🔔), compruébalo y pon la fecha.") }
      ],
      resum: p => `${p.data_pagament ? "✅" : p.avis_pagat_at ? "🔔" : p.demana_enllac && !p.enllac_targeta ? "🔗" : "⏳"} ${p.concepte || L("(sense concepte)", "(sin concepto)")}`,
      sub: p => [
        euros(p.import, LANG),
        p.data_pagament ? L("pagat el ", "pagado el ") + dataCurta(p.data_pagament)
          : p.avis_pagat_at ? L("diu que ja ha pagat el ", "dice que ya ha pagado el ") + dataCurta(p.avis_pagat_at.slice(0, 10))
          : p.demana_enllac && !p.enllac_targeta ? L("el client demana un enllaç de targeta: enganxa'l aquí", "el cliente pide un enlace de tarjeta: pégalo aquí")
          : p.data_venciment ? L("venç el ", "vence el ") + dataCurta(p.data_venciment) : "",
        !p.data_pagament && p.enllac_targeta ? "💳" : ""
      ].filter(Boolean).join(" · "),
      desat: () => subPagaments(cont, v)
    });
  };
})();
