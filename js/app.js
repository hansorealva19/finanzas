/* Arranque, navegación (barra inferior en el celular, barra lateral en la laptop) y render. */
(function () {
  const { h, esc, fmonth } = U;
  const App = { ui: {}, M: null };
  App.NAV = [
    ["Día a día", [["inicio", "🏠", "Inicio"], ["movimientos", "🧾", "Movimientos"], ["presupuesto", "🎯", "Presupuesto"], ["compartido", "💑", "Compartido"]]],
    ["Dinero", [["saldos", "🏦", "Cuentas y saldos"], ["resumen", "📊", "Resumen de los dos"], ["control", "✅", "Control"]]],
    ["Planificación", [["fijos", "📌", "Gastos fijos"], ["planes", "🗓️", "Proyectos"], ["metas", "🏁", "Metas"], ["fondo", "🛟", "Fondo de emergencia"]]],
    ["Patrimonio", [["deudas", "💳", "Tarjetas"], ["prestamos", "🤝", "Préstamos"], ["inversiones", "📈", "Inversiones"], ["tasas", "％", "Tasas"], ["hipoteca", "🏡", "Hipotecas"]]],
    ["Ajustes", [["guia", "❓", "Cómo registrar"], ["categorias", "🏷️", "Categorías"], ["ajustes", "⚙️", "Ajustes y datos"]]],
  ];
  App.TITULOS = Object.fromEntries(App.NAV.flatMap(([, it]) => it.map(([id, ic, l]) => [id, [ic, l]])));
  App.TITULOS.mas = ["☰", "Más"];
  App.TITULOS.cuentas = App.TITULOS.saldos;
  App.route = () => (location.hash.replace(/^#\/?/, "") || "inicio").split("?")[0];
  App.query = () => new URLSearchParams((location.hash.split("?")[1] || ""));
  App.go = (r) => { location.hash = "#/" + r; };

  // ¿Quién está usando la app en este dispositivo?
  App.yo = () => {
    const S = Store.S, p = S.config.personas;
    if (window.Nube && Nube.activa() && Nube.persona) return Nube.persona;
    return S.config.yo === p.p2 ? p.p2 : p.p1;
  };
  App.otro = (yo) => (yo === Store.S.config.personas.p1 ? Store.S.config.personas.p2 : Store.S.config.personas.p1);

  function sidebar(r) {
    const nav = h("nav", { class: "side" }, h("div", { class: "brand" }, "💰 Finanzas", h("small", null, Store.S.config.personas.p1 + " y " + Store.S.config.personas.p2)));
    App.NAV.forEach(([g, items]) => {
      nav.append(h("div", { class: "nav-g" }, g));
      items.forEach(([id, ic, label]) => nav.append(h("a", { href: "#/" + id, class: "nav-i" + (id === r ? " on" : "") }, h("span", { class: "ic" }, ic), label)));
    });
    return nav;
  }
  function bottombar(r, M) {
    const it = (id, ic, label, extra) => h("a", { href: "#/" + id, class: "bb-i" + (id === r || (id === "mas" && !["inicio", "movimientos", "presupuesto"].includes(r)) ? " on" : "") }, h("span", { class: "ic" }, ic), h("span", null, label), extra || null);
    return h("nav", { class: "bottom" },
      it("inicio", "🏠", "Inicio"), it("movimientos", "🧾", "Movimientos"),
      h("button", { class: "bb-add", "aria-label": "Registrar", onclick: () => Views.nuevoMovimiento(M) }, "+"),
      it("presupuesto", "🎯", "Presupuesto"), it("mas", "☰", "Más", M.nErrores ? h("i", { class: "dot" }) : null));
  }
  // Selector de mes tipo calendario: ‹ mes › y al tocar el mes se abre el calendario del sistema (cualquier mes/año)
  App.mesSelect = function (M, cls) {
    const S = Store.S;
    const cur = S.config.mesSel || U.ym(U.today());
    const ir = (m) => { if (m && /^\d{4}-\d{2}$/.test(m)) Store.change((s) => (s.config.mesSel = m)); };
    const inp = h("input", { type: "month", class: "mes-inp", value: cur, "aria-label": "Elegir mes", onchange: (e) => ir(e.target.value) });
    const lbl = h("button", { type: "button", class: "mes-lbl", title: "Elegir otro mes", onclick: () => { try { inp.showPicker(); } catch (e) { inp.focus(); inp.click(); } } }, fmonth(cur), h("span", { class: "mes-cal" }, "📅"));
    const hoy = U.ym(U.today());
    return h("div", { class: "mes-pick " + (cls || "") },
      h("button", { type: "button", class: "mes-arr", "aria-label": "Mes anterior", onclick: () => ir(U.addMonths(cur, -1)) }, "‹"),
      h("span", { class: "mes-wrap" }, lbl, inp),
      h("button", { type: "button", class: "mes-arr", "aria-label": "Mes siguiente", onclick: () => ir(U.addMonths(cur, 1)) }, "›"),
      cur !== hoy ? h("button", { type: "button", class: "mes-hoy", title: "Volver al mes actual", onclick: () => ir(hoy) }, "Hoy") : null);
  };
  function topbar(M, r) {
    document.title = "Finanzas · " + M.P1 + " y " + M.P2;
    const [ic, tit] = App.TITULOS[r] || App.TITULOS.inicio;
    const nube = window.Nube && Nube.activa()
      ? h("button", { id: "nube-chip", class: "nube-chip n-" + Nube.estado, title: Nube.detalle || Nube.textoEstado(), onclick: () => Nube.sync() }, ...Nube.chipHijos())
      : h("a", { class: "nube-chip n-local", href: "#/ajustes", title: "Datos solo en este dispositivo" }, h("span", { class: "ic" }, "💾"), h("span", { class: "tx" }, "Solo aquí"));
    return h("header", { class: "top" },
      h("div", { class: "top-t" }, h("span", { class: "ic" }, ic), h("b", null, tit)),
      App.mesSelect(M),
      h("a", { href: "#/control", class: "estado-mini " + (M.nErrores ? "mal" : "bien"), title: M.estado }, M.nErrores ? "✗ " + M.nErrores : "✓"),
      nube);
  }

  function pantallaNube() {
    if (!window.Nube || !Nube.configurada()) return null;
    if (!Nube.listo) return h("div", { class: "login-wrap" }, h("div", { class: "login" }, h("div", { class: "login-brand" }, "💰 Finanzas"), h("p", { class: "login-sub" }, "Conectando…")));
    if (Nube.modoClave && Nube.user) return Views.clave();
    if (!Nube.user) return Views.login();
    if (Nube.necesitaPrimeraCarga()) return Views.primeraCarga();
    return null;
  }

  App.render = function () {
    const pn = pantallaNube();
    const root = document.getElementById("app");
    if (pn) { UI.disposeCharts(); root.className = "solo"; root.replaceChildren(pn); App.lastRoute = null; return; }
    const r = App.route();
    const view = window.Views[r] || window.Views.inicio;
    const y = window.scrollY, sameRoute = App.lastRoute === location.hash;
    UI.disposeCharts();
    let M;
    try { M = Calc.compute(Store.S); App.M = M; }
    catch (e) { console.error(e); root.innerHTML = `<div class="page"><h2>Error al calcular</h2><pre>${esc(e.stack)}</pre><p>Restaura un respaldo en Ajustes.</p></div>`; return; }
    let content;
    try { content = view(M); } catch (e) { console.error(e); content = h("div", { class: "page" }, h("h2", null, "Error en esta pantalla"), h("pre", null, e.stack)); }
    const avisos = Views.avisosNube ? Views.avisosNube(r) : [];
    root.className = "";
    root.replaceChildren(sidebar(r), h("div", { class: "main" }, topbar(M, r), h("main", null, ...avisos, content)), bottombar(r, M),
      h("button", { class: "fab", title: "Registrar movimiento", onclick: () => Views.nuevoMovimiento(M) }, "+"));
    if (sameRoute) window.scrollTo(0, y); else window.scrollTo(0, 0);
    App.lastRoute = location.hash;
  };

  window.App = App;
  window.addEventListener("hashchange", () => { document.querySelectorAll(".modal-bg").forEach((e) => e.remove()); document.body.classList.remove("modal-open"); App.render(); });
  window.addEventListener("DOMContentLoaded", async () => {
    Store.load();
    App.render();
    if (window.Nube) { try { await Nube.init(); } catch (e) { console.error(e); } Nube.listo = true; App.render(); }
    if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
  });
})();
