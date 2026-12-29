// Itineraris · Preu net i benefici de cada servei (pla prèmium).
//  Només el veu l'agència: es guarda al camp «net» de it_serveis, que l'enllaç del client no llegeix mai.
//  A cada servei: camp «Preu net» i el que hi guanyes. A la barra de baix: el benefici de tot l'itinerari.
(function(){
  const teNet = s => s.net != null && s.net !== "" && !isNaN(Number(s.net));
  const nNet = s => Number(s.net);
  const pcTxt = v => v.toLocaleString(LANG === "es" ? "es-ES" : "ca-ES", { maximumFractionDigits: 1 });

  function htmlNet(s){
    if(!tePremium()) return `<div class="ample net-bloc net-bloquejat">🔒 ${L("<strong>Preu net i benefici</strong>: amb el pla Prèmium hi pots posar el net de cada servei i veure quant hi guanyes. El client no ho veu mai.", "<strong>Precio neto y beneficio</strong>: con el plan Prémium puedes poner el neto de cada servicio y ver cuánto ganas. El cliente nunca lo ve.")}</div>`;
    return `<div class="ample net-bloc"><div class="graella" style="margin:0">
        <div><label>🔒 ${L("Preu net (€)", "Precio neto (€)")} <span class="opc">(${L("només el veus tu", "solo lo ves tú")})</span></label>
          <input data-net type="number" min="0" step="0.01" inputmode="decimal" value="${teNet(s) ? nNet(s) : ""}" placeholder="0,00"></div>
        <div class="net-marge" data-marge></div></div>
      <div class="opc" style="margin-top:4px">${L("Posa'l igual que el preu: per persona o total del grup.", "Ponlo igual que el precio: por persona o total del grupo.")}</div></div>`;
  }
  function pintaMarge(det, s){
    const el = [...det.querySelectorAll("[data-marge]")].find(x => x.closest("details.srv") === det); if(!el) return;
    if(!teNet(s) || !s.preu){ el.innerHTML = ""; return; }
    const g = s.preu - nNet(s), pc = s.preu ? g / s.preu * 100 : 0;
    el.innerHTML = `<label>${L("Hi guanyes", "Ganas")}</label><div class="net-valor ${g < 0 ? "neg" : ""}">${euros(g, LANG)}${s.preu_unitat === "grup" ? "" : " /pers."} · ${pcTxt(pc)} %</div>`;
  }

  // Afegeix el camp a cada servei de l'editor
  const lliga0 = lligarServeis;
  lligarServeis = function(cont){
    lliga0(cont);
    cont.querySelectorAll("details.srv").forEach(det => {
      if(det.dataset.netLligat) return; det.dataset.netLligat = 1;
      const s = E.serveis.find(x => x.id === det.dataset.srv); if(!s) return;
      // només els camps d'aquest servei (no els d'un servei de dins, com les alternatives)
      const propi = sel => [...det.querySelectorAll(sel)].find(x => x.closest("details.srv") === det);
      const unitat = propi('[data-sc="preu_unitat"]');
      const lloc = unitat && unitat.closest("div");
      if(!lloc) return;
      lloc.insertAdjacentHTML("afterend", htmlNet(s));
      pintaMarge(det, s);
      const inp = propi("[data-net]");
      if(inp) inp.addEventListener("input", () => {
        const v = String(inp.value).trim();
        s.net = v === "" ? null : Math.max(0, parseFloat(v.replace(",", ".")) || 0);
        s._netCanviat = true;
        pintaMarge(det, s); brut();
      });
      propi('[data-sc="preu"]')?.addEventListener("input", () => pintaMarge(det, s));
      unitat.addEventListener("change", () => pintaMarge(det, s));
    });
  };

  // Benefici de tot l'itinerari, a la barra de baix (curt, perquè al mòbil no tapi la pantalla)
  function pintaBenefici(){
    if(!E) return;
    let el = $("edBenefici");
    if(!el){ $("edPP").insertAdjacentHTML("afterend", `<div class="meta net-total" id="edBenefici"></div>`); el = $("edBenefici"); }
    if(!tePremium() || !E.serveis.some(teNet)){ el.innerHTML = ""; return; }
    const n = E.it.num_persones || 1;
    // Només compten els serveis amb el net posat (amb les mateixes alternatives i opcionals que el total)
    const ambNet = IT.totals(E.serveis.map(s => ({ ...s, preu: teNet(s) ? s.preu : 0 })), {}, n).total;
    const net = IT.totals(E.serveis.map(s => ({ ...s, preu: teNet(s) ? nNet(s) : 0 })), {}, n).total;
    const g = ambNet - net, pc = ambNet ? g / ambNet * 100 : 0;
    const falten = E.serveis.filter(s => s.preu && !teNet(s)).length;
    el.innerHTML = `🔒 ${L("Hi guanyes", "Ganas")} <b class="${g < 0 ? "neg" : ""}">${euros(g, LANG)}</b>&nbsp;(${pcTxt(pc)}&nbsp;%) · ${L("net", "neto")} ${euros(net, LANG)}`
      + (falten ? ` <span class="opc">· ${L(`${falten} sense net`, `${falten} sin neto`)}</span>` : "");
    el.title = L("Només ho veus tu: el client no veu mai el net ni el benefici. Només compten els serveis que tenen el net posat.", "Solo lo ves tú: el cliente nunca ve el neto ni el beneficio. Solo cuentan los servicios que tienen el neto puesto.");
  }
  const total0 = actualitzarTotal;
  actualitzarTotal = function(){ total0(); pintaBenefici(); };

  // En desar, guarda també el net dels serveis que han canviat (el desat principal no el toca)
  const desar0 = desar;
  desar = async function(){
    const canviats = (E && E.serveis || []).filter(s => s._netCanviat).map(s => ({ id: s.id, net: teNet(s) ? nNet(s) : null }));
    const ok = await desar0.apply(this, arguments);
    if(!ok || DEMO || !canviats.length) return ok;
    for(const c of canviats){
      const { error } = await sb.from("it_serveis").update({ net: c.net }).eq("id", c.id);
      if(error){ toast(L("No s'ha pogut desar el preu net: ", "No se ha podido guardar el precio neto: ") + (error.message || error)); return false; }
    }
    E.serveis.forEach(s => delete s._netCanviat);
    return ok;
  };
  $("btnDesar").onclick = desar;
})();
