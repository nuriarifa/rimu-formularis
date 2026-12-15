// Anonta · Panell: novetats per a les agències
// Surten a dalt de la llista de viatges fins que l'usuari prem «Entesos». Les escriu la superadministradora (taula an_novetats).
// S'afegeix a admin.js sense tocar-lo.
(function(){
  if(DEMO) return;

  async function pinta(hash){
    if(A.nomesApps || !A.agencia) return;
    const avui = AN.avui();
    const [{ data: nov }, { data: vistes }] = await Promise.all([
      sb.from("an_novetats").select("*").order("created_at", { ascending: false }).limit(10),
      sb.from("an_novetats_vistes").select("novetat_id")
    ]);
    const vist = new Set((vistes || []).map(x => x.novetat_id));
    const llista = (nov || []).filter(n => !vist.has(n.id) && (!n.fins || n.fins >= avui));
    if(!llista.length || $("novetatsAg") || location.hash !== hash) return;
    const es = LANG === "es";
    pantalla.insertAdjacentHTML("afterbegin", `<div id="novetatsAg">${llista.map(n => `
      <div class="targeta" data-nov="${n.id}" style="border-left:4px solid var(--blau, #1F3A5F)">
        <h2 style="margin-top:0">✨ ${esc(es ? n.titol_es : n.titol_ca)}</h2>
        <p style="margin:0 0 12px;white-space:pre-line">${esc(es ? n.text_es : n.text_ca)}</p>
        <button class="boto petit" type="button" data-entesos="${n.id}">${L("Entesos", "Entendido")} ✓</button>
      </div>`).join("")}</div>`);
    $("novetatsAg").querySelectorAll("[data-entesos]").forEach(b => b.onclick = async () => {
      b.disabled = true;
      const { error } = await sb.from("an_novetats_vistes").insert({ novetat_id: b.dataset.entesos });
      if(error && !/duplicate/i.test(error.message)){ b.disabled = false; return avis(errMsg(error), true); }
      b.closest("[data-nov]").remove();
      if(!$("novetatsAg").children.length) $("novetatsAg").remove();
    });
  }

  const vistaViatges0 = vistaViatges;
  vistaViatges = async function(){
    await vistaViatges0();
    await pinta(location.hash);
  };
})();
