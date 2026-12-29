// Anonta · Agència desactivada per l'administradora: durant 30 dies només pot mirar i descarregar (no crea res nou).
// Li surt una banda a dalt amb els dies que queden i el botó «Reactivar el meu compte» (tria el pla i paga).
// Passats els 30 dies el compte es tanca: encara hi pot entrar, però només veu una pantalla per reactivar-lo
// (les seves dades es conserven i tornen a aparèixer quan es reactiva).
(function(){
  if(DEMO) return;

  // Botó de reactivar (o, si ja ha triat el pla, en quin punt està)
  async function posaReactivar(rb, tancada){
    const P = window.PLA_ANONTA; if(!P || !rb) return;
    try{ await P.carrega(); }catch(e){}
    if(P.obert()){ rb.innerHTML = `<div id="plaBanda">${P.bloc(true)}</div>`; P.lliga(rb); return; }
    rb.innerHTML = `<button class="boto${tancada ? "" : " petit"}" type="button" id="bReactivar">▶️ ${L("Reactivar el meu compte", "Reactivar mi cuenta")}</button>`;
    rb.querySelector("#bReactivar").onclick = () => {
      // Si el compte ja està tancat no té cap app activa: proposa Anonta Prèmium
      if(tancada && !["anonta", "formularis", "itineraris"].some(k => ((A.apps || {})[k] || {}).actiu))
        A.apps = { ...(A.apps || {}), anonta: { actiu: true, pla: "premium" } };
      P.triar(["anonta", "formularis", "itineraris"], { reactivar: true });
    };
  }

  // Compte tancat: no es mostra res més que la pantalla per reactivar-lo
  function pantallaTancada(){
    const nav = $("navPrincipal"); if(nav) nav.style.display = "none";
    if(location.hash) history.replaceState(null, "", location.pathname + location.search);
    $("bandaProva").classList.add("amagat");
    pantalla.innerHTML = `<div class="targeta" style="border-left:4px solid var(--coral, #e07a5f)">
      <h2 style="margin-top:0">🔒 ${L("El teu compte està tancat", "Tu cuenta está cerrada")}</h2>
      <p>${L("Les teves dades es conserven. Si vols tornar a fer servir Anonta, tria el pla i fes el pagament: quan l'haguem rebut, el compte es tornarà a obrir amb tot el que tenies.",
             "Tus datos se conservan. Si quieres volver a usar Anonta, elige el plan y haz el pago: cuando lo hayamos recibido, la cuenta se volverá a abrir con todo lo que tenías.")}</p>
      <div id="reactBanda" style="margin:14px 0 6px"></div>
      <p class="meta" style="margin:10px 0 0">${L("Dubtes? Escriu-nos a", "¿Dudas? Escríbenos a")} <a href="mailto:admin@rimuviatges.com">admin@rimuviatges.com</a>.</p></div>`;
    posaReactivar($("reactBanda"), true);
  }
  const route0 = route;
  window.removeEventListener("hashchange", route0);
  route = function(){ if(A.tancada) return pantallaTancada(); return route0(); };
  window.addEventListener("hashchange", route);

  const prova0 = comprovarProva;
  comprovarProva = async function(){
    const r = await prova0();
    if(!A.agencia || A.agencia.id === "rimu") return r;
    try{
      const { data } = await sb.rpc("ag_estat_compte");
      const fins = data && data.desactivada_fins;
      A.desactivada = fins || null;
      A.tancada = !fins && !!(data && data.tancada_at);
      if(A.tancada){ A.potCrear = false; pantallaTancada(); return r; }
      if(fins){
        const abans = A.potCrear;
        A.potCrear = false;
        // si la llista de viatges ja s'havia pintat amb el botó «Nou viatge», es torna a pintar
        if(abans && $("bNouViatge")) setTimeout(() => route(), 0);
        const dies = Math.max(0, diesFins(fins)), banda = $("bandaProva");
        banda.classList.remove("amagat");
        banda.style.background = "var(--coral-clar, #fdecea)";
        banda.innerHTML = `<b>⏸️ ${L("El teu compte està desactivat", "Tu cuenta está desactivada")}</b><br>
          ${L(`Fins al <b>${dataCurta(fins)}</b> (queden ${dies} dies) pots entrar a mirar i descarregar-ho tot, però no crear res nou. Els teus clients continuen veient els seus viatges.<br><b>Si el ${dataCurta(fins)} no has reactivat el compte, es tancarà.</b> Les teves dades es conserven i el pots reactivar quan vulguis.`,
              `Hasta el <b>${dataCurta(fins)}</b> (quedan ${dies} días) puedes entrar a mirar y descargarlo todo, pero no crear nada nuevo. Tus clientes siguen viendo sus viajes.<br><b>Si el ${dataCurta(fins)} no has reactivado la cuenta, se cerrará.</b> Tus datos se conservan y la puedes reactivar cuando quieras.`)}
          <div id="reactBanda" style="margin-top:10px"></div>
          <div class="meta" style="margin-top:6px">${L("Dubtes? Escriu-nos a", "¿Dudas? Escríbenos a")} <a href="mailto:admin@rimuviatges.com">admin@rimuviatges.com</a>.</div>`;
        await posaReactivar($("reactBanda"), false);
      }
    }catch(e){}
    return r;
  };
})();
