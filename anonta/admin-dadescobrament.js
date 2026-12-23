// Anonta · Administradora (pestanya «Agències»): on et paguen les agències (titular, IBAN i Bizum).
// És el mateix per a totes: ho veuen a «El meu compte» i quan paguen el pla.
(function(){
  if(DEMO) return;
  const ibanBonic = s => String(s || "").replace(/\s/g, "").replace(/(.{4})/g, "$1 ").trim();
  const telBonic = s => String(s || "").replace(/\s/g, "").replace(/(\d{3})(\d{3})(\d{3})/, "$1 $2 $3");
  let obert = false;
  const ag0 = window.vistaAgencies;
  if(!ag0) return;
  window.vistaAgencies = async function(){
    await ag0();
    if(!A.superadmin || !$("anualLlista") || $("dadesCobra")) return;
    const { data: b } = await sb.rpc("ag_admin_dades_cobrament");
    const d = b || {};
    $("anualLlista").insertAdjacentHTML("afterbegin", `<details class="targeta" id="dadesCobra"${obert ? " open" : ""}>
      <summary style="cursor:pointer"><b>🏦 ${L("On et paguen les agències", "Dónde te pagan las agencias")}</b>
        <span class="meta" style="display:block;margin-top:2px">${d.iban ? "IBAN " + esc(ibanBonic(d.iban)) : L("Sense compte", "Sin cuenta")}${d.bizum ? " · Bizum " + esc(telBonic(d.bizum)) : ""}</span></summary>
      <form id="fCobra" style="margin-top:10px">
        <div class="camp"><label for="cbTit">${L("Titular", "Titular")}</label><input id="cbTit" value="${esc(d.titular || "")}" maxlength="120"></div>
        <div class="camp"><label for="cbIban">IBAN</label><input id="cbIban" value="${esc(ibanBonic(d.iban))}" maxlength="42" autocomplete="off"></div>
        <div class="camp"><label for="cbBiz">Bizum (${L("telèfon, per si des de l'enllaç no poden pagar", "teléfono, por si desde el enlace no pueden pagar")})</label><input id="cbBiz" value="${esc(telBonic(d.bizum))}" maxlength="20" inputmode="tel"></div>
        <p class="meta" style="margin:-4px 0 10px">${L("És el mateix per a totes les agències. Ho veuen a «El meu compte» i quan paguen el pla. No canvia el compte que veuen els teus clients als viatges.", "Es el mismo para todas las agencias. Lo ven en «Mi cuenta» y cuando pagan el plan. No cambia la cuenta que ven tus clientes en los viajes.")}</p>
        <button class="boto petit" type="submit">${L("Desar", "Guardar")}</button>
        <div class="error" id="cbErr"></div>
      </form></details>`);
    const det = $("dadesCobra");
    det.addEventListener("toggle", () => obert = det.open);
    $("fCobra").onsubmit = async e => {
      e.preventDefault();
      const iban = $("cbIban").value.replace(/\s/g, "").toUpperCase(), biz = $("cbBiz").value.replace(/\s/g, "");
      if(iban && !/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(iban)){ $("cbErr").textContent = L("Revisa l'IBAN.", "Revisa el IBAN."); return; }
      if(biz && !/^\+?\d{9,12}$/.test(biz)){ $("cbErr").textContent = L("Revisa el telèfon del Bizum.", "Revisa el teléfono del Bizum."); return; }
      const bt = e.target.querySelector("button"); bt.disabled = true;
      const { error } = await sb.rpc("ag_admin_desa_cobrament", { p_titular: $("cbTit").value.trim(), p_iban: iban, p_bizum: biz });
      bt.disabled = false;
      if(error){ $("cbErr").textContent = errMsg(error); return; }
      $("cbErr").textContent = "";
      avis(L("Dades de cobrament desades ✓", "Datos de cobro guardados ✓"));
      obert = false; $("dadesCobra").remove();
      vistaAgencies();
    };
  };
})();
