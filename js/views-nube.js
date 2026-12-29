/* Pantallas de la nube: entrar, crear/cambiar contraseña, primera carga y la sección "Nube" de Ajustes. */
(function () {
  const { h, esc, fdate } = U;
  const { section, note } = UI;
  const V = window.Views;

  const caja = (...kids) => h("div", { class: "login-wrap" }, h("div", { class: "login" }, h("div", { class: "login-brand" }, "💰 Finanzas"), ...kids));
  const msg = () => h("p", { class: "login-msg" });
  const ocupado = async (btn, el, fn) => {
    const t = btn.textContent; btn.disabled = true; btn.textContent = "Un momento…"; el.textContent = ""; el.className = "login-msg";
    try { await fn(); } catch (e) { el.textContent = e.message || String(e); el.classList.add("mal"); }
    finally { btn.disabled = false; btn.textContent = t; }
  };

  V.login = function () {
    const email = h("input", { type: "email", autocomplete: "username", placeholder: "tu@correo.com", inputmode: "email" });
    const pass = h("input", { type: "password", autocomplete: "current-password", placeholder: "Contraseña" });
    const m = msg();
    if (Nube.errorLogin) { m.textContent = Nube.errorLogin; m.classList.add("mal"); }
    if (Nube.errorUrl) { m.textContent = "El enlace no sirvió: " + Nube.errorUrl; m.classList.add("mal"); }
    const btn = h("button", { class: "btn primary big", type: "submit" }, "Entrar");
    const form = h("form", { class: "form-login", onsubmit: (e) => { e.preventDefault(); ocupado(btn, m, async () => { await Nube.entrar(email.value, pass.value); App.render(); }); } },
      h("label", { class: "fld" }, h("span", null, "Correo"), email), h("label", { class: "fld" }, h("span", null, "Contraseña"), pass), btn);
    const olvide = h("button", { class: "linkbtn", type: "button", onclick: (e) => ocupado(e.target, m, async () => {
      if (!email.value.trim()) throw new Error("Escribe tu correo arriba y vuelve a tocar 'Olvidé mi contraseña'.");
      await Nube.olvide(email.value);
      m.textContent = "Si el correo está registrado, te llegará un enlace para elegir una contraseña nueva (revisa spam). Si no llega, pídele al administrador que te la cambie desde Supabase.";
      m.classList.add("bien");
    }) }, "Olvidé mi contraseña");
    return caja(h("p", { class: "login-sub" }, "Solo para las personas autorizadas."), form, m, olvide);
  };

  V.clave = function () {
    const p1 = h("input", { type: "password", autocomplete: "new-password", placeholder: "Mínimo 8 caracteres" });
    const p2 = h("input", { type: "password", autocomplete: "new-password", placeholder: "Repítela" });
    const m = msg();
    const btn = h("button", { class: "btn primary big", type: "submit" }, "Guardar contraseña");
    const titulo = Nube.modoClave === "invite" ? "Bienvenida 👋 Elige tu contraseña" : "Elige una contraseña nueva";
    return caja(h("p", { class: "login-sub" }, titulo),
      h("form", { class: "form-login", onsubmit: (e) => { e.preventDefault(); ocupado(btn, m, async () => {
        if (p1.value.length < 8) throw new Error("Usa al menos 8 caracteres.");
        if (p1.value !== p2.value) throw new Error("Las dos contraseñas no coinciden.");
        await Nube.cambiarClave(p1.value);
        App.render();
      }); } }, h("label", { class: "fld" }, h("span", null, "Contraseña nueva"), p1), h("label", { class: "fld" }, h("span", null, "Repetir"), p2), btn), m);
  };

  V.primeraCarga = function () {
    const err = Nube.estado === "error" || Nube.estado === "offline";
    return caja(h("div", { id: "primera-carga" },
      h("p", { class: "login-sub" }, err ? (Nube.estado === "offline" ? (navigator.onLine ? "⚠️ No se pudo conectar con el servidor (¿bloqueado por el navegador?)" : "📴 Sin conexión") : "⚠️ No se pudo conectar") : "⏬ Trayendo los datos de la nube…"),
      err ? h("p", { class: "login-msg mal" }, Nube.detalle || "La primera vez en este dispositivo se necesita internet.") : null,
      err ? h("div", { class: "btns" }, h("button", { class: "btn primary", onclick: () => { Nube.sync(); App.render(); } }, "Reintentar"),
        h("button", { class: "btn", onclick: () => Nube.salir() }, "Salir")) : null));
  };

  // Aviso arriba de la pantalla (cambios juntados, respaldo pendiente)
  V.avisosNube = function (ruta) {
    const out = [];
    if (!window.Nube || !Nube.activa()) return out;
    if (Nube.aviso) out.push(h("div", { class: "banner info" }, h("span", null, "🔀 " + Nube.aviso), h("button", { class: "icon", onclick: () => { Nube.aviso = null; App.render(); } }, "✕")));
    const d = Nube.diasSinRespaldo();
    if ((ruta === "inicio" || ruta === "ajustes") && (d === null || d > 30))
      out.push(h("div", { class: "banner warn" }, h("span", { html: "💾 " + (d === null ? "Aún no descargas un respaldo en este dispositivo." : "Hace " + d + " días que no descargas un respaldo.") + " El plan gratis de Supabase no guarda copias automáticas: <a href='#/ajustes'>descárgalo en Ajustes</a> una vez al mes." })));
    return out;
  };

  // Sección "Nube" en Ajustes
  V.seccionNube = function () {
    const run = async (btn, fn) => { btn.disabled = true; const t = btn.textContent; btn.textContent = "Trabajando…"; try { await fn(); } catch (e) { alert(e.message || e); } finally { btn.disabled = false; btn.textContent = t; } };
    if (!Nube.configurada()) {
      const url = h("input", { type: "url", placeholder: "https://xxxx.supabase.co" }), key = h("input", { type: "text", placeholder: "sb_publishable_… o eyJ…" });
      return section("Nube (Supabase): no configurada",
        note("Ahora los datos están <b>solo en este navegador</b>. Para usar la app desde el celular y que tu pareja también registre, sigue <b>GUIA.md</b>: lo normal es poner la URL y la clave en <code>js/config-nube.js</code> (sirve para los dos). Para probar solo aquí, puedes ponerlas abajo:"),
        h("div", { class: "form-grid" }, h("label", { class: "fld" }, h("span", null, "Project URL"), url), h("label", { class: "fld" }, h("span", null, "Publishable / anon key"), key)),
        h("div", { class: "btns" }, h("button", { class: "btn primary", onclick: () => { if (!url.value || !key.value) return alert("Completa los dos datos."); Nube.setCfg(url.value, key.value); location.reload(); } }, "Conectar")));
    }
    const box = h("div");
    const tbl = h("div", { class: "hist" }, note("Toca 'Ver copias' para listar las copias automáticas."));
    const verHist = (btn) => run(btn, async () => {
      const rows = await Nube.historial();
      if (!rows.length) { tbl.replaceChildren(note("Todavía no hay copias (se crean al editar).")); return; }
      const tb = h("tbody");
      rows.forEach((r) => tb.append(h("tr", null, h("td", null, new Date(r.guardado_en).toLocaleString("es-PE", { dateStyle: "short", timeStyle: "short" })), h("td", null, r.tabla), h("td", null, r.guardado_por || ""), h("td", { class: "num" }, "v" + r.version),
        h("td", null, h("button", { class: "btn small", onclick: (e) => run(e.target, async () => {
          if (!confirm("¿Volver la tabla '" + r.tabla + "' a como estaba en esa copia? Lo de ahora queda guardado como otra copia, así que puedes deshacerlo.")) return;
          const t = await Nube.restaurarVersion(r.id); App.render(); alert("Listo: '" + t + "' restaurada. Se sube sola a la nube.");
        }) }, "Volver a esta")))));
      tbl.replaceChildren(h("div", { class: "tbl-wrap" }, h("table", { class: "tbl" }, h("thead", { html: "<tr><th>Fecha</th><th>Tabla</th><th>Por</th><th>Versión</th><th></th></tr>" }), tb)));
    });
    const p1 = h("input", { type: "password", autocomplete: "new-password", placeholder: "Nueva (mín. 8)" });
    box.append(
      h("div", { class: "nube-yo" }, h("b", null, "👤 " + esc(Nube.persona || "")), " · " + esc((Nube.user && Nube.user.email) || ""), " · ", h("span", { id: "nube-chip", class: "nube-chip n-" + Nube.estado }, ...Nube.chipHijos())),
      Nube.estado === "error" ? note("<b>Detalle:</b> " + esc(Nube.detalle)) : null,
      h("div", { class: "btns" },
        h("button", { class: "btn primary", onclick: (e) => run(e.target, async () => { await Nube.sync(); App.render(); }) }, "🔄 Sincronizar ahora"),
        h("button", { class: "btn", onclick: (e) => run(e.target, async () => { if (Nube.pendientes().length && !confirm("Hay cambios sin subir en este dispositivo; se descartarán. ¿Seguir?")) return; await Nube.recargar(); }) }, "⬇ Volver a bajar todo de la nube"),
        h("button", { class: "btn danger", onclick: () => Nube.salir() }, "Cerrar sesión")),
      note("Todo se guarda solo: primero en este dispositivo y en segundos en la nube. Si los dos editan a la vez, la app junta ambos cambios. Al cerrar sesión se borran los datos de <i>este</i> dispositivo (siguen en la nube)."),
      h("h4", null, "Cambiar mi contraseña"),
      h("div", { class: "btns" }, p1, h("button", { class: "btn", onclick: (e) => run(e.target, async () => { if (p1.value.length < 8) throw new Error("Usa al menos 8 caracteres."); await Nube.cambiarClave(p1.value); p1.value = ""; alert("Contraseña cambiada."); }) }, "Cambiar")),
      h("h4", null, "Copias automáticas (deshacer)"),
      h("div", { class: "btns" }, h("button", { class: "btn", onclick: (e) => verHist(e.target) }, "Ver copias")),
      note("Cada vez que alguien empieza a editar una tabla, la nube guarda cómo estaba antes (últimas 100 por tabla). Si algo se borró por error, vuelve a una copia."),
      tbl,
      Nube.copiaPrevia() ? h("p", null, h("button", { class: "btn small", onclick: () => { U.download("copia-antes-de-nube-" + U.today() + ".json", Nube.copiaPrevia()); } }, "⬇ Copia de lo que había en este navegador antes de conectar")) : null,
      !Nube.cfgEnArchivo() ? h("p", null, h("button", { class: "btn small danger", onclick: () => { if (confirm("¿Desconectar este navegador de la nube?")) { Nube.setCfg(); location.reload(); } } }, "Olvidar la conexión puesta a mano")) : null);
    return section("Nube (Supabase)", box);
  };
  void fdate;
})();
