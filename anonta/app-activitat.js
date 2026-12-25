// App del client · Guarda què fa el client a l'app perquè l'agència ho pugui veure al panell:
//  quan obre l'app, quina pestanya del viatge mira i quins documents obre.
//  Si no hi ha connexió no es guarda res. El mateix moviment no es repeteix en 30 minuts (ho controla la base de dades).
(function(){
  const enLinia = () => navigator.onLine && !(window.AN_OFFLINE && AN_OFFLINE.estat().OFF) && typeof sb !== "undefined" && sb;
  const registra = (tipus, viatge, detall) => {
    if(!enLinia()) return;
    try{ sb.rpc("an_registra", { p_tipus: tipus, p_viatge: viatge || null, p_detall: detall || null }).then(() => {}, () => {}); }catch(e){}
  };

  // En obrir l'app (un cop per càrrega, quan ja hi ha sessió)
  let obert = false;
  const inici0 = inici;
  inici = async function(){
    const r = await inici0.apply(this, arguments);
    if(!obert){
      try{ const { data } = await sb.auth.getSession(); if(data && data.session){ obert = true; registra("obre"); } }catch(e){}
    }
    return r;
  };

  // Pestanya del viatge que mira
  const viatge0 = pantallaViatge;
  pantallaViatge = async function(id, tab){
    const r = await viatge0.apply(this, arguments);
    const actiu = document.querySelector("#main .pestanyes .actiu")?.dataset.t || tab || "resum";
    registra("pestanya", id, actiu);
    return r;
  };

  // Documents que obre
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("[data-doc]");
    if(!b) return;
    const m = location.hash.match(/^#viatge\/([^/]+)/);
    if(m) registra("document", m[1], b.dataset.doc);
  }, true);
})();
