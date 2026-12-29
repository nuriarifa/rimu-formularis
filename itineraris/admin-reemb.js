// Itineraris · Hotels: tarifa no reemborsable i reemborsable (per a tots els plans).
//  El preu del servei és el no reemborsable; a extra.reemb = { preu, def } hi ha el reemborsable i quina surt triada.
//  El client tria a l'enllaç i el total canvia (com amb els règims).
(function(){
  const num = v => { const x = parseFloat(String(v).replace(",", ".")); return isNaN(x) ? "" : Math.max(0, x); };
  function html(s){
    const r = (s.extra || {}).reemb, on = !!r;
    return `<div class="ample net-bloc" data-reemb-bloc style="margin-top:10px">
      <label class="check"><input type="checkbox" data-reemb-on${on ? " checked" : ""}> <span>🔁 <strong>${L("Tarifa reemborsable i no reemborsable", "Tarifa reembolsable y no reembolsable")}</strong> <span class="opc">(${L("el client tria", "el cliente elige")})</span></span></label>
      <div data-reemb-cos${on ? "" : " hidden"} style="margin-top:8px">
        <p class="opc" style="margin:0 0 8px">${L("El preu de dalt és el <b>no reemborsable</b>. Aquí hi poses el reemborsable, en la mateixa unitat (per persona o total del grup).", "El precio de arriba es el <b>no reembolsable</b>. Aquí pones el reembolsable, en la misma unidad (por persona o total del grupo).")}</p>
        <label>${L("Preu reemborsable (€)", "Precio reembolsable (€)")}</label>
        <input data-reemb-preu type="number" min="0" step="0.01" inputmode="decimal" value="${on && r.preu !== "" && r.preu != null ? r.preu : ""}" placeholder="0,00">
        <label style="margin-top:8px">${L("Quina surt triada quan el client obre l'itinerari?", "¿Cuál sale elegida cuando el cliente abre el itinerario?")}</label>
        <div class="opcions">
          <label><input type="radio" name="rb_${s.id}" value="no"${!on || r.def !== "si" ? " checked" : ""}> ${L("No reemborsable", "No reembolsable")}</label>
          <label><input type="radio" name="rb_${s.id}" value="si"${on && r.def === "si" ? " checked" : ""}> ${L("Reemborsable", "Reembolsable")}</label>
        </div>
      </div></div>`;
  }

  const lliga0 = lligarServeis;
  lligarServeis = function(cont){
    lliga0(cont);
    cont.querySelectorAll("details.srv").forEach(det => {
      if(det.dataset.reembLligat) return; det.dataset.reembLligat = 1;
      const s = E.serveis.find(x => x.id === det.dataset.srv); if(!s || s.tipus !== "hotel") return;
      // el bloc de l'hotel d'aquest servei (no el d'un servei de dins)
      const bloc = [...det.querySelectorAll(".bloc-tipus")].find(x => x.closest("details.srv") === det && x.querySelector('[data-ex="regim"]'));
      if(!bloc) return;
      bloc.insertAdjacentHTML("beforeend", html(s));
      const b = bloc.querySelector("[data-reemb-bloc]");
      const on = b.querySelector("[data-reemb-on]"), cos = b.querySelector("[data-reemb-cos]"), preu = b.querySelector("[data-reemb-preu]");
      on.addEventListener("change", () => {
        s.extra = s.extra || {};
        if(on.checked){ s.extra.reemb = { preu: num(preu.value), def: (b.querySelector(`input[name="rb_${s.id}"]:checked`) || {}).value || "no" }; cos.hidden = false; preu.focus(); }
        else { delete s.extra.reemb; cos.hidden = true; }
        brut();
      });
      preu.addEventListener("input", () => { if(s.extra && s.extra.reemb){ s.extra.reemb.preu = num(preu.value); brut(); } });
      b.querySelectorAll(`input[name="rb_${s.id}"]`).forEach(r => r.addEventListener("change", () => { if(s.extra && s.extra.reemb){ s.extra.reemb.def = r.value; brut(); } }));
    });
  };
})();
