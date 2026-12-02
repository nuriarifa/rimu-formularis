// App del client · Pagaments: botó «Com vull pagar» a cada pagament pendent
//  Transferència (titular, IBAN, concepte), Bizum (número, concepte) i targeta (enllaç del pagament).
//  «Ja he pagat» avisa l'agència amb un missatge al xat.
//  «Pagar una altra quantitat»: per transferència/Bizum (crea un pagament a compte) o demanant un enllaç de targeta.
//  Només amb el pla Prèmium (o el mes de prova): amb el Bàsic el servidor no retorna les maneres de pagar i no surt cap botó.
(function(){
  const es = () => S.idioma === "es";
  const X = (ca, e) => es() ? e : ca;
  const METODES = {}; // per viatge
  const ibanBonic = s => String(s || "").replace(/\s/g, "").replace(/(.{4})/g, "$1 ").trim();
  // Si qui mira és l'agència (previsualització), no s'envia cap avís
  const notaAgencia = () => `<p class="avis">👁️ ${esc(X("Ho estàs mirant com a agència: aquí el client podrà avisar-vos. Des del teu compte no s'envia res.", "Lo estás viendo como agencia: aquí el cliente podrá avisaros. Desde tu cuenta no se envía nada."))}</p>`;

  async function metodes(viatgeId){
    if(viatgeId in METODES) return METODES[viatgeId];
    try{
      const { data, error } = await sb.rpc("an_pagament_metodes", { p_viatge: viatgeId });
      METODES[viatgeId] = error ? null : data;
    }catch{ METODES[viatgeId] = null; }
    return METODES[viatgeId];
  }

  async function copia(text, boto){
    try{ await navigator.clipboard.writeText(text); }
    catch{
      const t = document.createElement("textarea"); t.value = text; document.body.appendChild(t); t.select();
      try{ document.execCommand("copy"); }catch{} t.remove();
    }
    const abans = boto.textContent; boto.textContent = "✓ " + X("Copiat", "Copiado");
    setTimeout(() => boto.textContent = abans, 1500);
  }
  const linia = (etiq, valor, copiable) => `<div class="pag" style="align-items:center"><span><span class="meta">${esc(etiq)}</span><br><b style="word-break:break-all">${esc(valor)}</b></span>${copiable ? `<button class="boto sec petit" type="button" data-copia="${esc(copiable)}">${esc(X("Copia", "Copiar"))}</button>` : ""}</div>`;

  // Quan el client obre l'enllaç de targeta, ho recordem per preguntar-li si ha pagat quan torni
  const clauTarg = p => "anonta-targeta-" + p.id;
  const targetaOberta = p => { try{ return !!localStorage.getItem(clauTarg(p)); }catch{ return false; } };
  const marcaTargeta = (p, si) => { try{ si ? localStorage.setItem(clauTarg(p), Date.now()) : localStorage.removeItem(clauTarg(p)); }catch{} };
  async function avisar(p, metode){
    const { error } = await sb.rpc("an_avisa_pagat", { p_pagament: p.id, p_metode: metode, p_idioma: S.idioma });
    if(!error){ p.avis_pagat_at = new Date().toISOString(); marcaTargeta(p, false); }
    return error;
  }
  const textGracies = () => `<p class="ok">✅ ${esc(X("Gràcies! Hem avisat l'agència. Quan comprovin el pagament, sortirà com a pagat.", "¡Gracias! Hemos avisado a la agencia. Cuando comprueben el pago, saldrá como pagado."))}</p>`;
  // Pregunta curta: «Has pogut pagar amb targeta?»
  function preguntaTargeta(caixa, p, m, enAvisar){
    if(m?.agencia){ caixa.innerHTML = notaAgencia(); return; }
    caixa.innerHTML = `<p style="margin:0 0 8px"><b>💳 ${esc(X("Has pogut pagar amb targeta?", "¿Has podido pagar con tarjeta?"))}</b></p>
      <div class="fila" style="flex-wrap:wrap"><button class="boto" type="button" data-si>✅ ${esc(X("Sí, ja he pagat", "Sí, ya he pagado"))}</button>
      <button class="boto sec" type="button" data-no>${esc(X("Encara no", "Todavía no"))}</button></div><div class="error" id="pagErr"></div>`;
    caixa.querySelector("[data-no]").onclick = () => { marcaTargeta(p, false); enAvisar && enAvisar(); caixa.innerHTML = ""; };
    caixa.querySelector("[data-si]").onclick = async () => {
      caixa.querySelectorAll("button").forEach(x => x.disabled = true);
      const error = await avisar(p, "targeta");
      if(error){ caixa.querySelector("#pagErr").textContent = X("No s'ha pogut enviar l'avís. Torna-ho a provar.", "No se ha podido enviar el aviso. Vuelve a intentarlo."); caixa.querySelectorAll("button").forEach(x => x.disabled = false); return; }
      caixa.innerHTML = textGracies();
      enAvisar && enAvisar();
    };
  }

  function full(p, m, enAvisar){
    const imp = euros(p.import, S.idioma);
    const impTxt = Number(p.import).toFixed(2).replace(".", ",");
    const conc = m?.concepte || "";
    const opcions = [];
    if(m?.iban) opcions.push(["transferencia", "🏦 " + X("Transferència", "Transferencia"), `
      ${m.titular ? linia(X("Titular", "Titular"), m.titular) : ""}
      ${linia("IBAN", ibanBonic(m.iban), m.iban)}
      ${linia(X("Import", "Importe"), imp, impTxt)}
      ${conc ? linia(X("Concepte (escriu-lo tal qual)", "Concepto (escríbelo tal cual)"), conc, conc) : ""}`]);
    if(m?.bizum) opcions.push(["bizum", "📱 Bizum", `
      ${linia(X("Número", "Número"), m.bizum, m.bizum.replace(/\s/g, ""))}
      ${linia(X("Import", "Importe"), imp, impTxt)}
      ${conc ? linia(X("Concepte", "Concepto"), conc, conc) : ""}`]);
    if(p.enllac_targeta) opcions.push(["targeta", "💳 " + X("Targeta", "Tarjeta"), `
      <p class="meta" style="margin:6px 0 10px">${esc(X("Pagament segur a la pàgina del banc. S'obrirà en una pestanya nova.", "Pago seguro en la página del banco. Se abrirá en una pestaña nueva."))}</p>
      <a class="boto ample" href="${esc(p.enllac_targeta)}" target="_blank" rel="noopener" data-targeta>💳 ${esc(X("Paga amb targeta", "Pagar con tarjeta"))} · ${imp}</a>
      <p class="meta" style="margin:8px 0 0">${esc(X("Quan hagis pagat, torna a l'app i prem «Ja he pagat» perquè l'agència ho sàpiga.", "Cuando hayas pagado, vuelve a la app y pulsa «Ya he pagado» para que la agencia lo sepa."))}</p>`]);

    const f = document.createElement("div");
    f.className = "modal-fons"; f.id = "modalPag";
    f.innerHTML = `<div class="modal">
      <h2 style="margin-top:0">${esc(tr("an_pagaments", p, "concepte"))} · ${imp}</h2>
      ${opcions.map(([k, tit, cos], i) => `<details class="targeta" style="margin:10px 0;padding:12px 14px"${i === 0 ? " open" : ""}><summary style="font-weight:700;cursor:pointer">${tit}</summary>${cos}</details>`).join("")}
      <div id="pagAvis" style="margin-top:14px">
        ${p.avis_pagat_at
          ? `<p class="ok">✅ ${esc(X("Ja has avisat l'agència que has pagat. Quan ho comprovin, sortirà com a pagat.", "Ya has avisado a la agencia de que has pagado. Cuando lo comprueben, saldrá como pagado."))}</p>`
          : `<p class="meta" style="margin:0 0 8px">${esc(X("Quan hagis fet el pagament, avisa l'agència:", "Cuando hayas hecho el pago, avisa a la agencia:"))}</p>
             <button class="boto ample" type="button" id="bJaPagat">✅ ${esc(X("Ja he pagat", "Ya he pagado"))}</button>`}
      </div>
      <p style="text-align:center;margin:14px 0 0"><button class="boto sec" type="button" data-tanca>${esc(X("Tanca", "Cerrar"))}</button></p>
    </div>`;
    f.addEventListener("click", e => {
      if(e.target === f || e.target.hasAttribute("data-tanca")){ f.remove(); if(targetaOberta(p) && !p.avis_pagat_at) enAvisar && enAvisar(); return; }
      const c = e.target.closest("[data-copia]"); if(c) copia(c.dataset.copia, c);
    });
    document.body.appendChild(f);

    const enllac = f.querySelector("[data-targeta]");
    if(enllac && !p.avis_pagat_at) enllac.addEventListener("click", () => {
      marcaTargeta(p, true);
      const torna = () => {
        if(document.visibilityState !== "visible") return;
        document.removeEventListener("visibilitychange", torna);
        if(!document.body.contains(f) || p.avis_pagat_at) return;
        preguntaTargeta(f.querySelector("#pagAvis"), p, m, enAvisar);
        f.querySelector("#pagAvis").scrollIntoView({ block: "center" });
      };
      setTimeout(() => document.addEventListener("visibilitychange", torna), 300);
    });
    if(targetaOberta(p) && !p.avis_pagat_at) preguntaTargeta(f.querySelector("#pagAvis"), p, m, enAvisar);

    const b = f.querySelector("#bJaPagat");
    if(b) b.onclick = () => {
      const caixa = f.querySelector("#pagAvis");
      if(m?.agencia){ caixa.innerHTML = notaAgencia(); return; }
      caixa.innerHTML = `<p class="meta" style="margin:0 0 8px">${esc(X("Com has pagat?", "¿Cómo has pagado?"))}</p>
        <div class="fila" style="flex-wrap:wrap">${opcions.map(([k, tit]) => `<button class="boto sec" type="button" data-met="${k}">${tit}</button>`).join("")}</div>
        <div class="error" id="pagErr"></div>`;
      caixa.querySelectorAll("[data-met]").forEach(bm => bm.onclick = async () => {
        caixa.querySelectorAll("button").forEach(x => x.disabled = true);
        const error = await avisar(p, bm.dataset.met);
        if(error){ caixa.querySelector("#pagErr").textContent = X("No s'ha pogut enviar l'avís. Torna-ho a provar.", "No se ha podido enviar el aviso. Vuelve a intentarlo."); caixa.querySelectorAll("button").forEach(x => x.disabled = false); return; }
        caixa.innerHTML = textGracies();
        enAvisar && enAvisar();
      });
    };
  }

  // ---- Pagar una altra quantitat ----
  function altraQuantitat(v, d, m){
    const ocupat = d.pagaments.filter(p => p.data_pagament || p.avis_pagat_at).reduce((a, p) => a + Number(p.import || 0), 0);
    const queda = v.import_total != null ? Math.max(0, Number(v.import_total) - ocupat) : null;
    const conc = m?.concepte || "";
    const f = document.createElement("div");
    f.className = "modal-fons"; f.id = "modalAltra";
    f.innerHTML = `<div class="modal">
      <h2 style="margin-top:0">➕ ${esc(X("Pagar una altra quantitat", "Pagar otra cantidad"))}</h2>
      <div class="camp"><label for="aqImp">${esc(X("Quant vols pagar? (€)", "¿Cuánto quieres pagar? (€)"))}</label>
        <input id="aqImp" type="number" inputmode="decimal" min="1" step="0.01"${queda != null ? ` max="${queda}"` : ""} placeholder="0,00">
        ${queda != null ? `<div class="ajuda">${esc(X("Com a màxim", "Como máximo"))} ${euros(queda, S.idioma)} (${esc(X("el que queda per pagar", "lo que queda por pagar"))})</div>` : ""}</div>
      <div class="error" id="aqErr"></div>
      <div id="aqCos" class="amagat">
        ${m?.iban ? `<details class="targeta" style="margin:10px 0;padding:12px 14px" open><summary style="font-weight:700;cursor:pointer">🏦 ${esc(X("Transferència", "Transferencia"))}</summary>
          ${m.titular ? linia(X("Titular", "Titular"), m.titular) : ""}${linia("IBAN", ibanBonic(m.iban), m.iban)}<div data-imp></div>${conc ? linia(X("Concepte (escriu-lo tal qual)", "Concepto (escríbelo tal cual)"), conc, conc) : ""}</details>` : ""}
        ${m?.bizum ? `<details class="targeta" style="margin:10px 0;padding:12px 14px"${m?.iban ? "" : " open"}><summary style="font-weight:700;cursor:pointer">📱 Bizum</summary>
          ${linia(X("Número", "Número"), m.bizum, m.bizum.replace(/\s/g, ""))}<div data-imp></div>${conc ? linia(X("Concepte", "Concepto"), conc, conc) : ""}</details>` : ""}
        <details class="targeta" style="margin:10px 0;padding:12px 14px"${m?.iban || m?.bizum ? "" : " open"}><summary style="font-weight:700;cursor:pointer">💳 ${esc(X("Targeta", "Tarjeta"))}</summary>
          <p class="meta" style="margin:6px 0 10px">${esc(X("Demana a l'agència un enllaç de pagament per aquest import. Quan el tinguin, t'avisarem i et sortirà aquí el botó per pagar.", "Pide a la agencia un enlace de pago por este importe. Cuando lo tengan, te avisaremos y te saldrá aquí el botón para pagar."))}</p>
          <button class="boto sec ample" type="button" id="aqEnllac">🔗 ${esc(X("Sol·licita un enllaç per aquest import", "Solicitar un enlace por este importe"))}</button></details>
        ${m?.iban || m?.bizum ? `<div id="aqAvis" style="margin-top:14px"><p class="meta" style="margin:0 0 8px">${esc(X("Quan hagis fet la transferència o el Bizum, avisa l'agència:", "Cuando hayas hecho la transferencia o el Bizum, avisa a la agencia:"))}</p>
          <div class="fila" style="flex-wrap:wrap">${m.iban ? `<button class="boto" type="button" data-met="transferencia">✅ ${esc(X("Ja he pagat per transferència", "Ya he pagado por transferencia"))}</button>` : ""}${m.bizum ? `<button class="boto" type="button" data-met="bizum">✅ ${esc(X("Ja he pagat per Bizum", "Ya he pagado por Bizum"))}</button>` : ""}</div></div>` : ""}
      </div>
      <div id="aqFet"></div>
      <p style="text-align:center;margin:14px 0 0"><button class="boto sec" type="button" data-tanca>${esc(X("Tanca", "Cerrar"))}</button></p>
    </div>`;
    let canviat = false;
    const tanca = () => { f.remove(); if(canviat) location.reload(); };
    f.addEventListener("click", e => {
      if(e.target === f || e.target.hasAttribute("data-tanca")) return tanca();
      const c = e.target.closest("[data-copia]"); if(c) copia(c.dataset.copia, c);
    });
    document.body.appendChild(f);
    const inp = f.querySelector("#aqImp"), err = f.querySelector("#aqErr"), cos = f.querySelector("#aqCos");
    const valor = () => Math.round(Number(String(inp.value).replace(",", ".")) * 100) / 100;
    inp.addEventListener("input", () => {
      const n = valor(); err.textContent = "";
      if(!(n > 0)){ cos.classList.add("amagat"); return; }
      if(queda != null && n > queda + 0.001){ err.textContent = X("Com a màxim pots pagar ", "Como máximo puedes pagar ") + euros(queda, S.idioma) + "."; cos.classList.add("amagat"); return; }
      cos.classList.remove("amagat");
      f.querySelectorAll("[data-imp]").forEach(el => el.innerHTML = linia(X("Import", "Importe"), euros(n, S.idioma), n.toFixed(2).replace(".", ",")));
    });
    inp.focus();
    const envia = async (accio, metode) => {
      const n = valor();
      if(m?.agencia){ f.querySelector("#aqFet").innerHTML = notaAgencia(); return; }
      f.querySelectorAll("#aqCos button").forEach(x => x.disabled = true);
      const { error } = await sb.rpc("an_pagament_client", { p_viatge: v.id, p_import: n, p_accio: accio, p_metode: metode || null, p_idioma: S.idioma });
      if(error){
        err.textContent = /MASSA/.test(error.message) ? X("L'import és més gran del que queda per pagar.", "El importe es mayor de lo que queda por pagar.") : X("No s'ha pogut enviar. Torna-ho a provar.", "No se ha podido enviar. Vuelve a intentarlo.");
        f.querySelectorAll("#aqCos button").forEach(x => x.disabled = false); return;
      }
      canviat = true;
      cos.remove(); inp.closest(".camp").remove();
      f.querySelector("#aqFet").innerHTML = `<p class="ok">✅ ${esc(accio === "pagat"
        ? X(`Gràcies! Hem avisat l'agència del pagament de ${euros(n, "ca")}. Quan el comprovin, sortirà com a pagat.`, `¡Gracias! Hemos avisado a la agencia del pago de ${euros(n, "es")}. Cuando lo comprueben, saldrá como pagado.`)
        : X(`Hem demanat l'enllaç per pagar ${euros(n, "ca")} amb targeta. Quan l'agència el posi, t'avisarem i et sortirà a «Pagaments».`, `Hemos pedido el enlace para pagar ${euros(n, "es")} con tarjeta. Cuando la agencia lo ponga, te avisaremos y te saldrá en «Pagos».`))}</p>`;
    };
    f.querySelector("#aqEnllac").onclick = () => envia("enllac");
    f.querySelectorAll("#aqAvis [data-met]").forEach(b => b.onclick = () => envia("pagat", b.dataset.met));
  }

  const base = tabPagaments;
  tabPagaments = function(cos, v, d){
    base(cos, v, d);
    const pend = d.pagaments.filter(p => !p.data_pagament);
    metodes(v.id).then(m => {
      // Botó «Pagar una altra quantitat» (si encara queda alguna cosa per pagar)
      const ocupat = d.pagaments.filter(p => p.data_pagament || p.avis_pagat_at).reduce((a, p) => a + Number(p.import || 0), 0);
      if(m && (v.import_total == null || Number(v.import_total) - ocupat > 0.009)){
        cos.insertAdjacentHTML("beforeend", `<p style="text-align:center;margin:4px 0 16px"><button class="boto sec" type="button" id="bAltra">➕ ${esc(X("Pagar una altra quantitat", "Pagar otra cantidad"))}</button></p>`);
        cos.querySelector("#bAltra").onclick = () => altraQuantitat(v, d, m);
      }
      if(!pend.length) return;
      const files = [...cos.querySelectorAll(".targeta")].find(t => t.querySelector("h2")?.textContent.startsWith("⏳"))?.querySelectorAll(".pag");
      if(!files || files.length !== pend.length) return;
      pend.forEach((p, i) => {
        const hiHa = !!m && (m.iban || m.bizum || p.enllac_targeta); // pla Bàsic: m és null i no surt res
        const fila = files[i];
        const pinta = () => {
          fila.nextElementSibling?.classList.contains("pag-accio") && fila.nextElementSibling.remove();
          if(!m || (!hiHa && !p.avis_pagat_at && !p.demana_enllac)) return;
          fila.insertAdjacentHTML("afterend", `<div class="pag-accio" style="padding:0 0 10px">
            ${p.avis_pagat_at ? `<span class="xip verd">✅ ${esc(X("Has avisat que ja has pagat", "Has avisado de que ya has pagado"))}</span> ` : ""}
            ${p.demana_enllac && !p.enllac_targeta && !p.avis_pagat_at ? `<span class="xip blau">🔗 ${esc(X("Esperant l'enllaç de l'agència", "Esperando el enlace de la agencia"))}</span> ` : ""}
            ${!p.avis_pagat_at && p.enllac_targeta && targetaOberta(p) ? `<div class="avis" style="margin:0 0 8px" data-recorda></div>` : ""}
            ${hiHa ? `<button class="boto petit${p.avis_pagat_at ? " sec" : ""}" type="button" data-com>💳 ${esc(p.avis_pagat_at ? X("Dades de pagament", "Datos de pago") : X("Com vull pagar", "Cómo quiero pagar"))}</button>` : ""}
          </div>`);
          const bt = fila.nextElementSibling.querySelector("[data-com]");
          if(bt) bt.onclick = () => full(p, m, pinta);
          const rec = fila.nextElementSibling.querySelector("[data-recorda]");
          if(rec) preguntaTargeta(rec, p, m, pinta);
        };
        pinta();
      });
    });
  };
})();
