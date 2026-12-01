// App del client · Pagaments: botó «Com vull pagar» a cada pagament pendent
//  Transferència (titular, IBAN, concepte), Bizum (número, concepte) i targeta (enllaç del pagament).
//  «Ja he pagat» avisa l'agència amb un missatge al xat.
(function(){
  const es = () => S.idioma === "es";
  const X = (ca, e) => es() ? e : ca;
  const METODES = {}; // per viatge
  const ibanBonic = s => String(s || "").replace(/\s/g, "").replace(/(.{4})/g, "$1 ").trim();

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
      <a class="boto ample" href="${esc(p.enllac_targeta)}" target="_blank" rel="noopener">💳 ${esc(X("Paga amb targeta", "Pagar con tarjeta"))} · ${imp}</a>`]);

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
      if(e.target === f || e.target.hasAttribute("data-tanca")) return f.remove();
      const c = e.target.closest("[data-copia]"); if(c) copia(c.dataset.copia, c);
    });
    document.body.appendChild(f);

    const b = f.querySelector("#bJaPagat");
    if(b) b.onclick = () => {
      const caixa = f.querySelector("#pagAvis");
      caixa.innerHTML = `<p class="meta" style="margin:0 0 8px">${esc(X("Com has pagat?", "¿Cómo has pagado?"))}</p>
        <div class="fila" style="flex-wrap:wrap">${opcions.map(([k, tit]) => `<button class="boto sec" type="button" data-met="${k}">${tit}</button>`).join("")}</div>
        <div class="error" id="pagErr"></div>`;
      caixa.querySelectorAll("[data-met]").forEach(bm => bm.onclick = async () => {
        caixa.querySelectorAll("button").forEach(x => x.disabled = true);
        const { error } = await sb.rpc("an_avisa_pagat", { p_pagament: p.id, p_metode: bm.dataset.met, p_idioma: S.idioma });
        if(error){ caixa.querySelector("#pagErr").textContent = X("No s'ha pogut enviar l'avís. Torna-ho a provar.", "No se ha podido enviar el aviso. Vuelve a intentarlo."); caixa.querySelectorAll("button").forEach(x => x.disabled = false); return; }
        p.avis_pagat_at = new Date().toISOString();
        caixa.innerHTML = `<p class="ok">✅ ${esc(X("Gràcies! Hem avisat l'agència. Quan comprovin el pagament, sortirà com a pagat.", "¡Gracias! Hemos avisado a la agencia. Cuando comprueben el pago, saldrá como pagado."))}</p>`;
        enAvisar && enAvisar();
      });
    };
  }

  const base = tabPagaments;
  tabPagaments = function(cos, v, d){
    base(cos, v, d);
    const pend = d.pagaments.filter(p => !p.data_pagament);
    if(!pend.length) return;
    metodes(v.id).then(m => {
      const files = [...cos.querySelectorAll(".targeta")].find(t => t.querySelector("h2")?.textContent.startsWith("⏳"))?.querySelectorAll(".pag");
      if(!files || files.length !== pend.length) return;
      pend.forEach((p, i) => {
        const hiHa = m?.iban || m?.bizum || p.enllac_targeta;
        const fila = files[i];
        const pinta = () => {
          fila.nextElementSibling?.classList.contains("pag-accio") && fila.nextElementSibling.remove();
          if(!hiHa && !p.avis_pagat_at) return;
          fila.insertAdjacentHTML("afterend", `<div class="pag-accio" style="padding:0 0 10px">
            ${p.avis_pagat_at ? `<span class="xip verd">✅ ${esc(X("Has avisat que ja has pagat", "Has avisado de que ya has pagado"))}</span> ` : ""}
            ${hiHa ? `<button class="boto petit${p.avis_pagat_at ? " sec" : ""}" type="button">💳 ${esc(p.avis_pagat_at ? X("Dades de pagament", "Datos de pago") : X("Com vull pagar", "Cómo quiero pagar"))}</button>` : ""}
          </div>`);
          const bt = fila.nextElementSibling.querySelector("button");
          if(bt) bt.onclick = () => full(p, m, pinta);
        };
        pinta();
      });
    });
  };
})();
