// Panell · «He oblidat la contrasenya»
//  1. A la pantalla d'entrar: envia un correu amb un enllaç per posar una contrasenya nova.
//  2. Quan s'obre aquest enllaç, el panell demana la contrasenya nova i la desa.
(function(){
  const venDeCorreu = /type=recovery/.test(location.hash + location.search);

  // Enllaç a la pantalla d'entrar, sota «Primer cop?»
  const p = document.createElement("p");
  p.className = "ajuda";
  p.innerHTML = `<a href="#" id="lnkOblit" style="color:var(--blau)"></a>`;
  $("lnkCrear").closest("p").after(p);
  const textos = () => { $("lnkOblit").textContent = L("He oblidat la contrasenya", "He olvidado la contraseña"); };
  const posarIdioma0 = posarIdioma;
  posarIdioma = function(l){ posarIdioma0(l); textos(); };
  textos();

  $("lnkOblit").onclick = async e => {
    e.preventDefault();
    $("lErr").textContent = ""; $("lOk").classList.add("amagat");
    const email = $("lEmail").value.trim();
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){
      $("lErr").textContent = L("Escriu primer el teu correu a dalt i torna a prémer «He oblidat la contrasenya».",
        "Escribe primero tu correo arriba y vuelve a pulsar «He olvidado la contraseña».");
      $("lEmail").focus();
      return;
    }
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
    if(error && /rate|seconds|too many/i.test(error.message)){
      $("lErr").textContent = L("Ja t'hem enviat un correu fa poc. Espera uns minuts i torna-ho a provar.",
        "Ya te hemos enviado un correo hace poco. Espera unos minutos y vuelve a intentarlo.");
      return;
    }
    $("lOk").textContent = L(`Si ${email} té compte, t'hi arribarà un correu amb un enllaç per posar una contrasenya nova. Mira també el correu brossa.`,
      `Si ${email} tiene cuenta, te llegará un correo con un enlace para poner una contraseña nueva. Mira también el correo no deseado.`);
    $("lOk").classList.remove("amagat");
  };

  // Quan s'obre l'enllaç del correu: demana la contrasenya nova
  let mostrat = false;
  function demanaNova(){
    if(mostrat) return; mostrat = true;
    modal(`<h2>${L("Posa una contrasenya nova", "Pon una contraseña nueva")}</h2>
      <form id="fNova" autocomplete="on">
        <input type="email" autocomplete="username" style="display:none" value="">
        <div class="camp"><label for="nPass">${L("Contrasenya nova (mínim 8 caràcters)", "Contraseña nueva (mínimo 8 caracteres)")}</label>
          <input id="nPass" type="password" autocomplete="new-password" minlength="8" required></div>
        <div class="fila"><button class="boto" type="submit">${L("Desa", "Guardar")}</button></div>
        <div class="error" id="nErr"></div>
      </form>`, m => {
      sb.auth.getUser().then(({ data }) => { const i = m.querySelector('input[type=email]'); if(i && data?.user) i.value = data.user.email || ""; });
      m.querySelector("#fNova").onsubmit = async e => {
        e.preventDefault();
        const pass = m.querySelector("#nPass").value;
        if(pass.length < 8){ m.querySelector("#nErr").textContent = L("Ha de tenir 8 caràcters o més.", "Debe tener 8 caracteres o más."); return; }
        const { error } = await sb.auth.updateUser({ password: pass });
        if(error){ m.querySelector("#nErr").textContent = error.message; return; }
        tancarModal();
        avis(L("Contrasenya canviada ✓ Ja pots entrar amb la nova.", "Contraseña cambiada ✓ Ya puedes entrar con la nueva."));
        if(/access_token|type=recovery/.test(location.hash)) history.replaceState(null, "", location.pathname + location.search);
      };
    });
  }
  sb.auth.onAuthStateChange(ev => { if(ev === "PASSWORD_RECOVERY") setTimeout(demanaNova, 600); });
  if(venDeCorreu) sb.auth.getSession().then(({ data }) => { if(data.session) setTimeout(demanaNova, 600); });
})();
