// Anonta · Durant el mes de prova, l'agència pot reservar una demo al calendari (el mateix de la web d'Anonta)
// Els primers 7 dies surt ben visible; després, com un enllaç petit a la banda de la prova.
(function(){

  const base = comprovarProva;
  comprovarProva = async function(){
    const r = await base();
    try{ pinta(); }catch(e){}
    return r;
  };

  function pinta(){
    const ag = A.agencia, banda = $("bandaProva");
    if(DEMO || A.nomesApps || !ag || ag.pla !== "prova" || !ag.prova_fins || banda.classList.contains("amagat")) return;
    const dies = diesFins(ag.prova_fins);
    if(dies < 0) return;
    banda.querySelector("#demoProva")?.remove();
    const primersDies = dies >= 23;
    let html;
    if(primersDies){
      html = `<div id="demoProva" style="margin-top:10px;padding:12px;border-radius:12px;background:#fff;border:1px solid var(--linia)">
        <div class="fila entre" style="gap:10px;align-items:center">
          <span>👋 ${L("<strong>Vols que t'ensenyem com funciona?</strong> En una demo curta et mostrem com crear un viatge i què veuen els teus clients.",
            "<strong>¿Quieres que te enseñemos cómo funciona?</strong> En una demo corta te mostramos cómo crear un viaje y qué ven tus clientes.")}</span>
          <button class="boto petit" type="button" id="bDemanaDemo">📅 ${L("Reserva una demo", "Reserva una demo")}</button></div></div>`;
    }else{
      html = `<div id="demoProva" style="margin-top:6px"><button class="mini" type="button" id="bDemanaDemo">📅 ${L("Vols que t'ensenyem com funciona? Reserva una demo", "¿Quieres que te enseñemos cómo funciona? Reserva una demo")}</button></div>`;
    }
    banda.insertAdjacentHTML("beforeend", html);
    const b = $("bDemanaDemo"); if(b) b.onclick = obrir;
  }

  // Obre el mateix calendari (Calendly) que la web d'Anonta, amb el nom i el correu ja posats
  const CALENDARI = "https://calendly.com/rimuviatges/demo-anonta";
  function obrir(){
    const ag = A.agencia || {};
    const url = CALENDARI + "?name=" + encodeURIComponent(ag.nom || "") + "&email=" + encodeURIComponent(A.email || "");
    window.open(url, "_blank", "noopener");
  }
})();
