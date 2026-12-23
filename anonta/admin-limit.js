// Anonta · Pla Bàsic: fins a 10 viatges actius alhora (els que encara no han acabat; no compten els cancel·lats).
// A la llista de viatges l'agència veu quants en porta i, si arriba al límit, ja no en pot crear més
// i li proposem passar a Prèmium (els que ja té els pot continuar editant).
// També afegeix la taula «Què inclou cada pla» a «El meu compte».
(function(){
  if(DEMO) return;
  async function llegeix(){
    if(!A.agencia || A.agencia.id === "rimu") return null;
    try{ const { data } = await sb.rpc("an_limit_viatges"); A.limitViatges = data || null; }catch(e){ A.limitViatges = null; }
    const d = A.limitViatges;
    const alLimit = !!(d && d.pla === "basic" && d.actius >= d.limit);
    if(alLimit){ A.potCrear = false; A.alLimit = true; }
    else if(A.alLimit){ A.alLimit = false; if(!A.desactivada && !A.tancada) A.potCrear = true; }
    return d;
  }
  const vv0 = vistaViatges;
  vistaViatges = async function(){
    const d = await llegeix();
    await vv0();
    if(!d || d.pla !== "basic" || $("limitViatges")) return;
    const ple = d.actius >= d.limit;
    const cap = pantalla.querySelector(".fila.entre");
    const html = `<div class="targeta" id="limitViatges" style="margin:0 0 14px;padding:12px 14px${ple ? ";border-left:4px solid var(--coral, #e07a5f)" : ""}">
      <div class="fila entre" style="gap:8px;align-items:center"><b>📊 ${L(`${d.actius} de ${d.limit} viatges actius`, `${d.actius} de ${d.limit} viajes activos`)}</b>
        <span class="meta">${L("Pla Bàsic", "Plan Básico")}</span></div>
      <div style="height:6px;border-radius:3px;background:var(--linia);margin:8px 0 6px;overflow:hidden"><div style="height:100%;width:${Math.min(100, Math.round(d.actius / d.limit * 100))}%;background:${ple ? "var(--coral, #e07a5f)" : "var(--blau)"}"></div></div>
      <p class="meta" style="margin:0">${ple
        ? L(`Has arribat als ${d.limit} viatges actius del pla Bàsic. Els que ja tens els pots continuar editant; per crear-ne de nous, espera que se n'acabi algun o passa a Prèmium (viatges il·limitats).`,
            `Has llegado a los ${d.limit} viajes activos del plan Básico. Los que ya tienes los puedes seguir editando; para crear nuevos, espera a que termine alguno o pasa a Prémium (viajes ilimitados).`)
        : L(`Amb el pla Bàsic pots tenir fins a ${d.limit} viatges a la vegada. Quan un viatge s'acaba, deixa lloc per a un altre.`,
            `Con el plan Básico puedes tener hasta ${d.limit} viajes a la vez. Cuando un viaje termina, deja sitio para otro.`)}</p>
      ${ple && window.PLA_ANONTA ? `<button class="boto petit" type="button" id="bMillora" style="margin-top:8px">⭐ ${L("Passar a Prèmium", "Pasar a Prémium")}</button>` : ""}
    </div>`;
    if(cap) cap.insertAdjacentHTML("afterend", html); else pantalla.insertAdjacentHTML("afterbegin", html);
    const b = $("bMillora");
    if(b) b.onclick = async () => { try{ await PLA_ANONTA.carrega(); }catch(e){} PLA_ANONTA.triar(["anonta"], { millora: true }); };
  };

  // A «El meu compte», sota la subscripció: què inclou cada pla de les apps que té
  const vc0 = window.vistaCompte;
  if(vc0) window.vistaCompte = async function(){
    await vc0();
    const sub = $("cmSubs");
    if(!sub || !window.PLA_ANONTA || !PLA_ANONTA.taula || $("cmTaula")) return;
    const apps = ["anonta", "formularis", "itineraris"].filter(k => { const x = (A.apps || {})[k] || {}; return x.actiu && !(A.gratuites || []).includes(k); });
    sub.insertAdjacentHTML("beforeend", `<div id="cmTaula">${PLA_ANONTA.taula(apps.length ? apps : ["anonta", "itineraris"])}</div>`);
  };
})();
