// App del client · Avisos de connexió
//  - Sense internet: banda a dalt «Ara no tens connexió…» (desapareix sola quan torna la connexió).
//  - Pestanya Documents: consell per desar-los al mòbil abans de marxar, perquè ara només s'obren amb internet.
(function(){
  const X = (ca, es) => (typeof S !== "undefined" && S.idioma === "es") ? es : ca;
  document.head.insertAdjacentHTML("beforeend", `<style>
    #senseXarxa{position:sticky;top:0;z-index:50;background:#fff4d6;color:#5a4300;border-bottom:1px solid #f0d27a;padding:10px 14px;font-size:14px;line-height:1.35;text-align:center}
    .consellDocs{background:var(--blau-clar,#eef4fb);border-radius:12px;padding:10px 14px;margin:0 0 12px;font-size:14px;line-height:1.4}
  </style>`);

  function banda(){
    const ja = document.getElementById("senseXarxa");
    if(navigator.onLine){ ja && ja.remove(); return; }
    const txt = "📵 " + X("Ara no tens connexió. El viatge i els documents es tornaran a veure quan tinguis internet.",
                          "Ahora no tienes conexión. El viaje y los documentos se volverán a ver cuando tengas internet.");
    if(ja){ ja.textContent = txt; return; }
    const d = document.createElement("div"); d.id = "senseXarxa"; d.setAttribute("role", "status"); d.textContent = txt;
    document.body.prepend(d);
  }
  window.addEventListener("online", banda);
  window.addEventListener("offline", banda);
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", banda); else banda();

  if(typeof tabDocuments === "function"){
    const docs0 = tabDocuments;
    tabDocuments = function(cos, v, d){
      docs0(cos, v, d);
      if(!d || !d.docs || !d.docs.length) return;
      cos.insertAdjacentHTML("afterbegin", `<div class="consellDocs">📶 <b>${X("Els documents s'obren amb internet.", "Los documentos se abren con internet.")}</b><br>
        ${X("Abans de marxar, obre els que necessitis (bitllets, reserves, assegurança) i desa'ls al mòbil. Així els tindràs a l'avió o a l'estranger encara que no hi hagi connexió.",
            "Antes de salir, abre los que necesites (billetes, reservas, seguro) y guárdalos en el móvil. Así los tendrás en el avión o en el extranjero aunque no haya conexión.")}</div>`);
    };
  }
})();
