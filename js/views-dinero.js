/* Pantallas de dinero: Presupuesto, Compartido, Cuentas y saldos, Resumen de los dos, Control y Gastos fijos. */
(function () {
  const { h, esc, money, pct, fdate, n, blank, sum, fmonth, fmonthShort } = U;
  const V = window.Views;
  const S = () => Store.S;
  const VH = window.VH;

  // ------------------------------------------------------------------ PRESUPUESTO
  V.presupuesto = (M) => {
    const qb = App.query().get("b");
    if (qb && App.ui.presQ !== location.hash) { App.ui.presB = qb; App.ui.presQ = location.hash; }
    const bloque = App.ui.presB || App.yo();
    const mes = M.mesSel;
    const al = M.alcanza(mes);
    const tabs = UI.seg([[M.P1, M.P1], [M.P2, M.P2], ["Compartido", "Compartido"], ["__todo", "Los tres"]], bloque, (v) => { App.ui.presB = v; App.render(); }, "big");
    const alc = h("div", { class: "alcanza " + (al.sobra >= 0 ? "ok" : "mal") },
      h("div", { class: "al-t" }, "¿Alcanza el sueldo? (plan mensual de los dos)"),
      h("div", { html: `Ingresos esperados <b>${money(al.pen, "PEN", { dec: 0 })}</b> + <b>${money(al.usd, "USD", { dec: 0 })}</b>${al.tc ? ` (≈ ${money(al.usd * al.tc, "PEN", { dec: 0 })} al TC real ${al.tc.toFixed(3)})` : ""} = <b>${money(al.ing, "PEN", { dec: 0 })}</b>` }),
      h("div", { html: `Presupuesto ${money(al.presTotal, "PEN", { dec: 0 })} + ahorro planificado ${money(al.ahorro, "PEN", { dec: 0 })} → <b class="${al.sobra >= 0 ? "pos" : "neg"}">${al.sobra >= 0 ? "sobran" : "FALTAN"} ${money(Math.abs(al.sobra), "PEN", { dec: 0 })} al mes</b>` }));
    if (bloque === "__todo") return VH.page(`Presupuesto de <b>${fmonth(mes)}</b>: los tres bloques juntos.`, tabs, alc, presTodo(M, mes), ingresosEsperados(M, mes));
    const rows = M.presupuesto(mes, bloque), T = M.presTot(rows);
    const k = M.keyB(bloque);
    const catCr = VH.catGastoCrud(M);
    const soloUsadas = App.ui.presSolo !== false;
    const grupos = S().categorias.grupos.map((g) => ({ g, rs: rows.filter((r) => r.c.grupo === g && !r.noap && (!soloUsadas || r.pres || r.gas || r.fijos)) })).filter((x) => x.rs.length);
    const fila = (r) => {
      const inp = UI.input({ type: "money", placeholder: "0" }, r.pres || null, (v) => Store.change(() => (r.c.presupuesto[k] = v || 0)));
      inp.classList.add("pin");
      const bajo = r.pres < r.fijos - 0.005;
      const p = r.pres ? r.gas / r.pres : r.gas > 0 ? 2 : 0;
      return h("div", { class: "prow edit" + (bajo ? " bajo" : "") },
        h("div", { class: "prow-t" }, h("span", null, h("button", { type: "button", class: "icon edit", title: "Editar o borrar la categoría", onclick: () => catCr.editar(r.c, false) }, "✎"), " ", r.c.nombre, r.c.esencial ? h("small", { class: "ess" }, " esencial") : null), h("label", { class: "pin-w" }, "S/ ", inp)),
        h("div", { html: UI.bar(p, money(r.gas, "PEN", { dash: false, dec: 0 }) + " gastado" + (r.pres ? " · " + (r.disp >= 0 ? "quedan " + money(r.disp, "PEN", { dec: 0 }) : "pasado " + money(-r.disp, "PEN", { dec: 0 })) : "")) }),
        r.fijos ? h("small", { class: bajo ? "warn-t" : "mute" }, (bajo ? "⚠ Menor que sus gastos fijos: " : "Incluye fijos: ") + money(r.fijos, "PEN")) : null);
    };
    const usd = sum(S().categorias.gasto.map((c) => M.sumMov((x) => x.m.tipo === "Gasto" && x.m.categoria === c.nombre && x.mes === mes && x.moneda === "USD" && x.paraEf === bloque)));
    return VH.page(`Presupuesto <b>${bloque === "Compartido" ? "compartido" : "de " + esc(bloque)}</b> de <b>${fmonth(mes)}</b>. Escribe cuánto quieres gastar al mes en cada categoría; se guarda solo.`,
      tabs,
      h("div", { class: "hero" }, h("div", { class: "hero-l" }, "Gastado de lo presupuestado"), h("div", { class: "hero-v" }, money(T.gas, "PEN", { dash: false, dec: 0 }), h("small", null, " de " + money(T.pres, "PEN", { dec: 0 }))),
        h("div", { html: UI.bar(T.pres ? T.gas / T.pres : 0, T.disp >= 0 ? "quedan " + money(T.disp, "PEN", { dec: 0 }) : "pasado " + money(-T.disp, "PEN", { dec: 0 })) }),
        h("div", { class: "hero-s", html: `De lo presupuestado, ${money(T.fijos, "PEN", { dec: 0 })} son gastos fijos.` + (usd ? ` Gastos en US$ (aparte): ${money(usd, "USD")}.` : "") + (bloque !== "Compartido" ? " Lo compartido tiene su propia pestaña." : "") })),
      alc,
      h("label", { class: "chk-line" }, h("input", { type: "checkbox", checked: soloUsadas, onchange: (e) => { App.ui.presSolo = e.target.checked; App.render(); } }), " Mostrar solo categorías con presupuesto o gasto"),
      ...grupos.map(({ g, rs }) => UI.section(esc(g) + `<span class="h-r">${money(sum(rs, (r) => r.gas), "PEN", { dec: 0 })} / ${money(sum(rs, (r) => r.pres), "PEN", { dec: 0 })}</span>`, h("div", { class: "plist" }, ...rs.map(fila)))),
      h("div", { class: "btns" }, h("button", { type: "button", class: "btn add", onclick: () => catCr.editar(catCr.newRowFn(), true) }, "+ Nueva categoría"),
        h("a", { href: "#/categorias", class: "btn ghost" }, "🏷️ Todas las categorías")),
      UI.note("Toca ✎ para cambiar el nombre, el grupo, si es esencial, sus tres presupuestos (compartido y de cada uno) o borrarla. Si una categoría no aparece, desmarca 'Mostrar solo…'."),
      UI.note("Gastado = gastos en soles de este mes con '¿De quién es?' = " + (bloque === "Compartido" ? "Compartido (el total, antes de repartir)" : esc(bloque)) + ". Las compras en cuotas cuentan completas en el mes de compra. 'Pareja (sin detalle)' y 'Ajuste de saldo' no se presupuestan."),
      bloque === App.yo() || bloque === "Compartido" ? ingresosEsperados(M, mes) : null);
  };
  function presTodo(M, mes) {
    const B = M.quienes.map((w) => ({ w, rows: M.presupuesto(mes, w) }));
    const cats = S().categorias.gasto.filter((c) => !c.noPresupuesto);
    const cols = [{ label: "Categoría", html: (c) => esc(c.nombre) }].concat(B.flatMap((b) => [
      { label: (b.w === "Compartido" ? "Compartido" : b.w) + " presup.", cls: "num", html: (c) => UI.mcell(b.rows.find((r) => r.c === c).pres, "PEN", { dec: 0 }) },
      { label: (b.w === "Compartido" ? "Compartido" : b.w) + " gastado", cls: "num", html: (c) => UI.mcell(b.rows.find((r) => r.c === c).gas, "PEN", { dec: 0 }) }]))
      .concat([{ label: "Total presup.", cls: "num", html: (c) => `<b>${UI.mcell(M.presCat(c), "PEN", { dec: 0 })}</b>` }]);
    const T = B.map((b) => M.presTot(b.rows));
    return UI.section("Los tres bloques", UI.table(cols, cats.filter((c) => M.presCat(c) || B.some((b) => b.rows.find((r) => r.c === c).gas)), {
      foot: [{ html: "<b>Total</b>" }].concat(T.flatMap((t) => [{ cls: "num", html: `<b>${money(t.pres, "PEN", { dec: 0 })}</b>` }, { cls: "num", html: `<b>${money(t.gas, "PEN", { dec: 0 })}</b>` }])).concat([{ cls: "num", html: `<b>${money(sum(T, (t) => t.pres), "PEN", { dec: 0 })}</b>` }]) }));
  }
  function ingresosEsperados(M, mes) {
    const rec = (c, cur) => M.sumMov((x) => x.m.tipo === "Ingreso" && x.m.categoria === c.nombre && x.mes === mes && x.moneda === cur);
    const ing = S().categorias.ingreso;
    const ingCr = VH.catIngresoCrud(M);
    return UI.section("Ingresos esperados al mes (de los dos)", h("div", { class: "plist" }, ...ing.filter((c) => n(c.esperadoPEN) || n(c.esperadoUSD) || rec(c, "PEN") || rec(c, "USD") || App.ui.ingTodos).map((c) => {
      const iP = UI.input({ type: "money", placeholder: "0" }, c.esperadoPEN || null, (v) => Store.change(() => (c.esperadoPEN = v || 0))); iP.classList.add("pin");
      const iU = UI.input({ type: "money", placeholder: "0" }, c.esperadoUSD || null, (v) => Store.change(() => (c.esperadoUSD = v || 0))); iU.classList.add("pin");
      return h("div", { class: "prow edit" }, h("div", { class: "prow-t" }, h("span", null, h("button", { type: "button", class: "icon edit", title: "Editar o borrar", onclick: () => ingCr.editar(c, false) }, "✎"), " ", c.nombre), h("span", { class: "pin-2" }, h("label", { class: "pin-w" }, "S/ ", iP), h("label", { class: "pin-w" }, "US$ ", iU))),
        h("small", { class: "mute" }, "Recibido en " + fmonth(mes) + ": " + money(rec(c, "PEN"), "PEN", { dash: false }) + (rec(c, "USD") ? " + " + money(rec(c, "USD"), "USD") : "")));
    })), h("button", { class: "linkbtn", onclick: () => { App.ui.ingTodos = !App.ui.ingTodos; App.render(); } }, App.ui.ingTodos ? "Mostrar solo las usadas" : "Mostrar todas las categorías de ingreso"),
    h("button", { type: "button", class: "btn add", onclick: () => ingCr.editar(ingCr.newRowFn(), true) }, "+ Nueva categoría de ingreso"),
    UI.note("Cambiar dólares a soles no es ingreso: es una transferencia (Cambio de moneda)."));
  }

  // ------------------------------------------------------------------ COMPARTIDO
  V.libretaLista = (M, lim) => {
    const rows = M.libreta.slice(0, lim || M.libreta.length);
    if (!rows.length) return UI.empty("Todavía no hay gastos compartidos ni pagos entre ustedes. Cuando registren un gasto 'Compartido', aparece aquí.");
    return h("div", { class: "items" }, ...rows.map(({ x, saldo }) => {
      const m = x.m, cur = x.monedaPareja;
      const qui = m.tipo === "Transferencia" ? `${esc(x.pagoEf)} le pagó` : x.paraEf === "Compartido" ? `Pagó ${esc(x.pagoEf)} · ${esc(x.regla)}: ${money(x.parteP1, x.moneda)} / ${money(x.parteP2, x.moneda)}` : `Pagó ${esc(x.pagoEf)} · era de ${esc(x.paraEf)}`;
      return h("button", { type: "button", class: "item", onclick: () => V.formMovimiento(M, m) },
        h("div", { class: "it-main" }, h("div", { class: "it-t" }, (m.descripcion || m.categoria) + " · " + money(m.monto, x.moneda)), h("div", { class: "it-s", html: fdate(m.fecha) + " · " + qui })),
        h("div", { class: "it-r" }, h("div", { class: "it-v " + (x.efecto > 0 ? "c1" : "c2"), html: (x.efecto > 0 ? "+" : "−") + money(Math.abs(x.efecto), cur) }), h("small", { class: "mute" }, Math.abs(saldo) < 0.005 ? "A mano" : (saldo > 0 ? M.P2 : M.P1) + " debe " + money(Math.abs(saldo), cur))));
    }));
  };
  V.saldar = (M) => {
    const v = M.deuda("PEN");
    if (Math.abs(v) < 0.005) { UI.toast("Están a mano en soles 🎉"); return; }
    const deudor = v > 0 ? M.P2 : M.P1, acreedor = v > 0 ? M.P1 : M.P2;
    const cta = (who) => (S().cuentas.find((c) => c.titular === who && c.moneda === "PEN" && c.tipo === "Banco") || {}).nombre || null;
    V.formMovimiento(M, null, { tipo: "Transferencia", categoria: "Liquidación pareja", descripcion: deudor + " le paga a " + acreedor, cuenta: cta(deudor), destino: cta(acreedor), monto: U.r2(Math.abs(v)), pago: deudor });
  };
  V.compartido = (M) => {
    const mes = M.mesSel, c = M.comp(mes), cu = M.comp(mes, "USD");
    const pr = M.presupuesto(mes, "Compartido");
    const catRows = pr.filter((r) => r.gas || r.pres || M.sumMov((x) => x.m.tipo === "Gasto" && x.paraEf === "Compartido" && x.m.categoria === r.c.nombre && x.mes === mes && x.moneda === "USD"));
    const pm = M.PM[mes];
    const hoyR = M.reglaPara(M.HOY);
    const aport = (cur) => { const a1 = M.aportes(cur, M.P1), a2 = M.aportes(cur, M.P2), ac = M.aportes(cur, "Común"), t = a1 + a2 + ac; return { a1, a2, ac, t }; };
    const ap = aport("PEN");
    const plan = M.depa.plan;
    return VH.page(`Lo de los dos: quién le debe a quién (y por qué), gastos compartidos de <b>${fmonth(mes)}</b>, el depa y la regla de reparto.`,
      VH.deudaHero(M, App.yo()),
      h("div", { class: "btns center" }, h("button", { class: "btn primary", onclick: () => V.saldar(M) }, "💸 Saldar lo que se deben"),
        h("button", { class: "btn", onclick: () => V.nuevoMovimiento(M, { tipo: "Gasto", para: "Compartido", cuenta: (S().cuentas.find((k) => k.titular === App.yo() && k.tipo === "Banco" && k.moneda === "PEN") || {}).nombre }) }, "+ Gasto compartido")),
      UI.cards(UI.card("Gastos compartidos S/", UI.mcell(c.total, "PEN", { dec: 0 }), cu.total ? "+ " + money(cu.total, "USD") : "") +
        UI.card("Pagó " + M.P1, UI.mcell(c.pag1, "PEN", { dec: 0 }), "Le toca " + money(c.toca1, "PEN", { dec: 0 })) +
        UI.card("Pagó " + M.P2, UI.mcell(c.pag2, "PEN", { dec: 0 }), "Le toca " + money(c.toca2, "PEN", { dec: 0 })) +
        UI.card("De cuenta común", UI.mcell(c.pagC, "PEN", { dec: 0 }), "No genera deuda"), "c4"),
      UI.section("Libreta: todo lo que cambia lo que se deben", V.libretaLista(M, App.ui.libTodo ? 0 : 15),
        M.libreta.length > 15 ? h("button", { class: "linkbtn", onclick: () => { App.ui.libTodo = !App.ui.libTodo; App.render(); } }, App.ui.libTodo ? "Ver menos" : "Ver toda la libreta (" + M.libreta.length + ")") : null,
        UI.note(`<span class="c1">+</span> = ${esc(M.P2)} queda debiendo a ${esc(M.P1)} · <span class="c2">−</span> = ${esc(M.P1)} queda debiendo a ${esc(M.P2)}. Toca una fila para corregirla.`)),
      UI.section("Gastos compartidos del mes por categoría", UI.table([
        { label: "Categoría", html: (r) => esc(r.c.nombre) }, { label: "Total S/", cls: "num", html: (r) => UI.mcell(r.gas, "PEN") },
        { label: "Presupuesto", cls: "num", html: (r) => (r.noap ? "No aplica" : UI.mcell(r.pres, "PEN")) }, { label: "Disponible", cls: "num", html: (r) => (r.noap ? "" : UI.mcell(r.disp, "PEN", { dash: false })) },
        { label: "Toca a " + M.P1, cls: "num", html: (r) => UI.mcell(M.sumMov((x) => x.m.tipo === "Gasto" && x.paraEf === "Compartido" && x.m.categoria === r.c.nombre && x.mes === mes && x.moneda === "PEN", (x) => x.parteP1), "PEN") },
        { label: "Toca a " + M.P2, cls: "num", html: (r) => UI.mcell(M.sumMov((x) => x.m.tipo === "Gasto" && x.paraEf === "Compartido" && x.m.categoria === r.c.nombre && x.mes === mes && x.moneda === "PEN", (x) => x.parteP2), "PEN") }], catRows,
        { empty: "Sin gastos compartidos este mes." })),
      UI.section("🏡 Departamento", UI.cards(UI.card("Pagado de la inicial", UI.mcell(plan.pagado, "PEN", { dec: 0 }), plan.avance !== undefined && plan.avance !== "" ? UI.bar(plan.avance) : "") +
        UI.card("Falta pagar", UI.mcell(plan.falta, "PEN", { dec: 0 }), plan.proximo ? "Próximo: " + fdate(plan.proximo) + " · " + money(plan.montoProx, "PEN", { dec: 0 }) : "") +
        UI.card("Guardado para el depa", UI.mcell(M.depa.guardado, "PEN", { dec: 0 }), M.depa.dif >= 0 ? "✓ Ya tienen lo que falta" : "Les falta juntar " + money(-M.depa.dif, "PEN", { dec: 0 })), "c3"),
        UI.table([{ label: "Aportes al depa", html: (r) => esc(r[0]) }, { label: "Monto", cls: "num", html: (r) => UI.mcell(r[1], "PEN") }, { label: "Participación", cls: "num", html: (r) => (ap.t ? pct(r[2]) : "") }],
          [[M.P1, ap.a1, (ap.a1 + ap.ac / 2) / (ap.t || 1)], [M.P2, ap.a2, (ap.a2 + ap.ac / 2) / (ap.t || 1)], ["Común (desde algo de los dos)", ap.ac, ""]], { foot: [{ html: "<b>Total</b>" }, { cls: "num", html: `<b>${money(ap.t, "PEN")}</b>` }, { html: "" }] }),
        UI.note("Cuenta las transferencias hacia la cuenta del depa y la de la hipoteca (lo común cuenta 50/50). Es información de apoyo: no reemplaza el título ni los contratos. Detalle en <a href='#/planes'>Proyectos</a>.")),
      UI.section("Regla de reparto", h("p", { html: `Vigente hoy: <b>${esc(hoyR ? hoyR.regla + (hoyR.regla === "Fijo" ? " (" + pct(hoyR.pctP1, 0) + " / " + pct(1 - n(hoyR.pctP1), 0) + ")" : "") : "50/50")}</b>` }),
        UI.crud({ rows: S().reglasReparto, name: "regla", addLabel: "Cambiar de regla desde una fecha",
          newRow: () => ({ desde: U.today(), regla: "50/50", pctP1: null, nota: "" }),
          fields: [{ key: "desde", type: "date", label: "Vigente desde" }, { key: "regla", type: "select", noBlank: true, label: "Regla", options: ["50/50", "Proporcional al ingreso", "Fijo"] },
            { key: "pctP1", type: "percent", label: "% que paga " + M.P1, show: (o) => o.regla === "Fijo" }, { key: "nota", type: "text", label: "Nota" }],
          onSave: (d) => (!d.desde || !d.regla ? "Completa la fecha y la regla." : d.regla === "Fijo" && blank(d.pctP1) ? "Con 'Fijo' indica el % de " + M.P1 + "." : ""),
          title: (r) => esc(r.regla) + (r.regla === "Fijo" ? " · " + pct(r.pctP1, 0) + " / " + pct(1 - n(r.pctP1), 0) : ""), sub: (r) => "Desde " + fdate(r.desde) + (r.nota ? " · " + esc(r.nota) : ""),
          help: "Cada gasto usa la regla vigente en SU fecha: cambiar de regla no altera los meses pasados. Un gasto puntual distinto se reparte en el mismo gasto (Por monto o Por %)." }),
        pm ? UI.note(`% proporcional de ${fmonth(mes)}: ${esc(M.P1)} ${pct(pm.pct)} / ${esc(M.P2)} ${pct(1 - pm.pct)} (${esc(pm.base)}${pm.tc ? ", TC real " + pm.tc.toFixed(3) : ""}). Solo se usa si la regla es 'Proporcional al ingreso'.`) : null),
      UI.details("Reparto proporcional mes a mes (de dónde sale el %)", UI.table([{ label: "Mes", html: (r) => fmonthShort(r.mes) },
        { label: "Ingresos " + M.P1 + " S/", cls: "num", html: (r) => UI.mcell(r.p1PEN, "PEN") }, { label: "Ingresos " + M.P1 + " US$", cls: "num", html: (r) => UI.mcell(r.p1USD, "USD") },
        { label: "Ingresos " + M.P2 + " S/", cls: "num", html: (r) => UI.mcell(r.p2PEN, "PEN") }, { label: "Ingresos " + M.P2 + " US$", cls: "num", html: (r) => UI.mcell(r.p2USD, "USD") },
        { label: "TC real", cls: "num", html: (r) => (r.tc === "" ? "" : r.tc.toFixed(3)) }, { label: "% " + M.P1, cls: "num", html: (r) => pct(r.pct) }, { label: "Base", html: (r) => esc(r.base) }],
        Object.values(M.PM).filter((r) => r.p1PEN + r.p1USD + r.p2PEN + r.p2USD > 0).reverse())),
      UI.section("Cuentas de los dos", cuentasDe(M, "Ambos")),
      UI.section("Cómo anotar lo compartido", h("div", { class: "casos" }, ...[
        ["Mitad y mitad", "Gasto desde la cuenta de quien pagó, ¿De quién es? = Compartido. La regla reparte sola."],
        ["Ella pagó 60, tú le diste 20", "1) Gasto 60 desde la cuenta de " + M.P2 + ", Compartido (a cada uno le tocan 30). 2) Saldar: Liquidación pareja de 20. Resultado: " + M.P1 + " le debe 10."],
        ["Otra división (tú 20, ella 40)", "Gasto 60, Compartido, ¿Cómo se reparte? = Por monto → 20."],
        ["Uno pagó algo que era solo del otro", "Gasto desde la cuenta de quien pagó, ¿De quién es? = la otra persona: se le suma completo a su deuda."],
        ["Saldar", "Botón 'Saldar' de arriba. Se puede pagar soles con dólares (pon el monto recibido)."]].map(([t, d]) => h("div", { class: "caso" }, h("div", null, h("b", null, t), h("p", null, d)))))));
  };

  // ------------------------------------------------------------------ CUENTAS Y SALDOS
  function cuentasDe(M, who) {
    const todas = S().cuentas.filter((c) => c.nombre && c.titular === who && M.A[c.nombre]);
    const arch = todas.filter((c) => c.archivada), verArch = !!(App.ui.verArch || {})[who];
    const cs = todas.filter((c) => !c.archivada || verArch);
    const toggle = arch.length ? h("button", { type: "button", class: "fchip", onclick: () => { App.ui.verArch = Object.assign({}, App.ui.verArch, { [who]: !verArch }); App.render(); } },
      verArch ? "Ocultar cuentas archivadas" : `Ver ${arch.length} cuenta${arch.length > 1 ? "s" : ""} archivada${arch.length > 1 ? "s" : ""} (ya no se usan)`) : null;
    return h("div", null, h("div", { class: "items" }, ...cs.map((c) => {
      const o = M.A[c.nombre], cero = Math.abs(o.saldo) < 0.005;
      const est = o.ultVal ? UI.badge("Valor de la app " + fdate(o.ultVal), "b-info") : o.cuadre ? UI.badge(o.cuadre + (c.fechaSaldoBanco ? " al " + fdate(c.fechaSaldoBanco).slice(0, 5) : "")) : o.sinComprobar ? UI.badge("Sin comprobar") : "";
      return h("button", { type: "button", class: "item" + (cero ? " dim" : ""), onclick: () => V.cuentaDetalle(M, c) },
        h("div", { class: "it-main" }, h("div", { class: "it-t" }, c.nombre), h("div", { class: "it-s" }, [c.archivada ? "Archivada" : "", c.tipo, c.uso].filter(Boolean).join(" · "))),
        h("div", { class: "it-r" }, h("div", { class: "it-v", html: UI.mcell(o.saldo, c.moneda, { dash: false }) }), h("div", { html: est })));
    })), cs.length ? null : UI.empty("Sin cuentas."), toggle);
  }
  V.cuentasDe = cuentasDe;
  const camposCuenta = (M) => [
    { key: "nombre", type: "text", label: "Nombre (único)" }, { key: "entidad", type: "text", label: "Entidad (banco, app…)" },
    { key: "tipo", type: "select", noBlank: true, label: "Tipo", options: () => S().tiposCuenta }, { key: "moneda", type: "seg", label: "Moneda", options: [["PEN", "Soles"], ["USD", "Dólares"]] },
    { key: "titular", type: "seg", label: "Titular", options: () => [[M.P1, M.P1], [M.P2, M.P2], ["Ambos", "Los dos"]] },
    { key: "uso", type: "select", label: "Uso", options: () => S().usos, help: "Solo informativo. Para que una cuenta cuente como ahorro de un proyecto, márcala en Proyectos → Editar proyecto." },
    { key: "saldoInicial", type: "money", label: "Saldo inicial", help: "Tarjetas y préstamos en negativo." }, { key: "fechaSaldoInicial", type: "date", label: "Saldo inicial al", help: "Registra solo los movimientos DESPUÉS de esta fecha." },
    { key: "fondoEmergencia", type: "checkbox", label: "Es parte del fondo de emergencia" },
    { key: "archivada", type: "checkbox", label: "Archivada (ya no se usa)", help: "Se oculta de las listas y de los formularios. Su historial se mantiene. Úsalo para cuentas cerradas o deudas ya pagadas." },
    { key: "notas", type: "textarea", label: "Notas" }];
  const renombrarCuenta = (oldN, newN) => {
    if (!oldN || oldN === newN) return;
    const s = S();
    s.movimientos.forEach((m) => { if (m.cuenta === oldN) m.cuenta = newN; if (m.destino === oldN) m.destino = newN; });
    [s.valorizaciones, s.tasas, s.tarjetas, s.prestamos].forEach((arr) => arr.forEach((x) => { if (x.cuenta === oldN) x.cuenta = newN; }));
    s.gastosFijos.forEach((g) => { if (g.medio === oldN) g.medio = newN; });
    s.planes.forEach((p) => { if (p.cuentaDestino === oldN) p.cuentaDestino = newN; if (Array.isArray(p.cuentasAhorro)) p.cuentasAhorro = p.cuentasAhorro.map((k) => (k === oldN ? newN : k)); });
    s.planPagos.forEach((p) => { if (p.fuente === oldN) p.fuente = newN; });
    s.metas.forEach((m) => { if (m.cuenta === oldN) m.cuenta = newN; });
    s.inversiones = s.inversiones.map((x) => (x === oldN ? newN : x));
    ["cuentaDepa", "cuentaHipoteca"].forEach((k) => { if (s.config.pareja[k] === oldN) s.config.pareja[k] = newN; });
  };
  V.renombrarCuenta = renombrarCuenta;
  V.cuentaDetalle = (M, c) => {
    const o = M.A[c.nombre] || {};
    const banco = { saldoBanco: c.saldoBanco, fechaSaldoBanco: c.fechaSaldoBanco || U.today() };
    const res = h("div", { class: "preview" });
    const calc = () => {
      if (blank(banco.saldoBanco) || o.ultVal) { res.hidden = true; return; }
      const cal = o.saldoAt(banco.fechaSaldoBanco || M.HOY), dif = n(banco.saldoBanco) - cal;
      res.hidden = false;
      res.innerHTML = Math.abs(dif) < 0.005 ? `<p class="pos"><b>✓ Cuadra</b> con lo registrado al ${fdate(banco.fechaSaldoBanco)}.</p>` : `<p class="neg"><b>✗ No cuadra:</b> lo registrado al ${fdate(banco.fechaSaldoBanco)} da ${money(cal, c.moneda, { dash: false })}. Diferencia ${money(dif, c.moneda)}: falta o sobra un movimiento.</p>`;
    };
    const fBanco = UI.form([{ key: "saldoBanco", type: "money", live: true, label: "Saldo que muestra el banco / app", help: c.tipo === "Tarjeta de crédito" ? "En negativo (lo que debes)." : "" },
      { key: "fechaSaldoBanco", type: "date", label: "A esta fecha" }], banco, calc);
    calc();
    const ult = VH.ordenar(M.movs.filter((x) => x.m.cuenta === c.nombre || x.m.destino === c.nombre)).slice(0, 15);
    const body = h("div", null,
      h("div", { class: "hero mini" }, h("div", { class: "hero-l" }, c.entidad + " · " + c.tipo + " · " + c.titular), h("div", { class: "hero-v", html: UI.mcell(o.saldo, c.moneda, { dash: false }) }),
        h("div", { class: "hero-s", html: o.ultVal ? "Último valor anotado: " + fdate(o.ultVal) + " (más aportes/retiros posteriores)" : "Saldo según lo registrado" })),
      o.ultVal ? UI.note("Esta cuenta se mide por valorización: anota el valor de la app en <a href='#/inversiones'>Inversiones</a>.") : UI.section("Comprobar con el banco", fBanco, res),
      UI.details("Editar datos de la cuenta", (() => { const d = Store.clone(c); const f = UI.form(camposCuenta(M), d); return h("div", null, f, h("div", { class: "btns" },
        h("button", { class: "btn primary", onclick: () => { if (!d.nombre) return alert("Falta el nombre."); if (d.nombre !== c.nombre && S().cuentas.some((k) => k.nombre === d.nombre)) return alert("Ya existe una cuenta con ese nombre."); const old = c.nombre; Store.change(() => { Object.assign(c, d); renombrarCuenta(old, d.nombre); }); close(); UI.toast("✓ Cuenta guardada"); } }, "Guardar cambios"),
        h("button", { class: "btn danger ghost", onclick: () => { if (M.movs.some((x) => x.m.cuenta === c.nombre || x.m.destino === c.nombre)) return alert("Hay movimientos con esta cuenta: bórralos o cámbialos primero."); if (!confirm("¿Borrar la cuenta?")) return; Store.change((s) => s.cuentas.splice(s.cuentas.indexOf(c), 1)); close(); } }, "Borrar cuenta"))); })()),
      UI.section("Últimos movimientos", VH.movLista(ult, M)),
      M.cuentaRevisar(c) ? h("p", { html: UI.badge(M.cuentaRevisar(c)) }) : null);
    const close = UI.modal(c.nombre, body, o.ultVal ? [{ label: "Cerrar", onclick: () => true }] : [{ label: "Cerrar", cls: "ghost", onclick: () => true },
      { label: "Guardar saldo del banco", cls: "primary", onclick: () => { Store.change(() => { c.saldoBanco = banco.saldoBanco; c.fechaSaldoBanco = blank(banco.saldoBanco) ? null : banco.fechaSaldoBanco; }); UI.toast("✓ Saldo del banco guardado"); } }], { focus: false });
  };
  V.saldos = (M) => {
    const ver = App.ui.salVer || App.yo();
    const tabs = UI.seg([[M.P1, M.P1], [M.P2, M.P2], ["Ambos", "De los dos"], ["__todos", "Todos"]], ver, (v) => { App.ui.salVer = v; App.render(); }, "big");
    const quienes = ver === "__todos" ? [M.P1, M.P2, "Ambos"] : [ver];
    const R = quienes.map((w) => M.resumenPersona(w));
    const T = (cur, k) => sum(R, (r) => r[cur][k]);
    const nueva = () => { const d = { nombre: "", entidad: "", tipo: "Banco", moneda: "PEN", titular: ver === "__todos" ? App.yo() : ver, saldoInicial: 0, fechaSaldoInicial: U.today(), fondoEmergencia: false, saldoBanco: null, fechaSaldoBanco: null, notas: "", uso: "Uso diario" };
      UI.modal("Nueva cuenta", UI.form(camposCuenta(M), d), [{ label: "Cancelar", cls: "ghost", onclick: () => true }, { label: "Crear", cls: "primary", onclick: () => {
        if (!d.nombre) { alert("Ponle un nombre."); return false; } if (S().cuentas.some((k) => k.nombre === d.nombre)) { alert("Ya existe una cuenta con ese nombre."); return false; }
        Store.change((s) => s.cuentas.push(d)); } }]); };
    return VH.page(`Saldos según lo registrado (último movimiento: <b>${fdate(M.ultimaFecha)}</b>). Toca una cuenta para comprobarla con el banco.`,
      tabs,
      h("div", { class: "hero" }, h("div", { class: "hero-l" }, "Dinero disponible"), h("div", { class: "hero-v" }, money(T("PEN", "disp"), "PEN", { dash: false, dec: 0 }), T("USD", "disp") ? h("small", null, " + " + money(T("USD", "disp"), "USD", { dec: 0 })) : null),
        h("div", { class: "hero-s" }, "Bancos y ahorros " + money(T("PEN", "banco"), "PEN", { dec: 0 }) + " · inversiones " + money(T("PEN", "inv"), "PEN", { dec: 0 }) + " · tarjetas " + money(T("PEN", "tarj"), "PEN", { dec: 0 }))),
      (() => { const ap = [["préstamos", "prest"], ["otros", "otros"]].flatMap(([l, k]) => ["PEN", "USD"].filter((c) => Math.abs(T(c, k)) > 0.005).map((c) => l + " " + money(T(c, k), c)));
        return ap.length ? UI.note("Aparte (no es dinero disponible): " + ap.join(" · ") + ".") : null; })(),
      ...quienes.map((w) => UI.section(w === "Ambos" ? "Cuentas de los dos" : "Cuentas de " + esc(w), cuentasDe(M, w))),
      h("button", { class: "btn add", onclick: nueva }, "+ Nueva cuenta"),
      UI.section("🏡 Ahorro para el depa", UI.cards(UI.card("Guardado en sus cuentas de ahorro", UI.mcell(M.depa.guardado, "PEN", { dec: 0 })) + UI.card("Falta pagar del plan", UI.mcell(M.depa.plan.falta, "PEN", { dec: 0 })) +
        UI.card("Diferencia", UI.mcell(M.depa.dif, "PEN", { dec: 0, dash: false }), M.depa.dif >= 0 ? "✓ Ya tienen lo que falta" : "Les falta juntar " + money(-M.depa.dif, "PEN", { dec: 0 })), "c3"),
        UI.note(`Pagado a la inmobiliaria: ${money(M.depa.inmueble, "PEN")} (no es dinero disponible). Plan: ${esc(M.depa.plan.p.nombre || "—")}.`)));
  };
  V.cuentas = V.saldos;

  // ------------------------------------------------------------------ RESUMEN DE LOS DOS
  V.resumen = (M) => {
    const mes = M.mesSel;
    // Todo en soles: los dólares se convierten al TC real de sus cambios del mes (o el último registrado)
    const tcDe = (mm) => { const pm = M.PM[mm]; if (pm && pm.tc !== "" && pm.tc) return pm.tc; const ks = Object.keys(M.PM).filter((k) => k <= mm && M.PM[k].tc).sort(); return ks.length ? M.PM[ks[ks.length - 1]].tc : 3.45; };
    const enSoles = (mm) => { const tc = tcDe(mm), iP = M.ingresosMes("PEN", mm), iU = M.ingresosMes("USD", mm), gP = M.gastosMes("PEN", mm), gU = M.gastosMes("USD", mm);
      return { mm, tc, iP, iU, gP, gU, ing: iP + iU * tc, gas: gP + gU * tc }; };
    const hoyM = U.ym(M.HOY);
    const fila = () => { const r = enSoles(mes), dif = r.ing - r.gas, curso = mes === hoyM;
      const det = (p, u) => money(p, "PEN", { dec: 0 }) + (Math.abs(u) > 0.5 ? " + " + money(u, "USD", { dec: 0 }) : "");
      return UI.card("Ingresos (en soles)", UI.mcell(r.ing, "PEN", { dec: 0 }), det(r.iP, r.iU)) + UI.card("Gastos (en soles)", `<span class="neg">${money(r.gas, "PEN", { dec: 0, dash: false })}</span>`, det(r.gP, r.gU)) +
        UI.card(curso ? "Ingresos − gastos (hasta hoy)" : "Ingresos − gastos", UI.mcell(dif, "PEN", { dec: 0, dash: false }),
          dif >= 0 ? (r.ing ? "Les quedó el " + pct(dif / r.ing, 0) + " de lo que entró" : "") : curso ? "Mes en curso: aún faltan entrar sueldos" : "Gastaron más de lo que entró ese mes") +
        UI.card("Dinero disponible", UI.mcell(M.disponible("PEN"), "PEN", { dec: 0 }), "y " + money(M.disponible("USD"), "USD", { dec: 0 }) + " · bancos + inversiones − tarjetas"); };
    const gr = M.gruposMes(mes);
    const presDisp = sum(gr, (g) => g.pres - g.gas);
    // Desde el primer mes con ingresos registrados (antes no había datos completos)
    const primerIng = M.movs.filter((x) => x.m.tipo === "Ingreso" && x.mes).reduce((a, x) => (!a || x.mes < a ? x.mes : a), "");
    let meses12 = Array.from({ length: 12 }, (_, i) => U.addMonths(mes, i - 11)).filter((mm) => !primerIng || mm >= primerIng).map(enSoles);
    if (!meses12.length) meses12 = [enSoles(mes)];
    const top = M.topCats(mes, 8), totG = M.gastosMes("PEN", mes);
    const chGrupo = UI.chart({ tooltip: { trigger: "axis", valueFormatter: (v) => "S/ " + U.num(v, 0) }, legend: { bottom: 0 }, grid: { left: 8, right: 16, top: 8, bottom: 36, containLabel: true },
      xAxis: { type: "value", axisLabel: { formatter: (v) => U.num(v, 0) } }, yAxis: { type: "category", data: gr.map((g) => g.g).reverse() },
      series: [{ name: "Presupuesto", type: "bar", data: gr.map((g) => g.pres).reverse(), itemStyle: { color: "#cbd5e1" }, barGap: "-100%" }, { name: "Gastado", type: "bar", data: gr.map((g) => U.r2(g.gas)).reverse(), barWidth: "55%" }] }, 340);
    const etq = (mm) => fmonthShort(mm) + (mm === hoyM ? " (en curso)" : "");
    const ch12 = UI.chart({ tooltip: { trigger: "axis", formatter: (ps) => { const r = meses12[ps[0].dataIndex], d = r.ing - r.gas;
        return `<b>${esc(etq(r.mm))}</b><br>Ingresos: S/ ${U.num(r.ing, 0)}<br>Gastos: S/ ${U.num(r.gas, 0)}<br>${d >= 0 ? "Les quedó" : "Gastaron de más"}: S/ ${U.num(Math.abs(d), 0)}` + (r.iU || r.gU ? `<br><small>Dólares al TC ${r.tc.toFixed(3)}</small>` : ""); } },
      legend: { bottom: 0 }, grid: { left: 8, right: 8, top: 10, bottom: 36, containLabel: true },
      xAxis: { type: "category", data: meses12.map((x) => etq(x.mm)) }, yAxis: { type: "value", axisLabel: { formatter: (v) => U.num(v / 1000, 0) + "k" } },
      series: [{ name: "Ingresos", type: "bar", data: meses12.map((x) => U.r2(x.ing)), itemStyle: { color: "#10b981" } }, { name: "Gastos", type: "bar", data: meses12.map((x) => U.r2(x.gas)), itemStyle: { color: "#f97316" } }] }, 300);
    const chTop = UI.chart({ tooltip: { trigger: "axis", valueFormatter: (v) => "S/ " + U.num(v, 0) }, grid: { left: 8, right: 60, top: 8, bottom: 8, containLabel: true }, xAxis: { type: "value", show: false },
      yAxis: { type: "category", data: top.map((r) => r.c).reverse(), axisTick: { show: false } }, series: [{ type: "bar", data: top.map((r) => U.r2(r.v)).reverse(), itemStyle: { color: "#f59e0b" }, label: { show: true, position: "right", formatter: (p) => U.num(p.value, 0) } }] }, 300);
    const pres = S().categorias.gasto.filter((c) => c.nombre !== Calc.PAREJA_G);
    const tree = S().categorias.grupos.map((g) => ({ name: g, children: pres.filter((c) => c.grupo === g).map((c) => ({ name: c.nombre, value: U.r2(M.sumMov((x) => x.m.tipo === "Gasto" && x.m.categoria === c.nombre && x.moneda === "PEN" && x.mes === mes)) })).filter((c) => c.value > 0) })).filter((g) => g.children.length);
    const chTree = UI.chart({ tooltip: { formatter: (i) => esc(i.name) + ": S/ " + U.num(i.value, 0) }, series: [{ type: "treemap", data: tree, roam: false, nodeClick: "zoomToNode", breadcrumb: { show: true, bottom: 0 }, left: 0, right: 0, top: 0, bottom: 30,
      label: { formatter: "{b}" }, upperLabel: { show: true, height: 20 }, levels: [{ itemStyle: { borderColor: "#fff", borderWidth: 2, gapWidth: 2 } }, { itemStyle: { gapWidth: 1 } }] }] }, 320);
    const diario = {}; M.movs.filter((x) => x.m.tipo === "Gasto" && x.m.categoria !== Calc.PAREJA_G && x.moneda === "PEN" && x.mes === mes).forEach((x) => (diario[x.m.fecha] = (diario[x.m.fecha] || 0) + n(x.m.monto)));
    const chCal = UI.chart({ tooltip: { formatter: (i) => fdate(i.value[0]) + ": S/ " + U.num(i.value[1], 0) },
      visualMap: { min: 0, max: Math.ceil(Math.max(10, ...Object.values(diario))), orient: "horizontal", left: "center", bottom: 0, itemHeight: 120, inRange: { color: ["#eff6ff", "#93c5fd", "#1d4ed8"] } },
      calendar: { range: mes, cellSize: ["auto", 26], top: 24, bottom: 50, left: 34, right: 16, dayLabel: { firstDay: 1, nameMap: ["D", "L", "M", "M", "J", "V", "S"] }, monthLabel: { show: false }, yearLabel: { show: false } },
      series: [{ type: "heatmap", coordinateSystem: "calendar", data: Object.entries(diario).map(([d, v]) => [d, U.r2(v)]) }] }, 260);
    const pm = M.PM[mes] || {};
    return VH.page(`${esc(M.P1)} y ${esc(M.P2)} juntos en <b>${fmonth(mes)}</b>. Todo en soles (los dólares al tipo de cambio del mes). Lo que se pasan entre ustedes (Pareja sin detalle) no cuenta: entre los dos se anula.`,
      UI.cards(fila(), "c4"),
      UI.cards(UI.card("Presupuesto disponible", UI.mcell(presDisp, "PEN", { dec: 0, dash: false })) + UI.card("Fondo de emergencia", M.fondo.tienePEN || M.fondo.tieneUSD ? M.fondo.mesesCubiertos.toFixed(1) + " meses" : "—", M.fondo.tienePEN || M.fondo.tieneUSD ? "de gastos esenciales cubiertos" : "Aún no marcan cuentas como fondo de emergencia") +
        UI.card("Deuda S/", UI.mcell(M.deudaTotal("PEN"), "PEN", { dec: 0 })) + UI.card("Deuda US$", UI.mcell(M.deudaTotal("USD"), "USD", { dec: 0 }), "", "usd"), "c4"),
      h("div", { class: "lines", html: `<p><b>Gastos fijos vigentes:</b> ${money(M.fijosTot("PEN", "Gasto"), "PEN")} + ${money(M.fijosTot("USD", "Gasto"), "USD")} al mes · Ahorro fijo: ${money(M.fijosTot("PEN", "Ahorro"), "PEN", { dash: false })}</p>
        <p><b>Cambios de moneda del mes:</b> ${pm.usd ? money(pm.usd, "USD") + " ↔ " + money(pm.pen, "PEN") + " (TC real " + pm.tc.toFixed(3) + "). No son ingreso ni gasto." : "ninguno."}</p>` }),
      h("div", { class: "grid" }, UI.section("Gastado vs presupuesto por grupo (S/)", chGrupo), UI.section("¿En qué se fue la plata? Top 8 (S/)", chTop, UI.note(top.map((r) => esc(r.c) + " " + pct(r.v / (totG || 1), 0)).join(" · ")))),
      h("div", { class: "grid" }, UI.section("Ingresos vs gastos por mes (todo en soles)", ch12, UI.note("Los dólares se pasan a soles con el tipo de cambio de sus cambios de ese mes. El mes en curso está incompleto: los sueldos entran a fin de mes.")), UI.section("Todo el gasto del mes (toca para entrar)", chTree)),
      h("div", { class: "grid" }, UI.section("Gasto diario del mes (S/)", chCal),
        UI.section("Saldos por tipo de cuenta", UI.table([{ label: "Tipo", html: (t) => esc(t) }, { label: "Soles", cls: "num", html: (t) => UI.mcell(M.saldoWhere((c) => c.tipo === t && c.moneda === "PEN"), "PEN") },
          { label: "Dólares", cls: "num", html: (t) => UI.mcell(M.saldoWhere((c) => c.tipo === t && c.moneda === "USD"), "USD") }], Calc.LIQ.concat(["Préstamo", "Otro"]),
          { foot: [{ html: "<b>Disponible</b>" }, { cls: "num", html: `<b>${money(M.disponible("PEN"), "PEN")}</b>` }, { cls: "num", html: `<b>${money(M.disponible("USD"), "USD")}</b>` }] }),
          UI.note("Disponible = bancos, ahorros, inversiones y billeteras menos tarjetas. Préstamos y otros van aparte. Pagado de la inicial del depa (no es dinero): " + money(M.depa.inmueble, "PEN") + "."))),
      UI.details("Mes a mes (tabla)", UI.table([{ label: "Mes", html: (r) => esc(etq(r.mm)) },
        { label: "Ingresos S/", cls: "num", html: (r) => UI.mcell(r.iP, "PEN") }, { label: "Ingresos US$", cls: "num", html: (r) => UI.mcell(r.iU, "USD") }, { label: "Gastos S/", cls: "num", html: (r) => UI.mcell(r.gP, "PEN") }, { label: "Gastos US$", cls: "num", html: (r) => UI.mcell(r.gU, "USD") },
        { label: "Ingresos − gastos (en soles)", cls: "num", html: (r) => UI.mcell(r.ing - r.gas, "PEN") }], meses12.slice().reverse())));
  };

  // ------------------------------------------------------------------ CONTROL
  V.control = (M) => {
    const det = {}; M.movs.forEach((x) => { if (x.revisar) det[x.revisar] = (det[x.revisar] || 0) + 1; });
    const fix = Object.fromEntries(M.CHECKS);
    return VH.page("Revísalo cada semana. Los <b>errores</b> hacen que los números no sean exactos; los <b>avisos</b> son para que mires.",
      h("div", { class: "estado " + (M.nErrores ? "mal" : "bien") }, M.estado, M.nAvisos ? h("small", null, " · " + M.nAvisos + " aviso(s) para mirar") : null),
      UI.section("Controles", h("div", { class: "items" }, ...M.controles.map((c) => h("a", { href: "#/" + c.go, class: "item" + (c.ok ? " dim" : "") },
        h("div", { class: "it-main" }, h("div", { class: "it-t" }, c.t), c.ok ? null : h("div", { class: "it-s" }, c.tip)),
        h("div", { class: "it-r" }, h("div", { class: "it-v" }, c.k === "Z" ? U.num(c.v) : String(c.v)), h("div", { html: c.ok ? UI.badge("✓") : c.k === "A" ? UI.badge("⚠ Mirar") : UI.badge("✗ Corregir") })))))),
      UI.section("Movimientos con problemas", Object.keys(det).length ? h("div", { class: "items" }, ...Object.entries(det).map(([k, v]) => h("a", { href: "#/movimientos?f=problemas", class: "item" },
        h("div", { class: "it-main" }, h("div", { class: "it-t", html: UI.badge(k) }), h("div", { class: "it-s" }, fix[k] || "")), h("div", { class: "it-r" }, h("div", { class: "it-v" }, String(v)))))) : UI.empty("Ningún movimiento con problemas 🎉"),
      UI.note("Por qué cuadra: el saldo de cada cuenta se calcula desde su saldo inicial + cada movimiento. Al compararlo con el saldo real del banco en una fecha, cualquier movimiento que falte, sobre o esté mal escrito aparece como diferencia.")));
  };

  // Cuotas de préstamos: salen de su cronograma (no se registran como gasto fijo)
  function prestamosFijos(M) {
    const ps = S().prestamos.map((p) => M.prestamoPorId(p.id)).filter((o) => o && o.proxima);
    if (!ps.length) return null;
    return UI.section("Cuotas de préstamos",
      ...ps.map((o) => h("a", { class: "pf-row", href: "#/prestamos?id=" + encodeURIComponent(o.p.id) },
        h("div", null, h("b", null, o.p.nombre), h("div", { class: "muted", html: esc(`Cuota ${o.proxima.k} de ${o.rows.length} · próxima ${fdate(o.proxima.fecha)} · interés ${money(o.proxima.int, "PEN")} + capital ${money(o.proxima.cap, "PEN")}`) })),
        h("div", { class: "pf-v", html: "<b>" + money(o.proxima.cuota, "PEN", { dash: false }) + "</b>" }))),
      UI.note("Vienen del cronograma de cada préstamo: el interés baja cada mes y el capital sube. Se pagan desde <a href='#/prestamos'>Préstamos</a> (botón Pagar cuota)."));
  }
  // ------------------------------------------------------------------ GASTOS FIJOS
  V.fijos = (M) => {
    const ver = App.ui.fijVer || "__todos";
    const tabs = UI.seg([["__todos", "Todos"], ["Compartido", "Compartido"], [M.P1, M.P1], [M.P2, M.P2]], ver, (v) => { App.ui.fijVer = v; App.render(); }, "big");
    const verHist = !!App.ui.fijHist;
    const res = M.quienes.map((w) => ({ w, pen: M.fijosTot("PEN", "Gasto", "mensual", w), usd: M.fijosTot("USD", "Gasto", "mensual", w), neto: M.fijosTot("PEN", "Gasto", "neto", w), aho: M.fijosTot("PEN", "Ahorro", "mensual", w) }));
    const campos = [{ key: "concepto", type: "text", label: "Concepto" }, { key: "monto", type: "money", label: "Monto que cobran" },
      { key: "moneda", type: "seg", label: "Moneda", options: [["PEN", "Soles"], ["USD", "Dólares"]] }, { key: "frecuencia", type: "seg", label: "Frecuencia", options: ["Mensual", "Anual"] },
      { key: "dia", type: "number", label: "Día de cobro" }, { key: "desde", type: "date", label: "Vigente desde", help: "Si el monto cambia, usa 'Cambió el monto' (guarda el historial)." },
      { key: "para", type: "seg", label: "¿De quién es?", options: () => [[M.P1, M.P1], [M.P2, M.P2], ["Compartido", "Compartido"]] },
      { key: "tipo", type: "seg", label: "Tipo", options: [["Gasto", "Gasto"], ["Ahorro", "Ahorro (ej. Ahorro Vivienda)"]] },
      { key: "categoria", type: "select", label: "Categoría del presupuesto", options: () => VH.catOpts("Gasto"), show: (o) => o.tipo !== "Ahorro" },
      { key: "medio", type: "select", label: "Medio de pago", options: () => VH.cuentasOpts() }, { key: "cubren", type: "money", label: "Te cubren (opcional)", help: "Lo que paga otro (ej. la empresa en el seguro)." },
      { key: "notas", type: "textarea", label: "Notas" }];
    const lista = UI.crud({ rows: S().gastosFijos, name: "gasto fijo", addLabel: "Agregar gasto fijo", fields: campos,
      filter: (g) => (ver === "__todos" || g.para === ver) && (verHist || M.fijoDe(g).estado === "Sí" || (M.fijoDe(g).estado === "Futuro" && (n(g.monto) > 0 || !S().gastosFijos.some((x) => x !== g && x.concepto === g.concepto && n(x.monto) > 0 && x.desde < g.desde)))),
      sort: (a, b) => ({ Compartido: 0, [M.P1]: 1, [M.P2]: 2 }[a.para] ?? 3) - ({ Compartido: 0, [M.P1]: 1, [M.P2]: 2 }[b.para] ?? 3),
      newRow: () => ({ concepto: "", desde: U.today(), monto: null, cubren: 0, moneda: "PEN", frecuencia: "Mensual", dia: 1, categoria: null, medio: null, para: ver === "__todos" ? App.yo() : ver, tipo: "Gasto", notas: "" }),
      onSave: (d) => (!d.concepto || !d.desde ? "Completa el concepto y la fecha." : ""),
      title: (g) => esc(g.concepto) + " " + VH.chip(g.para), sub: (g) => { const o = M.fijoDe(g); return [g.frecuencia + (n(g.dia) ? " · día " + g.dia : ""), g.categoria, g.medio, o.proximo ? "próximo " + fdate(o.proximo) : "", n(g.cubren) ? "te cubren " + money(g.cubren, g.moneda) : ""].filter(Boolean).map(esc).join(" · "); },
      right: (g) => money(g.monto, g.moneda, { dash: false }) + (g.frecuencia === "Anual" ? `<small> /año</small>` : ""), badge: (g) => { const e = M.fijoDe(g).estado; const fin = e === "Sí" ? S().gastosFijos.filter((x) => x.concepto === g.concepto && x.desde > g.desde).sort((a, b) => (a.desde < b.desde ? -1 : 1))[0] : null;
        if (fin) return UI.badge((n(fin.monto) ? "Cambia a " + money(fin.monto, fin.moneda) + " el " : "Hasta el ") + fdate(n(fin.monto) ? fin.desde : U.addDays(fin.desde, -1)), "b-mute"); return e === "Sí" ? "" : e === "Futuro" && !n(g.monto) ? UI.badge("Termina el " + fdate(g.desde), "b-mute") : e === "Futuro" ? UI.badge("Desde " + fdate(g.desde), "b-info") : UI.badge(e); },
      rowCls: (g) => (["Histórico", "Terminado"].includes(M.fijoDe(g).estado) ? "dim" : ""),
      extra: [{ label: "Cambió el monto", show: (g) => M.fijoDe(g).estado === "Sí" || M.fijoDe(g).estado === "Futuro", onclick: (g) => { setTimeout(() => lista.editar(Object.assign(Store.clone(g), { desde: U.today(), notas: "" }), true), 50); } },
        { label: "Ya no se paga", show: (g) => M.fijoDe(g).estado === "Sí", onclick: (g) => { Store.change((s) => s.gastosFijos.push(Object.assign(Store.clone(g), { desde: U.today(), monto: 0, notas: "Terminado: ya no se paga." }))); UI.toast("Marcado como terminado (queda en el historial)"); } }],
      help: "Los anuales cuentan como 1/12 al mes. Para que cambie el monto sin perder el historial, entra al gasto y toca 'Cambió el monto'." });
    return VH.page("Lo que se paga todos los meses (o cada año). Cada fijo cuenta para el presupuesto de quien dice '¿De quién es?'.",
      UI.cards(res.map((r) => UI.card(r.w === "Compartido" ? "Compartido" : r.w, UI.mcell(r.pen, "PEN", { dash: false }) + (r.usd ? ` <small>+ ${money(r.usd, "USD")}</small>` : ""),
        (Math.abs(r.neto - r.pen) > 0.005 ? "Costo real " + money(r.neto, "PEN") : "") + (r.aho ? (Math.abs(r.neto - r.pen) > 0.005 ? " · " : "") + "Ahorro " + money(r.aho, "PEN") : ""))).join("") +
        UI.card("Total al mes", UI.mcell(sum(res, (r) => r.pen), "PEN", { dash: false }) + ` <small>+ ${money(sum(res, (r) => r.usd), "USD")}</small>`, "Ahorro fijo " + money(sum(res, (r) => r.aho), "PEN", { dash: false })), "c4"),
      prestamosFijos(M), tabs, h("label", { class: "chk-line" }, h("input", { type: "checkbox", checked: verHist, onchange: (e) => { App.ui.fijHist = e.target.checked; App.render(); } }), " Ver también el historial y los terminados"), lista);
  };
})();
