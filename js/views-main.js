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
    const g = (tit, label) => ({ group: label, items: S().cuentas.filter((c) => c.nombre && c.titular === tit && (!filtro || filtro(c))).map((c) => [c.nombre, c.nombre + " · " + c.moneda]) });
    return [g(VH.P().p1, "De " + VH.P().p1), g(VH.P().p2, "De " + VH.P().p2), g("Ambos", "De los dos")].filter((x) => x.items.length);
  };
  VH.cuentasNombres = () => S().cuentas.filter((c) => c.nombre).map((c) => c.nombre);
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
  VH.movItem = (x, M) => {
    const m = x.m;
    const tit = m.descripcion || m.categoria || "(sin descripción)";
    let sub = esc(m.categoria || "") + " · " + esc(m.cuenta || "");
    if (m.tipo === "Transferencia") sub = esc(m.categoria || "") + " · " + esc(m.cuenta || "") + " → " + esc(m.destino || "") + (x.monedaDest && x.monedaDest !== x.moneda && m.recibido ? " (" + esc(money(m.recibido, x.monedaDest)) + ")" : "");
    const chips = [];
    if (m.tipo === "Gasto" || m.tipo === "Ingreso") {
      const tit2 = (VH.ctaDe(m.cuenta).titular || "");
      if (x.paraEf === "Compartido") chips.push(VH.chip("Compartido", "Compartido" + (x.regla && x.regla !== "50/50" ? " · " + (x.regla.startsWith("Acordado") ? money(x.parteP1, x.moneda) + " / " + money(x.parteP2, x.moneda) : x.regla) : "")));
      else if (x.paraEf !== tit2) chips.push(VH.chip(x.paraEf, "De " + x.paraEf));
    }
    if (m.categoria === "Liquidación pareja") chips.push(VH.chip("Compartido", "Saldar deuda"));
    if (n(m.cuotas) > 1) chips.push(`<span class="badge b-info">${m.cuotas} cuotas</span>`);
    if (m.porRevisar) chips.push(`<span class="badge b-warn">Por revisar</span>`);
    if (x.revisar) chips.push(UI.badge(x.revisar.replace(/^(Error|Aviso): /, (a) => a)));
    return h("button", { type: "button", class: "mv " + (x.revisar.startsWith("Error") ? "err " : "") + "t-" + (m.tipo || "").toLowerCase(), onclick: () => V.formMovimiento(M, m) },
      h("span", { class: "mv-ic" }, VH.icono(x)),
      h("span", { class: "mv-main" }, h("span", { class: "mv-tit" }, tit), h("span", { class: "mv-sub", html: sub }), chips.length ? h("span", { class: "mv-chips", html: chips.join(" ") }) : null),
      h("span", { class: "mv-r", html: VH.montoMov(x) + (m.registradoPor ? `<small>✍ ${esc(m.registradoPor)}</small>` : "") }));
  };
  VH.movLista = (xs, M, opts = {}) => {
    const box = h("div", { class: "mvlist" });
    let last = null;
    xs.forEach((x) => {
      if (opts.agrupar !== false && x.m.fecha !== last) { last = x.m.fecha; box.append(h("div", { class: "mv-dia" }, U.fdia(x.m.fecha))); }
      box.append(VH.movItem(x, M));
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
    if (M.nErrores) kids.push(h("a", { href: "#/control", class: "banner err" }, "✗ Hay " + M.nErrores + " control(es) por corregir: toca para ver qué."));
    return VH.page(ver === yo ? `Hola, <b>${esc(yo)}</b> 👋 Esto es lo tuyo en <b>${fmonth(mes)}</b>.` : `Lo de <b>${esc(ver)}</b> en <b>${fmonth(mes)}</b>.`, ...kids);
  };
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
    out.push(UI.cards(UI.card("Ingresos S/", UI.mcell(p.PEN.ing, "PEN", { dec: 0 })) + UI.card("Ahorro S/", UI.mcell(p.PEN.aho, "PEN", { dec: 0 }), p.PEN.ing ? "Tasa " + pct(p.PEN.aho / p.PEN.ing, 0) : "") +
      UI.card("Dinero disponible S/", UI.mcell(p.PEN.disp, "PEN", { dec: 0 }), "Bancos + inversiones − tarjetas") +
      (p.USD.ing || p.USD.gas || p.USD.disp ? UI.card("Dólares", UI.mcell(p.USD.disp, "USD", { dec: 0 }), "Ingresos " + money(p.USD.ing, "USD", { dec: 0 }) + " · gastos " + money(p.USD.gas, "USD", { dec: 0 }), "usd") : ""), "c4"));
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
  function inicioCompartido(M, mes) {
    const c = M.comp(mes), pr = M.presupuesto(mes, "Compartido"), t = M.presTot(pr);
    const out = [VH.deudaHero(M, App.yo())];
    out.push(UI.cards(UI.card("Gastos compartidos S/", UI.mcell(c.total, "PEN", { dec: 0 }), t.pres ? "de " + money(t.pres, "PEN", { dec: 0 }) + " presupuestado" : "") +
      UI.card("Pagó " + M.P1, UI.mcell(c.pag1, "PEN", { dec: 0 }), "Le toca " + money(c.toca1, "PEN", { dec: 0 })) +
      UI.card("Pagó " + M.P2, UI.mcell(c.pag2, "PEN", { dec: 0 }), "Le toca " + money(c.toca2, "PEN", { dec: 0 })) +
      UI.card("De cuenta común", UI.mcell(c.pagC, "PEN", { dec: 0 })), "c4"));
    const filas = pr.filter((r) => !r.noap && (r.pres > 0 || r.gas > 0));
    out.push(UI.section(`Presupuesto compartido <a class="lnk" href="#/presupuesto?b=Compartido">Editar ›</a>`, filas.length ? h("div", { class: "plist" }, ...filas.map((r) => presFila(r.c.nombre, r.gas, r.pres))) : UI.empty("Sin presupuesto compartido.")));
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
    let rows = VH.ordenar(M.movs).filter((x) => (!F.mes || x.mes === F.mes) && (!F.cuenta || x.m.cuenta === F.cuenta || x.m.destino === F.cuenta) && (!F.tipo || x.m.tipo === F.tipo)
      && (!F.quien || (F.quien === "Compartido" ? x.paraEf === "Compartido" : x.paraEf === F.quien || (x.paraEf === "Compartido" && x.m.tipo === "Gasto" && M.parte(x, F.quien) > 0)))
      && (F.f !== "problemas" || x.revisar) && (F.f !== "revisar" || x.m.porRevisar)
      && (!q || [x.m.descripcion, x.m.categoria, x.m.notas, x.m.cuenta, x.m.destino, String(x.m.monto)].some((s) => (s || "").toLowerCase().includes(q))));
    const set = (k) => (v) => { F[k] = v; F.lim = 80; App.render(); };
    const sel = (k, opts, ph) => h("select", { class: "fsel" + (F[k] ? " on" : ""), onchange: (e) => set(k)(e.target.value) }, h("option", { value: "" }, ph), ...opts.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return h("option", { value: v, selected: v === F[k] }, l); }));
    const search = h("input", { type: "search", class: "fsearch", placeholder: "🔎 Buscar (descripción, monto…)", value: F.q || "" });
    search.addEventListener("change", (e) => set("q")(e.target.value));
    const nRev = M.movs.filter((x) => x.m.porRevisar).length, nProb = M.movs.filter((x) => x.revisar).length;
    const tot = (cur, tipo) => sum(rows.filter((x) => x.moneda === cur && x.m.tipo === tipo), (x) => x.m.monto);
    const resumen = ["PEN", "USD"].map((cur) => { const g = tot(cur, "Gasto"), i = tot(cur, "Ingreso"); return g || i ? `<span>${cur === "PEN" ? "S/" : "US$"}: <b class="pos">+${U.num(i)}</b> <b class="neg">−${U.num(g)}</b></span>` : ""; }).join("");
    const vis = rows.slice(0, F.lim);
    return VH.page(null,
      h("div", { class: "filters" }, search,
        h("div", { class: "frow" },
          sel("mes", meses.map((mm) => [mm, fmonth(mm)]), "Todos los meses"), sel("quien", [M.P1, M.P2, "Compartido"].map((w) => [w, w === "Compartido" ? "Compartido" : "De " + w]), "De todos"),
          sel("tipo", ["Gasto", "Ingreso", "Transferencia"], "Todo tipo"), sel("cuenta", VH.cuentasNombres(), "Todas las cuentas")),
        h("div", { class: "frow chips" },
          h("button", { class: "fchip" + (F.f === "problemas" ? " on" : ""), onclick: () => set("f")(F.f === "problemas" ? "" : "problemas") }, `⚠ Con problemas (${nProb})`),
          h("button", { class: "fchip" + (F.f === "revisar" ? " on" : ""), onclick: () => set("f")(F.f === "revisar" ? "" : "revisar") }, `📥 Por revisar (${nRev})`),
          nRev ? h("button", { class: "fchip", onclick: () => { if (confirm("¿Aprobar los " + nRev + " movimientos por revisar?")) Store.change((s) => s.movimientos.forEach((m) => (m.porRevisar = false))); } }, "✓ Aprobar todos") : null,
          (F.q || F.quien || F.tipo || F.cuenta || F.f || F.mes !== M.mesSel) ? h("button", { class: "fchip", onclick: () => { Object.assign(F, { q: "", quien: "", tipo: "", cuenta: "", f: "", mes: M.mesSel }); App.render(); } }, "✕ Limpiar") : null)),
      h("div", { class: "mv-res", html: `<span>${rows.length} movimientos</span>${resumen}` }),
      VH.movLista(vis, M, { empty: "No hay movimientos con esos filtros." }),
      rows.length > vis.length ? h("button", { class: "btn wide", onclick: () => { F.lim += 120; App.render(); } }, `Ver más (${rows.length - vis.length})`) : null);
  };

  // ------------------------------------------------------------------ REGISTRAR / EDITAR MOVIMIENTO
  V.nuevoMovimiento = (M, preset) => V.formMovimiento(M || App.M, null, preset);
  V.formMovimiento = (M, mov, preset) => {
    M = M || App.M;
    const nuevo = !mov, yo = App.yo();
    const m = Object.assign({ fecha: U.today(), tipo: "Gasto", categoria: null, descripcion: "", cuenta: null, monto: null, cuotas: null, para: null, pago: null,
      destino: null, recibido: null, pctP1: null, montoP1: null, notas: "" }, Store.clone(preset || mov || {}));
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
      if (m.tipo === "Gasto" && v > 0) {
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
        if (n(m.cuotas) > 1) lines.push(`${m.cuotas} cuotas de ${money(v / n(m.cuotas), cur)} (cuenta completo en ${fmonth(U.ym(m.fecha))}).`);
      }
      if (m.categoria === "Liquidación pareja" && v > 0) {
        const pago = m.pago || titularDe(m.cuenta);
        lines.push(pago === P1 || pago === P2 ? `<b>${esc(pago)}</b> le paga a ${esc(pago === P1 ? P2 : P1)}: se descuenta de lo que le debe.` : "Indica en 'Pagó' quién entrega el dinero.");
      }
      if (m.tipo === "Transferencia" && m.destino && VH.curOf(m.destino) && VH.curOf(m.destino) !== moneda() && n(m.recibido) > 0 && v > 0)
        lines.push(`Tipo de cambio de esta operación: <b>${(moneda() === "USD" ? n(m.recibido) / v : v / n(m.recibido)).toFixed(4)}</b>`);
      preview.innerHTML = lines.map((l) => `<p>${l}</p>`).join("");
      preview.hidden = !lines.length;
    };
    const fields = [
      { key: "tipo", type: "seg", options: [["Gasto", "Gasto"], ["Ingreso", "Ingreso"], ["Transferencia", "Transferencia"]], segCls: "tipo-seg", set: (o, v) => {
        o.tipo = v || "Gasto";
        const ok = VH.catOpts(o.tipo).flatMap((x) => (x.group ? x.items : [x]));
        if (!ok.includes(o.categoria)) o.categoria = null;
        if (o.tipo !== "Transferencia") { o.destino = null; o.recibido = null; }
        if (o.tipo !== "Gasto") { o.cuotas = null; o.pctP1 = null; o.montoP1 = null; o._rep = "regla"; }
      } },
      { key: "monto", type: "money", label: () => "Monto (" + simb() + ")", cls: "big", live: true, placeholder: "0.00", help: (o) => (o.tipo === "Gasto" && esTarjeta() ? "Si es en cuotas, el monto TOTAL de la compra." : "") },
      { key: "cuenta", type: "select", label: (o) => (o.tipo === "Ingreso" ? "¿A qué cuenta entró?" : o.tipo === "Transferencia" ? "Sale de" : "¿Con qué pagaste?"), options: () => VH.cuentasOpts((c) => c.tipo !== "Inmueble"), placeholder: "Elige la cuenta" },
      { key: "categoria", type: "select", label: "Categoría", options: () => VH.catOpts(m.tipo), placeholder: "Elige la categoría" },
      { type: "html", html: (o) => { const fr = frecuentes().filter((c) => c !== o.categoria); return fr.length ? h("div", { class: "quick" }, ...fr.map((c) => h("button", { type: "button", class: "fchip", onclick: () => { o.categoria = c; form.redraw(); pintar(); } }, c))) : ""; } },
      { key: "descripcion", type: "text", label: "Descripción", placeholder: "Ej.: Wong, Uber, almuerzo con…" },
      { key: "fecha", type: "date", label: "Fecha" },
      { key: "destino", type: "select", label: "Llega a (cuenta destino)", options: () => VH.cuentasOpts((c) => c.nombre !== m.cuenta), show: (o) => o.tipo === "Transferencia", placeholder: "Elige la cuenta destino" },
      { key: "recibido", type: "money", live: true, label: (o) => "Monto recibido (" + (VH.curOf(o.destino) === "USD" ? "US$" : "S/") + ")", show: (o) => o.tipo === "Transferencia" && o.destino && VH.curOf(o.destino) && VH.curOf(o.destino) !== moneda(), help: "Cambio de moneda: cuánto llegó en la otra moneda." },
      { key: "para", type: "seg", label: (o) => (o.tipo === "Ingreso" ? "¿De quién es este ingreso?" : "¿De quién es este gasto?"), show: (o) => o.tipo !== "Transferencia" && o.cuenta,
        options: () => [[P1, P1], [P2, P2], ["Compartido", "Compartido"]], get: () => efPara(), set: (o, v) => { o.para = v === autoPara() && o._rep === "regla" ? null : v; if (v !== "Compartido") { o._rep = "regla"; o.pctP1 = null; o.montoP1 = null; } },
        help: (o) => (o.tipo === "Gasto" ? "Si no tocas nada, es del dueño de la cuenta. <b>Compartido</b> = de los dos." : "") },
      { key: "_rep", type: "seg", label: "¿Cómo se reparte?", show: (o) => o.tipo === "Gasto" && efPara() === "Compartido",
        options: () => { const rr = M.reglaPara(m.fecha || M.HOY); return [["regla", "Regla (" + (rr ? (rr.regla === "Fijo" ? pct(rr.pctP1, 0) + " / " + pct(1 - n(rr.pctP1), 0) : rr.regla) : "50/50") + ")"], ["monto", "Por monto"], ["pct", "Por %"]]; },
        set: (o, v) => { o._rep = v || "regla"; if (v !== "monto") o.montoP1 = null; if (v !== "pct") o.pctP1 = null; if (v !== "regla") o.para = "Compartido"; } },
      { key: "montoP1", type: "money", live: true, label: () => "¿Cuánto le toca a " + P1 + "? (" + simb() + ")", show: (o) => o.tipo === "Gasto" && efPara() === "Compartido" && o._rep === "monto", help: () => "El resto es de " + P2 + "." },
      { key: "pctP1", type: "percent", live: true, label: () => "% que le toca a " + P1, show: (o) => o.tipo === "Gasto" && efPara() === "Compartido" && o._rep === "pct", help: () => "Ej.: 33 → el 67% es de " + P2 + "." },
      { key: "pago", type: "seg", toggle: true, label: "¿Quién entrega el dinero?", show: (o) => o.categoria === "Liquidación pareja", options: () => [[P1, P1], [P2, P2]] },
      { type: "html", html: () => preview },
      { key: "cuotas", type: "number", label: "Cuotas sin intereses", show: (o) => o.tipo === "Gasto" && esTarjeta(), placeholder: "Vacío = compra directa", help: "Solo si compraste en cuotas sin intereses (ej.: 6)." },
      { type: "html", html: (o) => h("details", { class: "more", open: !!(o.pago && o.categoria !== "Liquidación pareja") || !!o.notas },
        h("summary", null, "Más opciones (quién pagó, notas)"),
        UI.form([
          { key: "pago", type: "seg", toggle: true, label: "¿Pagó otra persona?", show: (x) => x.categoria !== "Liquidación pareja" && x.tipo === "Gasto",
            options: () => [[P1, P1], [P2, P2], ["Común", "Cuenta común"]], help: "Déjalo sin marcar: se toma el dueño de la cuenta. Úsalo solo si lo pagó alguien distinto." },
          { key: "notas", type: "textarea", label: "Notas", help: "Escribe OK al inicio si es un duplicado a propósito." }], o, () => pintar())) },
    ];
    const form = UI.form(fields, m, (k) => { pintar(); if (k === "cuenta" || k === "tipo" || k === "destino" || k === "para" || k === "_rep") form.redraw(); });
    pintar();
    const limpiar = (o) => { const x = Object.assign({}, o); delete x._rep; ["descripcion", "notas"].forEach((k) => { if (x[k] === "") x[k] = null; }); if (x.tipo !== "Transferencia") { x.destino = null; x.recibido = null; } return x; };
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
    const casos = [
      ["🛒", "Compra, o Yape/Plin a una persona", "Gasto · la categoría que corresponda · la cuenta o tarjeta con que pagaste.", "Si no tocas '¿De quién es?', es tuyo. Yape/Plin sin detalle → 'Otros gastos'."],
      ["💳", "Compra con tarjeta en cuotas sin intereses", "Gasto · monto TOTAL · en 'Cuotas' el número de cuotas.", "Cuenta completo en el mes de compra; en Tarjetas ves las cuotas que vienen."],
      ["💑", "Gasto de los dos, mitad y mitad", "Gasto desde la cuenta de quien pagó · ¿De quién es? = Compartido.", "La app calcula sola quién le debe a quién."],
      ["🤝", "Gasto de los dos con otro acuerdo (60: " + P1 + " 20, la otra parte 40)", "Gasto 60 · Compartido · ¿Cómo se reparte? = Por monto → 20.", "O 'Por %' (ej. 33%). Queda anotado en ese gasto."],
      ["💸", "Saldar lo que se deben", "En Compartido toca 'Saldar' (o Transferencia → Liquidación pareja, de la cuenta de quien paga a la de quien recibe).", "Se puede pagar soles con dólares: pon el monto recibido."],
      ["🔁", "Plata que se pasan sin que sea deuda", "Quien da: Gasto 'Pareja (sin detalle)'. Quien recibe: Ingreso 'De la pareja (sin detalle)'.", "En el Resumen de los dos no cuenta (se anula)."],
      ["💼", "Cobraste tu sueldo", "Ingreso · Sueldo · tu cuenta sueldo · monto neto.", "Una vez por cada depósito, con la fecha real."],
      ["↩️", "Te devuelven algo que pagaste por otra persona", "Ingreso · Reembolsos · la cuenta donde llegó.", "Ej.: servicios que pagas y te reembolsan."],
      ["🏦", "Pagaste la tarjeta", "Transferencia · Pago de tarjeta · del banco → a la tarjeta.", "No es gasto: el gasto se registró al comprar."],
      ["💱", "Cambiaste dólares a soles (Tkambio, cambista…)", "Transferencia · Cambio de moneda · de la cuenta US$ → a la cuenta S/ · monto recibido = soles que llegaron.", "Guarda tu tipo de cambio real."],
      ["↔️", "Plata entre tus cuentas o a la alcancía", "Transferencia · Entre cuentas / Aporte a inversión / ahorro.", "No es gasto ni ingreso."],
      ["📈", "El banco te pagó intereses", "Ingreso · Intereses y dividendos · la cuenta de ahorros.", "El dato exacto del estado de cuenta."],
      ["🌱", "Aporte a Tyba", "Transferencia · Aporte a inversión / ahorro · al Tyba.", "A fin de mes anota su valor en Inversiones."],
      ["🤝", "Pagaste la cuota de un préstamo", "Préstamos → el préstamo → 'Registrar pago de la cuota'.", "La app separa el interés (Gasto) y el capital (Transferencia a la cuenta del préstamo) según el cronograma."],
      ["🗓️", "Pagaste algo de un proyecto (ej. la inicial del depa)", "Transferencia · Aporte al departamento · de tu banco → a la cuenta del proyecto.", "En Proyectos se marca ✓ el pago del cronograma."],
      ["❔", "No sabes qué fue", "Gasto u Ingreso · Otros gastos / Otros ingresos.", "Escribe en Notas qué averiguar."],
      ["⚖️", "El saldo no cuadra con el banco", "Gasto u Ingreso · Ajuste de saldo (−)/(+) · la diferencia.", "Solo después de buscar el movimiento que falta."],
    ];
    return VH.page("Todo se registra con el botón <b>+</b>. Estos son los casos de siempre:",
      UI.section("Cómo usar la app", h("ol", { class: "steps", html: `<li><b>Registra</b> cada gasto, ingreso o transferencia con <b>+</b>: monto, cuenta y categoría. Lo demás es opcional.</li>
<li><b>Cada semana</b> (5 min) mira <a href="#/control">Control</a>: si dice ✓ Todo cuadra, listo.</li>
<li><b>Mira</b> Inicio (lo tuyo), <a href="#/compartido">Compartido</a> (quién le debe a quién) y <a href="#/presupuesto">Presupuesto</a> (cuánto queda).</li>
<li><b>Fin de mes</b>: en <a href="#/saldos">Cuentas</a> anota el saldo que muestra cada banco (✓ Cuadra) y el valor de Tyba en <a href="#/inversiones">Inversiones</a>.</li>` }),
        UI.note("Soles y dólares nunca se mezclan: lo que está en soles se suma en soles y lo que está en dólares en dólares.")),
      UI.section("Casos comunes", h("div", { class: "casos" }, ...casos.map(([ic, t, como, tip]) => h("div", { class: "caso" }, h("div", { class: "caso-ic" }, ic), h("div", null, h("b", null, t), h("p", null, como), h("small", null, tip)))))));
  };

  window.Views = V;
})();
