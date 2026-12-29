/* Proyectos, Metas, Fondo de emergencia, Préstamos, Inversiones e Hipotecas.
   Cada proyecto, meta, préstamo, inversión e hipoteca tiene su propio espacio (lista → detalle). */
(function () {
  const { h, esc, money, pct, fdate, n, blank, sum, fmonth } = U;
  const V = window.Views;
  const S = () => Store.S;
  const VH = window.VH;
  const ctas = () => VH.cuentasOpts();
  const NOLIQ = ["Tarjeta de crédito", "Préstamo", "Inmueble"];
  const ctasLiquidas = () => VH.cuentasOpts((c) => !NOLIQ.includes(c.tipo));
  const back = (href, txt) => h("a", { href, class: "back" }, "← " + txt);
  const btn = (label, onclick, cls) => h("button", { type: "button", class: "btn " + (cls || ""), onclick }, label);
  const card = (href, titulo, sub, right, extra) => h("a", { href, class: "item" },
    h("div", { class: "it-main" }, h("div", { class: "it-t", html: titulo }), sub ? h("div", { class: "it-s", html: sub }) : null, extra ? h("div", { class: "it-x", html: extra }) : null),
    h("div", { class: "it-r" }, right ? h("div", { class: "it-v", html: right }) : null));
  // Lista de casillas para elegir varias cuentas (se guarda en obj[key] como arreglo de nombres)
  const multiCuentas = (key, label, help, filtro) => ({ type: "html", html: (o) => h("div", { class: "fld" }, h("span", { class: "fl" }, label),
    h("div", { class: "chks" }, ...S().cuentas.filter((c) => c.nombre && (!filtro || filtro(c))).map((c) => h("label", { class: "chk-line" },
      h("input", { type: "checkbox", checked: (o[key] || []).includes(c.nombre), onchange: (e) => { const a = (o[key] || []).filter((x) => x !== c.nombre); if (e.target.checked) a.push(c.nombre); o[key] = a; } }), " " + c.nombre))),
    help ? h("small", { html: help }) : null) });
  const nuevoMov = (preset) => Object.assign({ fecha: U.today(), tipo: "Gasto", categoria: null, descripcion: null, cuenta: null, monto: null, cuotas: null, para: null, pago: null,
    destino: null, recibido: null, pctP1: null, montoP1: null, notas: null }, preset, { id: Store.nextId(), porRevisar: false },
  window.Nube && Nube.activa() ? { registradoPor: Nube.persona, registradoEn: new Date().toISOString() } : {});

  // ================================================================== PROYECTOS (antes "Plan del depa")
  const TIPOS_PROY = ["Inmueble", "Auto", "Estudios", "Viaje", "Negocio", "Otro"];
  const ICON_PROY = { Inmueble: "🏡", Auto: "🚗", Estudios: "🎓", Viaje: "✈️", Negocio: "💼", Otro: "📦" };
  const planCrud = (M) => UI.crud({ rows: S().planes, name: "proyecto",
    fields: [{ key: "nombre", type: "text", label: "Nombre del proyecto", placeholder: "Ej.: Depa en Magdalena" },
      { key: "tipo", type: "select", noBlank: true, label: "Tipo", options: TIPOS_PROY },
      { key: "cuentaDestino", type: "select", label: "Cuenta donde se acumula lo pagado", options: ctas, help: "Ej.: una cuenta tipo Inmueble. Cada pago real es una Transferencia hacia esta cuenta. Si no existe, créala en <a href='#/saldos'>Cuentas</a>." },
      { key: "objetivo", type: "money", label: "Monto total a pagar" },
      multiCuentas("cuentasAhorro", "Cuentas donde guardan para este proyecto", "Su saldo se compara con lo que falta pagar.", (c) => !NOLIQ.includes(c.tipo)),
      { key: "aporteMensual", type: "money", label: "Ahorro mensual entre los dos", help: "Ej.: 4300 → a cada uno le toca la mitad. Vacío = no llevar la cuenta por mes." },
      { key: "aporteDesde", type: "month", label: "Llevar la cuenta desde (mes)", show: (o) => !blank(o.aporteMensual) },
      { key: "apartadoNombre", type: "text", label: "Plata apartada en esas cuentas que NO es del proyecto", placeholder: "Ej.: Cuota préstamo mamá", help: "Se guarda ahí pero sale para otra cosa. No se cuenta como guardado para el proyecto." },
      { key: "apartadoMensual", type: "money", label: "¿Cuánto se aparta al mes?", show: (o) => !!o.apartadoNombre, help: "Entre los dos; a cada uno le toca la mitad." },
      { key: "notas", type: "textarea", label: "Notas" }],
    newRow: () => ({ id: Store.nuevoId("pl"), nombre: "", tipo: "Inmueble", cuentaDestino: null, objetivo: null, cuentasAhorro: [], notas: "" }),
    onSave: (d, r, nuevo) => (!d.nombre ? "Ponle un nombre." : S().planes.some((x) => x !== r && x.nombre === d.nombre) ? "Ya hay un proyecto con ese nombre." : ""),
    afterSave: (r, old) => { if (old.nombre !== r.nombre) { S().planPagos.forEach((x) => { if (x.plan === old.nombre) x.plan = r.nombre; }); S().hipotecas.forEach((x) => { if (x.plan === old.nombre) x.plan = r.nombre; }); if (S().config.planSaldos === old.nombre) S().config.planSaldos = r.nombre; } },
    onDelete: (p) => { S().planPagos = S().planPagos.filter((x) => x.plan !== p.nombre); S().hipotecas.forEach((x) => { if (x.plan === p.nombre) x.plan = null; }); if (location.hash.includes("id=")) setTimeout(() => App.go("planes"), 0); },
    title: (p) => esc(p.nombre) });
  const pagosCrud = (M, plan) => UI.crud({ rows: S().planPagos, name: "pago", addLabel: "Agregar pago", filter: (x) => x.plan === plan.nombre,
    fields: [{ key: "pago", type: "text", label: "Pago (nombre)", placeholder: "Ej.: 3er pago de la inicial" }, { key: "fecha", type: "date", label: "Fecha" },
      { key: "monto", type: "money", label: "Monto" }, { key: "fuente", type: "select", label: "Cuenta de donde saldrá", options: ctas }, { key: "notas", type: "textarea", label: "Notas" }],
    newRow: () => ({ plan: plan.nombre, pago: "", fecha: U.today(), monto: null, fuente: null, notas: "" }), sort: (a, b) => (a.fecha < b.fecha ? -1 : 1),
    onSave: (d) => (!d.fecha || blank(d.monto) ? "Completa la fecha y el monto." : ""),
    title: (x) => esc(x.pago || "(pago)") + " · " + money(x.monto, VH.curOf(plan.cuentaDestino) || "PEN"),
    sub: (x) => { const o = M.pagoDe(x); return fdate(x.fecha) + (x.fuente ? " · " + esc(x.fuente) + (typeof o.saldoFuente === "number" && o.estado !== "✓ Pagado" ? " (hoy " + money(o.saldoFuente, VH.curOf(x.fuente), { dash: false }) + ")" : "") : "") + (o.dias !== "" && o.dias !== undefined ? " · faltan " + o.dias + " días" : ""); },
    right: (x) => money(M.pagoDe(x).acum, VH.curOf(plan.cuentaDestino) || "PEN") + "<small> acumulado</small>", badge: (x) => UI.badge(M.pagoDe(x).estado),
    help: "Un pago se marca ✓ cuando lo que ya entró a la cuenta del proyecto alcanza el total hasta esa fecha. Cada pago real se registra como Transferencia hacia esa cuenta." });

  V.planes = (M) => {
    const id = App.query().get("id");
    if (id) return proyecto(M, id);
    const cr = planCrud(M);
    const lista = M.planes.filter((o) => o.p.nombre);
    return VH.page("Cada proyecto (un depa, un auto, unos estudios…) tiene su propio espacio: cronograma de pagos, lo pagado, lo que falta y lo que tienen guardado para eso.",
      lista.length ? h("div", { class: "items" }, ...lista.map((o) => card("#/planes?id=" + encodeURIComponent(o.p.id), (ICON_PROY[o.p.tipo] || "📦") + " " + esc(o.p.nombre) + (S().config.planSaldos === o.p.nombre ? " <small class='mute'>· principal</small>" : ""),
        `Pagado ${money(o.pagado, o.moneda, { dash: false })} de ${money(o.p.objetivo, o.moneda)}` + (o.proximo ? ` · próximo ${fdate(o.proximo)} (${money(o.montoProx, o.moneda)})` : ""),
        UI.bar(o.avance), UI.badge(o.revisar)))) : UI.empty("Aún no hay proyectos."),
      btn("+ Nuevo proyecto", () => cr.editar(cr.newRowFn(), true), "add"));
  };
  // Lo que cada uno puso este mes en las cuentas de ahorro del proyecto
  function ahorroMensual(M, o, cur) {
    const p = o.p, mes = M.mesSel;
    if (blank(p.aporteMensual) && !p.apartadoNombre) return null;
    if (p.aporteDesde && mes < p.aporteDesde) return UI.section("💰 Ahorro del mes", UI.empty("La cuenta por mes empieza en " + fmonth(p.aporteDesde) + "."));
    const A = o.mesAportes(mes), quienes = [M.P1, M.P2];
    const metaM = U.r2(n(p.aporteMensual) / 2), metaA = U.r2(n(p.apartadoMensual) / 2);
    const celda = (hecho, meta) => money(hecho, cur, { dash: false }) + (meta > 0 ? "<small> de " + money(meta, cur) + "</small><br>" + (hecho >= meta - 0.004 ? UI.badge("✓ Completo") : "<small class='neg'>Falta " + money(meta - hecho, cur) + "</small>") : "");
    const cols = [{ label: "", html: (w) => "<b>" + esc(w) + "</b>" }];
    if (!blank(p.aporteMensual)) cols.push({ label: "Ahorro del mes", cls: "num", html: (w) => celda(A[w].mensual, metaM) });
    if (p.apartadoNombre) cols.push({ label: p.apartadoNombre, cls: "num", html: (w) => celda(A[w].apartado, metaA) });
    cols.push({ label: "Aportes extra", cls: "num", html: (w) => money(A[w].extra, cur) });
    cols.push({ label: "Total puesto" + (p.aporteDesde ? " desde " + fmonth(p.aporteDesde) : ""), cls: "num", html: (w) => money(A[w].totalMensual + A[w].totalExtra, cur, { dash: false }) });
    const movsMes = o.aportes.filter((a) => a.mes === mes).sort((a, b) => (a.x.m.fecha < b.x.m.fecha ? -1 : 1));
    return UI.section("💰 Ahorro del mes · " + fmonth(mes),
      UI.table(cols, quienes, { stack: true }),
      movsMes.length ? h("details", { class: "more" }, h("summary", null, "Ver las " + movsMes.length + " transferencias del mes"),
        UI.table([{ label: "Fecha", html: (a) => fdate(a.x.m.fecha) }, { label: "Quién", html: (a) => esc(a.quien) }, { label: "Tipo", html: (a) => (a.tipo === "extra" ? "Aporte extra" : "Ahorro del mes") + (a.apartado ? " + " + esc(p.apartadoNombre || "apartado") : "") },
          { label: "Monto", cls: "num", html: (a) => money(a.monto + a.apartado, cur) }, { label: "Descripción", html: (a) => esc(a.x.m.descripcion || "") }], movsMes)) : null,
      UI.note("Cuenta las transferencias que llegan a " + esc((p.cuentasAhorro || []).join(" y ")) + ". Si la plata de uno pasa por la cuenta del otro, al registrar la transferencia elige <b>¿De quién es este aporte?</b> en \"Más opciones\". Ahí también marcas si es un aporte extra o cuánto es para " + esc(p.apartadoNombre || "lo apartado") + "."));
  }
  function proyecto(M, id) {
    const o = M.planPorId(id);
    if (!o) return VH.page(null, back("#/planes", "Proyectos"), UI.empty("Ese proyecto ya no existe."));
    const p = o.p, cur = o.moneda === "?" ? "PEN" : o.moneda, cr = planCrud(M);
    const hips = S().hipotecas.filter((x) => x.plan === p.nombre);
    const principal = S().config.planSaldos === p.nombre;
    return VH.page(null, back("#/planes", "Proyectos"),
      h("h2", { class: "ptitle" }, (ICON_PROY[p.tipo] || "📦") + " " + p.nombre),
      UI.cards(UI.card("Monto total", UI.mcell(n(p.objetivo), cur, { dec: 0 })) + UI.card("Pagado", UI.mcell(o.pagado, cur, { dash: false, dec: 0 }), UI.bar(o.avance)) +
        UI.card("Falta pagar", UI.mcell(o.falta, cur, { dash: false, dec: 0 }), o.proximo ? "Próximo: " + fdate(o.proximo) + " · " + money(o.montoProx, cur) : "") +
        UI.card("Guardado para lo que falta", (p.cuentasAhorro || []).length ? UI.mcell(o.guardado, cur, { dash: false, dec: 0 }) : "—",
          (p.cuentasAhorro || []).length ? (o.difGuardado >= 0 ? "✓ Alcanza para lo que falta" : "Faltan juntar " + money(-o.difGuardado, cur, { dec: 0 })) : "Elige sus cuentas de ahorro en Editar"), "c4"),
      o.revisar ? UI.note(UI.badge(o.revisar)) : null,
      o.apartadoEn > 0.004 ? UI.note("En " + esc((p.cuentasAhorro || []).join(" y ")) + " hay " + money(o.guardadoTotal, cur) + ": " + money(o.apartadoEn, cur) + " son para " + esc(p.apartadoNombre || "lo apartado") + " y " + money(o.guardado, cur) + " son para el proyecto.") : null,
      ahorroMensual(M, o, cur),
      h("div", { class: "btns" }, btn("✎ Editar proyecto", () => cr.editar(p, false)),
        btn(principal ? "★ Proyecto principal" : "☆ Hacer principal", () => Store.change((s) => (s.config.planSaldos = p.nombre)), principal ? "on" : "ghost")),
      UI.note("El proyecto principal se muestra en Cuentas y en Compartido."),
      UI.section("🗓️ Cronograma de pagos", pagosCrud(M, p)),
      UI.section("🏦 Hipotecas de este proyecto", hips.length ? h("div", { class: "items" }, ...hips.map((x) => { const R = M.hipoteca(x);
        return card("#/hipoteca?id=" + encodeURIComponent(x.id), esc(x.nombre) + (x.banco ? " · " + esc(x.banco) : ""), `Préstamo ${money(R.monto, "PEN", { dec: 0 })} · ${R.meses} cuotas · intereses ${money(R.totInt, "PEN", { dec: 0 })}`, money(R.cuota, "PEN") + "<small> cuota</small>"); }))
        : UI.empty("Ninguna simulación vinculada."), btn("+ Simular hipoteca para este proyecto", () => { const nh = nuevaHipoteca({ plan: p.nombre }); Store.change((s) => s.hipotecas.push(nh)); App.go("hipoteca?id=" + nh.id); }, "add")),
      p.notas ? UI.section("Notas", h("p", { class: "pre" }, p.notas)) : null);
  }

  // ================================================================== METAS
  const metaCrud = (M) => UI.crud({ rows: S().metas, name: "meta",
    fields: [{ key: "nombre", type: "text", label: "Meta", placeholder: "Ej.: Viaje a Cusco" }, { key: "moneda", type: "seg", label: "Moneda", options: [["PEN", "Soles"], ["USD", "Dólares"]] },
      { key: "objetivo", type: "money", label: "Objetivo" }, { key: "fecha", type: "date", label: "Fecha objetivo" },
      { key: "cuenta", type: "select", label: "Cuenta vinculada (opcional)", options: ctas, help: "Si eliges una cuenta, lo ahorrado = su saldo." },
      { key: "manual", type: "money", label: "Ahorrado a mano", show: (o) => !o.cuenta }, { key: "notas", type: "textarea", label: "Notas" }],
    newRow: () => ({ id: Store.nuevoId("mt"), nombre: "", moneda: "PEN", objetivo: null, fecha: null, cuenta: null, manual: 0, notas: "" }),
    onSave: (d) => (!d.nombre ? "Ponle un nombre." : !(n(d.objetivo) > 0) ? "Pon el objetivo." : ""),
    onDelete: () => { if (location.hash.includes("id=")) setTimeout(() => App.go("metas"), 0); }, title: (g) => esc(g.nombre) });
  V.metas = (M) => {
    const id = App.query().get("id");
    if (id) return meta(M, id);
    const cr = metaCrud(M);
    return VH.page("Cada meta de ahorro tiene su espacio, en su moneda (los dólares no se convierten). El fondo de emergencia está aparte, en <a href='#/fondo'>Fondo de emergencia</a>.",
      S().metas.length ? h("div", { class: "items" }, ...S().metas.map((g) => { const o = M.metaDe(g);
        return card("#/metas?id=" + encodeURIComponent(g.id), "🏁 " + esc(g.nombre), `Ahorrado ${UI.mcell(o.ahorrado, g.moneda, { dash: false })} de ${money(g.objetivo, g.moneda)}` + (o.mensual !== "" && o.mensual !== undefined ? ` · ${money(o.mensual, g.moneda)} al mes` : "") + (g.fecha ? " · " + fdate(g.fecha) : ""),
          UI.bar(o.avance), UI.badge(o.estado)); })) : UI.empty("Aún no hay metas."),
      btn("+ Nueva meta", () => cr.editar(cr.newRowFn(), true), "add"));
  };
  function meta(M, id) {
    const g = S().metas.find((x) => x.id === id);
    if (!g) return VH.page(null, back("#/metas", "Metas"), UI.empty("Esa meta ya no existe."));
    const o = M.metaDe(g), cr = metaCrud(M), cur = g.moneda || "PEN";
    let hist = null;
    if (g.cuenta && M.A[g.cuenta]) {
      const meses = []; for (let k = 11; k >= 0; k--) meses.push(U.addMonths(U.ym(M.HOY), -k));
      const val = meses.map((mm) => { const f = mm === U.ym(M.HOY) ? M.HOY : U.eom(mm); return U.r2(M.A[g.cuenta].saldoAt(f)); });
      hist = UI.section("Cómo ha ido", UI.chart({ tooltip: { trigger: "axis" }, grid: { left: 8, right: 16, top: 10, bottom: 24, containLabel: true }, xAxis: { type: "category", data: meses.map(U.fmonthShort) }, yAxis: { type: "value" },
        series: [{ name: "Ahorrado", type: "line", areaStyle: { opacity: 0.15 }, data: val }, { name: "Objetivo", type: "line", symbol: "none", lineStyle: { type: "dashed" }, data: meses.map(() => n(g.objetivo)) }] }, 220));
    }
    const manual = !g.cuenta ? h("label", { class: "fld inline" }, h("span", { class: "fl" }, "Actualizar lo ahorrado: "), UI.input({ type: "money" }, g.manual, (v) => Store.change(() => (g.manual = v || 0)))) : null;
    return VH.page(null, back("#/metas", "Metas"), h("h2", { class: "ptitle" }, "🏁 " + g.nombre),
      UI.cards(UI.card("Objetivo", UI.mcell(n(g.objetivo), cur)) + UI.card("Ahorrado", UI.mcell(o.ahorrado, cur, { dash: false }), UI.bar(o.avance)) +
        UI.card("Falta", UI.mcell(o.falta, cur, { dash: false })) + UI.card("Al mes", o.mensual === "" || o.mensual === undefined ? "—" : UI.mcell(o.mensual, cur), g.fecha ? "hasta el " + fdate(g.fecha) : "sin fecha"), "c4"),
      h("div", { html: UI.badge(o.estado) }),
      h("div", { class: "btns" }, btn("✎ Editar meta", () => cr.editar(g, false)),
        g.cuenta ? btn("+ Registrar aporte", () => Views.nuevoMovimiento(M, { tipo: "Transferencia", categoria: "Aporte a inversión / ahorro", destino: g.cuenta })) : null),
      manual, g.cuenta ? UI.note("Lo ahorrado es el saldo de <b>" + esc(g.cuenta) + "</b>. Cada aporte es una Transferencia hacia esa cuenta.") : null, hist,
      g.notas ? UI.section("Notas", h("p", { class: "pre" }, g.notas)) : null);
  }

  // ================================================================== FONDO DE EMERGENCIA
  V.fondo = (M) => {
    const F = M.fondo, cfg = S().config.fondo;
    const form = UI.form([{ key: "meses", type: "number", label: "Meses de respaldo deseados" }, { key: "metaUSD", type: "money", label: "Meta en dólares (opcional)" }], cfg, () => Store.change(() => {}));
    const cand = S().cuentas.filter((c) => c.nombre && !NOLIQ.includes(c.tipo));
    return VH.page("El colchón para imprevistos (perder el trabajo, una emergencia de salud). Se calcula con el gasto esencial: lo que no pueden dejar de pagar.",
      UI.cards(UI.card("Gasto esencial al mes", UI.mcell(F.essPEN, "PEN", { dec: 0 }), "Promedio de 6 meses (o presupuesto de esenciales)") + UI.card("Meta del fondo", UI.mcell(F.metaPEN, "PEN", { dec: 0 }), n(cfg.meses) + " meses") +
        UI.card("Tienen (soles)", UI.mcell(F.tienePEN, "PEN", { dash: false, dec: 0 }), UI.bar(F.avancePEN)) + UI.card("Meses cubiertos", F.mesesCubiertos.toFixed(1)) +
        (F.metaUSD || F.tieneUSD ? UI.card("Tienen (dólares)", UI.mcell(F.tieneUSD, "USD", { dash: false }), F.metaUSD ? UI.bar(F.avanceUSD) : "", "usd") : ""), "c4"),
      UI.section("Configuración", form),
      UI.section("¿Qué cuentas son el fondo?", h("div", { class: "chks" }, ...cand.map((c) => h("label", { class: "chk-line" },
        h("input", { type: "checkbox", checked: !!c.fondoEmergencia, onchange: (e) => Store.change(() => (c.fondoEmergencia = e.target.checked)) }),
        " " + c.nombre + " · ", h("b", null, money(M.saldo(c.nombre), c.moneda, { dash: false }))))),
        UI.note("Marca las cuentas que son el fondo (idealmente una cuenta de ahorro aparte, con acceso rápido). Esencial = categorías marcadas como esenciales en <a href='#/categorias'>Categorías</a>.")));
  };

  // ================================================================== PRÉSTAMOS
  const catInteres = () => { const g = S().categorias.gasto; const c = g.find((x) => x.nombre === "Intereses y seguros de préstamos") || g.find((x) => /inter[eé]s/i.test(x.nombre)); return c ? c.nombre : null; };
  const prestCrud = (M) => UI.crud({ rows: S().prestamos, name: "préstamo",
    fields: [{ key: "nombre", type: "text", label: "Nombre", placeholder: "Ej.: Préstamo de mamá" },
      { key: "cuenta", type: "select", label: "Cuenta del préstamo", options: () => VH.cuentasOpts((c) => c.tipo === "Préstamo"), show: (o) => !o._crear, help: "La cuenta (tipo Préstamo) donde se lleva lo que se debe." },
      { key: "_crear", type: "checkbox", label: "Crear la cuenta del préstamo ahora", show: (o) => o._nuevo },
      { key: "_moneda", type: "seg", label: "Moneda", options: [["PEN", "Soles"], ["USD", "Dólares"]], show: (o) => o._crear },
      { key: "_titular", type: "seg", label: "¿De quién es la deuda?", options: () => VH.titulares().map((t) => [t, t]), show: (o) => o._crear },
      { key: "_desembolso", type: "select", label: "Registrar el desembolso en (opcional)", options: ctasLiquidas, show: (o) => o._crear, help: "Crea la transferencia del monto desde el préstamo a esa cuenta." },
      { key: "_fechaDes", type: "date", label: "Fecha del desembolso", show: (o) => o._crear && o._desembolso },
      { key: "acreedor", type: "text", label: "¿A quién se le debe?", placeholder: "Banco o persona" },
      { key: "monto", type: "money", label: "Monto prestado" },
      { key: "tipoTasa", type: "seg", label: "Tasa", options: [["TNA", "TNA (nominal)"], ["TEA", "TEA (efectiva)"], ["Sin interés", "Sin interés"]], help: (o) => (o.tipoTasa === "TNA" ? "Interés mensual = TNA ÷ 12 (como en un contrato de mutuo)." : o.tipoTasa === "TEA" ? "Interés mensual = (1 + TEA)^(1/12) − 1 (como en los bancos)." : "") },
      { key: "tasa", type: "percent", label: "Tasa anual (%)", show: (o) => o.tipoTasa !== "Sin interés" },
      { key: "plazo", type: "number", label: "Número de cuotas" },
      { key: "cuota", type: "money", label: "Cuota mensual (opcional)", help: "Déjalo vacío y se calcula. Si el contrato dice otra cuota, escríbela." },
      { key: "primeraFecha", type: "date", label: "Fecha de la primera cuota" },
      { key: "diaPago", type: "number", label: "Día de pago", help: "Si el mes es más corto (febrero), se toma el último día." },
      { key: "deQuien", type: "seg", label: "¿De quién son los intereses?", options: () => [[M.P1, M.P1], [M.P2, M.P2], ["Compartido", "Compartido"]], help: "Al registrar una cuota, el interés se carga así (Compartido = se reparte con su regla)." },
      { key: "notas", type: "textarea", label: "Notas" }],
    newRow: () => ({ id: Store.nuevoId("pr"), nombre: "", cuenta: null, acreedor: "", monto: null, tipoTasa: "TEA", tasa: null, plazo: null, cuota: null, primeraFecha: null, diaPago: null, deQuien: "Compartido", notas: "", _nuevo: true, _crear: false, _moneda: "PEN", _titular: "Ambos", _desembolso: null, _fechaDes: U.today() }),
    onSave: (d, r, nuevo) => {
      if (!d.nombre) return "Ponle un nombre.";
      if (d._crear) {
        if (S().cuentas.some((c) => c.nombre === d.nombre)) return "Ya existe una cuenta con ese nombre: elígela en vez de crearla.";
        if (d._desembolso && !(n(d.monto) > 0)) return "Pon el monto prestado para registrar el desembolso.";
        if (d._desembolso && VH.curOf(d._desembolso) !== d._moneda) return "La cuenta del desembolso debe ser de la misma moneda.";
        const t = d._titular, mon = d._moneda, des = d._desembolso, f = d._fechaDes || U.today(), monto = n(d.monto);
        S().cuentas.push({ nombre: d.nombre, entidad: d.acreedor || "", tipo: "Préstamo", moneda: mon, titular: t, saldoInicial: 0, fechaSaldoInicial: U.addDays(f, -1), fondoEmergencia: false, saldoBanco: null, fechaSaldoBanco: null, notas: "", uso: "Deuda" });
        d.cuenta = d.nombre;
        if (des) S().movimientos.push(nuevoMov({ fecha: f, tipo: "Transferencia", categoria: "Entre cuentas", descripcion: "Desembolso · " + d.nombre, cuenta: d.nombre, destino: des, monto, prestamo: d.id }));
      }
      if (!d.cuenta) return "Elige la cuenta del préstamo (o márcala para crearla).";
      ["_nuevo", "_crear", "_moneda", "_titular", "_desembolso", "_fechaDes"].forEach((k) => delete d[k]);
      return "";
    },
    onDelete: () => { if (location.hash.includes("id=")) setTimeout(() => App.go("prestamos"), 0); }, title: (p) => esc(p.nombre) });

  V.prestamos = (M) => {
    const id = App.query().get("id");
    if (id) return prestamo(M, id);
    const cr = prestCrud(M);
    const tot = (cur) => sum(M.prestamos.filter((o) => o.moneda === cur), (o) => o.deuda);
    return VH.page("Cada préstamo tiene su espacio: su cronograma, las cuotas pagadas y las que vienen. Lo pagado sale de los movimientos registrados.",
      UI.cards(UI.card("Deben en préstamos S/", UI.mcell(tot("PEN"), "PEN", { dash: false, dec: 0 })) + UI.card("Deben en préstamos US$", UI.mcell(tot("USD"), "USD", { dash: false }), "", "usd"), "c2"),
      M.prestamos.length ? h("div", { class: "items" }, ...M.prestamos.map((o) => card("#/prestamos?id=" + encodeURIComponent(o.p.id), "🤝 " + esc(o.nombre) + (o.p.acreedor ? " <small class='mute'>· " + esc(o.p.acreedor) + "</small>" : ""),
        (o.rows.length ? `Cuotas ${o.pagadas}/${o.rows.length}` : "Sin cronograma") + (o.proxima ? ` · próxima ${fdate(o.proxima.fecha)} (${money(o.proxima.cuota, o.moneda)})` : "") + (o.cuotaFija ? ` · cuota ${money(o.cuotaFija, o.moneda)}` : ""),
        money(o.deuda, o.moneda, { dash: false }) + "<small> debe</small>", UI.bar(o.avance, "pagado " + pct(o.avance || 0, 0)) + UI.badge(o.revisar)))) : UI.empty("Aún no hay préstamos."),
      btn("+ Nuevo préstamo", () => cr.editar(cr.newRowFn(), true), "add"));
  };
  function prestamo(M, id) {
    const o = M.prestamoPorId(id);
    if (!o) return VH.page(null, back("#/prestamos", "Préstamos"), UI.empty("Ese préstamo ya no existe."));
    const p = o.p, cur = o.moneda, cr = prestCrud(M);
    const movs = VH.ordenar(M.movs.filter((x) => x.m.cuenta === p.cuenta || x.m.destino === p.cuenta || (p.id && x.m.prestamo === p.id)));
    const tasaTxt = p.tipoTasa === "Sin interés" ? "Sin interés" : (p.tipoTasa || "TEA") + " " + pct(p.tasa, 2) + " · " + pct(o.tasaMes, 3) + " al mes";
    const porQuien = Object.entries(o.pagosPor).filter(([, v]) => v > 0.004);
    return VH.page(null, back("#/prestamos", "Préstamos"), h("h2", { class: "ptitle" }, "🤝 " + o.nombre),
      h("p", { class: "sub", html: [p.acreedor ? "Se le debe a <b>" + esc(p.acreedor) + "</b>" : "", tasaTxt, p.cuenta ? "cuenta: " + esc(p.cuenta) : ""].filter(Boolean).join(" · ") }),
      UI.cards(UI.card("Deben hoy", UI.mcell(o.deuda, cur, { dash: false }), UI.bar(o.avance, "pagado " + pct(o.avance || 0, 0))) +
        UI.card("Cuota", o.cuotaFija ? UI.mcell(o.cuotaFija, cur) : "—", o.rows.length ? o.rows.length + " cuotas" : "") +
        UI.card("Cuotas pagadas", o.rows.length ? o.pagadas + " de " + o.rows.length : "—", o.meses !== "" ? "faltan " + o.meses : "") +
        UI.card("Próxima cuota", o.proxima ? fdate(o.proxima.fecha) : "—", o.proxima ? money(o.proxima.cuota, cur) + " (interés " + money(o.proxima.int, cur) + ")" : "") +
        UI.card("Capital pagado", UI.mcell(o.capitalPagado, cur, { dash: false })) + UI.card("Intereses pagados", UI.mcell(o.interesesPagados, cur, { dash: false })) +
        UI.card("Intereses del cronograma", UI.mcell(o.totalInteres, cur, { dash: false }), "si se paga todo a tiempo") + UI.card("Desembolsado", UI.mcell(o.desembolsado, cur, { dash: false })), "c4"),
      o.revisar ? UI.note(UI.badge(o.revisar)) : null,
      h("div", { class: "btns" }, o.proxima ? btn("💸 Registrar pago de la cuota " + o.proxima.k, () => pagarCuota(M, o), "primary") : btn("💸 Registrar un pago", () => pagarCuota(M, o), "primary"),
        btn("⏩ Pago adelantado a capital", () => adelantar(M, o)), btn("✎ Editar préstamo", () => cr.editar(p, false))),
      porQuien.length ? UI.note("Pagado a capital por cada uno: " + porQuien.map(([k, v]) => "<b>" + esc(k) + "</b> " + money(v, cur)).join(" · ") + ". (Lo que uno pone de más no se suma solo a lo que se deben: si quieren compensarlo, regístrenlo en Compartido.)") : null,
      o.rows.length ? UI.section("Cronograma", UI.table([{ label: "N°", html: (r) => String(r.k) }, { label: "Fecha", html: (r) => fdate(r.fecha) }, { label: "Saldo", cls: "num", html: (r) => money(r.saldo, cur) },
        { label: "Interés", cls: "num", html: (r) => money(r.int, cur) }, { label: "Capital", cls: "num", html: (r) => money(r.cap, cur) }, { label: "Cuota", cls: "num", html: (r) => `<b>${money(r.cuota, cur)}</b>` },
        { label: "Estado", html: (r) => UI.badge(r.estado) }], o.rows, { cls: "compact", stack: false, rowCls: (r) => (r.pagada ? "dim" : "") }),
        UI.note("Una cuota cuenta como pagada cuando el capital pagado (lo desembolsado menos lo que deben hoy) alcanza el capital acumulado hasta esa cuota. Si adelantan pagos, se marcan antes y el saldo baja."))
        : UI.note("Para ver el cronograma, completa en <b>Editar préstamo</b>: monto, tasa, número de cuotas y fecha de la primera cuota."),
      UI.section("Movimientos de este préstamo", VH.movLista(movs, M, { empty: "Aún no hay movimientos." })),
      p.notas ? UI.section("Notas", h("p", { class: "pre" }, p.notas)) : null);
  }
  function pagarCuota(M, o) {
    const p = o.p, r = o.proxima || {}, cur = o.moneda;
    const cat = catInteres();
    const d = { fecha: U.today() < (r.fecha || "") ? U.today() : r.fecha || U.today(), cuenta: App.ui.ultCuentaPrest || null, cuota: r.cuota || o.cuotaFija || null, int: blank(r.int) ? U.r2(o.interesMes) : r.int, para: p.deQuien || "Compartido" };
    const prev = h("div", { class: "preview" });
    const pintar = () => { const cap = U.r2(n(d.cuota) - n(d.int)); prev.innerHTML = `<p>Se registran 2 movimientos: <b>${money(n(d.int), cur)}</b> de interés (Gasto, ${esc(d.para)}) y <b>${money(cap, cur)}</b> a capital (Transferencia a ${esc(p.cuenta || "")}).</p>`; };
    const form = UI.form([{ key: "fecha", type: "date", label: "Fecha del pago" }, { key: "cuenta", type: "select", label: "¿Desde qué cuenta pagaron?", options: () => VH.cuentasOpts((c) => !NOLIQ.includes(c.tipo) && c.moneda === cur) },
      { key: "cuota", type: "money", label: "Monto pagado (cuota)", live: true }, { key: "int", type: "money", label: "De eso, interés", live: true, help: "Según el cronograma. Cámbialo si el acreedor calculó distinto." },
      { key: "para", type: "seg", label: "¿De quién es el interés?", options: () => [[M.P1, M.P1], [M.P2, M.P2], ["Compartido", "Compartido"]] }, { type: "html", html: () => prev }], d, pintar);
    pintar();
    UI.modal("Pagar " + (r.k ? "cuota " + r.k + " · " : "") + o.nombre, form, [{ label: "Registrar pago", cls: "primary", onclick: () => {
      const cap = U.r2(n(d.cuota) - n(d.int));
      if (!d.cuenta || !(n(d.cuota) > 0) || !d.fecha) { alert("Completa la fecha, la cuenta y el monto."); return false; }
      if (n(d.int) < 0 || cap < 0) { alert("El interés no puede ser mayor que la cuota."); return false; }
      if (n(d.int) > 0 && !cat) { alert("Crea primero una categoría de gasto para intereses (en Categorías)."); return false; }
      const etiqueta = (r.k ? "cuota " + r.k + (o.rows.length ? "/" + o.rows.length : "") + " · " : "") + o.nombre;
      App.ui.ultCuentaPrest = d.cuenta;
      Store.change((s) => {
        if (n(d.int) > 0) s.movimientos.push(nuevoMov({ fecha: d.fecha, tipo: "Gasto", categoria: cat, descripcion: "Interés " + etiqueta, cuenta: d.cuenta, monto: U.r2(n(d.int)), para: d.para, prestamo: p.id }));
        if (cap > 0) s.movimientos.push(nuevoMov({ fecha: d.fecha, tipo: "Transferencia", categoria: "Pago a capital (préstamo)", descripcion: "Capital " + etiqueta, cuenta: d.cuenta, destino: p.cuenta, monto: cap, prestamo: p.id }));
      });
      UI.toast("✓ Pago registrado");
    } }]);
  }
  function adelantar(M, o) {
    const p = o.p, cur = o.moneda, d = { fecha: U.today(), cuenta: App.ui.ultCuentaPrest || null, monto: null };
    const form = UI.form([{ key: "fecha", type: "date", label: "Fecha" }, { key: "cuenta", type: "select", label: "¿Desde qué cuenta?", options: () => VH.cuentasOpts((c) => !NOLIQ.includes(c.tipo) && c.moneda === cur) },
      { key: "monto", type: "money", label: "Monto a capital" }], d);
    UI.modal("Pago adelantado · " + o.nombre, h("div", null, form, UI.note("Va todo a capital: baja lo que deben y las cuotas siguientes se marcan pagadas antes. Pregunten al acreedor si prefiere que baje el plazo o la cuota.")),
      [{ label: "Registrar", cls: "primary", onclick: () => {
        if (!d.cuenta || !(n(d.monto) > 0)) { alert("Completa la cuenta y el monto."); return false; }
        if (n(d.monto) > o.deuda + 0.005) { alert("Es más de lo que deben (" + money(o.deuda, cur) + ")."); return false; }
        App.ui.ultCuentaPrest = d.cuenta;
        Store.change((s) => s.movimientos.push(nuevoMov({ fecha: d.fecha, tipo: "Transferencia", categoria: "Pago a capital (préstamo)", descripcion: "Pago adelantado · " + o.nombre, cuenta: d.cuenta, destino: p.cuenta, monto: n(d.monto), prestamo: p.id })));
        UI.toast("✓ Pago a capital registrado");
      } }]);
  }

  // ================================================================== INVERSIONES
  const valCrud = (M, cuenta) => UI.crud({ rows: S().valorizaciones, name: "valor", filter: cuenta ? (v) => v.cuenta === cuenta : null,
    fields: [{ key: "fecha", type: "date", label: "Fecha" }, { key: "cuenta", type: "select", label: "Inversión", options: () => S().inversiones.slice() }, { key: "valor", type: "money", label: "Valor que muestra la app" }, { key: "nota", type: "text", label: "Nota" }],
    newRow: () => ({ fecha: U.today(), cuenta: cuenta || S().inversiones[0] || null, valor: null, nota: "" }), sort: (a, b) => (a.fecha < b.fecha ? 1 : -1),
    onSave: (d, r, nuevo) => (!d.cuenta || blank(d.valor) || !d.fecha ? "Completa la fecha, la inversión y el valor."
      : S().valorizaciones.some((v) => v !== r && v.cuenta === d.cuenta && v.fecha === d.fecha) ? "Ya anotaste un valor de esa inversión en esa fecha: edítalo en el historial." : ""),
    title: (v) => esc(cuenta ? fdate(v.fecha) : v.cuenta), sub: (v) => (cuenta ? "" : fdate(v.fecha)) + (v.nota ? (cuenta ? "" : " · ") + esc(v.nota) : ""), right: (v) => money(v.valor, VH.curOf(v.cuenta), { dash: false }),
    empty: "Aún no anotan valores." });
  // aportes netos de una inversión hasta una fecha (saldo inicial + entradas − salidas)
  const aportesAl = (M, name, f) => { const c = M.acc[name]; if (!c) return 0;
    return n(c.saldoInicial) + M.sumMov((x) => x.m.tipo === "Transferencia" && x.m.destino === name && x.m.fecha <= f, (x) => x.recibidoEf) - M.sumMov((x) => x.m.tipo === "Transferencia" && x.m.cuenta === name && x.m.fecha <= f); };
  V.inversiones = (M) => {
    const c = App.query().get("c");
    if (c) return inversion(M, c);
    const inv = S().inversiones, cr = valCrud(M);
    // Rentabilidad (%) de cada inversión en cada fecha anotada: comparable aunque sean montos o monedas distintas
    const series = {}; S().valorizaciones.forEach((v) => { if (!v.cuenta) return; const ap = aportesAl(M, v.cuenta, v.fecha); if (!(ap > 0)) return;
      (series[v.cuenta] = series[v.cuenta] || []).push([v.fecha, U.r2(((n(v.valor) - ap) / ap) * 100)]); });
    const chart = Object.keys(series).length ? h("div", null, UI.chart({ tooltip: { trigger: "axis", valueFormatter: (v) => U.num(v, 2) + "%" }, legend: { bottom: 0, type: "scroll" }, grid: { left: 8, right: 16, top: 10, bottom: 40, containLabel: true }, xAxis: { type: "time", axisLabel: { formatter: (v) => fdate(U.isoOf(new Date(v))).slice(0, 5) } },
      yAxis: { type: "value", scale: true, axisLabel: { formatter: (v) => v + "%" } },
      series: Object.entries(series).map(([k, d]) => ({ name: k, type: "line", symbolSize: 8, data: d.sort((a, b) => (a[0] < b[0] ? -1 : 1)) })) }, 260),
      UI.note("Ganancia sobre lo aportado (%) cada vez que anotaste el valor. Así se comparan aunque una sea en soles y otra en dólares. El monto de cada una está en su detalle.")) : UI.note("Aún no hay valores anotados.");
    return VH.page("Toca una inversión para ver todo su historial. <b>Valorización</b> (fondos como Tyba): anotas el valor de la app cada vez que lo revisas; se guardan todos. <b>Intereses cobrados</b> (ahorros, DPF): registras el interés que pagó el banco.",
      M.inversiones.length ? h("div", { class: "items" }, ...M.inversiones.map((o) => h("div", { class: "item-w" },
        card("#/inversiones?c=" + encodeURIComponent(o.name), "📈 " + esc(o.name), `${esc(o.metodo || "")} · aportes ${UI.mcell(o.aportes, o.moneda, { dash: false })} · ganancia ${UI.mcell(o.ganancia, o.moneda, { dash: false })} (${pct(o.rent, 2)})` + (M.valsBy[o.name] ? " · " + M.valsBy[o.name].length + (M.valsBy[o.name].length === 1 ? " valor anotado" : " valores anotados") : ""),
          UI.mcell(o.valor, o.moneda, { dash: false })),
        h("button", { class: "icon danger", title: "Quitar de esta lista", onclick: () => { if (confirm("¿Quitar " + o.name + " de Inversiones? (La cuenta y sus valores anotados no se borran.)")) Store.change((s) => s.inversiones.splice(s.inversiones.indexOf(o.name), 1)); } }, "✕")))) : UI.empty("Aún no hay inversiones."),
      h("label", { class: "fld inline" }, h("span", { class: "fl" }, "Agregar cuenta a esta lista: "), UI.input({ type: "select", options: () => VH.cuentasNombres().filter((x) => !inv.includes(x)) }, null, (v) => { if (v) Store.change((s) => s.inversiones.push(v)); })),
      h("div", { class: "grid" }, UI.section("Todos los valores anotados", cr, btn("+ Anotar valor", () => cr.editar(cr.newRowFn(), true), "add")), UI.section("Ganancia sobre lo aportado (%)", chart)));
  };
  function inversion(M, name) {
    const o = M.inversiones.find((x) => x.name === name);
    if (!o || o.error) return VH.page(null, back("#/inversiones", "Inversiones"), UI.empty("Esa inversión no está en la lista."));
    const cur = o.moneda, cr = valCrud(M, name);
    const vs = (M.valsBy[name] || []).slice().sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0));
    let prev = null;
    const hist = vs.map((v) => { const ap = aportesAl(M, name, v.fecha), gan = n(v.valor) - ap;
      const r = { v, ap, gan, rent: ap > 0 ? gan / ap : "", per: prev ? gan - prev.gan : "", dias: prev ? U.diffDays(v.fecha, prev.v.fecha) : "" }; prev = r; return r; });
    const ints = VH.ordenar(M.movs.filter((x) => x.m.tipo === "Ingreso" && x.m.cuenta === name));
    const graf = hist.length ? UI.chart({ tooltip: { trigger: "axis" }, legend: { bottom: 0 }, grid: { left: 8, right: 16, top: 10, bottom: 40, containLabel: true }, xAxis: { type: "time", axisLabel: { formatter: (v) => fdate(U.isoOf(new Date(v))).slice(0, 5) } }, yAxis: { type: "value", scale: true },
      series: [{ name: "Valor", type: "line", symbolSize: 8, data: hist.map((r) => [r.v.fecha, n(r.v.valor)]) }, { name: "Aportes netos", type: "line", step: "end", symbol: "none", lineStyle: { type: "dashed" }, data: hist.map((r) => [r.v.fecha, U.r2(r.ap)]) }] }, 240) : null;
    return VH.page(null, back("#/inversiones", "Inversiones"), h("h2", { class: "ptitle" }, "📈 " + name),
      UI.cards(UI.card("Valor hoy", UI.mcell(o.valor, cur, { dash: false })) + UI.card("Aportes netos", UI.mcell(o.aportes, cur, { dash: false })) +
        UI.card("Ganancia", UI.mcell(o.ganancia, cur, { dash: false }), o.rent !== "" ? pct(o.rent, 2) + " sobre lo aportado" : "") +
        UI.card(o.metodo === "Valorización" ? "Último valor anotado" : "Ganado este mes", o.metodo === "Valorización" ? (vs.length ? fdate(vs[vs.length - 1].fecha) : "—") : UI.mcell(o.mes, cur, { dash: false }), o.metodo === "Valorización" ? vs.length + (vs.length === 1 ? " valor" : " valores") + " en el historial" : ""), "c4"),
      h("div", { class: "btns" }, btn("+ Anotar valor de hoy", () => cr.editar(cr.newRowFn(), true), "primary"),
        btn("+ Registrar aporte", () => Views.nuevoMovimiento(M, { tipo: "Transferencia", categoria: "Aporte a inversión / ahorro", destino: name }))),
      graf ? UI.section("Valor vs. lo aportado", graf) : null,
      hist.length ? UI.section("Historial de valores", UI.table([{ label: "Fecha", html: (r) => fdate(r.v.fecha) }, { label: "Valor", cls: "num", html: (r) => `<b>${money(r.v.valor, cur)}</b>` },
        { label: "Aportes netos", cls: "num", html: (r) => money(r.ap, cur) }, { label: "Ganancia acumulada", cls: "num", html: (r) => UI.mcell(r.gan, cur, { dash: false }) },
        { label: "Rent.", cls: "num", html: (r) => (r.rent === "" ? "" : pct(r.rent, 2)) }, { label: "Desde el anterior", cls: "num", html: (r) => (r.per === "" ? "" : UI.mcell(r.per, cur, { dash: false }) + `<small> (${r.dias} d)</small>`) },
        { label: "Nota", html: (r) => esc(r.v.nota || "") }], hist.slice().reverse(), { cls: "compact" }),
        UI.note("“Desde el anterior” = cuánto ganó (o perdió) entre dos valores anotados, sin contar lo que aportaron o retiraron.")) : null,
      UI.section("Editar o borrar valores", cr),
      ints.length ? UI.section("Intereses cobrados", VH.movLista(ints, M)) : null);
  }

  // ================================================================== HIPOTECAS (varias simulaciones)
  const MESES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Set", "Oct", "Nov", "Dic"];
  function nuevaHipoteca(extra) {
    return Object.assign({ id: Store.nuevoId("hp"), nombre: "Simulación " + (S().hipotecas.length + 1), banco: "", plan: null, valor: null, inicial: null, tea: 0.08, plazoAnios: 20,
      desgravamenMensual: 0.0005, seguroInmuebleAnual: 0.003, primeraCuota: null, extraMensual: 0, prepagos: [], dobles: { activo: false, tipo: "plan", meses: [7, 12], monto: null }, modoPrepago: "plazo" }, extra || {});
  }
  V.hipoteca = (M) => {
    const hs = S().hipotecas;
    const qid = App.query().get("id");
    if (qid && hs.some((x) => x.id === qid)) App.ui.hipSel = qid;
    let hc = hs.find((x) => x.id === App.ui.hipSel) || hs[0];
    const nueva = () => { const nh = nuevaHipoteca(); Store.change((s) => s.hipotecas.push(nh)); App.ui.hipSel = nh.id; App.go("hipoteca"); };
    if (!hc) return VH.page("Simula tu crédito hipotecario: cuotas, cuotas dobles (ej. BBVA) y pagos a capital. Puedes tener varias simulaciones para comparar bancos.", UI.empty("Aún no hay simulaciones."), btn("+ Nueva simulación", nueva, "add"));
    const R = M.hipoteca(hc), rows = R.rows, B = R.base;
    const tabs = hs.length > 1 ? UI.seg(hs.map((x) => [x.id, x.nombre || "(sin nombre)"]), hc.id, (v) => { App.ui.hipSel = v; App.go("hipoteca"); App.render(); }) : null;
    const datos = UI.form([{ key: "nombre", type: "text", label: "Nombre de la simulación" }, { key: "banco", type: "text", label: "Banco" },
      { key: "plan", type: "select", label: "Proyecto", options: () => S().planes.filter((p) => p.nombre).map((p) => p.nombre) },
      { key: "valor", type: "money", label: "Valor del inmueble (S/)" }, { key: "inicial", type: "money", label: "Cuota inicial (S/)" }, { key: "tea", type: "percent", label: "TEA (%)" },
      { key: "plazoAnios", type: "number", label: "Plazo (años)" }, { key: "desgravamenMensual", type: "percent", label: "Desgravamen (% mensual sobre saldo)" },
      { key: "seguroInmuebleAnual", type: "percent", label: "Seguro del inmueble (% anual sobre valor)" }, { key: "primeraCuota", type: "date", label: "Fecha de la primera cuota" },
      { key: "extraMensual", type: "money", label: "Pago extra a capital todos los meses (S/)" }], hc, () => Store.change(() => {}));
    const dob = hc.dobles;
    const dobles = h("div", { class: "form" },
      h("label", { class: "fld chk" }, h("span", { class: "fl" }, "Pagar cuotas dobles"), h("input", { type: "checkbox", checked: !!dob.activo, onchange: (e) => Store.change(() => (dob.activo = e.target.checked)) }),
        h("small", null, "En esos meses pagan 2 cuotas: la normal y una segunda que va toda a capital.")),
      dob.activo ? h("div", { class: "fld" }, h("span", { class: "fl" }, "¿En qué meses?"), h("div", { class: "meses-chk" }, ...MESES.map((mn, i) => h("label", { class: "chk-line" },
        h("input", { type: "checkbox", checked: dob.meses.includes(i + 1), onchange: (e) => Store.change(() => { dob.meses = dob.meses.filter((x) => x !== i + 1); if (e.target.checked) dob.meses.push(i + 1); dob.meses.sort((a, b) => a - b); }) }), " " + mn)))) : null,
      dob.activo ? h("div", { class: "fld" }, h("span", { class: "fl" }, "¿Cómo son las cuotas dobles?"),
        UI.seg([["plan", "Del banco (el plazo no cambia)"], ["extra", "Pago extra a capital"]], dob.tipo || "plan", (v) => Store.change(() => (dob.tipo = v))),
        h("small", null, (dob.tipo || "plan") === "plan" ? "Como el BBVA: el crédito dura el plazo pactado y la cuota se calcula para 14 pagos al año. En esos meses pagan 2 cuotas (la 2da va toda a capital), por eso la cuota de los otros meses es más baja."
          : "La 2da cuota es un pago adicional a una cuota normal ya calculada: adelanta capital y reduce el plazo o la cuota (según la opción de abajo).")) : null,
      dob.activo && dob.tipo === "extra" ? h("label", { class: "fld" }, h("span", { class: "fl" }, "Monto de la segunda cuota (S/)"), UI.input({ type: "money", placeholder: "Igual a la cuota" }, dob.monto, (v) => Store.change(() => (dob.monto = v))),
        h("small", null, "Vacío = igual a la cuota del mes (capital + interés, sin seguros).")) : null,
      h("div", { class: "fld" }, h("span", { class: "fl" }, "¿Qué hace el banco con los pagos adelantados a capital?"),
        UI.seg([["plazo", "Reduce el plazo"], ["cuota", "Reduce la cuota"]], hc.modoPrepago || "plazo", (v) => Store.change(() => (hc.modoPrepago = v))),
        h("small", null, "Reducir el plazo ahorra más intereses; reducir la cuota baja lo que pagan cada mes. Pídanle al banco que lo confirme por escrito.")));
    const comp = hs.length > 1 ? UI.section("Comparar simulaciones", UI.table([{ label: "Simulación", html: (x) => `<a href="#/hipoteca?id=${encodeURIComponent(x.id)}">${esc(x.nombre)}</a>` + (x.banco ? " · " + esc(x.banco) : "") },
      { label: "Préstamo", cls: "num", html: (x) => money(M.hipoteca(x).monto, "PEN", { dec: 0 }) }, { label: "Cuota", cls: "num", html: (x) => money(M.hipoteca(x).cuota, "PEN") },
      { label: "Cuotas", cls: "num", html: (x) => String(M.hipoteca(x).meses) }, { label: "Intereses", cls: "num", html: (x) => money(M.hipoteca(x).totInt, "PEN", { dec: 0 }) },
      { label: "Total pagado", cls: "num", html: (x) => money(M.hipoteca(x).totPagado, "PEN", { dec: 0 }) }], hs)) : null;
    const prep = UI.crud({ rows: hc.prepagos, name: "pago a capital", addLabel: "Agregar pago a capital",
      fields: [{ key: "n", type: "number", label: "En la cuota N°" }, { key: "monto", type: "money", label: "Monto (S/)" }, { key: "nota", type: "text", label: "Nota (ej. gratificación)" }], newRow: () => ({ n: 12, monto: null, nota: "" }),
      sort: (a, b) => n(a.n) - n(b.n), title: (p) => "Cuota N° " + p.n + (rows[n(p.n) - 1] && rows[n(p.n) - 1].fecha ? " · " + fdate(rows[n(p.n) - 1].fecha) : ""), sub: (p) => esc(p.nota || ""), right: (p) => money(p.monto, "PEN"),
      help: "Ej.: gratificación o CTS. Usa la misma regla de arriba (reduce plazo o cuota)." });
    const hayExtras = R.totExtra > 0 || (!R.plan && R.totDobles > 0);
    const nomMeses = dob.meses.map((x) => MESES[x - 1]).join(" y ");
    return VH.page("Simulador (método francés). Es aproximado: el cronograma y la Hoja Resumen del banco son la referencia oficial.",
      tabs, h("div", { class: "btns" }, btn("+ Nueva simulación", nueva), btn("⧉ Duplicar", () => { const nh = Object.assign(Store.clone(hc), { id: Store.nuevoId("hp"), nombre: (hc.nombre || "Simulación") + " (copia)" }); Store.change((s) => s.hipotecas.push(nh)); App.ui.hipSel = nh.id; App.go("hipoteca"); }),
        btn("Borrar", () => { if (confirm("¿Borrar la simulación " + (hc.nombre || "") + "?")) Store.change((s) => { s.hipotecas.splice(s.hipotecas.indexOf(hc), 1); App.ui.hipSel = null; }); }, "danger ghost"),
        hc.plan && S().planes.find((p) => p.nombre === hc.plan) ? h("a", { class: "btn ghost", href: "#/planes?id=" + encodeURIComponent(S().planes.find((p) => p.nombre === hc.plan).id) }, "🗓️ Ver proyecto") : null),
      UI.cards(UI.card("Préstamo", UI.mcell(R.monto, "PEN", { dec: 0 })) + UI.card("Cuota (capital + interés)", UI.mcell(R.cuota, "PEN"), "1ra con seguros: " + money(R.primera, "PEN")) +
        (dob.activo ? UI.card("En " + nomMeses, UI.mcell(R.cuota + (R.plan ? R.cuota : n(dob.monto) || R.cuota), "PEN"), "2 cuotas (+ seguros)") : "") +
        (R.plan ? UI.card("Si no tuviera cuotas dobles", UI.mcell(B.cuota, "PEN"), "cada mes · intereses " + money(B.totInt, "PEN", { dec: 0 })) : "") +
        UI.card("Cuotas hasta terminar", String(R.meses), (R.fin ? "termina " + fdate(R.fin) : "") + (R.ahorroMeses > 0 ? " · " + R.ahorroMeses + " menos" : "")) +
        UI.card("Total de intereses", UI.mcell(R.totInt, "PEN", { dec: 0 }), hayExtras || R.plan ? (R.plan ? "sin cuotas dobles: " : "sin extras: ") + money(B.totInt, "PEN", { dec: 0 }) : "") +
        (hayExtras ? UI.card("Intereses ahorrados", UI.mcell(R.ahorroInt + R.ahorroSeg, "PEN", { dec: 0 }), "intereses y seguros") : "") +
        (hc.modoPrepago === "cuota" && hayExtras ? UI.card("Cuota al final", UI.mcell(R.ultimaCuota, "PEN"), "empezó en " + money(R.cuota, "PEN")) : "") +
        UI.card("Total pagado", UI.mcell(R.totPagado, "PEN", { dec: 0 }), "incluye seguros y extras"), "c4"),
      h("div", { class: "grid" }, UI.section("Datos del crédito", datos), h("div", null, UI.section("Cuotas dobles y pagos a capital", dobles), UI.section("Pagos a capital puntuales", prep))),
      comp,
      UI.section("Saldo e intereses", UI.chart({ tooltip: { trigger: "axis" }, legend: { bottom: 0 }, grid: { left: 8, right: 8, top: 10, bottom: 40, containLabel: true }, xAxis: { type: "category", data: B.rows.map((r) => r.k) },
        yAxis: [{ type: "value", name: "Saldo", axisLabel: { formatter: (v) => U.num(v / 1000, 0) + "k" } }, { type: "value", name: "Cuota" }],
        series: [{ name: "Saldo", type: "line", showSymbol: false, areaStyle: { opacity: 0.15 }, data: rows.map((r) => r.fin) }].concat(hayExtras ? [{ name: "Saldo sin extras", type: "line", showSymbol: false, lineStyle: { type: "dashed" }, data: B.rows.map((r) => r.fin) }] : [])
          .concat([{ name: "Interés", type: "bar", stack: "c", yAxisIndex: 1, data: rows.map((r) => r.int) }, { name: "Amortización", type: "bar", stack: "c", yAxisIndex: 1, data: rows.map((r) => r.amort + r.doble + r.prep) }]) }, 280)),
      UI.details("Cronograma completo (" + rows.length + " cuotas)", UI.table([{ label: "N°", html: (r) => String(r.k) }, { label: "Fecha", html: (r) => fdate(r.fecha) }, { label: "Saldo inicial", cls: "num", html: (r) => money(r.saldo) },
        { label: "Interés", cls: "num", html: (r) => money(r.int) }, { label: "Amortización", cls: "num", html: (r) => money(r.amort) }, { label: "Seguros", cls: "num", html: (r) => money(r.des + r.seg) },
        { label: "Cuota del mes", cls: "num", html: (r) => `<b>${money(r.cuotaMes)}</b>` }, { label: "2da cuota (va a capital)", cls: "num", html: (r) => money(r.doble) }, { label: "Otro pago a capital", cls: "num", html: (r) => money(r.prep) },
        { label: "Total del mes", cls: "num", html: (r) => money(r.pagoTotal) }, { label: "Saldo final", cls: "num", html: (r) => money(r.fin, null, { dash: false }) }], rows, { cls: "compact", stack: false, rowCls: (r) => (r.doble ? "hl" : "") })));
  };
  V.nuevaHipoteca = nuevaHipoteca;

  // ================================================================== COMPARTIDO: + lo que deben otras personas
  const compartidoBase = V.compartido;
  V.compartido = (M) => {
    const pg = compartidoBase(M);
    const ts = M.terceros.filter((t) => Math.abs(t.saldo) > 0.004 || t.items.some((x) => x.mes === M.mesSel));
    pg.append(UI.section("↩ Lo que les deben otras personas",
      ts.length ? h("div", null, ...ts.map((t) => h("div", { class: "block-in" },
        h("div", { class: "terc" }, h("div", null, h("div", { class: "t-l" }, t.persona + (t.saldo > 0.004 ? " le debe " + money(t.saldo, t.moneda) + " a " + (t.acreedor === "Compartido" ? "los dos" : t.acreedor) : " · al día ✓")),
          h("div", { class: "t-s" }, "Lo que pagaron por " + t.persona + ": " + money(t.prestado, t.moneda) + " · ya devolvió: " + money(t.devuelto, t.moneda))),
          t.saldo > 0.004 ? h("button", { type: "button", class: "btn primary", onclick: () => VH.meDevolvio(M, t) }, "Me devolvió") : null),
        UI.details("Ver los movimientos (" + t.items.length + ")", VH.movLista(VH.ordenar(t.items), M))))) : UI.empty("Nadie les debe. Cuando pagues algo por otra persona, elige <b>Otra persona</b> en '¿Para quién era?'."),
      UI.note("Si alguien ya no te va a devolver algo, abre ese gasto y cambia '¿Para quién era?' a tu nombre: pasa a ser gasto tuyo.")));
    return pg;
  };
})();
