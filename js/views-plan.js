/* Planificación y patrimonio: Plan del depa, Metas, Inversiones, Tasas, Tarjetas y deudas, Hipoteca, Categorías y Ajustes. */
(function () {
  const { h, esc, money, pct, fdate, n, blank, sum, fmonth, fmonthShort } = U;
  const V = window.Views;
  const S = () => Store.S;
  const VH = window.VH;
  const ctas = () => VH.cuentasOpts();

  // ------------------------------------------------------------------ PLANES
  V.planes = (M) => {
    const planOpts = () => S().planes.filter((p) => p.nombre).map((p) => p.nombre);
    const planes = UI.crud({ rows: S().planes, name: "plan", addLabel: "Agregar plan",
      fields: [{ key: "nombre", type: "text", label: "Nombre del plan" }, { key: "cuentaDestino", type: "select", label: "Cuenta destino (donde se acumula lo pagado)", options: ctas },
        { key: "objetivo", type: "money", label: "Monto objetivo" }, { key: "notas", type: "textarea", label: "Notas" }],
      newRow: () => ({ nombre: "", cuentaDestino: null, objetivo: null, notas: "" }), onSave: (d) => (!d.nombre ? "Ponle un nombre." : ""),
      afterSave: (r, old) => { if (old.nombre !== r.nombre) { S().planPagos.forEach((x) => { if (x.plan === old.nombre) x.plan = r.nombre; }); if (S().config.planSaldos === old.nombre) S().config.planSaldos = r.nombre; } },
      title: (p) => esc(p.nombre), sub: (p) => { const o = M.planDe(p); return `Pagado ${money(o.pagado, o.moneda)} · falta ${money(o.falta, o.moneda)}` + (o.proximo ? ` · próximo ${fdate(o.proximo)} (${money(o.montoProx, o.moneda)})` : ""); },
      right: (p) => UI.bar(M.planDe(p).avance), badge: (p) => UI.badge(M.planDe(p).revisar) });
    const pagos = UI.crud({ rows: S().planPagos, name: "pago", addLabel: "Agregar pago",
      fields: [{ key: "plan", type: "select", noBlank: true, label: "Plan", options: planOpts }, { key: "pago", type: "text", label: "Pago (nombre)" }, { key: "fecha", type: "date", label: "Fecha" },
        { key: "monto", type: "money", label: "Monto" }, { key: "fuente", type: "select", label: "Cuenta de donde saldrá", options: ctas }, { key: "notas", type: "textarea", label: "Notas" }],
      newRow: () => ({ plan: planOpts()[0] || null, pago: "", fecha: U.today(), monto: null, fuente: null, notas: "" }), sort: (a, b) => (a.fecha < b.fecha ? -1 : 1),
      title: (x) => esc(x.pago || "(pago)") + " · " + money(x.monto, "PEN"), sub: (x) => { const o = M.pagoDe(x); return fdate(x.fecha) + (x.fuente ? " · " + esc(x.fuente) + (typeof o.saldoFuente === "number" && o.estado !== "✓ Pagado" ? " (hoy " + money(o.saldoFuente, VH.curOf(x.fuente), { dash: false }) + ")" : "") : "") + (o.dias !== "" && o.dias !== undefined ? " · faltan " + o.dias + " días" : ""); },
      right: (x) => money(M.pagoDe(x).acum, "PEN") + "<small> acumulado</small>", badge: (x) => UI.badge(M.pagoDe(x).estado),
      help: "Un pago se marca ✓ solo cuando lo que ya entró a la cuenta destino alcanza el total hasta esa fecha. Cada pago real se registra como Transferencia (Aporte al departamento) hacia esa cuenta." });
    return VH.page("Planes de pago (hoy: la cuota inicial del depa). El estado se calcula solo con lo que ya entró a la cuenta destino.",
      UI.section("Planes", planes), UI.section("Pagos", pagos),
      UI.section("Comparar con lo guardado", h("label", { class: "fld inline" }, h("span", { class: "fl" }, "Plan que se compara con el 'Ahorro depa' en Cuentas: "),
        UI.input({ type: "select", noBlank: true, options: planOpts }, S().config.planSaldos, (v) => Store.change((s) => (s.config.planSaldos = v))))));
  };

  // ------------------------------------------------------------------ METAS
  V.metas = (M) => {
    const F = M.fondo, cfg = S().config.fondo;
    const fondo = UI.form([{ key: "meses", type: "number", label: "Meses de respaldo deseados" }, { key: "metaUSD", type: "money", label: "Meta en dólares (opcional)" }], cfg, () => Store.change(() => {}));
    return VH.page("Fondo de emergencia y metas de ahorro. Cada meta en su moneda: los dólares no se convierten.",
      UI.section("Fondo de emergencia", UI.cards(UI.card("Gasto esencial al mes", UI.mcell(F.essPEN, "PEN", { dec: 0 }), "Promedio 6 meses (o presupuesto de esenciales)") + UI.card("Meta del fondo", UI.mcell(F.metaPEN, "PEN", { dec: 0 })) +
        UI.card("Tienen (soles)", UI.mcell(F.tienePEN, "PEN", { dash: false, dec: 0 }), UI.bar(F.avancePEN)) + UI.card("Meses cubiertos", F.mesesCubiertos.toFixed(1)), "c4"),
        fondo, UI.note("Marca qué cuentas son el fondo de emergencia en <a href='#/saldos'>Cuentas</a> (Editar datos de la cuenta).")),
      UI.section("Metas de ahorro", UI.crud({ rows: S().metas, name: "meta", addLabel: "Agregar meta",
        fields: [{ key: "nombre", type: "text", label: "Meta" }, { key: "moneda", type: "seg", label: "Moneda", options: [["PEN", "Soles"], ["USD", "Dólares"]] }, { key: "objetivo", type: "money", label: "Objetivo" },
          { key: "fecha", type: "date", label: "Fecha objetivo" }, { key: "cuenta", type: "select", label: "Cuenta vinculada (opcional)", options: ctas, help: "Si eliges una cuenta, lo ahorrado = su saldo." },
          { key: "manual", type: "money", label: "Ahorrado a mano", show: (o) => !o.cuenta }],
        newRow: () => ({ nombre: "", moneda: "PEN", objetivo: null, fecha: null, cuenta: null, manual: 0 }), onSave: (d) => (!d.nombre ? "Ponle un nombre." : ""),
        title: (g) => esc(g.nombre), sub: (g) => { const o = M.metaDe(g); return `Ahorrado ${UI.mcell(o.ahorrado, g.moneda, { dash: false })} de ${money(g.objetivo, g.moneda)}` + (o.mensual !== "" && o.mensual !== undefined ? ` · ${money(o.mensual, g.moneda)} al mes` : "") + (g.fecha ? " · " + fdate(g.fecha) : ""); },
        right: (g) => UI.bar(M.metaDe(g).avance), badge: (g) => UI.badge(M.metaDe(g).estado), empty: "Aún no hay metas. El plan de la inicial del depa está en <a href='#/planes'>Plan del depa</a>." })));
  };

  // ------------------------------------------------------------------ INVERSIONES
  V.inversiones = (M) => {
    const inv = S().inversiones;
    const series = {}; S().valorizaciones.forEach((v) => { if (v.cuenta) (series[v.cuenta] = series[v.cuenta] || []).push([v.fecha, v.valor]); });
    const chart = Object.keys(series).length ? UI.chart({ tooltip: { trigger: "axis" }, legend: { bottom: 0, type: "scroll" }, grid: { left: 8, right: 16, top: 10, bottom: 40, containLabel: true }, xAxis: { type: "time" }, yAxis: { type: "value", scale: true },
      series: Object.entries(series).map(([k, d]) => ({ name: k, type: "line", symbolSize: 8, data: d.sort() })) }, 260) : UI.note("Aún no hay valorizaciones.");
    return VH.page("Solo datos reales, nada estimado. <b>Intereses cobrados</b> (cuentas de ahorro, DPF): registras el interés que pagó el banco. <b>Valorización</b> (fondos como Tyba): anotas el valor de la app, idealmente a fin de mes.",
      h("div", { class: "items" }, ...M.inversiones.map((o) => h("div", { class: "item static" },
        h("div", { class: "it-main" }, h("div", { class: "it-t" }, o.name), h("div", { class: "it-s", html: `${esc(o.metodo || "")} · aportes ${UI.mcell(o.aportes, o.moneda, { dash: false })} · ganancia ${UI.mcell(o.ganancia, o.moneda, { dash: false })} (${pct(o.rent, 2)})${o.tasa !== "" && o.tasa !== undefined ? " · tasa ref. " + pct(o.tasa, 2) : ""}` }),
          h("div", { class: "it-s", html: `Ganado en ${fmonthShort(M.mesSel)}: ${UI.mcell(o.mes, o.moneda, { dash: false })}` })),
        h("div", { class: "it-r" }, h("div", { class: "it-v", html: UI.mcell(o.valor, o.moneda, { dash: false }) }), h("button", { class: "icon danger", title: "Quitar de esta lista", onclick: () => Store.change((s) => s.inversiones.splice(s.inversiones.indexOf(o.name), 1)) }, "✕"))))),
      h("label", { class: "fld inline" }, h("span", { class: "fl" }, "Agregar cuenta a esta lista: "), UI.input({ type: "select", options: () => VH.cuentasNombres().filter((c) => !inv.includes(c)) }, null, (v) => { if (v) Store.change((s) => s.inversiones.push(v)); })),
      h("div", { class: "grid" }, UI.section("Valores anotados (lo que muestra la app)", UI.crud({ rows: S().valorizaciones, name: "valor", addLabel: "Anotar valor de hoy",
        fields: [{ key: "fecha", type: "date", label: "Fecha" }, { key: "cuenta", type: "select", label: "Cuenta", options: () => inv.map((x) => x) }, { key: "valor", type: "money", label: "Valor que muestra la app" }, { key: "nota", type: "text", label: "Nota" }],
        newRow: () => ({ fecha: U.today(), cuenta: inv.find((x) => (M.valsBy[x] || []).length) || inv[0] || null, valor: null, nota: "" }), sort: (a, b) => (a.fecha < b.fecha ? 1 : -1),
        onSave: (d) => (!d.cuenta || blank(d.valor) ? "Completa la cuenta y el valor." : ""),
        title: (v) => esc(v.cuenta), sub: (v) => fdate(v.fecha) + (v.nota ? " · " + esc(v.nota) : ""), right: (v) => money(v.valor, VH.curOf(v.cuenta), { dash: false }),
        help: "Una vez al mes basta. El saldo = último valor + aportes/retiros posteriores." })), UI.section("Evolución del valor", chart)));
  };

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
    return VH.page("Tarjetas, cuotas sin intereses y préstamos. Los saldos salen de Cuentas y Movimientos, cada uno en su moneda.",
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
      UI.section("Préstamos", UI.crud({ rows: S().prestamos, name: "préstamo", addLabel: "Agregar préstamo",
        fields: [{ key: "cuenta", type: "select", label: "Préstamo (cuenta)", options: () => VH.cuentasOpts((c) => c.tipo === "Préstamo") }, { key: "tea", type: "percent", label: "TEA (%)" },
          { key: "cuota", type: "money", label: "Cuota mensual" }, { key: "diaPago", type: "number", label: "Día de pago" }],
        newRow: () => ({ cuenta: null, tea: null, cuota: null, diaPago: null }),
        title: (p) => esc(p.cuenta || "(préstamo)"), sub: (p) => { const o = M.prestamoDe(p); return `TEA ${pct(p.tea, 2)} · interés aprox. del mes ${money(o.interesMes, o.moneda)}` + (o.meses !== "" && o.meses !== undefined ? ` · ${o.meses} meses para terminar` : "") + (o.proximo ? " · próximo " + fdate(o.proximo) : ""); },
        right: (p) => money(M.prestamoDe(p).saldo, M.prestamoDe(p).moneda, { dash: false }),
        help: "Pon la cuota cuando la acuerden. Si el préstamo cobra interés, regístralo a fin de mes como Gasto desde la cuenta del préstamo." })));
  };

  // ------------------------------------------------------------------ HIPOTECA
  V.hipoteca = (M) => {
    const hc = S().config.hipoteca, R = M.hipoteca();
    hc.prepagos = hc.prepagos || [];
    const datos = UI.form([{ key: "valor", type: "money", label: "Valor del inmueble (S/)" }, { key: "inicial", type: "money", label: "Cuota inicial (S/)" }, { key: "tea", type: "percent", label: "TEA (%)" },
      { key: "plazoAnios", type: "number", label: "Plazo (años)" }, { key: "desgravamenMensual", type: "percent", label: "Desgravamen (% mensual sobre saldo)" },
      { key: "seguroInmuebleAnual", type: "percent", label: "Seguro del inmueble (% anual sobre valor)" }, { key: "primeraCuota", type: "date", label: "Fecha de la primera cuota" },
      { key: "extraMensual", type: "money", label: "Pago extra mensual a capital (S/)" }], hc, () => Store.change(() => {}));
    const rows = R.rows;
    return VH.page("Simulador (método francés). Aproximado: el cronograma y la Hoja Resumen del banco son la referencia oficial.",
      UI.cards(UI.card("Préstamo", UI.mcell(R.monto, "PEN", { dec: 0 })) + UI.card("Cuota (capital + interés)", UI.mcell(R.cuota, "PEN")) + UI.card("1ra cuota con seguros", UI.mcell(R.primera, "PEN")) +
        UI.card("Meses hasta terminar", String(R.meses), R.ahorroMeses > 0 ? "Te ahorras " + R.ahorroMeses + " meses" : "") + UI.card("Total de intereses", UI.mcell(R.totInt, "PEN", { dec: 0 })) +
        UI.card("Total de seguros", UI.mcell(R.totSeg, "PEN", { dec: 0 })) + UI.card("Total pagado", UI.mcell(R.totPagado, "PEN", { dec: 0 })) + UI.card("Intereses ahorrados", UI.mcell(R.ahorroInt, "PEN", { dec: 0 })), "c4"),
      h("div", { class: "grid" }, UI.section("Datos del crédito", datos),
        UI.section("Pagos a capital puntuales", UI.crud({ rows: hc.prepagos, name: "pago a capital", addLabel: "Agregar pago a capital",
          fields: [{ key: "n", type: "number", label: "En la cuota N°" }, { key: "monto", type: "money", label: "Monto (S/)" }], newRow: () => ({ n: 12, monto: null }),
          title: (p) => "Cuota N° " + p.n, right: (p) => money(p.monto, "PEN"), help: "Ej.: gratificación o CTS. Reduce el plazo (la cuota se mantiene)." }))),
      UI.section("Saldo e intereses", UI.chart({ tooltip: { trigger: "axis" }, legend: { bottom: 0 }, grid: { left: 8, right: 8, top: 10, bottom: 40, containLabel: true }, xAxis: { type: "category", data: rows.map((r) => r.k) },
        yAxis: [{ type: "value", axisLabel: { formatter: (v) => U.num(v / 1000, 0) + "k" } }, { type: "value" }],
        series: [{ name: "Saldo", type: "line", showSymbol: false, areaStyle: { opacity: 0.15 }, data: rows.map((r) => r.fin) }, { name: "Interés", type: "bar", stack: "c", yAxisIndex: 1, data: rows.map((r) => r.int) },
          { name: "Amortización", type: "bar", stack: "c", yAxisIndex: 1, data: rows.map((r) => r.amort) }] }, 280)),
      UI.details("Cronograma completo", UI.table([{ label: "N°", html: (r) => String(r.k) }, { label: "Fecha", html: (r) => fdate(r.fecha) }, { label: "Saldo inicial", cls: "num", html: (r) => money(r.saldo) },
        { label: "Interés", cls: "num", html: (r) => money(r.int) }, { label: "Amortización", cls: "num", html: (r) => money(r.amort) }, { label: "Seguros", cls: "num", html: (r) => money(r.des + r.seg) },
        { label: "Cuota del mes", cls: "num", html: (r) => `<b>${money(r.cuotaMes)}</b>` }, { label: "Pago extra", cls: "num", html: (r) => money(r.prep) }, { label: "Saldo final", cls: "num", html: (r) => money(r.fin, null, { dash: false }) }], rows, { cls: "compact", stack: false })));
  };

  // ------------------------------------------------------------------ CATEGORÍAS
  const renombrarCategoria = (oldN, newN) => {
    if (!oldN || oldN === newN) return;
    S().movimientos.forEach((m) => { if (m.categoria === oldN) m.categoria = newN; });
    S().gastosFijos.forEach((g) => { if (g.categoria === oldN) g.categoria = newN; });
  };
  V.categorias = (M) => {
    const C = S().categorias;
    const usos = (nm) => M.movs.filter((x) => x.m.categoria === nm).length;
    return VH.page("Renombrar una categoría actualiza los movimientos y gastos fijos que la usan.",
      UI.section("Categorías de gasto", UI.crud({ rows: C.gasto, name: "categoría", addLabel: "Agregar categoría de gasto",
        fields: [{ key: "nombre", type: "text", label: "Nombre" }, { key: "grupo", type: "select", noBlank: true, label: "Grupo", options: () => C.grupos },
          { key: "esencial", type: "checkbox", label: "Esencial (cuenta para el fondo de emergencia)" }, { key: "noPresupuesto", type: "checkbox", label: "No se presupuesta (ej. Pareja sin detalle, ajustes)" }],
        newRow: () => ({ nombre: "", grupo: C.grupos[C.grupos.length - 1], esencial: false, noPresupuesto: false, presupuesto: { comp: 0, p1: 0, p2: 0 } }),
        onSave: (d, r, nuevo) => (!d.nombre ? "Ponle un nombre." : C.gasto.some((c) => c !== r && c.nombre === d.nombre) ? "Ya existe." : ""),
        afterSave: (r, old) => renombrarCategoria(old.nombre, r.nombre), onDelete: (c) => { if (usos(c.nombre)) alert("Ojo: " + usos(c.nombre) + " movimientos usan esta categoría; quedarán con error."); },
        title: (c) => esc(c.nombre), sub: (c) => esc(c.grupo) + (c.esencial ? " · esencial" : "") + (c.noPresupuesto ? " · no se presupuesta" : ""), right: (c) => usos(c.nombre) + "<small> movs.</small>" })),
      h("div", { class: "grid" }, UI.section("Categorías de ingreso", UI.crud({ rows: C.ingreso, name: "categoría de ingreso", addLabel: "Agregar categoría de ingreso",
        fields: [{ key: "nombre", type: "text", label: "Nombre" }], newRow: () => ({ nombre: "", esperadoPEN: 0, esperadoUSD: 0 }), onSave: (d) => (!d.nombre ? "Ponle un nombre." : ""),
        afterSave: (r, old) => renombrarCategoria(old.nombre, r.nombre), title: (c) => esc(c.nombre), right: (c) => usos(c.nombre) + "<small> movs.</small>" })),
        UI.section("Grupos de gasto", h("div", { class: "chips" }, ...C.grupos.map((g, i) => h("span", { class: "chip" }, g, h("button", { class: "icon danger", title: "Quitar", onclick: () => { if (C.gasto.some((c) => c.grupo === g)) return alert("Hay categorías en ese grupo."); Store.change(() => C.grupos.splice(i, 1)); } }, "✕"))),
          h("button", { class: "btn small", onclick: () => { const g = prompt("Nombre del grupo nuevo:"); if (g) Store.change(() => C.grupos.push(g)); } }, "+ Grupo")),
          UI.note("Transferencias (fijas): " + C.transferencia.map(esc).join(" · ")))));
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
    const fLote = file(".json", (t) => { try { const k = Store.importLote(t); App.render(); alert(k + " movimientos importados. Revísalos en Movimientos → 'Por revisar'."); } catch (e) { alert(e.message); } });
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
      UI.section("🏡 Cuentas del depa", UI.form([{ key: "cuentaDepa", type: "select", label: "Cuenta del departamento (para contar los aportes)", options: ctas }, { key: "cuentaHipoteca", type: "select", label: "Cuenta de la hipoteca (opcional)", options: ctas }],
        S().config.pareja, () => Store.change(() => {}))),
      !enNube ? UI.section("Empezar de cero", h("button", { class: "btn danger ghost", onclick: () => { if (confirm("¿Borrar todo lo de este dispositivo y dejar la app vacía?")) { Store.reset(); App.render(); } } }, "Borrar datos de este dispositivo")) : null);
  };
})();
