/* Tasas, Tarjetas, Categorías y Ajustes. (Proyectos, metas, préstamos, inversiones e hipotecas están en views-patrimonio.js) */
(function () {
  const { h, esc, money, pct, fdate, n, blank, sum, fmonth, fmonthShort } = U;
  const V = window.Views;
  const S = () => Store.S;
  const VH = window.VH;
  const ctas = () => VH.cuentasOpts();

  // ------------------------------------------------------------------ TASAS
  V.tasas = (M) => VH.page("Historial de tasas (solo referencia: no se usa para calcular ganancias). Cuando cambie una tasa, agrega una fila.",
    UI.crud({ rows: S().tasas, name: "tasa", addLabel: "Agregar tasa",
      fields: [{ key: "desde", type: "date", label: "Vigente desde" }, { key: "cuenta", type: "select", label: "Cuenta", options: ctas }, { key: "tasa", type: "percent", label: "Tasa anual (%)" }, { key: "nota", type: "text", label: "Nota (TREA, TEA…)" }],
      newRow: () => ({ desde: U.today(), cuenta: null, tasa: null, nota: "" }), sort: (a, b) => (a.desde < b.desde ? 1 : -1),
      title: (t) => esc(t.cuenta || "(cuenta)"), sub: (t) => "Desde " + fdate(t.desde) + (t.nota ? " · " + esc(t.nota) : ""),
      right: (t) => pct(t.tasa, 2), badge: (t) => { const x = M.tasaDe(t).tendencia || ""; return x ? `<span class="${x.startsWith("▲") ? "pos" : x.startsWith("▼") ? "neg" : ""}">${x}</span>` : ""; } }));

  // ------------------------------------------------------------------ TARJETAS Y DEUDAS
  V.deudas = (M) => {
    const cp = M.compromisoCuotas;
    return VH.page("Tarjetas y cuotas sin intereses. Los saldos salen de Cuentas y Movimientos, cada uno en su moneda. Cada préstamo tiene su propio espacio en <a href='#/prestamos'>Préstamos</a>.",
      UI.cards(UI.card("Deuda total S/", UI.mcell(M.deudaTotal("PEN"), "PEN", { dash: false, dec: 0 })) + UI.card("Deuda total US$", UI.mcell(M.deudaTotal("USD"), "USD", { dash: false }), "", "usd"), "c2"),
      UI.section("Tarjetas de crédito", UI.crud({ rows: S().tarjetas, name: "tarjeta", addLabel: "Agregar tarjeta",
        fields: [{ key: "cuenta", type: "select", label: "Tarjeta (cuenta)", options: () => VH.cuentasOpts((c) => c.tipo === "Tarjeta de crédito") }, { key: "diaCierre", type: "number", label: "Día de cierre" },
          { key: "diaPago", type: "number", label: "Día de pago" }, { key: "linea", type: "money", label: "Línea de crédito" }],
        newRow: () => ({ cuenta: null, diaCierre: null, diaPago: null, linea: null }),
        title: (t) => esc(t.cuenta || "(tarjeta)") + " " + (M.tarjetaDe(t).titular ? VH.chip(M.tarjetaDe(t).titular) : ""),
        sub: (t) => { const o = M.tarjetaDe(t); return `Deuda ${money(o.deuda, o.moneda, { dash: false })} · cuotas que vienen ${money(o.cuotas, o.moneda, { dash: false })}` + (o.disponible !== "" && o.disponible !== undefined ? ` · disponible ${money(o.disponible, o.moneda)} (${pct(o.uso, 0)} usado)` : "") + (o.proximo ? ` · pagar el ${fdate(o.proximo)}` : ""); },
        right: (t) => { const o = M.tarjetaDe(t); return `<b>${money(o.porPagar, o.moneda, { dash: false })}</b><small> este mes</small>`; }, badge: (t) => UI.badge(M.tarjetaDe(t).revisar),
        help: "Por pagar este mes ≈ deuda − cuotas futuras (tus compras directas + la cuota del mes). Paga siempre el total para no pagar intereses; confírmalo con tu estado de cuenta." })),
      UI.section("Cuotas sin intereses ya comprometidas", UI.table([{ label: "Mes", html: (r) => fmonth(r.mes) }, { label: "Compras", cls: "num", html: (r) => String(r.n || "–") },
        { label: "Cuotas S/", cls: "num", html: (r) => UI.mcell(r.pen, "PEN") }, { label: "Cuotas US$", cls: "num", html: (r) => UI.mcell(r.usd, "USD") }], cp)),
      UI.section("Préstamos", M.prestamos.length ? h("div", { class: "items" }, ...M.prestamos.map((o) => h("a", { href: "#/prestamos?id=" + encodeURIComponent(o.p.id), class: "item" },
        h("div", { class: "it-main" }, h("div", { class: "it-t" }, o.nombre), h("div", { class: "it-s", html: (o.proxima ? "Próxima cuota " + fdate(o.proxima.fecha) + " · " + money(o.proxima.cuota, o.moneda) : "") + (o.revisar ? " " + UI.badge(o.revisar) : "") })),
        h("div", { class: "it-r" }, h("div", { class: "it-v", html: money(o.deuda, o.moneda, { dash: false }) }))))) : UI.empty("No hay préstamos."),
        h("a", { href: "#/prestamos", class: "btn ghost" }, "Ver préstamos →")));
  };

  // ------------------------------------------------------------------ CATEGORÍAS
  const renombrarCategoria = (oldN, newN) => {
    if (!oldN || oldN === newN) return;
    S().movimientos.forEach((m) => { if (m.categoria === oldN) m.categoria = newN; });
    S().gastosFijos.forEach((g) => { if (g.categoria === oldN) g.categoria = newN; });
  };
  const presF = (k, lab) => ({ key: "_p" + k, type: "money", label: lab, show: (o) => !o.noPresupuesto, get: (o) => (o.presupuesto || {})[k] || null, set: (o, v) => { o.presupuesto = o.presupuesto || {}; o.presupuesto[k] = v || 0; } });
  VH.catGastoCrud = (M) => {
    const C = S().categorias, P = VH.P();
    const usos = (nm) => M.movs.filter((x) => x.m.categoria === nm).length;
    return UI.crud({ rows: C.gasto, name: "categoría", addLabel: "Agregar categoría de gasto",
      fields: [{ key: "nombre", type: "text", label: "Nombre" }, { key: "grupo", type: "select", noBlank: true, label: "Grupo", options: () => C.grupos },
        { key: "esencial", type: "checkbox", label: "Esencial (cuenta para el fondo de emergencia)" }, { key: "noPresupuesto", type: "checkbox", label: "No se presupuesta (ej. Pareja sin detalle, ajustes)" },
        presF("comp", "Presupuesto compartido al mes (S/)"), presF("p1", "Presupuesto de " + P.p1 + " al mes (S/)"), presF("p2", "Presupuesto de " + P.p2 + " al mes (S/)")],
      newRow: () => ({ nombre: "", grupo: C.grupos[C.grupos.length - 1], esencial: false, noPresupuesto: false, presupuesto: { comp: 0, p1: 0, p2: 0 } }),
      onSave: (d, r, nuevo) => { ["_pcomp", "_pp1", "_pp2"].forEach((k) => delete d[k]); return !d.nombre ? "Ponle un nombre." : C.gasto.some((c) => c !== r && c.nombre === d.nombre) ? "Ya existe." : ""; },
      afterSave: (r, old) => renombrarCategoria(old.nombre, r.nombre),
      onDelete: (c) => { if (usos(c.nombre)) alert("Ojo: " + usos(c.nombre) + " movimientos usan esta categoría; quedarán marcados con error hasta que les pongas otra."); },
      title: (c) => esc(c.nombre), sub: (c) => esc(c.grupo) + (c.esencial ? " · esencial" : "") + (c.noPresupuesto ? " · no se presupuesta" : ""), right: (c) => usos(c.nombre) + "<small> movs.</small>" });
  };
  VH.catIngresoCrud = (M) => {
    const C = S().categorias;
    const usos = (nm) => M.movs.filter((x) => x.m.categoria === nm).length;
    return UI.crud({ rows: C.ingreso, name: "categoría de ingreso", addLabel: "Agregar categoría de ingreso",
      fields: [{ key: "nombre", type: "text", label: "Nombre" }, { key: "esperadoPEN", type: "money", label: "Esperado al mes (S/)" }, { key: "esperadoUSD", type: "money", label: "Esperado al mes (US$)" }],
      newRow: () => ({ nombre: "", esperadoPEN: 0, esperadoUSD: 0 }), onSave: (d, r) => (!d.nombre ? "Ponle un nombre." : C.ingreso.some((c) => c !== r && c.nombre === d.nombre) ? "Ya existe." : ""),
      afterSave: (r, old) => renombrarCategoria(old.nombre, r.nombre), onDelete: (c) => { if (usos(c.nombre)) alert("Ojo: " + usos(c.nombre) + " movimientos usan esta categoría."); },
      title: (c) => esc(c.nombre), right: (c) => usos(c.nombre) + "<small> movs.</small>" });
  };
  V.categorias = (M) => {
    const C = S().categorias;
    const renGrupo = (g) => { const nv = prompt("Nuevo nombre del grupo:", g); if (!nv || nv === g) return; if (C.grupos.includes(nv)) return alert("Ya existe ese grupo.");
      Store.change(() => { C.grupos[C.grupos.indexOf(g)] = nv; C.gasto.forEach((c) => { if (c.grupo === g) c.grupo = nv; }); }); };
    return VH.page("Renombrar una categoría actualiza los movimientos y gastos fijos que la usan. Aquí también puedes poner su presupuesto.",
      UI.section("Categorías de gasto", VH.catGastoCrud(M)),
      h("div", { class: "grid" }, UI.section("Categorías de ingreso", VH.catIngresoCrud(M)),
        UI.section("Grupos de gasto", h("div", { class: "chips" }, ...C.grupos.map((g, i) => h("span", { class: "chip" }, h("button", { class: "linkbtn", title: "Renombrar", onclick: () => renGrupo(g) }, g),
          h("button", { class: "icon danger", title: "Quitar", onclick: () => { if (C.gasto.some((c) => c.grupo === g)) return alert("Hay categorías en ese grupo: muévelas a otro antes."); if (confirm("¿Quitar el grupo " + g + "?")) Store.change(() => C.grupos.splice(i, 1)); } }, "✕"))),
          h("button", { class: "btn small", onclick: () => { const g = prompt("Nombre del grupo nuevo:"); if (g && !C.grupos.includes(g)) Store.change(() => C.grupos.push(g)); } }, "+ Grupo")),
          UI.note("Toca el nombre de un grupo para renombrarlo. Transferencias (fijas): " + C.transferencia.map(esc).join(" · ")))));
  };

  // ------------------------------------------------------------------ AJUSTES
  V.ajustes = (M) => {
    const enNube = window.Nube && Nube.activa();
    const file = (accept, onText) => { const i = h("input", { type: "file", accept, hidden: true }); i.addEventListener("change", () => { const f = i.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => onText(r.result); r.readAsText(f); i.value = ""; }); return i; };
    const per = S().config.personas;
    const renPersona = (k) => UI.input({ type: "text" }, per[k], (v) => {
      if (!v) return; const old = per[k];
      Store.change((s) => { per[k] = v; s.movimientos.forEach((m) => { if (m.para === old) m.para = v; if (m.pago === old) m.pago = v; }); s.cuentas.forEach((c) => { if (c.titular === old) c.titular = v; }); s.gastosFijos.forEach((x) => { if (x.para === old) x.para = v; }); if (s.config.yo === old) s.config.yo = v; });
    });
    const fRest = file(".json", (t) => { try { if (confirm(enNube ? "¿Reemplazar TODOS los datos (también en la nube, para los dos) por los de este archivo? Lo de ahora queda en las copias automáticas." : "¿Reemplazar todos los datos por los de este archivo?")) { Store.importAll(t); App.render(); UI.toast("✓ Datos cargados"); } } catch (e) { alert(e.message); } });
    const fLote = file(".json", (t) => { try { const k = Store.importLote(t); App.render(); const vv = (Store.ultimoLote || {}).valorizaciones || 0; alert(k + " movimientos importados" + (vv ? " y " + vv + " valores de inversiones anotados" : "") + ". Revisa los movimientos en Movimientos → 'Por revisar'."); } catch (e) { alert(e.message); } });
    return VH.page(enNube ? "Todo se guarda solo en este dispositivo y en la nube." : "Ahora todo se guarda <b>solo en este dispositivo</b>. Para usarla desde los dos celulares, conecta la nube (GUIA.md).",
      !enNube ? UI.section("¿Quién usa este dispositivo?", UI.seg([[per.p1, per.p1], [per.p2, per.p2]], App.yo(), (v) => Store.change((s) => (s.config.yo = v))), UI.note("Con la nube conectada se sabe solo (por el correo con el que entras).")) : null,
      window.Views.seccionNube ? window.Views.seccionNube() : null,
      UI.section("📗 Descargar Excel", h("p", null, "Un Excel con todo: resumen del mes, movimientos (con lo calculado), cuentas con saldos y cuadre, presupuesto de los tres bloques, gastos fijos, lo compartido, planes, deudas e inversiones."),
        h("div", { class: "btns" }, h("button", { class: "btn primary", onclick: (e) => Excel.descargar(M, e.target) }, "⬇ Descargar Excel (.xlsx)")),
        UI.note("Sirve para revisar, imprimir o pasárselo a Claude para un análisis. Los cambios se hacen en la app (el Excel es una foto del momento).")),
      UI.section("💾 Respaldo", h("div", { class: "btns" },
        h("button", { class: "btn", onclick: () => { Store.exportAll(); if (window.Nube && Nube.marcarRespaldo) Nube.marcarRespaldo(); App.render(); } }, "⬇ Descargar respaldo (.json)"),
        h("button", { class: "btn", onclick: () => fRest.click() }, "⬆ Cargar datos desde archivo"), fRest),
        UI.note("Descarga un respaldo una vez al mes y guárdalo en tu Drive o correo (el plan gratis de Supabase no hace copias). Para cargar sus datos la primera vez usa <b>mis-datos.json</b>.")),
      UI.section("📥 Importar lote de movimientos", h("div", { class: "btns" }, h("button", { class: "btn", onclick: () => fLote.click() }, "⬆ Importar lote (.json)"), fLote),
        UI.note("Claude te puede preparar un lote a partir de capturas o estados de cuenta. Entra marcado 'Por revisar' para que lo apruebes.")),
      UI.section("👥 Nombres", h("div", { class: "form" }, h("label", { class: "fld" }, h("span", { class: "fl" }, "Persona 1"), renPersona("p1")), h("label", { class: "fld" }, h("span", { class: "fl" }, "Persona 2"), renPersona("p2"))),
        UI.note("Cambiar un nombre lo actualiza en movimientos, cuentas y gastos fijos.")),
      UI.section("🏡 Aportes a la vivienda", UI.form([{ key: "cuentaDepa", type: "select", label: "Cuenta del inmueble (para contar los aportes de cada uno en Compartido)", options: ctas }, { key: "cuentaHipoteca", type: "select", label: "Cuenta de la hipoteca (opcional)", options: ctas }],
        S().config.pareja, () => Store.change(() => {}))),
      !enNube ? UI.section("Empezar de cero", h("button", { class: "btn danger ghost", onclick: () => { if (confirm("¿Borrar todo lo de este dispositivo y dejar la app vacía?")) { Store.reset(); App.render(); } } }, "Borrar datos de este dispositivo")) : null);
  };
})();
