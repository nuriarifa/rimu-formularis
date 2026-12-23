// App del client · Pagament final vençut
//  - L'endemà de la data límit del pagament final (si no està pagat), el titular veu un avís:
//    pot anar a pagar, dir que ja l'ha fet o marcar que l'ha llegit i acceptar-lo (aleshores desapareix).
//  - A «Pagaments», els pagaments pendents que ja han vençut surten en vermell.
(function(){
  const X = (ca, es) => (typeof S !== "undefined" && S.idioma === "es") ? es : ca;
  const dm = d => { const [y, m, dd] = String(d).slice(0, 10).split("-"); return `${dd}/${m}`; };
  const vist = {};   // l'avís gran surt un cop per sessió; després queda la banda a dalt
  document.head.insertAdjacentHTML("beforeend", `<style>
    .impagat{border-left:4px solid #C0392B;background:#FDF0EF}
    .pag.vencut, .pag.vencut b{color:#B42318}
  </style>`);

  const offline = () => !!(window.AN_OFFLINE && AN_OFFLINE.estat().OFF) || !navigator.onLine;

  function textAvis(a){
    const imp = euros(a.import, S.idioma), cond = X(a.condicions_ca, a.condicions_es);
    return `<p style="margin-top:0">${esc(X(`Hola ${a.nom || ""}, encara no ens consta el pagament final del teu viatge (${imp}), que s'havia de fer abans del ${dm(a.venciment)}.`,
        `Hola ${a.nom || ""}, todavía no nos consta el pago final de tu viaje (${imp}), que debía hacerse antes del ${dm(a.venciment)}.`))}</p>
      <p>${esc(X("Si ja l'has fet, no et preocupis: prem «Ja l'he fet» i ho comprovarem.", "Si ya lo has hecho, no te preocupes: pulsa «Ya lo he hecho» y lo comprobaremos."))}</p>
      <p style="margin-bottom:0"><b>${esc(X("Si encara no, avui hi ets a temps.", "Si todavía no, hoy estás a tiempo."))}</b> ${esc(cond)}</p>`;
  }

  function finestra(id, a){
    vist[a.pagament_id] = true;
    const f = document.createElement("div");
    f.className = "modal-fons";
    f.innerHTML = `<div class="modal impagat">
      <h2 style="margin-top:0;color:#B42318">⚠️ ${esc(X("Pagament final pendent", "Pago final pendiente"))}</h2>
      ${textAvis(a)}
      <div class="fila" style="gap:8px;margin:14px 0">
        <button class="boto" type="button" data-pagar>💳 ${esc(X("Veure com pagar", "Ver cómo pagar"))}</button>
        <button class="boto sec" type="button" data-fet>${esc(X("Ja l'he fet", "Ya lo he hecho"))}</button></div>
      <label class="check" style="align-items:flex-start;gap:8px;margin:6px 0 10px"><input type="checkbox" data-llegit style="margin-top:3px">
        <span>${esc(X("He llegit l'avís i entenc que, si no faig el pagament avui, el viatge quedarà cancel·lat sense devolució dels imports abonats fins ara.",
          "He leído el aviso y entiendo que, si no hago el pago hoy, el viaje quedará cancelado sin devolución de los importes abonados hasta ahora."))}</span></label>
      <button class="boto ample" type="button" data-accepta disabled>${esc(X("Acceptar", "Aceptar"))}</button>
    </div>`;
    document.body.appendChild(f);
    const ok = f.querySelector("[data-accepta]");
    f.querySelector("[data-llegit]").onchange = e => ok.disabled = !e.target.checked;
    f.querySelector("[data-pagar]").onclick = () => { f.remove(); location.hash = `#viatge/${id}/pagaments`; };
    f.querySelector("[data-fet]").onclick = async e => {
      e.target.disabled = true;
      const { error } = await sb.rpc("an_impagat_respon", { p_pagament: a.pagament_id, p_accio: "pagat" });
      if(error){ e.target.disabled = false; return avis(t("err"), true); }
      f.remove(); document.getElementById("bandaImpagat")?.remove();
      avis(X("Gràcies! Ho comprovarem i t'ho confirmarem.", "¡Gracias! Lo comprobaremos y te lo confirmaremos."));
    };
    ok.onclick = async () => {
      ok.disabled = true;
      const { error } = await sb.rpc("an_impagat_respon", { p_pagament: a.pagament_id, p_accio: "accepta" });
      if(error){ ok.disabled = false; return avis(t("err"), true); }
      f.remove(); document.getElementById("bandaImpagat")?.remove();
    };
  }

  const viatge0 = pantallaViatge;
  pantallaViatge = async function(id, tab){
    await viatge0(id, tab);
    if(offline() || !sb) return;
    let a = null;
    try{ const { data } = await sb.rpc("an_avis_impagat", { p_viatge: id }); a = data; }catch(e){}
    if(!a || !location.hash.includes(id)) return;
    document.getElementById("bandaImpagat")?.remove();
    const tit = main.querySelector(".viatge-titol");
    tit?.insertAdjacentHTML("beforebegin", `<div class="targeta impagat" id="bandaImpagat" style="padding:12px 14px">
      <b style="color:#B42318">⚠️ ${esc(X("Pagament final pendent", "Pago final pendiente"))}</b>
      <div class="meta" style="margin:2px 0 8px">${esc(X(`Encara no ens consta (${euros(a.import, S.idioma)}). Avui és l'últim dia.`, `Todavía no nos consta (${euros(a.import, S.idioma)}). Hoy es el último día.`))}</div>
      <button class="boto petit" type="button">${esc(X("Llegir l'avís", "Leer el aviso"))}</button></div>`);
    document.querySelector("#bandaImpagat button").onclick = () => finestra(id, a);
    if(!vist[a.pagament_id]) finestra(id, a);
  };

  // Pagaments vençuts en vermell
  const pag0 = tabPagaments;
  tabPagaments = function(cos, v, d){
    pag0(cos, v, d);
    const avui = AN.avui(), pend = (d.pagaments || []).filter(p => !p.data_pagament);
    const files = [...cos.querySelectorAll(".targeta")].find(x => x.querySelector("h2")?.textContent.startsWith("⏳"))?.querySelectorAll(":scope > .pag");
    if(!files || files.length !== pend.length) return;
    pend.forEach((p, i) => {
      if(!p.data_venciment || p.data_venciment >= avui) return;
      files[i].classList.add("vencut");
      files[i].querySelector(".meta")?.insertAdjacentHTML("beforeend", ` · <b>⚠️ ${esc(X("Vençut", "Vencido"))}</b>`);
    });
  };
})();
