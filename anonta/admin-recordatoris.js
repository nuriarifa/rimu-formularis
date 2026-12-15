// Anonta · Panell: recordatoris de pagament per als clients que no tenen les notificacions activades (pla Prèmium i prova)
//  - A dalt de la llista de viatges: els pagaments pendents que vencen d'aquí a 3 dies (o fa menys d'una setmana)
//    dels titulars sense notificacions, amb un botó per enviar-los el recordatori per WhatsApp amb el text ja escrit.
//  - El correu s'envia sol (tasca diària, tres dies abans del venciment); aquí es veu si ha sortit.
//  - S'afegeix a admin.js sense tocar-lo.
(function(){
  const telWA = t => {
    let d = String(t || "").replace(/\D/g, "");
    if(d.startsWith("00")) d = d.slice(2);
    if(d.length === 9) d = "34" + d;          // número espanyol sense prefix
    return d.length >= 10 ? d : "";
  };
  const dataDe = ts => ts ? dataCurta(String(ts).slice(0, 10)) : "";

  function textWA(r){
    const es = r.idioma === "es", T = (ca, cas) => es ? cas : ca;
    const imp = euros(r.import, es ? "es" : "ca"), dt = dataCurta(r.data_venciment);
    const vencut = r.data_venciment < AN.avui();
    const app = urlApp() + "#viatge/" + r.viatge_id + "/pagaments";
    return [
      `${T("Hola", "Hola")} ${r.nom || ""}! 😊`,
      vencut
        ? T(`Et recordem que el ${dt} va vèncer el pagament «${r.concepte}» de ${imp} del viatge ${r.titol}.`,
            `Te recordamos que el ${dt} venció el pago «${r.concepte}» de ${imp} del viaje ${r.titol}.`)
        : T(`Et recordem que el ${dt} venç el pagament «${r.concepte}» de ${imp} del viatge ${r.titol}.`,
            `Te recordamos que el ${dt} vence el pago «${r.concepte}» de ${imp} del viaje ${r.titol}.`),
      r.enllac_targeta ? T(`Pots pagar-lo amb targeta aquí: ${r.enllac_targeta}`, `Puedes pagarlo con tarjeta aquí: ${r.enllac_targeta}`) : "",
      r.a_lapp ? T(`A l'app tens totes les maneres de pagar: ${app}`, `En la app tienes todas las formas de pago: ${app}`) : "",
      T("Si ja l'has fet, no cal que facis res. Moltes gràcies!", "Si ya lo has hecho, no hace falta que hagas nada. ¡Muchas gracias!"),
      A.agencia?.nom || ""
    ].filter(Boolean).join("\n");
  }

  // A la demo es calcula amb les dades d'exemple (pagaments pendents dels propers 7 dies)
  async function demoPendents(){
    const [{ data: pags }, { data: vs }, { data: vcs }, { data: cls }] = await Promise.all([
      sb.from("an_pagaments").select("*"), sb.from("an_viatges").select("*"), sb.from("an_viatge_clients").select("*"), sb.from("an_clients").select("*")]);
    const dia = n => { const x = new Date(); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
    const out = [];
    (pags || []).filter(p => !p.data_pagament && !p.avis_pagat_at && p.data_venciment && p.data_venciment >= dia(-7) && p.data_venciment <= dia(7)).forEach(p => {
      const v = (vs || []).find(x => x.id === p.viatge_id); if(!v || v.estat === "cancelat") return;
      (vcs || []).filter(x => x.viatge_id === v.id && x.titular).forEach(x => {
        const c = (cls || []).find(k => k.id === x.client_id); if(!c) return;
        out.push({ ...p, titol: v.titol, a_lapp: !!(v.publicat && v.mostrar_pagaments), client_id: c.id, nom: c.nom, cognoms: c.cognoms,
          telefon: c.telefon, email: c.email, idioma: c.idioma, te_push: false });
      });
    });
    return { data: out.sort((a, b) => a.data_venciment.localeCompare(b.data_venciment)), error: null };
  }

  async function targeta(){
    const { data, error } = DEMO ? await demoPendents() : await sb.rpc("an_recordatoris_pendents");
    if(error || !Array.isArray(data)) return null;
    const llista = data.filter(r => !r.te_push);
    if(!llista.length) return null;
    const pendents = llista.filter(r => !r.recordat_wa_at), fets = llista.filter(r => r.recordat_wa_at);
    const fila = r => {
      const tel = telWA(r.telefon), vencut = r.data_venciment < AN.avui();
      const estat = [
        r.recordat_email_at ? `<span class="xip verd">📧 ${L("Correu enviat", "Correo enviado")} ${dataDe(r.recordat_email_at)}</span>` : "",
        r.recordat_wa_at ? `<span class="xip verd">💬 WhatsApp ${dataDe(r.recordat_wa_at)}</span>` : ""
      ].join(" ");
      return `<div class="doc" style="flex-wrap:wrap;gap:8px">
        <div class="n" style="flex:1;min-width:200px"><b>${esc(nomComplet(r))}</b>
          <span class="meta">${esc(r.titol)} · ${esc(r.concepte)}: ${euros(r.import, LANG)} · ${vencut ? L("va vèncer el ", "venció el ") : L("venç el ", "vence el ")}${dataCurta(r.data_venciment)}</span>
          ${estat ? `<span>${estat}</span>` : ""}</div>
        <span class="fila" style="margin:0">
          ${tel ? `<button class="boto petit${r.recordat_wa_at ? " sec" : ""}" type="button" data-wa="${r.id}|${r.client_id}">💬 ${r.recordat_wa_at ? L("Torna a enviar", "Volver a enviar") : L("Envia per WhatsApp", "Enviar por WhatsApp")}</button>`
            : `<span class="meta">${L("Sense telèfon", "Sin teléfono")}</span>`}
          <button class="boto sec petit" type="button" data-anar="${r.viatge_id}">${L("Obre", "Abrir")}</button>
        </span></div>`;
    };
    const html = `<div class="targeta" id="recordatorisPag">
      <h2 style="margin-top:0">💶 ${L("Recordatoris de pagament", "Recordatorios de pago")}</h2>
      <p class="meta" style="margin-top:0">${L("Aquests clients no tenen les notificacions de l'app activades. Per avisar-los per WhatsApp, prem el botó i el missatge ja surt escrit. Si se'ls ha enviat el recordatori automàtic per correu, ho veuràs aquí (📧).",
        "Estos clientes no tienen activadas las notificaciones de la app. Para avisarlos por WhatsApp, pulsa el botón y el mensaje ya sale escrito. Si se les ha enviado el recordatorio automático por correo, lo verás aquí (📧).")}</p>
      ${pendents.map(fila).join("") || `<p class="meta">${L("Ja els has avisat tots per WhatsApp ✓", "Ya los has avisado a todos por WhatsApp ✓")}</p>`}
      ${fets.length ? `<details style="margin-top:8px"><summary class="meta">${L("Ja avisats per WhatsApp", "Ya avisados por WhatsApp")} (${fets.length})</summary>${fets.map(fila).join("")}</details>` : ""}
    </div>`;
    return { html, llista };
  }

  async function pinta(hash = location.hash){
    if(A.nomesApps || !teIA()) return;
    const t = await targeta();
    if(!t || $("recordatorisPag") || location.hash !== hash) return;   // si mentrestant s'ha canviat de pantalla, res
    pantalla.insertAdjacentHTML("afterbegin", t.html);
    const caixa = $("recordatorisPag");
    caixa.querySelectorAll("[data-anar]").forEach(b => b.onclick = () => ir(`#viatge/${b.dataset.anar}/pagaments`));
    caixa.querySelectorAll("[data-wa]").forEach(b => b.onclick = async () => {
      const [pid, cid] = b.dataset.wa.split("|");
      const r = t.llista.find(x => x.id === pid && x.client_id === cid);
      if(!r) return;
      window.open("https://wa.me/" + telWA(r.telefon) + "?text=" + encodeURIComponent(textWA(r)), "_blank");
      const ara = new Date().toISOString();
      const { error } = await sb.from("an_pagaments").update({ recordat_wa_at: ara }).eq("id", pid);
      if(error) return avis(errMsg(error), true);
      caixa.remove(); pinta();
    });
  }

  const vistaViatges0 = vistaViatges;
  vistaViatges = async function(){
    await vistaViatges0();
    const hash = location.hash;
    await pinta(hash);
  };
})();
