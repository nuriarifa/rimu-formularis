// Anonta · Panell: duplicar un viatge (per als viatges que són iguals, com les sortides d'un mateix circuit)
// Es tria el títol, la nova data d'inici (totes les dates es mouen igual) i què es copia.
(function(){
  if(typeof vistaViatge !== "function") return;
  const base = vistaViatge;
  vistaViatge = async function(id, sub){
    await base(id, sub);
    const v = A.viatge;
    if(!v || v.id !== id || DEMO || !A.potCrear || $("bDuplicaV")) return;
    const cap = pantalla.querySelector(".fila.entre");
    if(!cap) return;
    cap.insertAdjacentHTML("afterend", `<p style="margin:4px 0 0"><button class="mini" type="button" id="bDuplicaV">📋 ${L("Duplicar el viatge", "Duplicar el viaje")}</button></p>`);
    $("bDuplicaV").onclick = () => obrir(v);
  };

  function obrir(v){
    const opcio = (k, t, si, ajuda) => `<label class="check" style="margin:6px 0"><input type="checkbox" name="${k}"${si ? " checked" : ""}> <span>${t}${ajuda ? `<br><span class="meta">${ajuda}</span>` : ""}</span></label>`;
    modal(`<h2>📋 ${L("Duplicar el viatge", "Duplicar el viaje")}</h2>
      <p class="meta" style="margin-top:0">${L("Es crea un viatge nou igual que aquest, sense publicar, perquè només hagis de canviar el que sigui diferent.",
        "Se crea un viaje nuevo igual que este, sin publicar, para que solo tengas que cambiar lo que sea diferente.")}</p>
      <form id="fDupl">
        <div class="camp"><label for="duTit">${L("Títol del viatge nou", "Título del viaje nuevo")}</label><input id="duTit" required value="${esc(v.titol + " " + L("(còpia)", "(copia)"))}"></div>
        <div class="camp"><label for="duIni">${L("Data d'inici del viatge nou", "Fecha de inicio del viaje nuevo")}</label><input id="duIni" type="date" value="${esc(v.data_inici || "")}">
          <div class="ajuda">${L("Totes les dates (serveis, itinerari i venciments) es mouen els mateixos dies.", "Todas las fechas (servicios, itinerario y vencimientos) se mueven los mismos días.")}</div></div>
        <p style="margin:10px 0 2px"><b>${L("Què vols copiar?", "¿Qué quieres copiar?")}</b></p>
        ${opcio("serveis", L("Serveis", "Servicios"), true)}
        ${opcio("itinerari", L("Itinerari dia a dia", "Itinerario día a día"), true)}
        ${opcio("desti", L("Informació de la destinació", "Información del destino"), true)}
        ${opcio("pagaments", L("Pagaments", "Pagos"), false, L("Tots com a pendents; revisa'n els imports i els noms.", "Todos como pendientes; revisa los importes y los nombres."))}
        ${opcio("documents", L("Documents", "Documentos"), false, L("Només si són els mateixos per a tothom (condicions, programa…), no els bons amb noms.", "Solo si son los mismos para todos (condiciones, programa…), no los bonos con nombres."))}
        ${opcio("viatgers", L("Viatgers", "Viajeros"), false)}
        <div class="fila" style="margin-top:12px"><button class="boto" type="submit">${L("Duplicar", "Duplicar")}</button><button class="boto sec" type="button" data-tanca>${L("Cancel·la", "Cancelar")}</button></div>
        <div class="meta" id="duEstat"></div><div class="error" id="duErr"></div>
      </form>`, m => {
      const f = m.querySelector("#fDupl");
      f.onsubmit = async e => {
        e.preventDefault();
        const boto = f.querySelector("button[type=submit]"); boto.disabled = true;
        const estat = m.querySelector("#duEstat"), err = m.querySelector("#duErr");
        estat.textContent = L("Duplicant…", "Duplicando…"); err.textContent = "";
        const { data, error } = await sb.rpc("an_duplicar_viatge", {
          p_viatge: v.id, p_titol: f.querySelector("#duTit").value.trim(), p_inici: f.querySelector("#duIni").value || null,
          p_serveis: f.serveis.checked, p_itinerari: f.itinerari.checked, p_desti: f.desti.checked,
          p_pagaments: f.pagaments.checked, p_documents: f.documents.checked, p_viatgers: f.viatgers.checked });
        if(error){
          boto.disabled = false; estat.textContent = "";
          err.textContent = /PROVA_ACABADA/.test(error.message) ? L("La prova s'ha acabat: no es poden crear viatges nous.", "La prueba ha terminado: no se pueden crear viajes nuevos.") : errMsg(error);
          return;
        }
        // Còpia de les fotos i els documents a la carpeta del viatge nou
        const fitxers = data.fitxers || [];
        let mal = 0;
        for(let i = 0; i < fitxers.length; i++){
          estat.textContent = L(`Copiant fitxers (${i + 1} de ${fitxers.length})…`, `Copiando archivos (${i + 1} de ${fitxers.length})…`);
          const { error: e2 } = await sb.storage.from(AN.BUCKET).copy(fitxers[i][0], fitxers[i][1]);
          if(e2) mal++;
        }
        tancarModal();
        avis(mal ? L(`Viatge duplicat, però ${mal} fitxer(s) no s'han pogut copiar: revisa les fotos i els documents.`, `Viaje duplicado, pero ${mal} archivo(s) no se han podido copiar: revisa las fotos y los documentos.`)
                 : L("Viatge duplicat ✓ Ara ja pots canviar el que sigui diferent.", "Viaje duplicado ✓ Ahora ya puedes cambiar lo que sea diferente."), !!mal);
        ir(`#viatge/${data.id}/dades`);
      };
    });
  }
})();
