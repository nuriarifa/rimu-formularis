// App del client · Durant el viatge, a la portada (Resum) surt «Avui»: el dia de l'itinerari i els serveis d'avui,
// i una línia amb el que toca demà. Abans i després del viatge no canvia res.
(function(){
  const X = (ca, es) => S.idioma === "es" ? es : ca;
  const mes = (data, n) => { const d = new Date(data + "T12:00:00"); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

  // El dia de l'itinerari d'una data: pel camp data o, si els dies no en tenen, per la posició
  function diaDe(v, d, data){
    if(!d.dies.length) return null;
    const perData = d.dies.find(x => x.data === data);
    if(perData) return perData;
    if(d.dies.some(x => x.data) || !v.data_inici) return null;
    return d.dies[AN.diesEntre(v.data_inici, data)] || null;
  }
  // Serveis que comencen (o acaben, si són de diversos dies) en aquella data
  function serveisDe(d, data){
    const r = [];
    d.serveis.forEach(s => {
      if(s.data_inici === data) r.push({ s, hora: s.hora_inici, fi: false });
      else if(s.data_fi === data && s.data_inici && s.data_inici < data) r.push({ s, hora: s.hora_fi, fi: true });
    });
    return r.sort((a, b) => (a.hora || "99").localeCompare(b.hora || "99"));
  }

  const base = tabResum;
  tabResum = function(cos, v, d){
    base(cos, v, d);
    const avui = AN.avui();
    if(!v.data_inici || avui < v.data_inici || (v.data_fi && avui > v.data_fi)) return;
    const dia = diaDe(v, d, avui), serveis = serveisDe(d, avui);
    const dema = v.data_fi && avui < v.data_fi ? mes(avui, 1) : null;
    const diaDema = dema ? diaDe(v, d, dema) : null, serveisDema = dema ? serveisDe(d, dema) : [];
    if(!dia && !serveis.length && !diaDema && !serveisDema.length) return;
    const nDia = AN.diesEntre(v.data_inici, avui) + 1, total = v.data_fi ? AN.diesEntre(v.data_inici, v.data_fi) + 1 : null;

    const liniaServei = ({ s, hora, fi }) => {
      const ti = AN.TIPUS_SERVEI[s.tipus] || AN.TIPUS_SERVEI.altre;
      const e = s.extra || {};
      const nom = tr("an_serveis", s, "titol") || (e.origen && e.desti ? `${ti[S.idioma]} ${e.origen} → ${e.desti}` : ti[S.idioma]);
      const accio = fi ? (s.tipus === "hotel" ? X("Sortida", "Salida") : s.tipus === "vol" ? X("Arribada", "Llegada") : X("Acaba", "Termina"))
        : (s.tipus === "hotel" ? X("Entrada", "Entrada") : "");
      return `<div class="act" data-servei>${hora ? `<span class="hora">${esc(hora)}</span>` : ""}${ti.ico} <b>${esc(nom)}</b>${accio ? ` <span class="meta">· ${esc(accio)}</span>` : ""}
        ${s.localitzador ? `<div class="meta">${esc(t("localitzador"))}: <span class="loc">${esc(s.localitzador)}</span></div>` : ""}</div>`;
    };

    cos.insertAdjacentHTML("afterbegin", `<div class="targeta dia" id="avuiViatge" style="border-left:4px solid var(--accent, var(--blau))">
      <div class="meta">📅 ${esc(X("Avui", "Hoy"))} · ${esc(majuscula(AN.dataLlarga(avui, S.idioma)))}${total ? ` · ${esc(X(`dia ${nDia} de ${total}`, `día ${nDia} de ${total}`))}` : ""}</div>
      ${dia ? `<h2>${esc(tr("an_dies", dia, "titol"))}</h2>
        ${dia.foto && d.fotos[dia.foto] ? `<img class="foto" src="${d.fotos[dia.foto]}" alt="" loading="lazy">` : ""}
        ${dia.descripcio ? `<p style="margin:6px 0 10px">${text(tr("an_dies", dia, "descripcio"))}</p>` : ""}
        ${dia.an_activitats.map(a => `<div class="act">${a.hora ? `<span class="hora">${esc(a.hora)}</span>` : ""}<b>${esc(tr("an_activitats", a, "nom"))}</b>
          ${a.lloc ? `<div class="meta">📍 ${esc(tr("an_activitats", a, "lloc"))}</div>` : ""}${a.descripcio ? `<div style="font-size:15px">${text(tr("an_activitats", a, "descripcio"))}</div>` : ""}</div>`).join("")}`
        : `<h2>${esc(X("El teu dia", "Tu día"))}</h2>`}
      ${serveis.length ? `<p class="meta" style="margin:12px 0 4px"><b>${esc(X("Serveis d'avui", "Servicios de hoy"))}</b></p>${serveis.map(liniaServei).join("")}` : ""}
      ${diaDema || serveisDema.length ? `<p class="meta" style="margin:12px 0 0">➡️ <b>${esc(X("Demà", "Mañana"))}:</b> ${esc([diaDema ? tr("an_dies", diaDema, "titol") : "", ...serveisDema.map(x => (x.hora ? x.hora + " " : "") + (tr("an_serveis", x.s, "titol") || (AN.TIPUS_SERVEI[x.s.tipus] || AN.TIPUS_SERVEI.altre)[S.idioma]))].filter(Boolean).join(" · "))}</p>` : ""}
      <div class="fila" style="margin-top:12px;flex-wrap:wrap">
        ${d.dies.length ? `<button class="boto sec petit" type="button" data-anar="itinerari">🗓️ ${esc(X("Tot l'itinerari", "Todo el itinerario"))}</button>` : ""}
        ${d.serveis.length ? `<button class="boto sec petit" type="button" data-anar="serveis">🧳 ${esc(X("Tots els serveis", "Todos los servicios"))}</button>` : ""}
      </div>
    </div>`);
    cos.querySelectorAll("#avuiViatge [data-anar]").forEach(b => b.onclick = () => location.hash = `#viatge/${v.id}/${b.dataset.anar}`);
    cos.querySelectorAll("#avuiViatge [data-servei]").forEach(el => { el.style.cursor = "pointer"; el.onclick = () => location.hash = `#viatge/${v.id}/serveis`; });
  };
})();
