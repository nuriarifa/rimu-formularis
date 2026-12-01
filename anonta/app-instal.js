// App del client · Instal·lar l'app a la pantalla d'inici, sempre a mà
//  - L'avís surt a la llista i també dins del viatge (els clients amb un sol viatge no veuen mai la llista).
//  - Si el navegador no ofereix el botó d'instal·lar (iPhone, Samsung Internet, Firefox, Instagram…), surten les instruccions del seu mòbil.
//  - La ✕ l'amaga 7 dies; i al menú 👤 sempre hi ha «Instal·la l'app».
(function(){
  const X = (ca, es) => S.idioma === "es" ? es : ca;
  const ua = navigator.userAgent;
  const dintreApp = () => /FBAN|FBAV|Instagram|Line\/|TikTok|; wv\)/i.test(ua);  // navegadors interns d'altres apps
  const esAndroid = () => /android/i.test(ua);
  const esSamsung = () => /SamsungBrowser/i.test(ua);
  const iosAltre = () => /CriOS|FxiOS|EdgiOS/i.test(ua);
  const AJORNA = "anonta-instal-ajornat", DIES = 7;
  document.head.insertAdjacentHTML("beforeend", `<style>.instal .fila{flex-wrap:nowrap;flex-shrink:0;gap:6px}.instal .boto{white-space:nowrap}</style>`);
  const ajornat = () => { try{ const t = Number(localStorage.getItem(AJORNA) || 0); return Date.now() - t < DIES * 864e5; }catch{ return false; } };

  function passos(){
    if(dintreApp()) return [X("Ara tens l'app oberta dins d'una altra aplicació, i des d'aquí no es pot instal·lar.", "Ahora tienes la app abierta dentro de otra aplicación, y desde aquí no se puede instalar."),
      X("Toca els tres puntets (⋯ o ⋮) i tria «Obre al navegador» (Safari o Chrome).", "Toca los tres puntos (⋯ o ⋮) y elige «Abrir en el navegador» (Safari o Chrome)."),
      X("Un cop al navegador, torna a obrir aquest menú 👤 i segueix els passos.", "Una vez en el navegador, vuelve a abrir este menú 👤 y sigue los pasos.")];
    if(esIOS()) return [
      iosAltre() ? X("Toca el botó Compartir (el quadrat amb una fletxa ⬆️), a la barra de l'adreça.", "Toca el botón Compartir (el cuadrado con una flecha ⬆️), en la barra de la dirección.")
                 : X("Toca el botó Compartir (el quadrat amb una fletxa ⬆️), a baix de la pantalla.", "Toca el botón Compartir (el cuadrado con una flecha ⬆️), abajo de la pantalla."),
      X("Baixa una mica i tria «Afegeix a la pantalla d'inici».", "Baja un poco y elige «Añadir a la pantalla de inicio»."),
      X("Prem «Afegeix». Ja tindràs l'app amb la resta d'apps del mòbil.", "Pulsa «Añadir». Ya tendrás la app con el resto de apps del móvil."),
      ...(iosAltre() ? [X("Si no et surt l'opció, obre l'enllaç amb Safari.", "Si no te sale la opción, abre el enlace con Safari.")] : [])];
    if(esSamsung()) return [X("Toca el menú ☰ (a baix a la dreta).", "Toca el menú ☰ (abajo a la derecha)."),
      X("Tria «Afegeix la pàgina a» i després «Pantalla d'inici».", "Elige «Añadir página a» y después «Pantalla de inicio»."),
      X("Prem «Afegeix».", "Pulsa «Añadir».")];
    if(esAndroid()) return [X("Toca el menú ⋮ del navegador (a dalt a la dreta).", "Toca el menú ⋮ del navegador (arriba a la derecha)."),
      X("Tria «Instal·la l'aplicació» o «Afegeix a la pantalla d'inici».", "Elige «Instalar aplicación» o «Añadir a pantalla de inicio»."),
      X("Prem «Instal·la» o «Afegeix».", "Pulsa «Instalar» o «Añadir».")];
    return [X("A l'ordinador, amb Chrome o Edge: clica la icona d'instal·lar de la barra de l'adreça (una pantalla amb una fletxa) o el menú ⋮ → «Instal·la».", "En el ordenador, con Chrome o Edge: haz clic en el icono de instalar de la barra de la dirección (una pantalla con una flecha) o en el menú ⋮ → «Instalar»."),
      X("El més pràctic, però, és obrir l'enllaç al mòbil i instal·lar-la allà.", "Lo más práctico, eso sí, es abrir el enlace en el móvil e instalarla allí.")];
  }

  function instruccions(){
    if(promptInstal){ instalaAra(); return; }
    const f = document.createElement("div");
    f.className = "modal-fons";
    f.innerHTML = `<div class="modal">
      <h2 style="margin-top:0">📲 ${esc(X("Instal·la l'app al mòbil", "Instala la app en el móvil"))}</h2>
      <p class="meta" style="margin-top:0">${esc(X("Així la tindràs a la pantalla d'inici com qualsevol altra app, i no hauràs de buscar l'enllaç.", "Así la tendrás en la pantalla de inicio como cualquier otra app, y no tendrás que buscar el enlace."))}</p>
      <ol style="padding-left:20px;line-height:1.5">${passos().map(p => `<li style="margin-bottom:8px">${esc(p)}</li>`).join("")}</ol>
      <div class="fila entre" style="flex-wrap:wrap"><button class="boto sec petit" type="button" id="bCopiaEnllac">🔗 ${esc(X("Copia l'enllaç", "Copiar el enlace"))}</button>
        <button class="boto" type="button" data-tanca>${esc(X("D'acord", "De acuerdo"))}</button></div>
    </div>`;
    f.addEventListener("click", e => { if(e.target === f || e.target.hasAttribute("data-tanca")) f.remove(); });
    document.body.appendChild(f);
    f.querySelector("#bCopiaEnllac").onclick = async e => {
      const url = location.origin + location.pathname + location.search;
      try{ await navigator.clipboard.writeText(url); }catch{}
      e.target.textContent = "✓ " + X("Copiat", "Copiado");
    };
  }
  async function instalaAra(){
    const p = promptInstal; if(!p) return instruccions();
    p.prompt(); await p.userChoice; promptInstal = null; document.getElementById("instal")?.remove();
  }

  // L'avís: amb botó d'instal·lar si el navegador ho permet, i si no, «Com s'instal·la»
  bannerInstal = function(){
    if(esStandalone() || ajornat()) return "";
    return `<div class="instal" id="instal"><span>📲 ${esc(t("instal"))}</span><span class="fila">
      <button class="boto petit" type="button" id="bInstal">${esc(promptInstal ? t("instalBoto") : X("Com s'instal·la", "Cómo se instala"))}</button>
      <button class="mini" type="button" id="bInstalNo" aria-label="${esc(X("Tanca", "Cerrar"))}">✕</button></span></div>`;
  };
  activarBanner = function(){
    const b = document.getElementById("bInstal");
    if(b) b.onclick = () => promptInstal ? instalaAra() : instruccions();
    const n = document.getElementById("bInstalNo");
    if(n) n.onclick = () => { try{ localStorage.setItem(AJORNA, String(Date.now())); }catch{} document.getElementById("instal")?.remove(); };
  };

  // També dins del viatge
  const baseViatge = pantallaViatge;
  pantallaViatge = async function(...a){
    const r = await baseViatge.apply(this, a);
    posaAlViatge();
    return r;
  };
  // Si el viatge ja s'havia pintat abans de carregar aquest fitxer, s'hi afegeix ara
  const posaAlViatge = () => {
    if(document.getElementById("instal") || !main.querySelector(".viatge-titol")) return;
    const h = bannerInstal();
    if(h){ main.insertAdjacentHTML("afterbegin", h); activarBanner(); }
  };
  posaAlViatge(); setTimeout(posaAlViatge, 1500);
  // Si Chrome dona permís d'instal·lar més tard, el botó passa a ser «Instal·la»
  window.addEventListener("beforeinstallprompt", () => setTimeout(() => {
    const b = document.getElementById("bInstal"); if(b) b.textContent = t("instalBoto");
  }, 0));

  // Al menú 👤, sempre
  document.getElementById("bCompte").addEventListener("click", () => setTimeout(() => {
    if(esStandalone()) return;
    const m = [...document.querySelectorAll(".modal-fons")].pop();
    const hr = m?.querySelector("hr");
    if(!hr || m.querySelector("#bInstalMenu")) return;
    hr.insertAdjacentHTML("beforebegin", `<hr style="border:0;border-top:1px solid var(--linia);margin:18px 0">
      <button class="boto sec ample" type="button" id="bInstalMenu">📲 ${esc(X("Instal·la l'app al mòbil", "Instalar la app en el móvil"))}</button>`);
    m.querySelector("#bInstalMenu").onclick = () => { m.remove(); instruccions(); };
  }, 0));
})();
