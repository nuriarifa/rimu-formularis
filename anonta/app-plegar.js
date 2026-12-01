// App del client · Serveis i dies de l'itinerari que es pleguen i despleguen
//  - Servei plegat: tipus, nom i dates. En tocar-lo s'obren els detalls. Els documents del servei sempre es veuen.
//  - Dia plegat: data i títol. En tocar-lo s'obren la foto, la descripció i les activitats. El dia d'avui surt obert.
//  - A dalt, un botó per obrir-ho o plegar-ho tot.
(function(){
  const X = (ca, es) => S.idioma === "es" ? es : ca;
  document.head.insertAdjacentHTML("beforeend", `<style>
    .plega{cursor:pointer;position:relative;padding-right:28px !important}
    .plega::after{content:"▾";position:absolute;right:4px;top:14px;font-size:16px;color:var(--gris);transition:transform .2s}
    .plega.tancat::after{transform:rotate(-90deg)}
    .plega.tancat .plegable{display:none}
    .servei.plega::after{top:12px}
    .servei.plega:first-child::after{top:0}
    .dia.plega{padding-right:36px !important}
    .dia.plega::after{right:14px;top:16px}
    .dia.plega.tancat h2{margin-bottom:0}
    .plega-tot{display:flex;justify-content:flex-end;margin:0 0 8px}
    .plega-tot button{background:none;border:0;color:var(--blau);font:inherit;font-size:14px;font-weight:600;cursor:pointer;padding:4px 2px}
  </style>`);

  // Converteix un element en plegable: «fixos» es queden visibles, la resta va dins de .plegable
  function plegable(el, fixos, obert){
    const resta = [...el.children].filter(k => !fixos.includes(k) && !k.classList.contains("docs-servei"));
    if(!resta.length) return false;
    const caixa = document.createElement("div");
    caixa.className = "plegable";
    const docs = el.querySelector(":scope > .docs-servei");
    el.insertBefore(caixa, docs || null);
    resta.forEach(k => caixa.appendChild(k));
    el.classList.add("plega");
    el.classList.toggle("tancat", !obert);
    return true;
  }
  function activa(cos){
    cos.querySelectorAll(".plega").forEach(el => el.addEventListener("click", e => {
      if(e.target.closest("a, button, input, img.foto")) return;
      if(getSelection && String(getSelection()).length) return; // si està seleccionant text (per copiar un localitzador), no es plega
      el.classList.toggle("tancat");
      botoTot(cos);
    }));
  }
  function botoTot(cos){
    const b = cos.querySelector(".plega-tot button"); if(!b) return;
    const algunTancat = !!cos.querySelector(".plega.tancat");
    b.textContent = algunTancat ? "▾ " + X("Obre-ho tot", "Abrirlo todo") : "▸ " + X("Plega-ho tot", "Plegarlo todo");
  }
  function afegeixBotoTot(cos){
    if(cos.querySelectorAll(".plega").length < 2) return;
    cos.insertAdjacentHTML("afterbegin", `<div class="plega-tot"><button type="button"></button></div>`);
    const b = cos.querySelector(".plega-tot button");
    b.onclick = () => {
      const obrir = !!cos.querySelector(".plega.tancat");
      cos.querySelectorAll(".plega").forEach(el => el.classList.toggle("tancat", !obrir));
      botoTot(cos);
    };
    botoTot(cos);
  }

  // ---- Serveis ----
  const serveisAnterior = tabServeis;
  tabServeis = function(cos, v, d){
    serveisAnterior(cos, v, d);
    cos.querySelectorAll(".servei").forEach(el => {
      const c = el.children[1]; if(!c) return;
      const k = [...c.children];
      const fixos = k.slice(0, 2); // tipus i nom
      const seg = k[2];
      if(seg && seg.classList.contains("meta") && /^\s*📅/.test(seg.textContent)) fixos.push(seg); // les dates també es veuen
      // es plega el contingut de la targeta, però es toca (i porta la fletxa) tota la targeta
      if(plegable(c, fixos, false)){ c.classList.remove("plega", "tancat"); el.classList.add("plega", "tancat"); }
    });
    activa(cos); afegeixBotoTot(cos);
  };

  // ---- Itinerari ----
  const itinerariAnterior = tabItinerari;
  tabItinerari = function(cos, v, d){
    itinerariAnterior(cos, v, d);
    const avui = AN.avui();
    cos.querySelectorAll(".dia").forEach((el, i) => {
      const k = [...el.children];
      const fixos = k.slice(0, 2); // data i títol
      plegable(el, fixos, d.dies[i] && d.dies[i].data === avui);
    });
    activa(cos); afegeixBotoTot(cos);
    cos.querySelector(".dia.plega:not(.tancat)")?.scrollIntoView({ block: "start" });
  };

  // si la pàgina ja s'havia pintat en una d'aquestes pestanyes, es torna a pintar
  if(/\/(serveis|itinerari)$/.test(location.hash) && document.querySelector(".pestanyes .actiu")) route(true);
})();
