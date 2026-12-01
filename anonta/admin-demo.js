// Anonta · Durant el mes de prova, l'agència pot demanar una demo (que li ensenyem com funciona)
// Els primers 7 dies surt ben visible; després, com un enllaç petit a la banda de la prova.
(function(){
  const clau = () => "anonta-demo-demanada-" + ((A.agencia && A.agencia.id) || "");
  const jaDemanada = () => { try{ return !!localStorage.getItem(clau()); }catch{ return false; } };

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
    if(jaDemanada()){
      html = `<div id="demoProva" class="meta" style="margin-top:6px">✓ ${L("Ens has demanat una demo. Et contactarem aviat!", "Nos has pedido una demo. ¡Te contactaremos pronto!")}</div>`;
    }else if(primersDies){
      html = `<div id="demoProva" style="margin-top:10px;padding:12px;border-radius:12px;background:#fff;border:1px solid var(--linia)">
        <div class="fila entre" style="gap:10px;align-items:center">
          <span>👋 ${L("<strong>Vols que t'ensenyem com funciona?</strong> En una demo de 20 minuts et mostrem com crear un viatge i què veuen els teus clients.",
            "<strong>¿Quieres que te enseñemos cómo funciona?</strong> En una demo de 20 minutos te mostramos cómo crear un viaje y qué ven tus clientes.")}</span>
          <button class="boto petit" type="button" id="bDemanaDemo">📅 ${L("Demana una demo", "Pide una demo")}</button></div></div>`;
    }else{
      html = `<div id="demoProva" style="margin-top:6px"><button class="mini" type="button" id="bDemanaDemo">📅 ${L("Vols que t'ensenyem com funciona? Demana una demo", "¿Quieres que te enseñemos cómo funciona? Pide una demo")}</button></div>`;
    }
    banda.insertAdjacentHTML("beforeend", html);
    const b = $("bDemanaDemo"); if(b) b.onclick = obrir;
  }

  function obrir(){
    modal(`<h2>📅 ${L("Demana una demo", "Pide una demo")}</h2>
      <p class="meta" style="margin-top:0">${L("Et contactarem per quedar i t'ensenyarem Anonta amb calma, amb els teus dubtes. És gratis.",
        "Te contactaremos para quedar y te enseñaremos Anonta con calma, con tus dudas. Es gratis.")}</p>
      <form id="fDemo">
        <div class="camp"><label for="dmTel">${L("Telèfon", "Teléfono")}</label><input id="dmTel" inputmode="tel" maxlength="30" placeholder="600 000 000" required></div>
        <div class="camp"><label for="dmCom">${L("Com prefereixes fer-la?", "¿Cómo prefieres hacerla?")}</label>
          <select id="dmCom"><option>${L("Videotrucada", "Videollamada")}</option><option>${L("Per telèfon", "Por teléfono")}</option><option>${L("M'és igual", "Me da igual")}</option></select></div>
        <div class="camp"><label for="dmQuan">${L("Quan et va millor?", "¿Cuándo te va mejor?")}</label>
          <select id="dmQuan"><option>${L("Al matí", "Por la mañana")}</option><option>${L("A la tarda", "Por la tarde")}</option><option>${L("M'és igual", "Me da igual")}</option></select></div>
        <div class="camp"><label for="dmNota">${L("Alguna cosa que vulguis veure? (opcional)", "¿Algo que quieras ver? (opcional)")}</label><textarea id="dmNota" rows="3" maxlength="800"></textarea></div>
        <div class="fila"><button class="boto" type="submit">${L("Envia", "Enviar")}</button><button class="boto sec" type="button" data-tanca>${L("Cancel·la", "Cancelar")}</button></div>
        <div class="error" id="dmErr"></div>
      </form>`, m => {
      m.querySelector("#fDemo").onsubmit = async e => {
        e.preventDefault();
        const tel = m.querySelector("#dmTel").value.trim();
        if(tel.replace(/\D/g, "").length < 9){ m.querySelector("#dmErr").textContent = L("Posa un telèfon perquè et puguem trucar.", "Pon un teléfono para que te podamos llamar."); return; }
        const boto = m.querySelector("button[type=submit]"); boto.disabled = true;
        const ag = A.agencia;
        try{
          const r = await fetch("https://formsubmit.co/ajax/admin@rimuviatges.com", {
            method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" },
            body: JSON.stringify({ _subject: "Demo d'Anonta: " + ag.nom, _template: "table", _captcha: "false", _replyto: A.email,
              "Agència": ag.nom, "Correu": A.email, "Telèfon": tel,
              "Com": m.querySelector("#dmCom").value, "Quan": m.querySelector("#dmQuan").value,
              "Vol veure": m.querySelector("#dmNota").value.trim() || "—",
              "Prova fins": dataCurta(ag.prova_fins), "Idioma": LANG })
          });
          if(!r.ok) throw new Error();
        }catch{
          boto.disabled = false;
          m.querySelector("#dmErr").textContent = L("No s'ha pogut enviar. Torna-ho a provar.", "No se ha podido enviar. Vuelve a intentarlo.");
          return;
        }
        try{ localStorage.setItem(clau(), new Date().toISOString()); }catch{}
        tancarModal();
        avis(L("Enviat ✓ Et contactarem aviat per quedar.", "Enviado ✓ Te contactaremos pronto para quedar."));
        pinta();
      };
    });
  }
})();
