// Anonta · Pestanya «El meu compte»: l'agència hi veu la subscripció (plans, preus, pròxim pagament, triar i pagar el pla,
// historial de pagaments, baixa) i hi pot canviar les seves dades, les de facturació, el logo i els colors, i la contrasenya.
(function(){
  if(DEMO) return;
  const ES_RIMU = () => A.agencia && A.agencia.id === "rimu";
  const NOMS = () => ({ anonta: "🧳 Anonta", formularis: "📝 " + L("Formulari de viatgers", "Formulario de viajeros"), itineraris: "🗺️ " + L("Itineraris i pressupostos", "Itinerarios y presupuestos") });
  const eur = n => { const v = Math.round(n * 100) / 100; return v.toLocaleString(LANG === "es" ? "es-ES" : "ca-ES", { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 }) + " €"; };
  const ambIva = n => `${L("Import a pagar", "Importe a pagar")}: ${eur(n)}`;   // pagaments creats per l'administradora: ja porten el total (amb IVA)
  const preuTxt = (n, mes) => A.tarifa === "agent"
    ? `${eur(n)}${mes ? "/mes" : ""} + IVA (${eur(n * 1.21)} ${L("amb IVA", "con IVA")})`
    : `${eur(n)}${mes ? "/mes" : ""}${L(" IVA inclòs", " IVA incluido")}`;
  let D = null;

  // ---- Pestanya, navegació i ruta ----
  const nav0 = pintaNav;
  pintaNav = function(){
    nav0();
    const nav = $("navPrincipal");
    if(!nav || nav.querySelector('[data-vista="compte"]')) return;
    const b = document.createElement("button"); b.type = "button"; b.dataset.vista = "compte";
    b.textContent = "⚙️ " + L("El meu compte", "Mi cuenta");
    b.onclick = () => ir("#compte");
    const ag = nav.querySelector('[data-vista="agencies"]');
    ag ? nav.insertBefore(b, ag) : nav.appendChild(b);
    marcaNav();
  };
  const marca0 = marcaNav;
  marcaNav = function(){
    marca0();
    const v = location.hash.replace(/^#/, "").split("/")[0];
    if(v === "compte") document.querySelectorAll("#navPrincipal button").forEach(b => b.classList.toggle("actiu", b.dataset.vista === "compte"));
  };
  const route0 = route;
  window.removeEventListener("hashchange", route0);
  route = function(){
    const v = location.hash.replace(/^#/, "").split("/")[0];
    if(v === "compte"){ const sub = location.hash.split("/")[1]; if(sub) tabCompte = sub; marcaNav(); window.scrollTo(0, 0); return vistaCompte(); }
    return route0();
  };
  window.addEventListener("hashchange", route);

  // Apps que l'agència té gratis (no paga ni compten per al descompte del paquet)
  const provaC = comprovarProva;
  comprovarProva = async function(){
    const r = await provaC();
    if(!ES_RIMU() && !A.gratuites){ try{ const { data } = await sb.rpc("ag_compte"); A.gratuites = (data && data.gratuites) || []; }catch(e){} }
    return r;
  };

  // ---- Subscripció ----
  const gratuita = k => (A.gratuites || []).includes(k);
  function estat(k){ return window.AN_BAIXA ? AN_BAIXA.estat(k) : "no"; }
  function preuMes(k, x){
    if(!window.TARIFES) return null;
    const T = TARIFES[A.tarifa === "agent" ? "agent" : "web"];
    const base = k === "anonta" ? T.anonta[x.pla === "basic" ? "basic" : "premium"]
      : k === "itineraris" ? T.itineraris[x.ia ? "premium" : "basic"] : T.formularis;
    const pack = ["anonta", "formularis", "itineraris"].every(a => estat(a) === "activa" && !gratuita(a));
    return pack ? base * (1 - (TARIFES.descomptePack || 0) / 100) : base;
  }
  function liniaApp(k){
    const x = (A.apps || {})[k] || {}, e = estat(k);
    if(e === "no" || e === "pendent") return "";
    let det;
    if(e === "prova") det = `<span class="xip blau">🎁 ${L("Prova gratuïta fins al", "Prueba gratuita hasta el")} ${dataCurta(x.prova_fins)}</span>`;
    else if(e === "acabada") det = `<span class="xip coral">⏳ ${L("Prova acabada", "Prueba terminada")}</span>`;
    else if(gratuita(k)) det = `<span class="xip verd">✓ ${L("Activa", "Activa")}</span> <span class="xip blau">🎁 ${L("Gratuïta", "Gratuita")}</span>`;
    else {
      const m = preuMes(k, x), anual = x.periode === "anual";
      const pla = k === "formularis" ? "" : (k === "anonta" ? (x.pla === "basic" ? L("Bàsic", "Básico") : L("Prèmium", "Prémium")) : (x.ia ? L("Prèmium", "Prémium") : L("Bàsic", "Básico"))) + " · ";
      det = `<span class="xip verd">✓ ${L("Activa", "Activa")}</span><div class="meta" style="margin-top:4px">${pla}${anual ? L("Pla anual", "Plan anual") : L("Pla mensual", "Plan mensual")}${m != null ? " · " + preuTxt(anual ? m * ((TARIFES && TARIFES.mesosAny) || 10) : m) + (anual ? L(" l'any", " al año") : L(" al mes", " al mes")) : ""}${x.renova ? `<br>${anual ? L("Es renova el", "Se renueva el") : L("Pròxim pagament", "Próximo pago")} ${dataCurta(x.renova)}` : ""}</div>`;
    }
    const baixa = (A.demanaBaixa || {})[k];
    const bx = e !== "activa" ? "" : baixa
      ? `<div style="margin-top:6px"><span class="xip coral">⌛ ${L("Has demanat la baixa", "Has pedido la baja")}</span> <button class="mini" type="button" data-nobaixa="${k}">${L("M'ho he repensat", "Me lo he pensado mejor")}</button></div>`
      : `<div style="margin-top:6px;text-align:right"><button class="mini" type="button" data-baixa="${k}" style="opacity:.75">${L("Donar-me de baixa", "Darme de baja")}</button></div>`;
    return `<div class="doc" style="display:block;padding:10px 0"><b>${NOMS()[k]}</b><div style="margin-top:4px">${det}</div>${bx}</div>`;
  }
  function blocSubscripcio(){
    const linies = ["anonta", "formularis", "itineraris"].map(liniaApp).join("");
    const pla = window.PLA_ANONTA ? PLA_ANONTA.bloc(false) : "";
    return `<div class="targeta" id="cmSubs"><h2 style="margin-top:0">💳 ${L("La meva subscripció", "Mi suscripción")}</h2>
      ${A.tarifa === "agent" ? `<p style="margin:0 0 6px"><span class="xip verd">⭐ ${L("Preu especial per a agents de Rimu Viatges", "Precio especial para agentes de Rimu Viatges")}</span></p>` : ""}
      ${linies || `<p class="meta">${L("Encara no tens cap app.", "Todavía no tienes ninguna app.")}</p>`}
      ${pla ? `<div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--linia)" id="cmPla">${pla}</div>` : ""}
      <p class="meta" style="margin:10px 0 0">${L("Per afegir una altra app, ves a «Les meves apps».", "Para añadir otra app, ve a «Mis apps».")}</p></div>`;
  }
  const metodeTxt = m => ({ targeta: L("Targeta", "Tarjeta"), transferencia: L("Transferència", "Transferencia"), bizum: "Bizum", efectiu: L("Efectiu", "Efectivo") }[m] || m);
  function blocHistorial(){
    const h = (D && D.historial) || [];
    if(!h.length) return "";
    const desc = items => (items || []).map(x => `${NOMS()[x.app]}${x.app === "formularis" ? "" : " · " + (x.pla === "premium" ? L("Prèmium", "Prémium") : L("Bàsic", "Básico"))}`).join(", ");
    return `<div class="targeta"><h2 style="margin-top:0">🧾 ${L("Historial de pagaments", "Historial de pagos")}</h2>
      ${h.map(p => `<div class="doc" style="display:block;padding:10px 0">
        <div class="fila entre" style="gap:8px;align-items:flex-start"><b>${dataCurta(String(p.data).slice(0, 10))}</b>
          ${p.estat === "activat" ? `<span class="xip verd">✓ ${L("Confirmat", "Confirmado")}</span>` : `<span class="xip blau">⌛ ${L("Pendent de confirmar", "Pendiente de confirmar")}</span>`}</div>
        <div class="meta">${p.concepte ? esc(p.concepte) : desc(p.items)}<br>${p.periode ? (p.periode === "anual" ? L("Anual", "Anual") : L("Mensual", "Mensual")) + " · " : ""}${p.concepte ? eur(p.import) : preuTxt(p.import)}${p.metode ? " · " + metodeTxt(p.metode) : ""}</div>
        <div class="fila" style="gap:6px;margin-top:4px">${p.factura ? `<button class="boto sec petit" type="button" data-comp="${esc(p.factura)}">🧾 ${L("Descarregar la factura", "Descargar la factura")}</button>` : ""}
        ${p.comprovant ? `<button class="mini" type="button" data-comp="${esc(p.comprovant)}">📄 ${L("Veure el comprovant", "Ver el justificante")}</button>` : ""}</div>
      </div>`).join("")}</div>`;
  }

  // ---- Pagaments pendents (quotes que l'administradora ha demanat) ----
  const ibanBonic = x => String(x || "").replace(/\s/g, "").replace(/(.{4})/g, "$1 ").trim();
  function blocPendents(){
    const ll = (D && D.pendents) || [];
    if(!ll.length) return "";
    const b = D.banc || {};
    return `<div class="targeta" id="cmPend" style="border-left:4px solid var(--accent, var(--blau))"><h2 style="margin-top:0">💳 ${L("Pendent de pagar", "Pendiente de pago")}</h2>
      ${ll.map(p => `<div class="doc" style="display:block;padding:10px 0" data-pend="${p.id}">
        <b>${esc(p.concepte)}</b><div class="meta">${ambIva(p.import)}${p.venciment ? ` · ${L("abans del", "antes del")} ${dataCurta(p.venciment)}` : ""}</div>
        <div class="fila" style="gap:6px;margin-top:8px">
          ${p.enllac ? `<a class="boto petit" href="${esc(p.enllac)}" target="_blank" rel="noopener">💳 ${L("Pagar amb targeta o Bizum", "Pagar con tarjeta o Bizum")}</a>` : ""}
          <button class="boto sec petit" type="button" data-pagat>${L("Ja he pagat", "Ya he pagado")}</button></div>
      </div>`).join("")}
      ${b.iban ? `<p class="meta" style="margin:8px 0 0">🏦 ${L("També pots pagar per transferència", "También puedes pagar por transferencia")}: <b>${esc(ibanBonic(b.iban))}</b>${b.titular ? ` (${esc(b.titular)})` : ""}. ${L("Després prem «Ja he pagat» i puja el justificant.", "Después pulsa «Ya he pagado» y sube el justificante.")}</p>` : ""}
      ${b.bizum ? `<p class="meta" style="margin:6px 0 0">📱 ${ll.some(x => x.enllac) ? L("Si des de l'enllaç no pots pagar, fes un Bizum al", "Si desde el enlace no puedes pagar, haz un Bizum al") : L("O per Bizum al", "O por Bizum al")} <b>${esc(String(b.bizum).replace(/(\d{3})(\d{3})(\d{3})/, "$1 $2 $3"))}</b>. ${L("Després prem «Ja he pagat».", "Después pulsa «Ya he pagado».")}</p>` : ""}
    </div>`;
  }
  function jaPagat(p){
    modal(`<h2>✅ ${L("Ja he pagat", "Ya he pagado")}</h2>
      <p style="margin-top:0"><b>${esc(p.concepte)}</b><br>${ambIva(p.import)}</p>
      <div class="camp"><label for="jpMet">${L("Com has pagat?", "¿Cómo has pagado?")}</label><select id="jpMet">
        ${p.enllac ? `<option value="targeta">${L("Des de l'enllaç (targeta o Bizum)", "Desde el enlace (tarjeta o Bizum)")}</option>` : ""}<option value="transferencia">${L("Per transferència", "Por transferencia")}</option>${(D.banc || {}).bizum ? `<option value="bizum">${L("Bizum al número", "Bizum al número")} ${esc(String(D.banc.bizum).replace(/(\d{3})(\d{3})(\d{3})/, "$1 $2 $3"))}</option>` : ""}</select></div>
      <div class="camp" id="jpCompC"><label for="jpComp">${L("Justificant de la transferència (PDF o foto)", "Justificante de la transferencia (PDF o foto)")}</label><input id="jpComp" type="file" accept="application/pdf,image/*"></div>
      <div class="fila"><button class="boto" type="button" id="jpOk">${L("Enviar", "Enviar")}</button><button class="boto sec" type="button" data-tanca>${L("Cancel·la", "Cancelar")}</button></div>
      <div class="error" id="jpErr"></div>`, m => {
      const met = m.querySelector("#jpMet"), cc = m.querySelector("#jpCompC");
      const etiq = cc.querySelector("label");
      const mostra = () => { cc.style.display = met.value === "targeta" ? "none" : "";
        etiq.textContent = met.value === "bizum" ? L("Captura del Bizum (opcional)", "Captura del Bizum (opcional)") : L("Justificant de la transferència (PDF o foto)", "Justificante de la transferencia (PDF o foto)"); };
      met.onchange = mostra; mostra();
      m.querySelector("#jpOk").onclick = async () => {
        const err = m.querySelector("#jpErr"), bt = m.querySelector("#jpOk"), f = m.querySelector("#jpComp").files[0];
        let ruta = null;
        if(f && f.size > 10 * 1024 * 1024){ err.textContent = L("El fitxer és massa gran (màxim 10 MB).", "El archivo es demasiado grande (máximo 10 MB)."); return; }
        if(met.value === "transferencia"){
          if(!f){ err.textContent = L("Puja el justificant de la transferència.", "Sube el justificante de la transferencia."); return; }
          if(f.size > 10 * 1024 * 1024){ err.textContent = L("El fitxer és massa gran (màxim 10 MB).", "El archivo es demasiado grande (máximo 10 MB)."); return; }
        }
        bt.disabled = true;
        if(f && met.value !== "targeta"){
          ruta = `${D.id}/${Date.now()}-${AN.nomFitxerSegur ? AN.nomFitxerSegur(f.name) : "justificant"}`;
          const { error: eu } = await sb.storage.from("comprovants").upload(ruta, f, { contentType: f.type || "application/octet-stream" });
          if(eu){ bt.disabled = false; err.textContent = errMsg(eu); return; }
        }
        const { error } = await sb.rpc("ag_pagament_pagat", { p_id: p.id, p_metode: met.value, p_comprovant: ruta });
        if(error){ bt.disabled = false; err.textContent = errMsg(error); return; }
        fetch("https://formsubmit.co/ajax/admin@rimuviatges.com", { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify({ _subject: `Quota pagada: ${D.nom}`, _template: "table", _captcha: "false", _replyto: A.email, "Agència": D.nom, "Concepte": p.concepte,
            "Import": eur(p.import), "Com": met.value === "targeta" ? "Des de l'enllaç (targeta o Bizum)" : met.value === "bizum" ? "Bizum al teu número" : "Transferència", "Justificant": ruta ? "Sí, el tens al panell" : "—",
            "Què has de fer": "Comprova el cobrament i prem «Confirmar el cobrament» (pestanya Agències)", "Panell": new URL("admin.html#agencies", location.href).href }) }).catch(() => {});
        tancarModal(); avis(L("Gràcies! Ho confirmarem en breu.", "¡Gracias! Lo confirmaremos en breve.")); vistaCompte();
      };
    });
  }

  // ---- Dades ----
  const camp = (id, etiq, valor, extra) => `<div class="camp"><label for="${id}">${etiq}</label><input id="${id}" value="${esc(valor || "")}" ${extra || ""}></div>`;
  function blocDades(){
    return `<form class="targeta" id="cmDades"><h2 style="margin-top:0">🏢 ${L("Dades de l'agència", "Datos de la agencia")}</h2>
      ${camp("cmNom", L("Nom de l'agència", "Nombre de la agencia"), D.nom, 'required maxlength="120"')}
      ${camp("cmEmail", L("Correu on reps els avisos", "Correo donde recibes los avisos"), D.email_avis, 'type="email" maxlength="200"')}
      ${camp("cmWhats", L("WhatsApp o telèfon", "WhatsApp o teléfono"), D.whatsapp, 'type="tel" maxlength="40"')}
      <p class="meta" style="margin:-4px 0 12px">${L("Per entrar al panell continues fent servir el correu de sempre:", "Para entrar en el panel sigues usando el correo de siempre:")} <b>${esc(A.email || "")}</b></p>
      <h2 style="margin:18px 0 8px;font-size:1.05em">🧾 ${L("Dades de facturació", "Datos de facturación")}</h2>
      ${camp("cmRao", L("Raó social", "Razón social"), D.fact_rao, 'maxlength="200"')}
      ${camp("cmNif", "NIF / CIF", D.fact_nif, 'maxlength="30" autocomplete="off"')}
      <div class="camp"><label for="cmAdr">${L("Adreça fiscal", "Dirección fiscal")}</label><textarea id="cmAdr" rows="2" maxlength="400">${esc(D.fact_adreca || "")}</textarea></div>
      <button class="boto" type="submit">${L("Desar les dades", "Guardar los datos")}</button>
      <div class="error" id="cmErr"></div></form>`;
  }
  const dadesBase = () => ({ nom: D.nom, email_avis: D.email_avis, whatsapp: D.whatsapp, fact_rao: D.fact_rao, fact_nif: D.fact_nif, fact_adreca: D.fact_adreca });

  // ---- Logo i colors ----
  const hex = c => "#" + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("").toUpperCase();
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const fosc = h => hex(rgb(h).map(v => v * 0.78)), clar = h => hex(rgb(h).map(v => v + (255 - v) * 0.9));
  function colorsDelLogo(src){
    return new Promise(resolve => {
      const img = new Image(); img.crossOrigin = "anonymous";
      img.onload = () => {
        try{
          const c = document.createElement("canvas"), n = 80; c.width = n; c.height = n;
          const x = c.getContext("2d"); x.drawImage(img, 0, 0, n, n);
          const px = x.getImageData(0, 0, n, n).data, cubs = {};
          for(let i = 0; i < px.length; i += 4){
            const [r, g, b, a] = [px[i], px[i+1], px[i+2], px[i+3]];
            if(a < 128) continue;
            const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
            if(mx > 235 && mn > 235) continue;
            if(mx - mn < 25 && mx > 60) continue;
            const k = [r >> 5, g >> 5, b >> 5].join(",");
            (cubs[k] = cubs[k] || { n: 0, r: 0, g: 0, b: 0 }).n++;
            cubs[k].r += r; cubs[k].g += g; cubs[k].b += b;
          }
          const llista = Object.values(cubs).sort((a, b) => b.n - a.n).map(c => [c.r / c.n, c.g / c.n, c.b / c.n]);
          if(!llista.length) return resolve(null);
          const dist = (a, b) => Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]);
          const lum = c => (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;
          let prin = llista[0];
          while(lum(prin) > 0.55) prin = prin.map(v => v * 0.85);
          const acc = llista.find(c => dist(c, llista[0]) > 90) || prin;
          resolve({ color: hex(prin), accent: hex(acc) });
        }catch(e){ resolve(null); }
      };
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }
  function blocMarca(){
    if(ES_RIMU()) return "";
    if(!D.permet_marca) return `<div class="targeta"><h2 style="margin-top:0">🎨 ${L("Logo i colors", "Logo y colores")}</h2>
      <p class="meta" style="margin:0">${L("Amb Anonta Prèmium, l'app dels teus clients surt amb el teu logo i els teus colors.", "Con Anonta Prémium, la app de tus clientes sale con tu logo y tus colores.")}</p></div>`;
    return `<div class="targeta" id="cmMarca"><h2 style="margin-top:0">🎨 ${L("Logo i colors", "Logo y colores")}</h2>
      <p class="meta" style="margin-top:0">${L("És el que veuen els teus clients a l'app.", "Es lo que ven tus clientes en la app.")}</p>
      <div style="text-align:center;margin:8px 0 12px"><img id="cmLogo" alt="" style="max-height:70px;max-width:220px;${D.logo_url ? "" : "display:none"}" src="${esc(D.logo_url || "")}"></div>
      <div class="camp"><label for="cmFitxer">${L("Canviar el logo (PNG, JPG o WEBP)", "Cambiar el logo (PNG, JPG o WEBP)")}</label><input id="cmFitxer" type="file" accept="image/png,image/jpeg,image/webp"></div>
      <div class="fila" style="gap:18px;margin:6px 0 12px">
        <label class="check" style="gap:8px"><input type="color" id="cmColor" value="${esc(D.color || "#1F3A5F")}" style="width:44px;height:34px;padding:0;border:0"> ${L("Color principal", "Color principal")}</label>
        <label class="check" style="gap:8px"><input type="color" id="cmAccent" value="${esc(D.accent || "#E79893")}" style="width:44px;height:34px;padding:0;border:0"> ${L("Color secundari", "Color secundario")}</label>
      </div>
      <p class="meta" style="margin:-4px 0 12px">${L("Quan puges un logo, n'agafem els colors automàticament. Després els pots retocar.", "Cuando subes un logo, cogemos sus colores automáticamente. Después los puedes retocar.")}</p>
      <button class="boto" type="button" id="cmDesaMarca">${L("Desar el logo i els colors", "Guardar el logo y los colores")}</button>
      <div class="error" id="cmErrM"></div></div>`;
  }

  // ---- Contrasenya ----
  function blocPass(){
    return `<form class="targeta" id="cmPass" autocomplete="off"><h2 style="margin-top:0">🔒 ${L("Canviar la contrasenya", "Cambiar la contraseña")}</h2>
      <div class="camp"><label for="cmP1">${L("Contrasenya nova", "Contraseña nueva")}</label><input id="cmP1" type="password" minlength="8" autocomplete="new-password" required></div>
      <div class="camp"><label for="cmP2">${L("Repeteix-la", "Repítela")}</label><input id="cmP2" type="password" minlength="8" autocomplete="new-password" required></div>
      <p class="meta" style="margin:-4px 0 12px">${L("Mínim 8 caràcters. Serveix per a totes les apps.", "Mínimo 8 caracteres. Sirve para todas las apps.")}</p>
      <button class="boto" type="submit">${L("Canviar la contrasenya", "Cambiar la contraseña")}</button>
      <div class="error" id="cmErrP"></div></form>`;
  }

  // ---- Factures ----
  let tabCompte = "subs";
  function blocFactures(){
    const ll = (D && D.factures) || [];
    return `<div class="targeta"><h2 style="margin-top:0">🧾 ${L("Les meves factures", "Mis facturas")}</h2>
      ${ll.length ? ll.map(f => `<div class="doc" style="display:block;padding:10px 0">
        <div class="fila entre" style="gap:8px"><b>${f.numero ? esc(f.numero) + " · " : ""}${dataCurta(String(f.data).slice(0, 10))}</b>${f.import != null ? `<b>${eur(f.import)}</b>` : ""}</div>
        ${f.concepte ? `<div class="meta">${esc(f.concepte)}</div>` : ""}
        <div style="margin-top:6px"><button class="boto sec petit" type="button" data-comp="${esc(f.fitxer)}">⬇️ ${L("Descarregar", "Descargar")}</button></div>
      </div>`).join("") : `<p class="meta" style="margin:0">${L("Encara no tens cap factura. Quan te'n pugem una, et sortirà aquí i rebràs un avís.", "Todavía no tienes ninguna factura. Cuando te subamos una, te saldrá aquí y recibirás un aviso.")}</p>`}</div>`;
  }

  // ---- Vista ----
  window.vistaCompte = async function(){
    pantalla.innerHTML = `<p class="meta">${L("Carregant…", "Cargando…")}</p>`;
    const [{ data, error }] = await Promise.all([sb.rpc("ag_compte"), window.PLA_ANONTA && !ES_RIMU() ? PLA_ANONTA.carrega().catch(() => {}) : null]);
    if(error || !data){ pantalla.innerHTML = `<div class="targeta"><p>${L("No s'han pogut carregar les dades del compte.", "No se han podido cargar los datos de la cuenta.")}</p></div>`; return; }
    D = data; A.gratuites = data.gratuites || [];
    if(ES_RIMU()){
      pantalla.innerHTML = `<h2 style="margin:0 0 14px">⚙️ ${L("El meu compte", "Mi cuenta")}</h2>${blocDades()}${blocMarca()}${blocPass()}`;
      return lliga();
    }
    const nf = (D.factures || []).length;
    const P = [["subs", "💳 " + L("Subscripció i pagaments", "Suscripción y pagos")], ["factures", "🧾 " + L("Factures", "Facturas") + (nf ? ` (${nf})` : "")], ["dades", "🏢 " + L("Dades", "Datos")]];
    pantalla.innerHTML = `<h2 style="margin:0 0 14px">⚙️ ${L("El meu compte", "Mi cuenta")}</h2>
      <nav class="pestanyes" id="cmPest">${P.map(([k, t]) => `<button type="button" data-cmp="${k}" class="${k === tabCompte ? "actiu" : ""}">${t}</button>`).join("")}</nav>
      <div data-cmcos="subs"${tabCompte === "subs" ? "" : " hidden"}>${blocPendents() + blocSubscripcio() + blocHistorial()}</div>
      <div data-cmcos="factures"${tabCompte === "factures" ? "" : " hidden"}>${blocFactures()}</div>
      <div data-cmcos="dades"${tabCompte === "dades" ? "" : " hidden"}>${blocDades()}${blocMarca()}${blocPass()}</div>`;
    pantalla.querySelectorAll("[data-cmp]").forEach(b => b.onclick = () => {
      tabCompte = b.dataset.cmp;
      pantalla.querySelectorAll("[data-cmp]").forEach(x => x.classList.toggle("actiu", x === b));
      pantalla.querySelectorAll("[data-cmcos]").forEach(c => c.hidden = c.dataset.cmcos !== tabCompte);
    });
    lliga();
  };

  function lliga(){
    if($("cmPend")) $("cmPend").querySelectorAll("[data-pend]").forEach(f => f.querySelector("[data-pagat]").onclick = () => jaPagat(D.pendents.find(x => x.id === f.dataset.pend)));
    const sub = $("cmSubs");
    if(sub){
      if(window.PLA_ANONTA && $("cmPla")) PLA_ANONTA.lliga($("cmPla"));
      sub.querySelectorAll("[data-baixa]").forEach(b => b.onclick = () => window.AN_BAIXA && AN_BAIXA.demanar(b.dataset.baixa));
      sub.querySelectorAll("[data-nobaixa]").forEach(b => b.onclick = async () => {
        const { error } = await sb.rpc("ag_cancela_baixa", { p_app: b.dataset.nobaixa });
        if(error) return avis(errMsg(error), true);
        delete (A.demanaBaixa || {})[b.dataset.nobaixa];
        avis(L("Sol·licitud de baixa anul·lada. Continues tenint l'app.", "Solicitud de baja anulada. Sigues teniendo la app.")); vistaCompte();
      });
    }
    pantalla.querySelectorAll("[data-comp]").forEach(b => b.onclick = async () => {
      const w = window.open("", "_blank");
      const { data: s, error } = await sb.storage.from("comprovants").createSignedUrl(b.dataset.comp, 300);
      if(error || !s){ w && w.close(); return avis(L("No s'ha pogut obrir el comprovant.", "No se ha podido abrir el justificante."), true); }
      if(w) w.location = s.signedUrl; else location.href = s.signedUrl;
    });

    $("cmDades").onsubmit = async e => {
      e.preventDefault();
      const nou = { nom: $("cmNom").value.trim(), email_avis: $("cmEmail").value.trim(), whatsapp: $("cmWhats").value.trim(),
        fact_rao: $("cmRao").value.trim(), fact_nif: $("cmNif").value.trim().toUpperCase(), fact_adreca: $("cmAdr").value.trim() };
      if(!nou.nom){ $("cmErr").textContent = L("Posa el nom de l'agència.", "Pon el nombre de la agencia."); return; }
      const boto = e.target.querySelector("button[type=submit]"); boto.disabled = true;
      const { error } = await sb.rpc("ag_desar_compte", { p: nou });
      boto.disabled = false;
      if(error){ $("cmErr").textContent = errMsg(error); return; }
      $("cmErr").textContent = "";
      Object.assign(D, nou);
      if(A.agencia) A.agencia.nom = nou.nom;
      avis(L("Dades desades ✓", "Datos guardados ✓"));
    };

    if($("cmMarca")){
      let fitxer = null;
      const logo = $("cmLogo");
      $("cmFitxer").onchange = async () => {
        fitxer = $("cmFitxer").files[0] || null;
        if(!fitxer) return;
        if(fitxer.size > 5 * 1024 * 1024){ $("cmErrM").textContent = L("El logo és massa gran (màxim 5 MB).", "El logo es demasiado grande (máximo 5 MB)."); fitxer = null; return; }
        $("cmErrM").textContent = "";
        const url = URL.createObjectURL(fitxer);
        logo.src = url; logo.style.display = "";
        const c = await colorsDelLogo(url);
        if(c){ $("cmColor").value = c.color.toLowerCase(); $("cmAccent").value = c.accent.toLowerCase(); }
      };
      $("cmDesaMarca").onclick = async () => {
        const boto = $("cmDesaMarca"); boto.disabled = true; $("cmErrM").textContent = "";
        const color = $("cmColor").value.toUpperCase(), accent = $("cmAccent").value.toUpperCase();
        const p = { ...dadesBase(), color, color_fosc: fosc(color), color_clar: clar(color), accent, accent_clar: clar(accent) };
        if(fitxer){
          const ext = (fitxer.name.split(".").pop() || "png").toLowerCase().replace("jpeg", "jpg");
          const ruta = `${D.id}/logo-${Date.now()}.${["png", "jpg", "webp"].includes(ext) ? ext : "png"}`;
          const { error: eu } = await sb.storage.from("logos-agencies").upload(ruta, fitxer, { contentType: fitxer.type || "image/png" });
          if(eu){ boto.disabled = false; $("cmErrM").textContent = errMsg(eu); return; }
          p.logo_url = sb.storage.from("logos-agencies").getPublicUrl(ruta).data.publicUrl;
        }
        const { error } = await sb.rpc("ag_desar_compte", { p });
        boto.disabled = false;
        if(error){ $("cmErrM").textContent = errMsg(error); return; }
        Object.assign(D, { color, accent }, p.logo_url ? { logo_url: p.logo_url } : {});
        if(A.agencia){ Object.assign(A.agencia, { color, color_fosc: p.color_fosc, color_clar: p.color_clar, accent, accent_clar: p.accent_clar }, p.logo_url ? { logo_url: p.logo_url } : {}); AN.posarMarca(A.agencia); }
        fitxer = null; $("cmFitxer").value = "";
        avis(L("Logo i colors desats ✓", "Logo y colores guardados ✓"));
      };
    }

    $("cmPass").onsubmit = async e => {
      e.preventDefault();
      const p1 = $("cmP1").value, p2 = $("cmP2").value;
      if(p1.length < 8){ $("cmErrP").textContent = L("Ha de tenir almenys 8 caràcters.", "Debe tener al menos 8 caracteres."); return; }
      if(p1 !== p2){ $("cmErrP").textContent = L("Les dues contrasenyes no coincideixen.", "Las dos contraseñas no coinciden."); return; }
      const boto = e.target.querySelector("button[type=submit]"); boto.disabled = true;
      const { error } = await sb.auth.updateUser({ password: p1 });
      boto.disabled = false;
      if(error){ $("cmErrP").textContent = errMsg(error); return; }
      $("cmErrP").textContent = ""; e.target.reset();
      avis(L("Contrasenya canviada ✓", "Contraseña cambiada ✓"));
    };
  }
})();
