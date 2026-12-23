// Anonta · Agència desactivada per l'administradora: durant 30 dies només pot mirar i descarregar (no crea res nou).
// Li surt una banda a dalt amb els dies que queden. Passats els 30 dies el compte es tanca sol (les dades es conserven).
(function(){
  if(DEMO) return;
  const prova0 = comprovarProva;
  comprovarProva = async function(){
    const r = await prova0();
    if(!A.agencia || A.agencia.id === "rimu") return r;
    try{
      const { data } = await sb.rpc("ag_estat_compte");
      const fins = data && data.desactivada_fins;
      A.desactivada = fins || null;
      if(fins){
        const abans = A.potCrear;
        A.potCrear = false;
        // si la llista de viatges ja s'havia pintat amb el botó «Nou viatge», es torna a pintar
        if(abans && $("bNouViatge")) setTimeout(() => route(), 0);
        const dies = Math.max(0, diesFins(fins)), banda = $("bandaProva");
        banda.classList.remove("amagat");
        banda.style.background = "var(--coral-clar, #fdecea)";
        banda.innerHTML = `<b>⏸️ ${L("El teu compte està desactivat", "Tu cuenta está desactivada")}</b><br>
          ${L(`Fins al <b>${dataCurta(fins)}</b> (queden ${dies} dies) pots entrar a mirar i descarregar-ho tot, però no crear res nou. Els teus clients continuen veient els seus viatges.`,
              `Hasta el <b>${dataCurta(fins)}</b> (quedan ${dies} días) puedes entrar a mirar y descargarlo todo, pero no crear nada nuevo. Tus clientes siguen viendo sus viajes.`)}
          <div id="reactBanda" style="margin-top:10px"></div>
          <div class="meta" style="margin-top:6px">${L("Dubtes? Escriu-nos a", "¿Dudas? Escríbenos a")} <a href="mailto:admin@rimuviatges.com">admin@rimuviatges.com</a>.</div>`;
        const P = window.PLA_ANONTA, rb = $("reactBanda");
        if(P){
          try{ await P.carrega(); }catch(e){}
          if(P.obert()){ rb.innerHTML = `<b>▶️ ${L("Reactivació", "Reactivación")}</b>${P.bloc(true)}`; P.lliga(rb); }
          else{
            rb.innerHTML = `<button class="boto petit" type="button" id="bReactivar">▶️ ${L("Reactivar el meu compte", "Reactivar mi cuenta")}</button>`;
            $("bReactivar").onclick = () => P.triar(["anonta", "formularis", "itineraris"], { reactivar: true });
          }
        }
      }
    }catch(e){}
    return r;
  };
})();
