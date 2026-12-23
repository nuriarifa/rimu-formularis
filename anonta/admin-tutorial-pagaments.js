// Panell · Viatge › Pagaments: tutorial pas a pas de com configurar els pagaments dels clients.
//  Surt a dalt de la pestanya, obert la primera vegada i després plegat (es pot tornar a obrir).
(function(){
  if(typeof DEMO !== "undefined" && DEMO) return;
  const CLAU = "anonta-tut-pagaments-vist";
  const vist = () => { try{ return localStorage.getItem(CLAU) === "1"; }catch(e){ return false; } };
  const marca = () => { try{ localStorage.setItem(CLAU, "1"); }catch(e){} };

  document.head.insertAdjacentHTML("beforeend", `<style>
    #tutPag summary{cursor:pointer;font-weight:700;list-style:none}
    #tutPag summary::-webkit-details-marker{display:none}
    #tutPag summary::after{content:" ▾";color:var(--gris)}
    #tutPag[open] summary::after{content:" ▴"}
    #tutPag ol{margin:10px 0 0;padding-left:0;list-style:none;counter-reset:p}
    #tutPag li{counter-increment:p;position:relative;padding:10px 0 10px 40px;border-top:1px solid var(--linia)}
    #tutPag li::before{content:counter(p);position:absolute;left:0;top:10px;width:28px;height:28px;border-radius:50%;background:var(--accent, var(--blau));color:#fff;font-weight:700;display:flex;align-items:center;justify-content:center;font-size:14px}
    #tutPag li b.t{display:block;margin-bottom:2px}
    #tutPag li p{margin:4px 0 0}
    #tutPag .on{display:inline-block;background:var(--blau-clar, #EEF3F8);border-radius:6px;padding:0 6px;font-weight:600}
  </style>`);

  const on = t => `<span class="on">${t}</span>`;
  function html(){
    const P = (t, cos) => `<li><b class="t">${t}</b>${cos}</li>`;
    return `<details class="targeta" id="tutPag" style="border-left:4px solid var(--accent, var(--blau))"${vist() ? "" : " open"}>
      <summary>📘 ${L("Com funcionen els pagaments (tutorial)", "Cómo funcionan los pagos (tutorial)")}</summary>
      <p class="meta" style="margin:8px 0 0">${L("Amb aquests passos, el client veurà a la seva app què ha de pagar, quan i com, i et podrà avisar quan ho hagi fet.", "Con estos pasos, el cliente verá en su app qué tiene que pagar, cuándo y cómo, y podrá avisarte cuando lo haya hecho.")}</p>
      <ol>
        ${P(L("Posa les dades de pagament de l'agència (només un cop)", "Pon los datos de pago de la agencia (solo una vez)"),
          `<p>${L(`Aquí mateix, a ${on("Com poden pagar els clients")}, prem ${on("Posa les dades de l'agència")}. Escriu el titular i l'IBAN per a les transferències i el número de Bizum. Si no vols oferir alguna d'aquestes maneres, deixa-la en blanc.`,
            `Aquí mismo, en ${on("Cómo pueden pagar los clientes")}, pulsa ${on("Poner los datos de la agencia")}. Escribe el titular y el IBAN para las transferencias y el número de Bizum. Si no quieres ofrecer alguna de estas formas, déjala en blanco.`)}</p>
           <p class="meta">${L("Serveixen per a tots els viatges.", "Sirven para todos los viajes.")}</p>`)}
        ${P(L("Prepara el viatge perquè el client ho vegi", "Prepara el viaje para que el cliente lo vea"),
          `<p>${L(`A la pestanya ${on("📝 Dades")} del viatge, posa el ${on("Preu total del viatge")} i marca ${on("Mostrar els pagaments als titulars")}.`,
            `En la pestaña ${on("📝 Datos")} del viaje, pon el ${on("Precio total del viaje")} y marca ${on("Mostrar los pagos a los titulares")}.`)}</p>
           <p>${L(`A ${on("👥 Viatgers")}, marca qui és el ${on("Titular")}: només els titulars veuen els pagaments.`, `En ${on("👥 Viajeros")}, marca quién es el ${on("Titular")}: solo los titulares ven los pagos.`)}</p>`)}
        ${P(L("Crea els pagaments", "Crea los pagos"),
          `<p>${L(`Prem ${on("+ Afegeix un pagament")} i omple el concepte (p. ex. «Paga i senyal» o «Pagament final»), l'import i la data límit. Deixa en blanc ${on("Data en què s'ha pagat")}: així queda pendent.`,
            `Pulsa ${on("+ Añadir un pago")} y rellena el concepto (p. ej. «Paga y señal» o «Pago final»), el importe y la fecha límite. Deja en blanco ${on("Fecha en que se ha pagado")}: así queda pendiente.`)}</p>`)}
        ${P(L("Afegeix l'enllaç per pagar amb targeta (si vols)", "Añade el enlace para pagar con tarjeta (si quieres)"),
          `<p>${L(`Al mateix pagament, enganxa a ${on("Enllaç de pagament amb targeta")} l'enllaç que et dona el teu banc (TPV virtual), Stripe o similar per a aquell import. El client veurà el botó «Paga amb targeta».`,
            `En el mismo pago, pega en ${on("Enlace de pago con tarjeta")} el enlace que te da tu banco (TPV virtual), Stripe o similar para ese importe. El cliente verá el botón «Pagar con tarjeta».`)}</p>
           <p class="meta">${L("Cada pagament té el seu enllaç, perquè cada import és diferent.", "Cada pago tiene su enlace, porque cada importe es distinto.")}</p>`)}
        ${P(L("Revisa el concepte de la transferència", "Revisa el concepto de la transferencia"),
          `<p>${L(`A ${on("Concepte de la transferència i del Bizum")} surt en gris el que veurà el client (la referència i el nom del titular). Si en vols un altre, escriu-lo i prem ${on("Desa")}.`,
            `En ${on("Concepto de la transferencia y del Bizum")} sale en gris lo que verá el cliente (la referencia y el nombre del titular). Si quieres otro, escríbelo y pulsa ${on("Guardar")}.`)}</p>`)}
        ${P(L("Quan el client paga", "Cuando el cliente paga"),
          `<p>${L(`Ell prem «Ja he pagat» i a tu t'arriba un avís al xat; el pagament surt amb 🔔. Comprova que t'ha arribat i posa-hi la ${on("Data en què s'ha pagat")}: passarà a ✅.`,
            `Él pulsa «Ya he pagado» y a ti te llega un aviso al chat; el pago sale con 🔔. Comprueba que te ha llegado y pon la ${on("Fecha en que se ha pagado")}: pasará a ✅.`)}</p>
           <p>${L("Si el client et demana un enllaç per pagar amb targeta, el pagament surt amb 🔗: obre'l i enganxa-hi l'enllaç.", "Si el cliente te pide un enlace para pagar con tarjeta, el pago sale con 🔗: ábrelo y pega el enlace.")}</p>`)}
        ${P(L("Recordatoris i pagament final", "Recordatorios y pago final"),
          `<p>${L("Tres dies abans de cada data límit, el client rep un recordatori automàtic.", "Tres días antes de cada fecha límite, el cliente recibe un recordatorio automático.")}</p>
           <p>${L(`El pagament final és el que té la data límit més tardana. Si l'endemà encara no està pagat, el titular rep un avís a l'app que ha d'acceptar, i a tu t'arriba un avís per enviar-li un WhatsApp. Activa-ho a ${on("⚙️ El meu compte › Dades")}.`,
            `El pago final es el que tiene la fecha límite más tardía. Si al día siguiente todavía no está pagado, el titular recibe un aviso en la app que debe aceptar, y a ti te llega un aviso para enviarle un WhatsApp. Actívalo en ${on("⚙️ Mi cuenta › Datos")}.`)}</p>`)}
      </ol>
      <p class="meta" style="margin:10px 0 0">${L("Les maneres de pagar des de l'app són del pla Prèmium i del mes de prova. Dubtes? Escriu-nos a admin@rimuviatges.com.", "Las formas de pago desde la app son del plan Prémium y del mes de prueba. ¿Dudas? Escríbenos a admin@rimuviatges.com.")}</p>
    </details>`;
  }

  if(typeof subPagaments === "function"){
    const pag0 = subPagaments;
    subPagaments = async function(cont, v){
      await pag0(cont, v);
      if(cont.querySelector("#tutPag")) return;
      cont.insertAdjacentHTML("afterbegin", html());
      const d = cont.querySelector("#tutPag");
      d.addEventListener("toggle", () => { if(!d.open) marca(); });
      if(!vist()) marca();   // la primera vegada surt obert; la següent, plegat
    };
  }
})();
