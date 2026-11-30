// Protegeix la llista de viatges:
//  - Si ningú ha entrat (per exemple, quan Chrome avisa que l'app es pot instal·lar), es manté la pantalla d'entrar.
//  - Si s'ha entrat però no hi ha cap viatge, mostra amb quin correu i un botó per tancar la sessió
//    (passa quan el mòbil o l'ordinador ja tenia obert un altre compte, per exemple el de l'agència).
(function(){
  const base = pantallaLlista;
  pantallaLlista = function(){
    if(document.getElementById("menu").classList.contains("amagat")){
      if(!document.getElementById("fLogin")) pantallaLogin();
      return;
    }
    base();
    if(S.viatges.length || !S.email) return;
    const es = S.idioma === "es";
    const d = document.createElement("div");
    d.className = "targeta centre";
    d.innerHTML = `<p style="margin-top:0">${es ? "Has entrado con" : "Has entrat amb"} <b>${esc(S.email)}</b>.</p>
      <p class="meta">${es ? "¿No es tu correo? Cierra la sesión y entra con el usuario y la contraseña que te ha enviado la agencia."
                            : "No és el teu correu? Tanca la sessió i entra amb l'usuari i la contrasenya que t'ha enviat l'agència."}</p>
      <button class="boto" type="button" id="bSortirBuit">${es ? "Cerrar sesión" : "Tanca la sessió"}</button>`;
    main.appendChild(d);
    d.querySelector("#bSortirBuit").onclick = async () => { await sb.auth.signOut(); location.hash = ""; location.reload(); };
  };
})();
