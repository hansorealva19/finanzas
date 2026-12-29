/* Pantallas del día a día: Inicio, Movimientos (lista + registro), Más y Guía. Ayudas compartidas en window.VH. */
(function () {
  const { h, esc, money, pct, fdate, n, blank, sum, fmonth } = U;
  const V = {};
  const S = () => Store.S;

  // ------------------------------------------------------------------ ayudas
  const VH = {};
  VH.page = (sub, ...kids) => h("div", { class: "page" }, sub ? h("p", { class: "sub", html: sub }) : null, ...kids);
  VH.P = () => S().config.personas;
  VH.quienes = () => [VH.P().p1, VH.P().p2, "Compartido"];
  VH.titulares = () => [VH.P().p1, VH.P().p2, "Ambos"];
  VH.colorDe = (w) => (w === VH.P().p1 ? "q1" : w === VH.P().p2 ? "q2" : "qc");
  VH.chip = (w, txt) => (w ? `<span class="qchip ${VH.colorDe(w === "Ambos" || w === "Común" ? "Compartido" : w)}">${esc(txt || w)}</span>` : "");
  VH.cuentasOpts = (filtro) => {
    const g = (tit, label) => ({ group: label, items: S().cuentas.filter((c) => c.nombre && !c.archivada && c.titular === tit && (!filtro || filtro(c))).map((c) => [c.nombre, c.nombre + " · " + c.moneda]) });
    const arch = { group: "Archivadas (ya no se usan)", items: S().cuentas.filter((c) => c.nombre && c.archivada && (!filtro || filtro(c))).map((c) => [c.nombre, c.nombre + " · " + c.moneda]) };
    return [g(VH.P().p1, "De " + VH.P().p1), g(VH.P().p2, "De " + VH.P().p2), g("Ambos", "De los dos"), arch].filter((x) => x.items.length);
  };
  VH.cuentasNombres = () => [...S().cuentas.filter((c) => c.nombre && !c.archivada), ...S().cuentas.filter((c) => c.nombre && c.archivada)].map((c) => c.nombre);
  VH.catOpts = (tipo) => {
    const C = S().categorias;
    if (tipo === "Gasto") return C.grupos.map((g) => ({ group: g, items: C.gasto.filter((c) => c.grupo === g).map((c) => c.nombre) })).filter((x) => x.items.length);
    if (tipo === "Ingreso") return C.ingreso.map((c) => c.nombre);
    if (tipo === "Transferencia") return C.transferencia;
    return [];
  };
  VH.curOf = (name) => (S().cuentas.find((c) => c.nombre === name) || {}).moneda;
  VH.ctaDe = (name) => S().cuentas.find((c) => c.nombre === name) || {};
  const ICONOS = { Vivienda: "🏠", Servicios: "💡", "Alimentación": "🛒", Transporte: "🚕", Salud: "🩺", "Deudas y comisiones": "🏦", Personal: "👕", Ocio: "🎬", Familia: "👪", Otros: "📦", Ingresos: "💰", Transferencias: "⇄" };
  VH.icono = (x) => ICONOS[x.grupo] || "•";
  VH.signo = (x) => (x.m.tipo === "Ingreso" ? 1 : x.m.tipo === "Gasto" ? -1 : 0);
  VH.montoMov = (x) => {
    const m = x.m, v = n(m.monto);
    if (m.tipo === "Transferencia") return `<span class="mv-t">${esc(money(v, x.moneda, { dash: false }))}</span>`;
    return `<span class="${m.tipo === "Ingreso" ? "pos" : "neg"}">${m.tipo === "Ingreso" ? "+" : "−"}${esc(money(v, x.moneda, { dash: false }))}</span>`;
  };
  // Un movimiento como fila de lista
  VH.movItem = (x, M, quien) => {
    const m = x.m;
    const tit = m.descripcion || m.categoria || "(sin descripción)";
    let sub = esc(m.categoria || "") + " · " + esc(m.cuenta || "");
    if (m.tipo === "Transferencia") sub = esc(m.categoria || "") + " · " + esc(m.cuenta || "") + " → " + esc(m.destino || "") + (x.monedaDest && x.monedaDest !== x.moneda && m.recibido ? " (" + esc(money(m.recibido, x.monedaDest)) + ")" : "");
    const chips = [];
    if (m.tipo === "Gasto" || m.tipo === "Ingreso") {
      const tit2 = (VH.ctaDe(m.cuenta).titular || "");
      if (x.paraEf === "Compartido") chips.push(VH.chip("Compartido", "Compartido" + (quien && quien !== "Compartido" && m.tipo === "Gasto" ? " · le toca " + money(M.parte(x, quien), x.moneda)
        : x.regla && x.regla !== "50/50" ? " · " + (x.regla.startsWith("Acordado") ? money(x.parteP1, x.moneda) + " / " + money(x.parteP2, x.moneda) : x.regla) : "")));
      else if (x.paraEf !== tit2) chips.push(VH.chip(x.paraEf, "De " + x.paraEf + (tit2 && tit2 !== "Ambos" ? " · pagó " + tit2 : "")));
    }
    if (m.categoria === "Liquidación pareja") chips.push(VH.chip("Compartido", "Saldar deuda"));
    if (x.tercero > 0) chips.push(`<span class="badge b-ok">↩ ${esc(m.tercero)} devuelve ${esc(money(x.tercero, x.moneda))}</span>`);
    if (x.devol > 0) chips.push(`<span class="badge b-ok">Devolución de ${esc(m.devolucionDe)}</span>`);
    if (n(m.cuotas) > 1) chips.push(`<span class="badge b-info">${m.cuotas} cuotas</span>`);
    if (m.porRevisar) chips.push(`<span class="badge b-warn">Por revisar</span>`);
    if (x.revisar) chips.push(UI.badge(x.revisar.replace(/^(Error|Aviso): /, (a) => a)));
    return h("button", { type: "button", class: "mv " + (x.revisar.startsWith("Error") ? "err " : "") + "t-" + (m.tipo || "").toLowerCase(), onclick: () => V.formMovimiento(M, m) },
      h("span", { class: "mv-ic" }, VH.icono(x)),
      h("span", { class: "mv-main" }, h("span", { class: "mv-tit" }, tit), h("span", { class: "mv-sub", html: sub }), chips.length ? h("span", { class: "mv-chips", html: chips.join(" ") }) : null),
      h("span", { class: "mv-r", html: VH.montoMov(x) + (m.registradoPor ? `<small>✍ ${esc(m.registradoPor)}</small>` : "") }));
  };
  // Lo que te deben otras personas (mamá, amigos…) con botón "Me devolvió"
  VH.catDevolucion = () => {
    const ing = S().categorias.ingreso;
    const c = ing.find((x) => x.nombre === "Reembolsos") || ing.find((x) => /reemb|devol/i.test(x.nombre));
    if (c) return c.nombre;
    ing.push({ nombre: "Devoluciones", esperadoPEN: 0, esperadoUSD: 0 }); return "Devoluciones";
  };
  VH.meDevolvio = (M, t) => {
    const d = { monto: t.saldo > 0 ? t.saldo : null, cuenta: VH.cuentasNombres().find((k) => { const c = VH.ctaDe(k); return c.titular === t.acreedor && c.moneda === t.moneda && ["Banco", "Billetera", "Efectivo"].includes(c.tipo); }) || null, fecha: U.today() };
    const form = UI.form([{ key: "monto", type: "money", label: "¿Cuánto te devolvió? (" + (t.moneda === "USD" ? "US$" : "S/") + ")", info: "Puede ser todo o solo una parte. Lo que falte sigue apareciendo como deuda." },
      { key: "cuenta", type: "select", label: "¿A qué cuenta llegó?", info: "La cuenta donde te cayó la plata (Yape, Plin, transferencia o efectivo).", options: () => VH.cuentasOpts((c) => c.moneda === t.moneda && !["Tarjeta de crédito", "Préstamo", "Inmueble"].includes(c.tipo)) },
      { key: "fecha", type: "date", label: "Fecha" }], d);
    UI.modal(t.persona + " te devolvió", h("div", null, form, UI.note("Se registra como devolución: baja lo que te debe y no cuenta como ingreso.")), [{ label: "Guardar", cls: "primary", onclick: () => {
      if (!(n(d.monto) > 0) || !d.cuenta || !d.fecha) { alert("Completa el monto, la cuenta y la fecha."); return false; }
      const cat = VH.catDevolucion();
      Store.change((s) => s.movimientos.push(Object.assign({ fecha: d.fecha, tipo: "Ingreso", categoria: cat, descripcion: "Devolución de " + t.persona, cuenta: d.cuenta, monto: n(d.monto), cuotas: null,
        para: t.acreedor === VH.ctaDe(d.cuenta).titular ? null : t.acreedor, pago: null, destino: null, recibido: null, pctP1: null, montoP1: null, notas: null, devolucionDe: t.persona, id: Store.nextId(), porRevisar: false },
        window.Nube && Nube.activa() ? { registradoPor: Nube.persona, registradoEn: new Date().toISOString() } : {})));
      UI.toast("✓ Registrado");
    } }]);
  };
  VH.tercerosCards = (M, who) => (M.tercerosDe ? M.tercerosDe(who) : []).filter((t) => t.saldo > 0.004).map((t) => h("div", { class: "terc" },
    h("div", null, h("div", { class: "t-l" }, "↩ " + t.persona + " te debe " + money(t.saldo, t.moneda)), h("div", { class: "t-s" }, (t.acreedor === "Compartido" ? "A los dos · " : "") + "De " + t.items.filter((x) => x.tercero > 0).length + " pago(s) que hiciste por " + t.persona + ". ", h("a", { href: "#/compartido" }, "Ver detalle"))),
    h("button", { type: "button", class: "btn primary", onclick: () => VH.meDevolvio(M, t) }, "Me devolvió")));
  VH.movLista = (xs, M, opts = {}) => {
    const box = h("div", { class: "mvlist" });
    let last = null;
    xs.forEach((x) => {
      if (opts.agrupar !== false && x.m.fecha !== last) { last = x.m.fecha; box.append(h("div", { class: "mv-dia" }, U.fdia(x.m.fecha))); }
      box.append(VH.movItem(x, M, opts.quien));
    });
    if (!xs.length) box.append(UI.empty(opts.empty || "No hay movimientos."));
    return box;
  };
  VH.ordenar = (xs) => xs.slice().sort((a, b) => (a.m.fecha < b.m.fecha ? 1 : a.m.fecha > b.m.fecha ? -1 : b.i - a.i));
  VH.deudaHero = (M, yo, mini) => {
    const out = ["PEN", "USD"].map((cur) => {
      const v = M.deuda(cur); if (cur === "USD" && Math.abs(v) < 0.005) return "";
      const d = yo ? M.deudaPara(v, yo) : { txt: M.deudaMsg(v), signo: 0 };
      return `<div class="deuda ${d.signo > 0 ? "pos" : d.signo < 0 ? "neg" : ""}"><span>${esc(d.txt)}</span><b>${Math.abs(v) < 0.005 ? "" : esc(money(Math.abs(v), cur))}</b></div>`;
    }).join("");
    return h("a", { href: "#/compartido", class: "hero-deuda" + (mini ? " mini" : ""), html: `<div class="hd-l">💑 Entre ${esc(M.P1)} y ${esc(M.P2)}</div>${out}` });
  };
  window.VH = VH;
  U.fdia = (s) => {
    if (!s) return "";
    const d = U.parse(s), hoy = U.today();
    if (s === hoy) return "Hoy";
    if (s === U.addDays(hoy, -1)) return "Ayer";
    const dias = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
    return dias[d.getDay()] + " " + d.getDate() + " de " + fmonth(U.ym(s)).split(" ")[0] + (s.slice(0, 4) !== hoy.slice(0, 4) ? " " + s.slice(0, 4) : "");
  };

  // ------------------------------------------------------------------ INICIO
  App.ui.ver = App.ui.ver || null;
  V.inicio = (M) => {
    const yo = App.yo();
    const ver = App.ui.ver || yo;
    const mes = M.mesSel;
    const kids = [];
    if (Store.vacio()) kids.push(V.cargaInicial());
    const seg = UI.seg([[M.P1, M.P1], [M.P2, M.P2], ["Compartido", "Compartido"], ["__dos", "Los dos"]], ver, (v) => { if (v === "__dos") return App.go("resumen"); App.ui.ver = v; App.render(); }, "big");
    kids.push(seg);
    if (ver === "Compartido") kids.push(...inicioCompartido(M, mes));
    else kids.push(...inicioPersona(M, ver, yo, mes));
    if (ver !== "Compartido") kids.splice(1, 0, ...VH.tercerosCards(M, ver));
    if (M.nErrores) kids.push(h("a", { href: "#/control", class: "banner err" }, "✗ Hay " + M.nErrores + " control(es) por corregir: toca para ver qué."));
    return VH.page(ver === yo ? `Hola, <b>${esc(yo)}</b> 👋 Esto es lo tuyo en <b>${fmonth(mes)}</b>.` : `Lo de <b>${esc(ver)}</b> en <b>${fmonth(mes)}</b>.`, ...kids);
  };
  // Aportes − retiros de cuentas de ahorro/inversión de una persona en el mes
  VH.TIPOS_AHORRO = ["Ahorro / DPF", "Inversión"];
  VH.ahorroMes = (M, who, mes) => {
    const r = { PEN: 0, USD: 0, ap: { PEN: 0, USD: 0 }, ret: { PEN: 0, USD: 0 } }, tipo = (k) => VH.ctaDe(k).tipo, tit = (k) => VH.ctaDe(k).titular;
    M.movs.forEach((x) => {
      if (x.m.tipo !== "Transferencia" || x.mes !== mes) return;
      const aO = VH.TIPOS_AHORRO.includes(tipo(x.m.cuenta)), aD = VH.TIPOS_AHORRO.includes(tipo(x.m.destino));
      if (aD && !aO && tit(x.m.destino) === who) { const cur = x.monedaDest || x.moneda, v = x.monedaDest && x.monedaDest !== x.moneda && n(x.m.recibido) ? n(x.m.recibido) : n(x.m.monto); r.ap[cur] += v; r[cur] += v; }
      if (aO && !aD && tit(x.m.cuenta) === who) { r.ret[x.moneda] += n(x.m.monto); r[x.moneda] -= n(x.m.monto); }
    });
    return r;
  };
  // Dinero de una persona hoy, cuenta por cuenta
  VH.dineroHoy = (M, who) => {
    const cs = S().cuentas.filter((c) => c.titular === who && !c.cerrada);
    const grupos = [
      ["🏦", "En bancos", (c) => ["Banco", "Billetera", "Efectivo"].includes(c.tipo), "Plata para el día a día"],
      ["📈", "Ahorro e inversiones", (c) => VH.TIPOS_AHORRO.includes(c.tipo), "Alcancías, CTS, depósitos, fondos"],
      ["💳", "Deudas de tarjetas", (c) => c.tipo === "Tarjeta de crédito", "Lo que debes hoy en cada tarjeta"],
    ];
    const tot = { PEN: 0, USD: 0 };
    const lineaDe = (nom) => { const t = (M.tarjetas || []).find((o) => o.t && o.t.cuenta === nom); return t && t.disponible !== "" && t.disponible != null ? t.disponible : null; };
    const cols = grupos.map(([ic, tit, f, ayuda]) => {
      const lista = cs.filter(f).map((c) => ({ c, v: M.saldo(c.nombre) })).filter((o) => Math.abs(o.v) > 0.004);
      const sub = { PEN: 0, USD: 0 }; lista.forEach((o) => { sub[o.c.moneda] = (sub[o.c.moneda] || 0) + o.v; tot[o.c.moneda] = (tot[o.c.moneda] || 0) + o.v; });
      const filas = lista.map((o) => { const lin = o.c.tipo === "Tarjeta de crédito" ? lineaDe(o.c.nombre) : null;
        return h("div", { class: "dh-fila" }, h("span", { class: "dh-n" }, o.c.nombre.replace(" (" + who + ")", ""), lin != null ? h("small", null, "Línea disponible " + money(lin, o.c.moneda, { dec: 0 })) : null),
          h("span", { class: "dh-v", html: UI.mcell(o.v, o.c.moneda) })); });
      return h("div", { class: "dh-col" }, h("div", { class: "dh-h" }, h("b", null, ic + " " + tit), h("small", null, ayuda)),
        ...(filas.length ? filas : [h("div", { class: "muted dh-vacio" }, "Nada por ahora")]),
        h("div", { class: "dh-sub" }, h("span", null, "Subtotal"), h("span", { html: [UI.mcell(sub.PEN, "PEN"), Math.abs(sub.USD) > 0.004 ? UI.mcell(sub.USD, "USD") : ""].filter(Boolean).join("<br>") })));
    });
    const total = h("div", { class: "dh-total" },
      h("div", null, h("b", null, "Total (lo que tienes − lo que debes)"), h("small", null, tot.PEN < 0 ? "Negativo: por ahora debes más en tarjetas de lo que tienes. Se cubre cuando entra el sueldo." : "Lo que te quedaría si pagaras hoy todas tus tarjetas.")),
      h("div", { class: "dh-tv", html: UI.mcell(tot.PEN, "PEN") + (Math.abs(tot.USD) > 0.004 ? "<br>" + UI.mcell(tot.USD, "USD") : "") }));
    return UI.section(`Tu dinero hoy <a class="lnk" href="#/saldos">Ver cuentas ›</a>`, h("div", { class: "dh-grid" }, ...cols), total);
  };
  // Texto bajo "Ingresos − gastos": explica por qué sale negativo a inicios de mes
  function ahorroNota(M, who, mes, r) {
    const sueldo = M.movs.some((x) => x.m.tipo === "Ingreso" && x.m.categoria === "Sueldo" && x.paraEf === who && x.mes === mes);
    if (r.aho < 0 && !sueldo && mes >= U.ym(M.HOY)) return "Aún no entra el sueldo de este mes: por eso sale negativo";
    if (r.ing > 0 && r.aho >= 0) return "Te quedó el " + pct(r.aho / r.ing, 0) + " de lo que entró";
    if (r.aho < 0) return "Gastó más de lo que entró este mes";
    return "";
  }
  function inicioPersona(M, who, yo, mes) {
    const p = M.persona(who, mes);
    const pr = M.presTot(M.presupuesto(mes, who));
    const comp = M.presTot(M.presupuesto(mes, "Compartido"));
    const presTotal = pr.pres + comp.pres / 2;
    const gasto = p.PEN.gas;
    const out = [];
    out.push(h("div", { class: "hero" },
      h("div", { class: "hero-l" }, "Gastado este mes (lo tuyo + tu parte de lo compartido)"),
      h("div", { class: "hero-v" }, money(gasto, "PEN", { dash: false })),
      presTotal ? h("div", { html: UI.bar(gasto / presTotal, "de " + money(presTotal, "PEN", { dec: 0 }) + " de presupuesto") }) : null,
      h("div", { class: "hero-s", html: presTotal ? (presTotal - gasto >= 0 ? `Te quedan <b>${money(presTotal - gasto, "PEN", { dash: false })}</b>` : `Te pasaste <b class="neg">${money(gasto - presTotal, "PEN")}</b>`) + " (tu presupuesto + la mitad del compartido)" : "" })));
    // --- Este mes: cada concepto por separado
    const ah = VH.ahorroMes(M, who, mes);
    const usdTxt = (v) => (Math.abs(v) > 0.004 ? " + " + money(v, "USD", { dash: false }) : "");
    out.push(UI.cards(
      UI.card("Ingresos", UI.mcell(p.PEN.ing, "PEN", { dec: 0 }), (p.USD.ing ? "y " + money(p.USD.ing, "USD", { dec: 0 }) + " · " : "") + "Sueldo, CTS, devoluciones de la pareja…") +
      UI.card("Gastos", `<span class="neg">${money(p.PEN.gas, "PEN", { dec: 0, dash: false })}</span>`, (p.USD.gas ? "y " + money(p.USD.gas, "USD", { dec: 0 }) + " · " : "") + "Lo tuyo + tu parte de lo compartido") +
      UI.card("Guardado en ahorro e inversión", UI.mcell(ah.ap.PEN, "PEN", { dec: 0 }), [
        ah.ap.USD > 0.004 ? "y " + money(ah.ap.USD, "USD", { dec: 0 }) : "",
        ah.ret.PEN > 0.004 || ah.ret.USD > 0.004 ? "Sacaste " + [ah.ret.PEN > 0.004 ? money(ah.ret.PEN, "PEN", { dec: 0 }) : "", ah.ret.USD > 0.004 ? money(ah.ret.USD, "USD", { dec: 0 }) : ""].filter(Boolean).join(" + ") + " (ej. para pagar algo)" : "",
        ah.ret.PEN > 0.004 || ah.ret.USD > 0.004 ? "Neto: " + money(ah.PEN, "PEN", { dec: 0 }) + (Math.abs(ah.USD) > 0.004 ? " y " + money(ah.USD, "USD", { dec: 0 }) : "") : "Lo que pasaste a alcancías, Mibanco, Tyba, CTS…",
      ].filter(Boolean).join(" · ")) +
      UI.card(mes === U.ym(M.HOY) ? "Ingresos − gastos (hasta hoy)" : "Ingresos − gastos", UI.mcell(p.PEN.aho, "PEN", { dec: 0 }), ahorroNota(M, who, mes, p.PEN)), "c4"));
    // --- Tu dinero hoy: bancos, ahorro, deudas y total
    out.push(VH.dineroHoy(M, who));
    out.push(VH.deudaHero(M, who, true));
    // presupuesto por categoría (lo personal)
    const filas = p.cats.filter((k) => !k.c.noPresupuesto && (k.pres > 0 || k.per > 0)).sort((a, b) => (b.pres ? b.per / b.pres : b.per ? 9 : 0) - (a.pres ? a.per / a.pres : a.per ? 9 : 0));
    out.push(UI.section(`Tu presupuesto personal <a class="lnk" href="#/presupuesto">Ver todo ›</a>`,
      filas.length ? h("div", { class: "plist" }, ...filas.slice(0, 8).map((k) => presFila(k.c.nombre, k.per, k.pres))) : UI.empty("Aún no hay presupuesto ni gastos personales este mes."),
      UI.note("Solo lo personal. Lo compartido se ve en <a href='#/compartido'>Compartido</a>.")));
    // próximos fijos
    const prox = M.fijos.filter((o) => o.estado === "Sí" && o.proximo && (o.g.para === who || o.g.para === "Compartido") && U.diffDays(o.proximo, M.HOY) <= 10).sort((a, b) => (a.proximo < b.proximo ? -1 : 1));
    if (prox.length) out.push(UI.section(`Cobros fijos de los próximos 10 días <a class="lnk" href="#/fijos">Ver todos ›</a>`,
      h("div", { class: "items" }, ...prox.map((o) => h("a", { href: "#/fijos", class: "item", html: `<div class="it-main"><div class="it-t">${esc(o.g.concepto)}</div><div class="it-s">${U.fdia(o.proximo)} · ${esc(o.g.medio || "")}</div></div><div class="it-r"><div class="it-v">${money(o.g.monto, o.g.moneda)}</div>${o.g.para === "Compartido" ? VH.chip("Compartido") : ""}</div>` })))));
    // cuotas de préstamos y pagos de proyectos que vienen (o vencidos)
    const lim = U.addDays(M.HOY, 15);
    const cuotas = M.prestamos.filter((o) => o.proxima && o.proxima.fecha <= lim).map((o) => ({ f: o.proxima.fecha, t: "🤝 Cuota " + o.proxima.k + " · " + o.nombre, v: money(o.proxima.cuota, o.moneda), href: "#/prestamos?id=" + encodeURIComponent(o.p.id) }))
      .concat(M.planes.filter((o) => o.p.nombre && o.proximo && o.proximo <= lim).map((o) => ({ f: o.proximo, t: "🗓️ " + o.p.nombre, v: money(o.montoProx, o.moneda), href: "#/planes?id=" + encodeURIComponent(o.p.id) })))
      .sort((a, b) => (a.f < b.f ? -1 : 1));
    if (cuotas.length) out.push(UI.section("Préstamos y proyectos: próximos 15 días", h("div", { class: "items" }, ...cuotas.map((c) => h("a", { href: c.href, class: "item",
      html: `<div class="it-main"><div class="it-t">${esc(c.t)}</div><div class="it-s">${c.f < M.HOY ? "<b class='neg'>Vencido</b> · " : ""}${U.fdia(c.f)}</div></div><div class="it-r"><div class="it-v">${c.v}</div></div>` })))));
    // últimos movimientos
    const mios = VH.ordenar(M.movs.filter((x) => x.mes === mes && (x.paraEf === who || x.pagoEf === who || (x.paraEf === "Compartido" && x.m.tipo === "Gasto" && M.parte(x, who))))).slice(0, 8);
    out.push(UI.section(`Últimos movimientos <a class="lnk" href="#/movimientos">Ver todos ›</a>`, VH.movLista(mios, M, { empty: "Nada registrado este mes. Toca + para registrar." })));
    return out;
  }
  function presFila(nombre, gas, pres) {
    const p = pres ? gas / pres : gas > 0 ? 2 : 0;
    return h("div", { class: "prow" }, h("div", { class: "prow-t" }, h("span", null, nombre), h("span", { class: "prow-v", html: `${money(gas, "PEN", { dash: false, dec: 0 })} <small>de ${pres ? money(pres, "PEN", { dec: 0 }) : "S/ 0"}</small>` })),
      h("div", { html: UI.bar(p, pres ? (pres - gas >= 0 ? "quedan " + money(pres - gas, "PEN", { dec: 0 }) : "+" + money(gas - pres, "PEN", { dec: 0 })) : "sin presupuesto") }));
  }
  VH.presFila = presFila;
  // Lo que es de los dos: el depa, sus deudas y sus cuentas en común
  VH.loDeLosDos = (M) => {
    const cs = S().cuentas.filter((c) => c.titular === "Ambos" && !c.archivada);
    const filas = cs.map((c) => ({ c, v: M.saldo(c.nombre) })).filter((o) => Math.abs(o.v) > 0.004);
    const ps = S().prestamos.map((p) => M.prestamoPorId(p.id)).filter((o) => o && o.p.deQuien === "Compartido" && o.proxima);
    const tit = (c) => c.tipo === "Inmueble" ? "Pagado a la inmobiliaria (es parte del depa, no plata disponible)" : c.tipo === "Préstamo" ? "Lo que deben" : c.tipo;
    return UI.section("Lo de los dos: depa y deudas",
      ...filas.map((o) => h("div", { class: "dh-fila" }, h("span", { class: "dh-n" }, o.c.nombre, h("small", null, tit(o.c))), h("span", { class: "dh-v", html: UI.mcell(o.v, o.c.moneda) }))),
      ...ps.map((o) => h("a", { class: "pf-row", href: "#/prestamos?id=" + encodeURIComponent(o.p.id), style: "margin-top:8px" },
        h("div", null, h("b", null, "Próxima cuota: " + o.p.nombre), h("div", { class: "muted", html: esc(`${fdate(o.proxima.fecha)} · cuota ${o.proxima.k} de ${o.rows.length} · interés ${money(o.proxima.int, "PEN")} + capital ${money(o.proxima.cap, "PEN")}`) })),
        h("div", { class: "pf-v", html: "<b>" + money(o.proxima.cuota, "PEN", { dash: false }) + "</b>" }))),
      filas.length || ps.length ? null : UI.empty("No tienen cuentas ni deudas en común."));
  };
  function inicioCompartido(M, mes) {
    const c = M.comp(mes), pr = M.presupuesto(mes, "Compartido"), t = M.presTot(pr);
    const out = [VH.deudaHero(M, App.yo())];
    out.push(UI.cards(UI.card("Gastos compartidos S/", UI.mcell(c.total, "PEN", { dec: 0 }), t.pres ? "de " + money(t.pres, "PEN", { dec: 0 }) + " presupuestado" : "") +
      UI.card("Pagó " + M.P1, UI.mcell(c.pag1, "PEN", { dec: 0 }), "Le toca " + money(c.toca1, "PEN", { dec: 0 })) +
      UI.card("Pagó " + M.P2, UI.mcell(c.pag2, "PEN", { dec: 0 }), "Le toca " + money(c.toca2, "PEN", { dec: 0 })) +
      UI.card("De cuenta común", UI.mcell(c.pagC, "PEN", { dec: 0 })), "c4"));
    const filas = pr.filter((r) => !r.noap && (r.pres > 0 || r.gas > 0));
    out.push(UI.section(`Presupuesto compartido <a class="lnk" href="#/presupuesto?b=Compartido">Editar ›</a>`, filas.length ? h("div", { class: "plist" }, ...filas.map((r) => presFila(r.c.nombre, r.gas, r.pres))) : UI.empty("Sin presupuesto compartido.")));
    out.push(VH.loDeLosDos(M));
    out.push(UI.section(`Libreta: lo último que cambió lo que se deben <a class="lnk" href="#/compartido">Ver todo ›</a>`, V.libretaLista(M, 5)));
    return out;
  }

  // Primera vez: cargar los datos del archivo privado
  V.cargaInicial = () => {
    const inp = h("input", { type: "file", accept: ".json,application/json", hidden: true });
    inp.addEventListener("change", () => {
      const f = inp.files[0]; if (!f) return;
      const r = new FileReader();
      r.onload = () => { try { Store.importAll(r.result); App.render(); UI.toast("✓ Datos cargados: " + Store.S.movimientos.length + " movimientos y " + Store.S.cuentas.length + " cuentas"); } catch (e) { alert(e.message); } };
      r.readAsText(f);
    });
    return h("div", { class: "onboard" }, h("h3", null, "👋 Primera vez: carga sus datos"),
      h("p", { html: "Elige el archivo <b>mis-datos.json</b> (carpeta <i>datos-privados</i> del zip). Trae todo lo del Excel: cuentas, movimientos, presupuestos, gastos fijos, proyectos y préstamos. Se hace <b>una sola vez</b>: después todo vive en la nube y le aparece también a " + esc(App.otro(App.yo())) + "." }),
      h("button", { class: "btn primary big", onclick: () => inp.click() }, "📂 Cargar mis-datos.json"), inp);
  };

  // ------------------------------------------------------------------ MOVIMIENTOS
  App.ui.mov = App.ui.mov || { q: "", mes: null, quien: "", tipo: "", cuenta: "", f: "", lim: 80 };
  V.movimientos = (M) => {
    const F = App.ui.mov;
    const qf = App.query().get("f"); if (qf && App.ui.movQ !== location.hash) { F.f = qf; F.mes = ""; App.ui.movQ = location.hash; }
    if (F.mes === null) F.mes = M.mesSel;
    const meses = [...new Set(M.movs.map((x) => x.mes).filter(Boolean))].sort().reverse();
    const q = (F.q || "").toLowerCase();
    if (F.quien && ![M.P1, M.P2, "Compartido"].includes(F.quien)) F.quien = "";
    const base = VH.ordenar(M.movs).filter((x) => (!F.mes || x.mes === F.mes) && (!F.cuenta || x.m.cuenta === F.cuenta || x.m.destino === F.cuenta) && (!F.tipo || x.m.tipo === F.tipo)
      && (F.f !== "problemas" || x.revisar) && (F.f !== "revisar" || x.m.porRevisar)
      && (!q || [x.m.descripcion, x.m.categoria, x.m.notas, x.m.cuenta, x.m.destino, String(x.m.monto)].some((s) => (s || "").toLowerCase().includes(q))));
    // Pestañas: de quién es cada movimiento (para quién era el gasto / de quién es la cuenta)
    const esComp = (x) => x.paraEf === "Compartido";
    const suParte = (x, w) => esComp(x) && x.m.tipo === "Gasto" && M.parte(x, w) > 0;
    const deQuien = (x, w) => !w ? true : w === "Compartido" ? esComp(x) : x.paraEf === w || (F.conComp && suParte(x, w));
    const rows = base.filter((x) => deQuien(x, F.quien));
    const cuenta = (w) => base.filter((x) => deQuien(x, w)).length;
    const set = (k) => (v) => { F[k] = v; F.lim = 80; App.render(); };
    const sel = (k, opts, ph) => h("select", { class: "fsel" + (F[k] ? " on" : ""), onchange: (e) => set(k)(e.target.value) }, h("option", { value: "" }, ph), ...opts.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return h("option", { value: v, selected: v === F[k] }, l); }));
    const search = h("input", { type: "search", class: "fsearch", placeholder: "🔎 Buscar (descripción, monto…)", value: F.q || "" });
    search.addEventListener("change", (e) => set("q")(e.target.value));
    const nRev = M.movs.filter((x) => x.m.porRevisar).length, nProb = M.movs.filter((x) => x.revisar).length;
    const simb = (cur) => (cur === "PEN" ? "S/" : "US$");
    const W = F.quien;
    // Ingresos sin devoluciones y gastos sin lo que pagan terceros (lo mismo que usa el presupuesto)
    const resumen = ["PEN", "USD"].map((cur) => {
      const rr = base.filter((x) => x.moneda === cur);
      if (W === "Compartido") {
        const cs = rr.filter((x) => esComp(x) && x.m.tipo === "Gasto"), g = sum(cs, (x) => x.montoG);
        return g ? `<span>${simb(cur)}: gastos compartidos <b class="neg">−${U.num(g)}</b> <small>(${esc(M.P1)} ${U.num(sum(cs, (x) => M.parte(x, M.P1)))} · ${esc(M.P2)} ${U.num(sum(cs, (x) => M.parte(x, M.P2)))})</small></span>` : "";
      }
      if (W) {
        const i = sum(rr.filter((x) => x.m.tipo === "Ingreso" && x.paraEf === W), (x) => x.monto);
        const g = sum(rr.filter((x) => x.m.tipo === "Gasto" && x.paraEf === W), (x) => x.montoG);
        const c = sum(rr.filter((x) => suParte(x, W)), (x) => M.parte(x, W));
        return i || g || c ? `<span>${simb(cur)}: ingresos <b class="pos">+${U.num(i)}</b> · gastos propios <b class="neg">−${U.num(g)}</b>${c ? ` · su parte de compartidos <b class="neg">−${U.num(c)}</b>` : ""}</span>` : "";
      }
      const i = sum(rr.filter((x) => x.m.tipo === "Ingreso"), (x) => x.monto), g = sum(rr.filter((x) => x.m.tipo === "Gasto"), (x) => x.montoG);
      return g || i ? `<span>${simb(cur)}: <b class="pos">+${U.num(i)}</b> <b class="neg">−${U.num(g)}</b></span>` : "";
    }).join("");
    const tabs = h("div", { class: "seg mv-tabs" }, ...[["", "Todos"], [M.P1, M.P1], [M.P2, M.P2], ["Compartido", "Compartidos"]].map(([v, l]) =>
      h("button", { type: "button", class: F.quien === v ? "on" : "", onclick: () => set("quien")(v) }, l, h("small", { class: "tab-n" }, String(cuenta(v))))));
    const ayudaTab = !W ? null : W === "Compartido"
      ? h("p", { class: "muted mv-ayuda" }, "Lo de los dos: gastos que se reparten según su regla y movimientos de cuentas en común (depa, préstamo).")
      : h("div", { class: "mv-ayuda" }, h("span", { class: "muted" }, `Lo de ${W}: sus cuentas, ingresos y gastos (aunque los haya pagado el otro). `),
        h("button", { type: "button", class: "fchip" + (F.conComp ? " on" : ""), onclick: () => set("conComp")(!F.conComp) }, F.conComp ? "✓ Incluye su parte de compartidos" : "+ Incluir su parte de compartidos"));
    const vis = rows.slice(0, F.lim);
    return VH.page(null,
      tabs, ayudaTab,
      h("div", { class: "filters" }, search,
        h("div", { class: "frow" },
          sel("mes", meses.map((mm) => [mm, fmonth(mm)]), "Todos los meses"),
          sel("tipo", ["Gasto", "Ingreso", "Transferencia"], "Todo tipo"), sel("cuenta", VH.cuentasNombres(), "Todas las cuentas")),
        h("div", { class: "frow chips" },
          h("button", { class: "fchip" + (F.f === "problemas" ? " on" : ""), onclick: () => set("f")(F.f === "problemas" ? "" : "problemas") }, `⚠ Con problemas (${nProb})`),
          h("button", { class: "fchip" + (F.f === "revisar" ? " on" : ""), onclick: () => set("f")(F.f === "revisar" ? "" : "revisar") }, `📥 Por revisar (${nRev})`),
          nRev ? h("button", { class: "fchip", onclick: () => { if (confirm("¿Aprobar los " + nRev + " movimientos por revisar?")) Store.change((s) => s.movimientos.forEach((m) => (m.porRevisar = false))); } }, "✓ Aprobar todos") : null,
          (F.q || F.tipo || F.cuenta || F.f || F.mes !== M.mesSel) ? h("button", { class: "fchip", onclick: () => { Object.assign(F, { q: "", tipo: "", cuenta: "", f: "", mes: M.mesSel }); App.render(); } }, "✕ Limpiar filtros") : null)),
      h("div", { class: "mv-res", html: `<span>${rows.length} movimientos</span>${resumen}` }),
      VH.movLista(vis, M, { empty: "No hay movimientos con esos filtros.", quien: F.quien }),
      rows.length > vis.length ? h("button", { class: "btn wide", onclick: () => { F.lim += 120; App.render(); } }, `Ver más (${rows.length - vis.length})`) : null);
  };

  // ------------------------------------------------------------------ REGISTRAR / EDITAR MOVIMIENTO
  V.nuevoMovimiento = (M, preset) => V.formMovimiento(M || App.M, null, preset);
  V.formMovimiento = (M, mov, preset) => {
    M = M || App.M;
    UI.infoAbierta = {};
    const nuevo = !mov, yo = App.yo();
    const m = Object.assign({ fecha: U.today(), tipo: "Gasto", categoria: null, descripcion: "", cuenta: null, monto: null, cuotas: null, para: null, pago: null,
      destino: null, recibido: null, pctP1: null, montoP1: null, notas: "", tercero: null, montoTercero: null, devolucionDe: null }, Store.clone(preset || mov || {}));
    m._otro = !U.blank(m.tercero);
    const original = mov;
    delete m.id; delete m.porRevisar; delete m.registradoPor; delete m.registradoEn; delete m.editadoPor;
    if (nuevo && !preset) {
      const ult = S().movimientos.filter((x) => x.registradoPor === yo && x.cuenta).pop();
      const propia = S().cuentas.find((c) => c.titular === yo && c.moneda === "PEN" && ["Banco", "Tarjeta de crédito", "Billetera"].includes(c.tipo));
      m.cuenta = (App.ui.ultCuenta && App.ui.ultCuenta[yo]) || (ult && ult.cuenta) || (propia && propia.nombre) || null;
    }
    m._rep = !blank(m.montoP1) ? "monto" : !blank(m.pctP1) ? "pct" : "regla";
    const P1 = M.P1, P2 = M.P2;
    const titularDe = (cta) => { const c = VH.ctaDe(cta); return !c.titular ? null : c.titular === "Ambos" ? "Compartido" : c.titular; };
    const autoPara = () => (m._rep !== "regla" && m.tipo === "Gasto" ? "Compartido" : titularDe(m.cuenta));
    const efPara = () => m.para || autoPara();
    const otros = () => (M.nombresTerceros || []).slice();
    const esTarjeta = () => VH.ctaDe(m.cuenta).tipo === "Tarjeta de crédito";
    const moneda = () => VH.curOf(m.cuenta) || "PEN";
    const simb = () => (moneda() === "USD" ? "US$" : "S/");
    // categorías frecuentes de esta persona para este tipo
    const frecuentes = () => {
      const c = {}; M.movs.filter((x) => x.m.tipo === m.tipo && x.m.categoria && (x.pagoEf === yo || x.m.registradoPor === yo) && x.m.fecha >= U.addDays(M.HOY, -90)).forEach((x) => (c[x.m.categoria] = (c[x.m.categoria] || 0) + 1));
      return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 6).map((e) => e[0]);
    };
    const preview = h("div", { class: "preview" });
    const pintar = () => {
      const v = n(m.monto), cur = moneda(), lines = [];
      if (m.tipo === "Gasto" && v > 0 && m._otro) {
        const quien = (m.tercero || "").trim() || "esa persona", dev = blank(m.montoTercero) ? v : Math.min(n(m.montoTercero), v), propio = v - dev;
        lines.push(`<b>${esc(quien)}</b> te devolverá ${money(dev, cur, { dash: false })}. Eso no cuenta como gasto tuyo.`);
        if (propio > 0.004) lines.push(`Lo tuyo: ${money(propio, cur, { dash: false })} (cuenta en el presupuesto de <b>${esc(titularDe(m.cuenta) === "Compartido" ? "los dos" : titularDe(m.cuenta) || "")}</b>).`);
        lines.push("Cuando te devuelva, toca <b>Me devolvió</b> en Inicio.");
      } else if (m.tipo === "Gasto" && v > 0) {
        const para = efPara(), pago = m.pago || (titularDe(m.cuenta) === "Compartido" ? "Común" : titularDe(m.cuenta));
        if (para === "Compartido") {
          let p1;
          if (m._rep === "monto" && !blank(m.montoP1)) p1 = n(m.montoP1);
          else if (m._rep === "pct" && !blank(m.pctP1)) p1 = U.r2(v * n(m.pctP1));
          else { const rr = M.reglaPara(m.fecha || M.HOY); const regla = rr ? rr.regla : "50/50";
            const pc = regla === "Fijo" ? (blank(rr.pctP1) ? 0.5 : n(rr.pctP1)) : regla === "Proporcional al ingreso" ? ((M.PM[U.ym(m.fecha)] || {}).pct || 0.5) : 0.5; p1 = U.r2(v * pc); }
          const p2 = v - p1;
          lines.push(`Le toca a <b>${esc(P1)}</b> ${money(p1, cur, { dash: false })} y a <b>${esc(P2)}</b> ${money(p2, cur, { dash: false })}.`);
          if (pago === P1) lines.push(`Pagó ${esc(P1)} → <b>${esc(P2)} le debe ${money(p2, cur, { dash: false })}</b> por esto.`);
          else if (pago === P2) lines.push(`Pagó ${esc(P2)} → <b>${esc(P1)} le debe ${money(p1, cur, { dash: false })}</b> por esto.`);
          else lines.push("Pagado desde una cuenta de los dos: nadie le debe al otro.");
        } else if (para && pago && pago !== "Común" && para !== pago) lines.push(`Lo pagó ${esc(pago)} pero es de ${esc(para)} → <b>${esc(para)} le debe ${money(v, cur, { dash: false })}</b>.`);
        else if (para) lines.push(`Gasto de <b>${esc(para)}</b>.`);
        if (para && para !== "Compartido" && pago && pago !== "Común" && para !== pago) lines.push("Cuando te devuelva, toca <b>Saldar</b> en Compartido.");
        if (n(m.cuotas) > 1) lines.push(`${m.cuotas} cuotas de ${money(v / n(m.cuotas), cur)} (cuenta completo en ${fmonth(U.ym(m.fecha))}).`);
      }
      if (m.tipo === "Ingreso" && m.devolucionDe && v > 0) lines.push(`Es una devolución de <b>${esc(m.devolucionDe)}</b>: baja lo que te debe y no cuenta como ingreso.`);
      if (m.categoria === "Liquidación pareja" && v > 0) {
        const pago = m.pago || titularDe(m.cuenta);
        lines.push(pago === P1 || pago === P2 ? `<b>${esc(pago)}</b> le paga a ${esc(pago === P1 ? P2 : P1)}: se descuenta de lo que le debe.` : "Indica en 'Pagó' quién entrega el dinero.");
      }
      if (m.tipo === "Transferencia" && m.destino && VH.curOf(m.destino) && VH.curOf(m.destino) !== moneda() && n(m.recibido) > 0 && v > 0)
        lines.push(`Tipo de cambio de esta operación: <b>${(moneda() === "USD" ? n(m.recibido) / v : v / n(m.recibido)).toFixed(4)}</b>`);
      preview.innerHTML = lines.map((l) => `<p>${l}</p>`).join("");
      preview.hidden = !lines.length;
    };
    const I = {
      tipo: "<b>Gasto</b>: pagaste algo (compras, servicios, Yape a alguien por algo).<br><b>Ingreso</b>: te entró plata nueva (sueldo, intereses, un regalo, una devolución).<br><b>Transferencia</b>: moviste plata entre tus propias cuentas: pagar la tarjeta, cambiar dólares, mandar a tu ahorro. No es gasto ni ingreso.",
      monto: "Lo que pagaste o recibiste, tal como sale en el banco. Si fue en cuotas con la tarjeta, pon el <b>total</b> de la compra.",
      cuenta: "La cuenta, billetera o tarjeta de donde salió (o a donde entró) la plata. Así el saldo de la app cuadra con el banco.",
      categoria: "En qué se fue la plata (o de dónde vino). Sirve para el presupuesto. Los botones de abajo son las que más usas.",
      descripcion: "Opcional. Algo que te ayude a reconocerlo después: la tienda, la persona, para qué fue.",
      fecha: "El día en que se hizo el pago o llegó la plata (no el día en que lo registras).",
      destino: "La otra cuenta tuya a donde llegó la plata (ej. la tarjeta que pagaste, tu alcancía, tu cuenta en dólares).",
      recibido: "Solo si cambiaste de moneda: cuánto llegó en la otra moneda. Con eso la app saca el tipo de cambio real.",
      para: "<b>¿Para quién era?</b><br>• Tu nombre: era tuyo.<br>• Tu pareja: lo pagaste tú pero era suyo → te lo debe (luego tocan <b>Saldar</b>).<br>• <b>Compartido</b>: era de los dos; se reparte según su regla.<br>• <b>Otra persona</b>: lo pagaste por alguien de fuera (ej. tu mamá) y te lo va a devolver; no cuenta como gasto tuyo.",
      _rep: "Cómo se divide este gasto compartido. <b>Regla</b>: la que tienen configurada (ej. 50/50). <b>Por monto</b> o <b>Por %</b>: si esta vez acordaron otra cosa.",
      tercero: "El nombre de quien te lo va a devolver. Usa siempre el mismo nombre (ej. <b>Mamá</b>) para que la app sume todo lo que te debe.",
      _cuanto: "<b>Todo</b>: era 100% de esa persona (ej. su recibo de luz).<br><b>Solo una parte</b>: una parte era tuya y otra te la cubre (ej. tu seguro, del que tu mamá paga S/ 200).",
      montoTercero: "Cuánto de este pago te devuelve esa persona. El resto queda como gasto tuyo.",
      devolucionDe: "Si esta plata es alguien devolviéndote lo que pagaste por él/ella, elige quién. Así baja lo que te debe y no se cuenta como ingreso.",
      pago: "Solo si el dinero lo puso alguien distinto al dueño de la cuenta (ej. Fiorella te pasó la plata y tú pagaste). Normalmente déjalo vacío.",
      cuotas: "Solo para compras con tarjeta en cuotas <b>sin intereses</b>. Vacío = compra normal.",
      notas: "Cualquier detalle. Si un movimiento repetido es correcto (dos compras iguales el mismo día), escribe <b>OK</b> al inicio.",
    };
    const planAhorro = (x) => (x.tipo === "Transferencia" && x.destino ? S().planes.find((p) => p && p.nombre && (p.cuentasAhorro || []).includes(x.destino) && !(p.cuentasAhorro || []).includes(x.cuenta) && (!U.blank(p.aporteMensual) || p.apartadoNombre)) : null);
    const fields = [
      { key: "tipo", type: "seg", label: "¿Qué pasó?", info: I.tipo, options: [["Gasto", "Gasto"], ["Ingreso", "Ingreso"], ["Transferencia", "Transferencia"]], segCls: "tipo-seg", set: (o, v) => {
        o.tipo = v || "Gasto";
        const ok = VH.catOpts(o.tipo).flatMap((x) => (x.group ? x.items : [x]));
        if (!ok.includes(o.categoria)) o.categoria = null;
        if (o.tipo !== "Transferencia") { o.destino = null; o.recibido = null; }
        if (o.tipo !== "Gasto") { o.cuotas = null; o.pctP1 = null; o.montoP1 = null; o._rep = "regla"; o._otro = false; o.tercero = null; o.montoTercero = null; }
        if (o.tipo !== "Ingreso") o.devolucionDe = null;
      } },
      { key: "monto", type: "money", label: () => "Monto (" + simb() + ")", info: I.monto, cls: "big", live: true, placeholder: "0.00", help: (o) => (o.tipo === "Gasto" && esTarjeta() ? "Si es en cuotas, el monto TOTAL de la compra." : "") },
      { key: "cuenta", type: "select", info: I.cuenta, label: (o) => (o.tipo === "Ingreso" ? "¿A qué cuenta entró?" : o.tipo === "Transferencia" ? "Sale de" : "¿Con qué pagaste?"), options: () => VH.cuentasOpts((c) => c.tipo !== "Inmueble"), placeholder: "Elige la cuenta" },
      { key: "categoria", type: "select", label: "Categoría", info: I.categoria, options: () => VH.catOpts(m.tipo), placeholder: "Elige la categoría" },
      { type: "html", html: (o) => { const fr = frecuentes().filter((c) => c !== o.categoria); return fr.length ? h("div", { class: "quick" }, ...fr.map((c) => h("button", { type: "button", class: "fchip", onclick: () => { o.categoria = c; form.redraw(); pintar(); } }, c))) : ""; } },
      { key: "descripcion", type: "text", label: "Descripción", info: I.descripcion, placeholder: "Ej.: Wong, Uber, luz de mamá…" },
      { key: "fecha", type: "date", label: "Fecha", info: I.fecha },
      { key: "destino", type: "select", label: "Llega a (cuenta destino)", info: I.destino, options: () => VH.cuentasOpts((c) => c.nombre !== m.cuenta), show: (o) => o.tipo === "Transferencia", placeholder: "Elige la cuenta destino" },
      { key: "recibido", type: "money", live: true, info: I.recibido, label: (o) => "Monto recibido (" + (VH.curOf(o.destino) === "USD" ? "US$" : "S/") + ")", show: (o) => o.tipo === "Transferencia" && o.destino && VH.curOf(o.destino) && VH.curOf(o.destino) !== moneda(), help: "Cambio de moneda: cuánto llegó en la otra moneda." },
      { key: "para", type: "seg", info: I.para, label: (o) => (o.tipo === "Ingreso" ? "¿De quién es este ingreso?" : "¿Para quién era?"), show: (o) => o.tipo !== "Transferencia" && o.cuenta,
        options: (o) => [[P1, P1], [P2, P2], ["Compartido", "Compartido"]].concat(m.tipo === "Gasto" ? [["__otro", "Otra persona"]] : []),
        get: () => (m._otro ? "__otro" : efPara()),
        set: (o, v) => {
          if (v === "__otro") { o._otro = true; o.tercero = o.tercero || (otros().length === 1 ? otros()[0] : ""); o.para = null; o._rep = "regla"; o.pctP1 = null; o.montoP1 = null; return; }
          o._otro = false; o.tercero = null; o.montoTercero = null;
          o.para = v === autoPara() && o._rep === "regla" ? null : v; if (v !== "Compartido") { o._rep = "regla"; o.pctP1 = null; o.montoP1 = null; } },
        help: (o) => (o.tipo === "Gasto" && !o._otro ? "Si no tocas nada, es del dueño de la cuenta." : "") },
      { key: "tercero", type: "text", label: "¿Quién te lo devuelve?", info: I.tercero, placeholder: "Ej.: Mamá", show: (o) => o.tipo === "Gasto" && o._otro, live: true },
      { type: "html", html: (o) => (o.tipo === "Gasto" && o._otro && otros().length ? h("div", { class: "quick" }, ...otros().filter((x) => x !== o.tercero).map((x) => h("button", { type: "button", class: "fchip", onclick: () => { o.tercero = x; form.redraw(); pintar(); } }, x))) : "") },
      { key: "_cuanto", type: "seg", label: "¿Cuánto te devuelve?", info: I._cuanto, show: (o) => o.tipo === "Gasto" && o._otro, options: [["todo", "Todo"], ["parte", "Solo una parte"]],
        get: (o) => (blank(o.montoTercero) && !o._parte ? "todo" : "parte"), set: (o, v) => { o._parte = v === "parte"; if (v === "todo") o.montoTercero = null; } },
      { key: "montoTercero", type: "money", live: true, label: () => "¿Cuánto te devuelve? (" + simb() + ")", info: I.montoTercero, show: (o) => o.tipo === "Gasto" && o._otro && (o._parte || !blank(o.montoTercero)), help: "El resto es gasto tuyo." },
      { key: "devolucionDe", type: "select", label: "¿Es una devolución de alguien?", info: I.devolucionDe, placeholder: "No, es un ingreso normal", options: () => otros(), show: (o) => o.tipo === "Ingreso" && (otros().length || o.devolucionDe) },
      { key: "_rep", type: "seg", label: "¿Cómo se reparte?", info: I._rep, show: (o) => o.tipo === "Gasto" && !o._otro && efPara() === "Compartido",
        options: () => { const rr = M.reglaPara(m.fecha || M.HOY); return [["regla", "Regla (" + (rr ? (rr.regla === "Fijo" ? pct(rr.pctP1, 0) + " / " + pct(1 - n(rr.pctP1), 0) : rr.regla) : "50/50") + ")"], ["monto", "Por monto"], ["pct", "Por %"]]; },
        set: (o, v) => { o._rep = v || "regla"; if (v !== "monto") o.montoP1 = null; if (v !== "pct") o.pctP1 = null; if (v !== "regla") o.para = "Compartido"; } },
      { key: "montoP1", type: "money", live: true, label: () => "¿Cuánto le toca a " + P1 + "? (" + simb() + ")", show: (o) => o.tipo === "Gasto" && !o._otro && efPara() === "Compartido" && o._rep === "monto", help: () => "El resto es de " + P2 + "." },
      { key: "pctP1", type: "percent", live: true, label: () => "% que le toca a " + P1, show: (o) => o.tipo === "Gasto" && !o._otro && efPara() === "Compartido" && o._rep === "pct", help: () => "Ej.: 33 → el 67% es de " + P2 + "." },
      { key: "pago", type: "seg", toggle: true, label: "¿Quién entrega el dinero?", show: (o) => o.categoria === "Liquidación pareja", options: () => [[P1, P1], [P2, P2]] },
      { type: "html", html: () => preview },
      { key: "cuotas", type: "number", label: "Cuotas sin intereses", info: I.cuotas, show: (o) => o.tipo === "Gasto" && esTarjeta(), placeholder: "Vacío = compra directa", help: "Solo si compraste en cuotas sin intereses (ej.: 6)." },
      { type: "html", html: (o) => h("details", { class: "more", open: !!(o.pago && o.categoria !== "Liquidación pareja") || !!o.notas || !!o.aportePor || !!o.aporteTipo || !blank(o.aporteApartado) },
        h("summary", null, "Más opciones (quién puso la plata, notas)"),
        UI.form([
          { key: "aportePor", type: "seg", toggle: true, label: "¿De quién es este aporte?", show: (x) => !!planAhorro(x), options: () => [[P1, P1], [P2, P2]],
            help: (x) => "Para el ahorro de " + esc(planAhorro(x).nombre) + ". Sin marcar: del dueño de la cuenta de donde sale (" + esc(VH.ctaDe(x.cuenta).titular || "—") + ")." },
          { key: "aporteTipo", type: "seg", label: "¿Qué tipo de aporte es?", show: (x) => !!planAhorro(x), options: [["mensual", "Ahorro del mes"], ["extra", "Aporte extra"]], get: (x) => x.aporteTipo || "mensual", set: (x, v) => { x.aporteTipo = v === "extra" ? "extra" : null; } },
          { key: "aporteApartado", type: "money", label: (x) => "¿Cuánto de esto es para " + (planAhorro(x).apartadoNombre || "lo apartado") + "?", show: (x) => !!planAhorro(x) && !!planAhorro(x).apartadoNombre,
            help: "Se queda en la cuenta, pero no se cuenta como ahorro del proyecto. Vacío = nada." },
          { key: "pago", type: "seg", toggle: true, label: "¿Puso la plata otra persona?", info: I.pago, show: (x) => x.categoria !== "Liquidación pareja" && x.tipo === "Gasto",
            options: () => [[P1, P1], [P2, P2], ["Común", "Cuenta común"]], help: "Déjalo sin marcar: se toma el dueño de la cuenta." },
          { key: "notas", type: "textarea", label: "Notas", info: I.notas }], o, () => pintar())) },
    ];
    const form = UI.form(fields, m, (k) => { pintar(); if (["cuenta", "tipo", "destino", "para", "_rep", "_cuanto", "devolucionDe"].includes(k)) form.redraw(); });
    pintar();
    const limpiar = (o) => { const x = Object.assign({}, o); delete x._rep; if (!x._otro || x.tipo !== "Gasto") { x.tercero = null; x.montoTercero = null; } else { x.tercero = (x.tercero || "").trim() || null; x.para = null; x.pctP1 = null; x.montoP1 = null; }
      if (!x._parte && x._otro) x.montoTercero = blank(x.montoTercero) ? null : x.montoTercero; if (x.tipo !== "Ingreso") x.devolucionDe = null; delete x._otro; delete x._parte; delete x._cuanto; ["descripcion", "notas"].forEach((k) => { if (x[k] === "") x[k] = null; }); if (x.tipo !== "Transferencia") { x.destino = null; x.recibido = null; }
      ["aportePor", "aporteTipo", "aporteApartado"].forEach((k) => { if (!planAhorro(x) || blank(x[k])) { if (k in x || (original && k in original)) x[k] = null; } }); return x; };
    const validar = (x) => {
      const mm = Object.assign({ id: original ? original.id : -1 }, x);
      const S2 = Object.assign({}, S(), { movimientos: S().movimientos.filter((y) => !original || y.id !== original.id).concat([mm]) });
      const r = Calc.compute(S2).movs.find((z) => z.m === mm).revisar;
      if (r.startsWith("Error")) { alert(r.replace("Error: ", "Falta corregir: ")); return false; }
      if (r.startsWith("Aviso") && !confirm(r + "\n\n¿Guardar igual?")) return false;
      return true;
    };
    const guardar = (otro) => {
      const x = limpiar(m);
      if (!x.cuenta || !x.categoria || !(n(x.monto) > 0) || !x.fecha) { alert("Completa monto, cuenta, categoría y fecha."); return false; }
      if (m._otro && !x.tercero) { alert("Escribe quién te lo devuelve (ej.: Mamá)."); return false; }
      if (m._otro && m._parte && !(n(x.montoTercero) > 0)) { alert("Escribe cuánto te devuelve."); return false; }
      if (!validar(x)) return false;
      const quien = window.Nube && Nube.activa() ? Nube.persona : "";
      App.ui.ultCuenta = Object.assign(App.ui.ultCuenta || {}, { [yo]: x.cuenta });
      Store.change((s) => {
        if (nuevo) s.movimientos.push(Object.assign(x, { id: Store.nextId(), porRevisar: false }, quien ? { registradoPor: quien, registradoEn: new Date().toISOString() } : {}));
        else {
          const actual = s.movimientos.find((y) => y.id === original.id);
          if (!actual) s.movimientos.push(Object.assign(x, { id: Store.nextId(), porRevisar: false }));
          else Object.assign(actual, x, { porRevisar: false }, quien ? { editadoPor: quien } : {});
        }
      });
      UI.toast("✓ Guardado");
      if (otro) setTimeout(() => V.formMovimiento(App.M, null, { fecha: x.fecha, tipo: x.tipo, cuenta: x.cuenta }), 50);
      return true;
    };
    const btns = [];
    if (!nuevo) {
      btns.push({ label: "Borrar", cls: "danger ghost", onclick: () => { if (!confirm("¿Borrar este movimiento?")) return false; Store.change((s) => { const i = s.movimientos.findIndex((y) => y.id === original.id); if (i >= 0) s.movimientos.splice(i, 1); }); UI.toast("Borrado"); } });
      btns.push({ label: "Duplicar", cls: "ghost", onclick: () => { setTimeout(() => V.formMovimiento(App.M, null, Object.assign(limpiar(m), { fecha: U.today() })), 50); } });
    } else btns.push({ label: "Guardar y otro", cls: "ghost", onclick: () => guardar(true) });
    btns.push({ label: original && original.porRevisar ? "Aprobar y guardar" : "Guardar", cls: "primary", onclick: () => guardar(false) });
    const info = !nuevo && (original.registradoPor || original.editadoPor) ? UI.note(`✍ ${esc(original.registradoPor || "")}${original.editadoPor ? " · editado por " + esc(original.editadoPor) : ""}`) : null;
    UI.modal(nuevo ? (preset && preset.categoria === "Liquidación pareja" ? "Saldar deuda" : "Registrar") : "Editar movimiento", h("div", null, form, info), btns, { cls: "mov-form" });
  };

  // ------------------------------------------------------------------ MÁS (menú en el celular)
  V.mas = (M) => VH.page(null,
    ...App.NAV.map(([g, items]) => UI.section(g, h("div", { class: "menu-grid" }, ...items.map(([id, ic, l]) => h("a", { href: "#/" + id, class: "menu-i" + (id === "control" && M.nErrores ? " alerta" : "") }, h("span", { class: "ic" }, ic), h("span", null, l), id === "control" ? h("small", null, M.nErrores ? M.estado : "✓ Todo cuadra") : null))))));

  // ------------------------------------------------------------------ GUÍA
  V.guia = (M) => {
    const P1 = M.P1;
    const P2 = M.P2;
    const casos = [
      ["🛒", "Compraste algo para ti", "<b>+</b> → Gasto → monto → con qué pagaste → categoría.", "Si no tocas '¿Para quién era?', es tuyo."],
      ["💑", "Algo de los dos (mercado, delivery, servicios de la casa)", "Gasto → '¿Para quién era?' = <b>Compartido</b>.", "La app reparte sola y calcula quién le debe a quién."],
      ["🙋", "Pagaste algo de " + P2 + " (o " + P2 + " algo tuyo)", "Gasto desde tu cuenta → '¿Para quién era?' = <b>" + P2 + "</b>.", "Queda que te lo debe. Cuando te devuelva, en Compartido toca <b>Saldar</b>. Para el otro también es su gasto."],
      ["👵", "Pagaste algo de tu mamá u otra persona y te lo devuelve (luz, agua, impuesto)", "Gasto → '¿Para quién era?' = <b>Otra persona</b> → escribe <b>Mamá</b>.", "No cuenta como gasto tuyo. Cuando te devuelva, en Inicio toca <b>Me devolvió</b>."],
      ["🧾", "Una parte es tuya y otra te la cubren (ej. tu seguro, del que tu mamá paga S/ 200)", "Gasto por el total → <b>Otra persona</b> → 'Solo una parte' → 200.", "Solo el resto cuenta como gasto tuyo."],
      ["💳", "Compra con tarjeta en cuotas sin intereses", "Gasto por el monto TOTAL → en 'Cuotas' el número de cuotas.", "En Tarjetas ves las cuotas que vienen."],
      ["🏦", "Pagaste la tarjeta", "Transferencia → Pago de tarjeta → del banco a la tarjeta.", "No es gasto: el gasto se registró al comprar."],
      ["💼", "Cobraste tu sueldo", "Ingreso → Sueldo → tu cuenta sueldo → monto neto.", "Una vez por cada depósito."],
      ["💱", "Cambiaste dólares a soles (o al revés)", "Transferencia → Cambio de moneda → de la cuenta US$ a la de S/ → cuánto llegó.", "Con eso la app sabe el tipo de cambio real."],
      ["↔️", "Plata entre tus cuentas, a tu alcancía o a Tyba", "Transferencia → Entre cuentas / Aporte a inversión.", "No es gasto ni ingreso."],
      ["🤝", "Pagaste la cuota de un préstamo", "Préstamos → el préstamo → <b>Registrar pago de la cuota</b>.", "La app separa sola el interés y el capital."],
      ["🗓️", "Pagaste algo de un proyecto (ej. la inicial del depa)", "Transferencia → Aporte al departamento → a la cuenta del proyecto.", "En Proyectos se marca ✓ ese pago."],
      ["📈", "El banco te pagó intereses", "Ingreso → Intereses y dividendos → la cuenta de ahorros.", "El dato exacto del estado de cuenta."],
      ["❔", "No sabes qué fue", "Gasto u Ingreso → Otros gastos / Otros ingresos.", "Escribe en Notas qué averiguar."],
      ["⚖️", "El saldo no cuadra con el banco", "Gasto u Ingreso → Ajuste de saldo → la diferencia.", "Solo después de buscar el movimiento que falta."],
    ];
    return VH.page("Todo se registra con el botón <b>+</b>. Al registrar, toca el <b>?</b> junto a cada pregunta si no sabes qué poner. Estos son los casos de siempre:",
      UI.section("Cómo usar la app", h("ol", { class: "steps", html: `<li><b>Registra</b> cada gasto, ingreso o transferencia con <b>+</b>: monto, cuenta y categoría. Lo demás es opcional.</li>
<li><b>Cada semana</b> (5 min) mira <a href="#/control">Control</a>: si dice ✓ Todo cuadra, listo.</li>
<li><b>Mira</b> Inicio (lo tuyo), <a href="#/compartido">Compartido</a> (quién le debe a quién) y <a href="#/presupuesto">Presupuesto</a> (cuánto queda).</li>
<li><b>Fin de mes</b>: en <a href="#/saldos">Cuentas</a> anota el saldo que muestra cada banco (✓ Cuadra) y el valor de Tyba en <a href="#/inversiones">Inversiones</a>.</li>` }),
        UI.note("Soles y dólares nunca se mezclan: lo que está en soles se suma en soles y lo que está en dólares en dólares.")),
      UI.section("Casos comunes", h("div", { class: "casos" }, ...casos.map(([ic, t, como, tip]) => h("div", { class: "caso" }, h("div", { class: "caso-ic" }, ic), h("div", null, h("b", null, t), h("p", null, como), h("small", null, tip)))))));
  };

  window.Views = V;
})();
