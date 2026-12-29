// Web anonta.es · Què inclou cada pla (Bàsic / Prèmium): textos dels plans i taula comparativa sota els preus.
// Es carrega des de config.js només a la pàgina principal. Es torna a aplicar cada cop que la pàgina repinta els preus
// (canvi d'idioma o de mensual/anual).
(function(){
  const T = {
    ca: { dA_b: "Fins a 10 viatges actius alhora. App amb el logo d'Anonta. Sense IA.", dA_p: "Viatges il·limitats, el teu logo i els teus colors, IA i cobraments des de l'app.",
          dI_p: "Tot el del Bàsic, IA per redactar, alternatives perquè el client triï i el preu net amb el teu benefici.",
          tit: "Què inclou cada pla?", b: "Bàsic", p: "Prèmium", nA: "📱 Anonta", nI: "🗺️ Itineraris",
          a: [["Viatges actius alhora", "Fins a 10", "Il·limitats"], ["App per als clients: itinerari, serveis, documents i «Avui»", "✓", "✓"], ["Xat amb els clients i notificacions al mòbil", "✓", "✓"], ["Duplicar viatges", "✓", "✓"], ["El teu logo i els teus colors a l'app", "Marca Anonta", "✓"], ["IA: omplir els serveis des del PDF i fer l'itinerari", "—", "✓"], ["Pagaments pendents i avís al mòbil abans de cada venciment", "✓", "✓"], ["Cobraments a l'app: com pagar (transferència, Bizum, targeta) i «Ja he pagat»", "—", "✓"], ["Recordatori de pagament per correu als clients sense notificacions", "—", "✓"]],
          i: [["Itineraris il·limitats, opcionals, total i preu per persona", "✓", "✓"], ["PDF i passar-los a viatge d'Anonta", "✓", "✓"], ["Redactar amb IA", "—", "✓"], ["Alternatives perquè el client triï", "—", "✓"], ["Preu net i benefici de cada itinerari (només el veu l'agència)", "—", "✓"]] },
    es: { dA_b: "Hasta 10 viajes activos a la vez. App con el logo de Anonta. Sin IA.", dA_p: "Viajes ilimitados, tu logo y tus colores, IA y cobros desde la app.",
          dI_p: "Todo lo del Básico, IA para redactar, alternativas para que el cliente elija y el precio neto con tu beneficio.",
          tit: "¿Qué incluye cada plan?", b: "Básico", p: "Prémium", nA: "📱 Anonta", nI: "🗺️ Itinerarios",
          a: [["Viajes activos a la vez", "Hasta 10", "Ilimitados"], ["App para los clientes: itinerario, servicios, documentos y «Hoy»", "✓", "✓"], ["Chat con los clientes y notificaciones en el móvil", "✓", "✓"], ["Duplicar viajes", "✓", "✓"], ["Tu logo y tus colores en la app", "Marca Anonta", "✓"], ["IA: rellenar los servicios desde el PDF y hacer el itinerario", "—", "✓"], ["Pagos pendientes y aviso en el móvil antes de cada vencimiento", "✓", "✓"], ["Cobros en la app: cómo pagar (transferencia, Bizum, tarjeta) y «Ya he pagado»", "—", "✓"], ["Recordatorio de pago por correo a los clientes sin notificaciones", "—", "✓"]],
          i: [["Itinerarios ilimitados, opcionales, total y precio por persona", "✓", "✓"], ["PDF y pasarlos a viaje de Anonta", "✓", "✓"], ["Redactar con IA", "—", "✓"], ["Alternativas para que el cliente elija", "—", "✓"], ["Precio neto y beneficio de cada itinerario (solo lo ve la agencia)", "—", "✓"]] }
  };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  let obert = false, aplicant = false;
  function aplica(){
    const taula = document.getElementById("taulaPreus"); if(!taula || aplicant) return;
    aplicant = true;
    const C = T[document.documentElement.lang === "ca" ? "ca" : "es"];
    // textos curts de cada pla (Anonta: Bàsic i Prèmium; Itineraris: Prèmium)
    const preus = taula.querySelectorAll(".preu");
    const det = (i, j, txt) => { const d = preus[i] && preus[i].querySelectorAll(".pla .det")[j]; if(d && d.textContent !== txt) d.textContent = txt; };
    det(0, 0, C.dA_b); det(0, 1, C.dA_p); det(1, 1, C.dI_p);
    // llista del que inclou Anonta: els cobraments i el recordatori per correu són del Prèmium
    llista();
    // taula comparativa
    let caixa = document.getElementById("comparaPlans");
    if(!caixa){
      caixa = document.createElement("div"); caixa.id = "comparaPlans";
      const ref = document.getElementById("pack") || taula;
      ref.after(caixa);
    }
    const files = (nom, ll) => `<div style="flex:1 1 300px"><h3 style="margin:0 0 8px">${esc(nom)}</h3><table style="width:100%;border-collapse:collapse;font-size:.95em">
      <tr><th></th><th style="padding:6px 4px">${esc(C.b)}</th><th style="padding:6px 4px">⭐ ${esc(C.p)}</th></tr>
      ${ll.map(([x, b, p]) => `<tr><td style="padding:7px 4px;border-top:1px solid #e3e8ef">${esc(x)}</td><td style="padding:7px 4px;border-top:1px solid #e3e8ef;text-align:center;white-space:nowrap">${esc(b)}</td><td style="padding:7px 4px;border-top:1px solid #e3e8ef;text-align:center;white-space:nowrap">${esc(p)}</td></tr>`).join("")}</table></div>`;
    const html = `<details style="margin-top:22px;background:#fff;border-radius:18px;padding:16px 20px"${obert ? " open" : ""}><summary style="cursor:pointer;font-weight:700;font-size:1.05em">📋 ${esc(C.tit)}</summary>
      <div style="display:flex;gap:26px;flex-wrap:wrap;margin-top:14px">${files(C.nA, C.a)}${files(C.nI, C.i)}</div></details>`;
    if(caixa.dataset.lang !== C.tit){ caixa.innerHTML = html; caixa.dataset.lang = C.tit; caixa.querySelector("details").addEventListener("toggle", e => obert = e.target.open); }
    aplicant = false;
  }
  const LLISTA = { "Pagaments pendents i avisos automàtics": "Pagaments pendents i avisos al mòbil (cobraments des de l'app i recordatori per correu, amb el Prèmium)",
                   "Pagos pendientes y avisos automáticos": "Pagos pendientes y avisos en el móvil (cobros desde la app y recordatorio por correo, con el Prémium)" };
  // Itineraris: després de «IA per redactar…» hi afegim el preu net i el benefici (Prèmium)
  const NET = { ca: "Preu net i benefici, que només veu l'agència", es: "Precio neto y beneficio, que solo ve la agencia" };
  function llista(){
    document.querySelectorAll("li").forEach(li => { const n = LLISTA[li.textContent.trim()]; if(n) li.textContent = n; });
    document.querySelectorAll("li.ia").forEach(li => {
      if(!/^IA p(er|ara) redactar (els dies|los días)/.test(li.textContent.trim())) return;
      if(li.nextElementSibling && li.nextElementSibling.dataset.net) return;
      const ca = /^IA per/.test(li.textContent.trim());
      li.insertAdjacentHTML("afterend", `<li class="ia" data-net="1">${esc(NET[ca ? "ca" : "es"])} <small>(${ca ? "Prèmium" : "Prémium"})</small></li>`);
    });
  }
  function inicia(){
    const taula = document.getElementById("taulaPreus"); if(!taula) return;
    aplica();
    new MutationObserver(aplica).observe(taula, { childList: true, subtree: true, characterData: true });
    new MutationObserver(aplica).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    new MutationObserver(() => setTimeout(llista, 0)).observe(document.body, { childList: true, subtree: true });
  }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", inicia); else inicia();
})();
