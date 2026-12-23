// Anonta · Panell de l'agència: avisos de pagament
//  1) Banda a dalt quan la quota d'Anonta venç avui o ja ha vençut (fins que la paga).
//  2) «El meu compte» › Dades: activar l'avís del pagament final vençut als clients i adaptar-ne el text.
//  3) Fitxa del viatge › Pagaments: si el pagament final ha vençut, targeta vermella amb el botó per enviar un WhatsApp al titular.
(function(){
  if(DEMO) return;
  const eur = n => { const v = Math.round(n * 100) / 100; return v.toLocaleString(LANG === "es" ? "es-ES" : "ca-ES", { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 }) + " €"; };
  const dm = d => { const [y, m, dd] = String(d).slice(0, 10).split("-"); return `${dd}/${m}`; };

  // ---- 1) Quota pendent (avui o vençuda) ----
  async function banda(){
    $("bandaPagament")?.remove();
    if(!A.agencia || A.agencia.id === "rimu") return;
    let p = null;
    try{ const { data } = await sb.rpc("ag_pagament_urgent"); p = data; }catch(e){}
    if(!p) return;
    const imp = L("Import a pagar", "Importe a pagar") + ": " + eur(p.import);   // ja és el total, amb IVA
    const d = document.createElement("div");
    d.id = "bandaPagament"; d.className = "avis";
    d.style.cssText = "margin-bottom:14px;border-left:4px solid " + (p.vencut ? "#C0392B;background:#FDF0EF" : "var(--accent, var(--blau))");
    d.innerHTML = p.vencut
      ? `<b>⚠️ ${L("No ens consta el pagament", "No nos consta el pago")}</b><br>${esc(p.concepte)} · ${imp}.
         ${L(`Tens fins al <b>${dm(p.limit)}</b> per fer-lo; si no, el compte es desactivarà. Si ja l'has fet, prem «Ja he pagat».`, `Tienes hasta el <b>${dm(p.limit)}</b> para hacerlo; si no, la cuenta se desactivará. Si ya lo has hecho, pulsa «Ya he pagado».`)}`
      : `<b>💳 ${L("Avui és el dia de pagament", "Hoy es el día de pago")}</b><br>${esc(p.concepte)} · ${imp}.`;
    d.insertAdjacentHTML("beforeend", `<div class="fila" style="gap:8px;margin-top:8px">
      ${p.enllac ? `<a class="boto petit" href="${esc(p.enllac)}" target="_blank" rel="noopener">💳 ${L("Pagar amb targeta o Bizum", "Pagar con tarjeta o Bizum")}</a>` : ""}
      <button class="boto ${p.enllac ? "sec " : ""}petit" type="button" data-anar>${L("Veure com pagar", "Ver cómo pagar")}</button></div>`);
    d.querySelector("[data-anar]").onclick = () => { location.hash = "#compte/subs"; };
    const ref = $("bandaProva");
    ref ? ref.before(d) : document.querySelector("main")?.prepend(d);
  }
  const prova0 = comprovarProva;
  comprovarProva = async function(){
    const r = await prova0();
    banda();
    return r;
  };
  window.addEventListener("hashchange", () => { if(/^#compte/.test(location.hash)) setTimeout(banda, 1500); });

  // ---- 2) Configuració de l'avís als clients ----
  const compte0 = window.vistaCompte;
  if(compte0) window.vistaCompte = async function(){
    await compte0();
    const lloc = pantalla.querySelector('[data-cmcos="dades"]') || pantalla;
    if(!lloc || $("cfgImpagat")) return;
    const { data: c } = await sb.rpc("ag_avis_impagat_config");
    if(!c) return;
    lloc.insertAdjacentHTML("beforeend", `<div class="targeta" id="cfgImpagat"><h2 style="margin-top:0">⚠️ ${L("Avís de pagament final vençut", "Aviso de pago final vencido")}</h2>
      <p class="meta" style="margin-top:0">${L("L'endemà de la data límit del pagament final, si encara no està pagat, el titular rep una notificació (i un correu amb el pla Prèmium) i, a l'app, un avís que ha d'acceptar. A tu t'arriba un avís per enviar-li un WhatsApp.", "El día después de la fecha límite del pago final, si todavía no está pagado, el titular recibe una notificación (y un correo con el plan Prémium) y, en la app, un aviso que debe aceptar. A ti te llega un aviso para enviarle un WhatsApp.")}</p>
      <label class="check" style="margin:6px 0 12px"><input type="checkbox" id="ciActiu"${c.actiu ? " checked" : ""}> <b>${L("Activar l'avís", "Activar el aviso")}</b></label>
      <div class="camp"><label for="ciCa">${L("Condicions (en català)", "Condiciones (en catalán)")}</label><textarea id="ciCa" rows="3" maxlength="600" placeholder="${esc(c.def_ca)}">${esc(c.ca || "")}</textarea></div>
      <div class="camp"><label for="ciEs">${L("Condicions (en castellà)", "Condiciones (en castellano)")}</label><textarea id="ciEs" rows="3" maxlength="600" placeholder="${esc(c.def_es)}">${esc(c.es || "")}</textarea></div>
      <p class="meta" style="margin:-4px 0 10px">${L("Si els deixes en blanc, es fa servir el text que surt en gris.", "Si los dejas en blanco, se usa el texto que sale en gris.")}</p>
      <button class="boto" type="button" id="ciDesa">${L("Desar", "Guardar")}</button>
      <div class="error" id="ciErr"></div></div>`);
    $("ciDesa").onclick = async () => {
      const b = $("ciDesa"); b.disabled = true;
      const { error } = await sb.rpc("ag_desa_avis_impagat", { p_actiu: $("ciActiu").checked, p_ca: $("ciCa").value, p_es: $("ciEs").value });
      b.disabled = false;
      if(error){ $("ciErr").textContent = errMsg(error); return; }
      $("ciErr").textContent = ""; avis(L("Desat ✓", "Guardado ✓"));
    };
  };

  // ---- 3) Viatge › Pagaments: pagament final vençut i WhatsApp ----
  const tel = t => { let x = String(t || "").replace(/[^\d+]/g, ""); if(x.startsWith("+")) return x.slice(1); if(x.startsWith("00")) return x.slice(2); return x.length === 9 ? "34" + x : x; };
  function textWa(i, t){
    const es = t.idioma === "es", imp = eur(i.import), lloc = i.desti ? (es ? "a " : "a ") + i.desti : `«${i.viatge}»`;
    return es
      ? `¡Hola ${t.nom || ""}! Te escribimos de ${i.agencia}. Todavía no nos consta el pago final de vuestro viaje ${lloc} (${imp}), que vencía el ${dm(i.venciment)}. Si ya lo habéis hecho, decídnoslo y lo comprobamos 😊. Si no, recordad que debe hacerse hoy: según las condiciones de la reserva, si no se recibe hoy, la reserva quedaría anulada sin devolución de los importes abonados. Para cualquier duda, ¡aquí estamos!`
      : `Hola ${t.nom || ""}! Et escrivim de ${i.agencia}. Encara no ens consta el pagament final del vostre viatge ${lloc} (${imp}), que vencia el ${dm(i.venciment)}. Si ja l'heu fet, digueu-nos-ho i ho comprovem 😊. Si no, recordeu que s'ha de fer avui: segons les condicions de la reserva, si no es rep avui, la reserva quedaria anul·lada sense devolució dels imports abonats. Per qualsevol dubte, som aquí!`;
  }
  if(typeof subPagaments === "function"){
    const pag0 = subPagaments;
    subPagaments = async function(cont, v){
      await pag0(cont, v);
      let i = null;
      try{ const { data } = await sb.rpc("an_impagat_info", { p_viatge: v.id }); i = data; }catch(e){}
      if(!i) return;
      const tits = (i.titulars || []);
      cont.insertAdjacentHTML("afterbegin", `<div class="targeta" style="border-left:4px solid #C0392B;background:#FDF0EF">
        <b>⚠️ ${L("Pagament final vençut", "Pago final vencido")}</b>
        <div class="meta" style="margin:4px 0 8px">${esc(i.concepte || "")} · ${eur(i.import)} · ${L("vencia el", "vencía el")} ${dm(i.venciment)}
          ${i.diu_pagat_at ? `<br>🔔 ${L("El client diu que ja l'ha fet: comprova-ho i posa-hi la data de pagament.", "El cliente dice que ya lo ha hecho: compruébalo y pon la fecha de pago.")}`
            : i.acceptat_at ? `<br>✓ ${L("El client ha llegit i acceptat l'avís.", "El cliente ha leído y aceptado el aviso.")}`
            : i.avisat_at ? `<br>${L("El client ja ha rebut l'avís.", "El cliente ya ha recibido el aviso.")}` : ""}</div>
        <div class="fila" style="gap:8px;flex-wrap:wrap">${tits.length ? tits.map(t => t.telefon
            ? `<a class="boto petit" target="_blank" rel="noopener" href="https://wa.me/${tel(t.telefon)}?text=${encodeURIComponent(textWa(i, t))}">📲 ${L("Enviar WhatsApp a", "Enviar WhatsApp a")} ${esc(t.nom || "")}</a>`
            : `<span class="meta">${esc(t.nom || "")}: ${L("no té telèfon a la fitxa", "no tiene teléfono en la ficha")}</span>`).join("")
          : `<span class="meta">${L("El viatge no té cap titular.", "El viaje no tiene ningún titular.")}</span>`}</div>
      </div>`);
    };
  }
})();
