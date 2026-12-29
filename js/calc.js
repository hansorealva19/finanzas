/* Motor de cálculo: replica las fórmulas del Excel de finanzas en pareja.
   compute(S) devuelve un modelo M con todo lo derivado. Nada aquí toca la pantalla. */
(function () {
  const { n, r2, sum, blank, ym, mIdx, eom, today, addMonths } = U;
  const TOL = 0.005;
  const BANK = ["Banco", "Ahorro / DPF", "Billetera", "Efectivo"];
  const LIQ = ["Banco", "Ahorro / DPF", "Billetera", "Efectivo", "Inversión", "Tarjeta de crédito"]; // "dinero disponible"
  const DEBT = ["Tarjeta de crédito", "Préstamo"];
  const INTERES_CAT = "Intereses y dividendos";
  const PAREJA_G = "Pareja (sin detalle)", PAREJA_I = "De la pareja (sin detalle)";
  const COMP = "Compartido";

  function compute(S) {
    const P1 = S.config.personas.p1, P2 = S.config.personas.p2;
    const HOY = today(), HOYN = mIdx(HOY), mesSel = S.config.mesSel || ym(HOY);
    const M = { S, P1, P2, HOY, mesSel, COMP };
    const acc = {}; S.cuentas.forEach((c) => { if (c.nombre && !acc[c.nombre]) acc[c.nombre] = c; });
    M.acc = acc;
    const gCats = {}; S.categorias.gasto.forEach((c) => (gCats[c.nombre] = c));
    M.gCats = gCats;
    const iCats = new Set(S.categorias.ingreso.map((c) => c.nombre));
    const tCats = new Set(S.categorias.transferencia);
    const catOk = (tipo, cat) => (tipo === "Gasto" ? !!gCats[cat] : tipo === "Ingreso" ? iCats.has(cat) : tipo === "Transferencia" ? tCats.has(cat) : false);
    M.quienes = [COMP, P1, P2];

    // ---------- 1. Movimientos: campos base
    const dupKey = (m) => [m.fecha, m.cuenta, n(m.monto), m.tipo, m.categoria].join("|");
    const dupCount = {};
    S.movimientos.forEach((m) => { const k = dupKey(m); dupCount[k] = (dupCount[k] || 0) + 1; });
    const movs = S.movimientos.map((m, i) => {
      const a = acc[m.cuenta], d = acc[m.destino];
      const x = { m, i };
      x.moneda = m.cuenta ? (a ? a.moneda : "?") : "";
      x.monedaDest = m.destino ? (d ? d.moneda : "?") : "";
      x.mes = ym(m.fecha);
      x.mesN = m.fecha ? mIdx(m.fecha) : 0;
      const gc = m.tipo === "Gasto" ? gCats[m.categoria] : null;
      x.grupo = m.tipo === "Gasto" ? (gc ? gc.grupo : "Sin grupo") : m.tipo === "Ingreso" ? "Ingresos" : m.tipo ? "Transferencias" : "";
      x.esencial = m.tipo === "Gasto" ? !!(gc && gc.esencial) : false;
      x.pagoEf = !m.tipo ? "" : !blank(m.pago) ? m.pago : !a || a.titular === "Ambos" ? "Común" : a.titular;
      const reparto = m.tipo === "Gasto" && (!blank(m.pctP1) || !blank(m.montoP1));
      x.paraEf = !m.tipo ? "" : !blank(m.para) ? m.para : x.pagoEf === "Común" || reparto ? COMP : x.pagoEf;
      x.recibidoEf = m.tipo === "Transferencia" ? (blank(m.recibido) ? n(m.monto) : n(m.recibido)) : 0;
      x.tcOp = "";
      if (m.tipo === "Transferencia" && x.moneda === "PEN" && x.monedaDest === "USD" && n(m.recibido) > 0) x.tcOp = n(m.monto) / n(m.recibido);
      if (m.tipo === "Transferencia" && x.moneda === "USD" && x.monedaDest === "PEN" && n(m.monto) > 0) x.tcOp = n(m.recibido) / n(m.monto);
      x.cuota = m.tipo === "Gasto" && n(m.cuotas) > 1 && n(m.monto) > 0 ? n(m.monto) / n(m.cuotas) : 0;
      x.cuotasPend = x.cuota ? x.cuota * Math.max(0, n(m.cuotas) - Math.max(0, HOYN - x.mesN)) : 0;
      // Pagado por otra persona que lo devuelve (ej. la luz de mamá): esa parte no es gasto propio, es plata que te deben
      x.tercero = m.tipo === "Gasto" && !blank(m.tercero) ? Math.min(blank(m.montoTercero) ? n(m.monto) : n(m.montoTercero), n(m.monto)) : 0;
      x.montoG = m.tipo === "Gasto" ? n(m.monto) - x.tercero : 0;            // parte del gasto que sí es de ustedes
      x.devol = m.tipo === "Ingreso" && !blank(m.devolucionDe) ? n(m.monto) : 0; // devolución: no es ingreso
      x.monto = m.tipo === "Gasto" ? x.montoG : m.tipo === "Ingreso" ? n(m.monto) - x.devol : n(m.monto);
      return x;
    });
    M.movs = movs;
    M.movById = {}; movs.forEach((x) => { if (x.m.id !== undefined) M.movById[x.m.id] = x; });

    // ---------- 2. Reparto proporcional mes a mes (TC real de sus cambios de moneda)
    const months = new Set(movs.filter((x) => x.mes).map((x) => x.mes)); months.add(mesSel);
    const sortedMonths = [...months].sort();
    const firstM = sortedMonths[0], lastM = sortedMonths[sortedMonths.length - 1];
    const cambios = movs.filter((x) => x.m.tipo === "Transferencia" && x.m.categoria === "Cambio de moneda" && x.tcOp !== "");
    const PM = {};
    for (let k = mIdx(firstM + "-01"); k <= mIdx(lastM + "-01"); k++) {
      const mes = U.ymFromIdx(k);
      const inc = (cur, who) => sum(movs.filter((x) => x.m.tipo === "Ingreso" && x.moneda === cur && x.paraEf === who && x.mes === mes), (x) => x.monto);
      const r = { mes, p1PEN: inc("PEN", P1), p1USD: inc("USD", P1), p2PEN: inc("PEN", P2), p2USD: inc("USD", P2) };
      const cm = cambios.filter((x) => x.mes === mes);
      r.usd = sum(cm, (x) => (x.moneda === "USD" ? x.m.monto : x.recibidoEf));
      r.pen = sum(cm, (x) => (x.moneda === "USD" ? x.recibidoEf : x.m.monto));
      r.tc = "";
      if (r.usd > 0) r.tc = r.pen / r.usd;
      else {
        const prev = cambios.filter((x) => x.m.fecha <= eom(mes));
        if (prev.length) {
          const lastD = prev.reduce((a, x) => (x.m.fecha > a ? x.m.fecha : a), "");
          const same = prev.filter((x) => x.m.fecha === lastD);
          r.tc = sum(same, (x) => x.tcOp) / same.length;
        }
      }
      r.eq1 = r.p1PEN + (r.p1USD && r.tc !== "" ? r.p1USD * r.tc : 0);
      r.eq2 = r.p2PEN + (r.p2USD && r.tc !== "" ? r.p2USD * r.tc : 0);
      r.pct = r.p1USD + r.p2USD > 0 && r.tc === "" ? 0.5 : r.eq1 + r.eq2 === 0 ? 0.5 : r.eq1 / (r.eq1 + r.eq2);
      r.base = r.p1PEN + r.p1USD + r.p2PEN + r.p2USD === 0 ? "Sin ingresos: 50/50" : r.p1USD + r.p2USD === 0 ? "Solo ingresos en soles"
        : r.tc === "" ? "Sin cambios registrados: 50/50" : r.usd > 0 ? "TC real de los cambios del mes" : "Último TC real registrado";
      PM[mes] = r;
    }
    M.PM = PM;

    // ---------- 3. Reglas de reparto y partes de cada uno
    const reglas = S.reglasReparto.filter((r) => r.desde && r.regla).slice().sort((a, b) => (a.desde < b.desde ? -1 : 1));
    M.reglaPara = (fecha) => {
      if (!reglas.length) return null;
      let r = null; reglas.forEach((x) => { if (x.desde <= fecha) r = x; });
      return r || reglas[0];
    };
    movs.forEach((x) => {
      const m = x.m;
      x.regla = ""; x.pct = ""; x.parteP1 = ""; x.parteP2 = "";
      const comp = m.tipo === "Gasto" && x.paraEf === COMP;
      if (comp) {
        if (!blank(m.montoP1)) { x.regla = "Acordado (monto)"; x.pct = x.montoG > 0 ? n(m.montoP1) / x.montoG : ""; }
        else if (!blank(m.pctP1)) { x.regla = "Acordado (%)"; x.pct = n(m.pctP1); }
        else {
          const rr = M.reglaPara(m.fecha || HOY);
          x.regla = rr ? rr.regla : "50/50";
          x.pct = x.regla === "Fijo" ? (blank(rr.pctP1) ? 0.5 : n(rr.pctP1)) : x.regla === "Proporcional al ingreso" ? (PM[x.mes] ? PM[x.mes].pct : 0.5) : 0.5;
        }
      }
      if (m.tipo === "Gasto" && x.montoG !== 0) {
        if (comp) { const p1 = !blank(m.montoP1) ? n(m.montoP1) : r2(x.montoG * n(x.pct)); x.parteP1 = p1; x.parteP2 = x.montoG - p1; }
        else { x.parteP1 = x.paraEf === P1 ? x.montoG : 0; x.parteP2 = x.paraEf === P2 ? x.montoG : 0; }
      }
      // efecto en "quién le debe a quién" (+ = P2 le debe a P1)
      x.efecto = 0; x.monedaPareja = x.moneda;
      if (m.tipo === "Gasto" && x.montoG) x.efecto = x.pagoEf === P1 ? n(x.parteP2) : x.pagoEf === P2 ? -n(x.parteP1) : 0;
      if (m.tipo === "Transferencia" && m.categoria === "Liquidación pareja" && n(m.monto)) {
        x.efecto = x.pagoEf === P2 ? -x.recibidoEf : x.pagoEf === P1 ? x.recibidoEf : 0;
        if (x.monedaDest && x.monedaDest !== "?") x.monedaPareja = x.monedaDest;
      }
    });
    M.parte = (x, who) => (who === P1 ? n(x.parteP1) : who === P2 ? n(x.parteP2) : 0);

    // ---------- 4. Revisar (errores y avisos por movimiento, mismo orden que el Excel)
    const validPara = new Set([P1, P2, COMP]), validPago = new Set([P1, P2, "Común"]);
    M.CHECKS = [
      ["Error: faltan datos (fecha, tipo, categoría, cuenta o monto)", "Completa los 5 datos obligatorios."],
      ["Error: la cuenta no existe en Cuentas", "Elige la cuenta de la lista o créala en Cuentas."],
      ["Error: la categoría no corresponde al tipo", "Vuelve a elegir la categoría (depende del tipo)."],
      ["Error: cuenta destino o monto recibido solo van en transferencias", "Borra la cuenta destino / monto recibido o cambia el tipo."],
      ["Error: falta la cuenta destino", "Indica a qué cuenta llegó el dinero."],
      ["Error: la cuenta destino es igual a la de origen", "Corrige la cuenta destino."],
      ["Error: la cuenta destino no existe en Cuentas", "Elige la cuenta destino de la lista."],
      ["Error: cambio de moneda sin monto recibido", "Escribe cuánto llegó en la otra moneda."],
      ["Error: cuotas solo en gastos", "Borra el número de cuotas."],
      ["Error: cuotas solo con tarjeta de crédito", "Cambia la cuenta a la tarjeta o borra las cuotas."],
      ["Error: 'De quién es' no válido", "Elige " + P1 + ", " + P2 + " o Compartido."],
      ["Error: 'Pagó' no válido", "Elige de la lista (¿cambiaste un nombre?)."],
      ["Error: en la liquidación indica quién pagó", "Completa 'Pagó' con quien entregó el dinero."],
      ["Aviso: misma moneda pero monto recibido distinto", "Normal si hubo comisión; si no, revisa."],
      ["Aviso: fecha futura", "Revisa la fecha."],
      ["Error: usa % o monto para el reparto, no los dos", "Borra uno de los dos."],
      ["Error: la parte en monto es mayor que el monto del gasto", "La parte no puede superar el total."],
      ["Error: el reparto (% o monto) solo va en gastos compartidos", "Borra el % / monto, o marca el gasto como Compartido."],
      ["Aviso: ¿duplicado? (misma fecha, cuenta, categoría y monto)", "Si de verdad fueron varias, escribe OK al inicio de Notas."],
      ["Error: 'Otra persona me lo devuelve' solo va en gastos", "Cambia el tipo a Gasto o quita a la otra persona."],
      ["Error: lo que te devuelven es mayor que el gasto", "Corrige cuánto te devuelve la otra persona."],
      ["Error: 'Es una devolución de…' solo va en ingresos", "Cambia el tipo a Ingreso o quita la devolución."],
    ];
    const C = M.CHECKS.map((c) => c[0]);
    movs.forEach((x) => {
      const m = x.m; let r = "";
      const any = ["fecha", "tipo", "categoria", "cuenta", "monto", "destino", "recibido", "cuotas", "para", "pago", "pctP1", "montoP1"].some((k) => !blank(m[k]));
      if (!any) r = "";
      else if (blank(m.fecha) || blank(m.tipo) || blank(m.categoria) || blank(m.cuenta) || blank(m.monto)) r = C[0];
      else if (x.moneda === "?") r = C[1];
      else if (!catOk(m.tipo, m.categoria)) r = C[2];
      else if (m.tipo !== "Transferencia" && (!blank(m.destino) || !blank(m.recibido))) r = C[3];
      else if (m.tipo === "Transferencia" && blank(m.destino)) r = C[4];
      else if (m.tipo === "Transferencia" && m.destino === m.cuenta) r = C[5];
      else if (m.tipo === "Transferencia" && x.monedaDest === "?") r = C[6];
      else if (m.tipo === "Transferencia" && x.monedaDest !== x.moneda && !(n(m.recibido) > 0)) r = C[7];
      else if (n(m.cuotas) > 0 && m.tipo !== "Gasto") r = C[8];
      else if (n(m.cuotas) > 1 && acc[m.cuenta] && acc[m.cuenta].tipo !== "Tarjeta de crédito") r = C[9];
      else if (!blank(m.para) && !validPara.has(m.para)) r = C[10];
      else if (!blank(m.pago) && !validPago.has(m.pago)) r = C[11];
      else if (m.categoria === "Liquidación pareja" && x.pagoEf === "Común") r = C[12];
      else if (m.tipo === "Transferencia" && x.monedaDest === x.moneda && n(m.recibido) > 0 && n(m.recibido) !== n(m.monto)) r = C[13];
      else if (m.fecha > HOY) r = C[14];
      else if (!blank(m.pctP1) && !blank(m.montoP1)) r = C[15];
      else if (!blank(m.montoP1) && n(m.monto) > 0 && n(m.montoP1) > n(m.monto)) r = C[16];
      else if ((!blank(m.pctP1) || !blank(m.montoP1)) && (m.tipo !== "Gasto" || x.paraEf !== COMP)) r = C[17];
      else if (!blank(m.tercero) && m.tipo !== "Gasto") r = C[19];
      else if (!blank(m.tercero) && !blank(m.montoTercero) && n(m.montoTercero) > n(m.monto) + TOL) r = C[20];
      else if (!blank(m.devolucionDe) && m.tipo !== "Ingreso") r = C[21];
      else if (!/^ok/i.test(m.notas || "") && dupCount[dupKey(m)] > 1) r = C[18];
      x.revisar = r;
    });

    // ---------- 5. Saldos por cuenta, valorizaciones y cuadre
    const deltas = {}; Object.keys(acc).forEach((k) => (deltas[k] = []));
    const nMovCta = {};
    movs.forEach((x) => {
      const m = x.m;
      if (acc[m.cuenta] && m.tipo) { deltas[m.cuenta].push({ f: m.fecha || "", d: m.tipo === "Ingreso" ? n(m.monto) : -n(m.monto) }); nMovCta[m.cuenta] = (nMovCta[m.cuenta] || 0) + 1; }
      if (m.tipo === "Transferencia" && acc[m.destino]) { deltas[m.destino].push({ f: m.fecha || "", d: x.recibidoEf }); nMovCta[m.destino] = (nMovCta[m.destino] || 0) + 1; }
    });
    const valsBy = {}; S.valorizaciones.forEach((v) => { if (v.cuenta && v.fecha) (valsBy[v.cuenta] = valsBy[v.cuenta] || []).push(v); });
    M.valsBy = valsBy;
    const A = {};
    S.cuentas.forEach((c) => {
      if (!c.nombre || A[c.nombre]) return;
      const ds = deltas[c.nombre] || [], vs = valsBy[c.nombre] || [];
      const o = { c, nMov: nMovCta[c.nombre] || 0 };
      o.ultVal = vs.length ? vs.reduce((a, v) => (v.fecha > a ? v.fecha : a), "") : "";
      if (o.ultVal) o.saldo = sum(vs.filter((v) => v.fecha === o.ultVal), (v) => v.valor) + sum(ds.filter((e) => e.f > o.ultVal), (e) => e.d);
      else o.saldo = n(c.saldoInicial) + sum(ds, (e) => e.d);
      o.saldoAt = (f) => n(c.saldoInicial) + sum(ds.filter((e) => e.f <= f), (e) => e.d);
      o.calcBanco = ""; o.dif = ""; o.cuadre = "";
      if (!blank(c.saldoBanco)) {
        if (o.ultVal) { o.calcBanco = "—"; o.cuadre = "Se mide por valorización"; }
        else { o.calcBanco = o.saldoAt(c.fechaSaldoBanco || HOY); o.dif = n(c.saldoBanco) - o.calcBanco; o.cuadre = Math.abs(o.dif) < TOL ? "✓ Cuadra" : "✗ No cuadra"; }
      }
      o.sinComprobar = !o.cuadre && !o.ultVal && ["Banco", "Ahorro / DPF", "Billetera", "Tarjeta de crédito"].includes(c.tipo) && (Math.abs(o.saldo) > TOL || o.nMov > 0);
      const tasas = S.tasas.filter((t) => t.cuenta === c.nombre && t.desde && t.desde <= HOY);
      o.tasa = tasas.length ? tasas.reduce((a, t) => (t.desde >= a.desde ? t : a)).tasa : "";
      A[c.nombre] = o;
    });
    const nameCount = {}; S.cuentas.forEach((c) => { if (c.nombre) nameCount[c.nombre] = (nameCount[c.nombre] || 0) + 1; });
    M.cuentaRevisar = (c) => {
      if (!c.nombre) return c.entidad || c.tipo || c.moneda ? "Error: falta el nombre de la cuenta" : "";
      if (nameCount[c.nombre] > 1) return "Error: nombre de cuenta repetido";
      if (!c.tipo || !c.moneda || !c.titular) return "Error: faltan Tipo, Moneda o Titular";
      if (![P1, P2, "Ambos"].includes(c.titular)) return "Error: titular no válido";
      if (DEBT.includes(c.tipo) && n(c.saldoInicial) > 0) return "Aviso: una deuda debería ir en negativo";
      if (c.fechaSaldoInicial && movs.some((x) => (x.m.cuenta === c.nombre || (x.m.tipo === "Transferencia" && x.m.destino === c.nombre)) && x.m.fecha && x.m.fecha <= c.fechaSaldoInicial))
        return "Aviso: hay movimientos con fecha anterior o igual al saldo inicial";
      return "";
    };
    M.A = A;
    M.saldo = (name) => (A[name] ? A[name].saldo : 0);
    const cuentasOk = S.cuentas.filter((c) => c.nombre && A[c.nombre] && A[c.nombre].c === c);
    M.cuentasOk = cuentasOk;
    M.saldoWhere = (f) => sum(cuentasOk.filter(f), (c) => A[c.nombre].saldo);
    M.disponible = (cur, who) => M.saldoWhere((c) => c.moneda === cur && LIQ.includes(c.tipo) && (!who || c.titular === who));

    // ---------- 6. Sumas de movimientos
    M.sumMov = (f, val) => sum(movs.filter(f), val || ((x) => x.monto));
    M.ultimaFecha = movs.reduce((a, x) => (x.m.fecha && x.m.fecha > a ? x.m.fecha : a), "");

    // ---------- 7. Gastos fijos
    const fj = S.gastosFijos;
    M.fijos = fj.map((g) => {
      const o = { g };
      if (!g.concepto || !g.desde) { o.estado = ""; return o; }
      const factor = g.frecuencia === "Anual" ? 12 : 1;
      o.neto = (n(g.monto) - n(g.cubren)) / factor; o.mensual = n(g.monto) / factor;
      if (g.desde > HOY) o.estado = "Futuro";
      else {
        const latest = fj.filter((x) => x.concepto === g.concepto && x.desde && x.desde <= HOY).reduce((a, x) => (x.desde > a ? x.desde : a), "");
        o.estado = g.desde === latest ? (n(g.monto) === 0 ? "Terminado" : "Sí") : "Histórico";
      }
      o.proximo = "";
      if (o.estado === "Sí" && n(g.dia)) {
        const [y, mo, d] = HOY.split("-").map(Number), dia = n(g.dia);
        if (g.frecuencia === "Anual") {
          const mm = +g.desde.slice(5, 7); let cand = U.dateYMD(y, mm, dia); if (cand < HOY) cand = U.dateYMD(y + 1, mm, dia); o.proximo = cand;
        } else o.proximo = d <= dia ? U.dateYMD(y, mo, dia) : U.dateYMD(y, mo + 1, dia);
      }
      return o;
    });
    M.fijoDe = (g) => M.fijos[fj.indexOf(g)] || {};
    M.fijosTot = (cur, tipo, campo = "mensual", para, estados = ["Sí"]) =>
      sum(M.fijos.filter((o) => estados.includes(o.estado) && o.g.moneda === cur && o.g.tipo === tipo && (!para || o.g.para === para)), (o) => o[campo]);
    M.fijosCat = (cat, who) => sum(M.fijos.filter((o) => o.estado === "Sí" && o.g.moneda === "PEN" && o.g.tipo === "Gasto" && o.g.categoria === cat && o.g.para === who), (o) => o.mensual);

    // ---------- 8. Presupuesto (3 bloques: Compartido, P1, P2)
    const keyB = (who) => (who === COMP ? "comp" : who === P1 ? "p1" : "p2");
    M.keyB = keyB;
    M.presupuesto = (mes, who) => S.categorias.gasto.map((c) => {
      const noap = !!c.noPresupuesto;
      const pres = noap ? 0 : n((c.presupuesto || {})[keyB(who)]);
      const gas = M.sumMov((x) => x.m.tipo === "Gasto" && x.m.categoria === c.nombre && x.mes === mes && x.moneda === "PEN" && x.paraEf === who);
      return { c, noap, pres, gas, fijos: M.fijosCat(c.nombre, who), disp: noap ? "" : pres - gas,
        pct: noap ? "No aplica" : pres === 0 ? (gas > 0 ? "Sin presup." : "") : gas / pres };
    });
    M.presTot = (rows) => {
      const ok = rows.filter((r) => !r.noap);
      const pres = sum(ok, (r) => r.pres), gas = sum(ok, (r) => r.gas);
      return { pres, fijos: sum(ok, (r) => r.fijos), gas, disp: pres - gas, pct: pres ? gas / pres : "" };
    };
    M.presCat = (c) => (c.noPresupuesto ? 0 : n(c.presupuesto.comp) + n(c.presupuesto.p1) + n(c.presupuesto.p2));
    M.ingresosEsperados = () => ({ pen: sum(S.categorias.ingreso, (c) => c.esperadoPEN), usd: sum(S.categorias.ingreso, (c) => c.esperadoUSD) });
    M.alcanza = (mes) => {
      const e = M.ingresosEsperados(), pm = PM[mes];
      const tc = pm && pm.tc !== "" ? pm.tc : 0;
      const presTotal = sum(M.quienes, (w) => M.presTot(M.presupuesto(mes, w)).pres);
      const ahorro = M.fijosTot("PEN", "Ahorro", "mensual", null, ["Sí", "Futuro"]);
      const ing = e.pen + e.usd * tc;
      return { pen: e.pen, usd: e.usd, tc, ing, presTotal, ahorro, sobra: ing - presTotal - ahorro };
    };

    // ---------- 9. Fondo de emergencia y metas
    const mesIni = addMonths(mesSel, -6);
    const ess = (cur) => M.sumMov((x) => x.m.tipo === "Gasto" && x.moneda === cur && x.esencial && x.mes >= mesIni && x.mes < mesSel);
    const essPEN = ess("PEN");
    M.fondo = {
      meses: n(S.config.fondo.meses),
      essPEN: essPEN > 0 ? essPEN / 6 : sum(S.categorias.gasto.filter((c) => c.esencial), M.presCat),
      essUSD: ess("USD") / 6,
      metaUSD: n(S.config.fondo.metaUSD),
      tienePEN: M.saldoWhere((c) => c.fondoEmergencia && c.moneda === "PEN"),
      tieneUSD: M.saldoWhere((c) => c.fondoEmergencia && c.moneda === "USD"),
    };
    M.fondo.metaPEN = M.fondo.meses * M.fondo.essPEN;
    M.fondo.mesesCubiertos = M.fondo.essPEN ? M.fondo.tienePEN / M.fondo.essPEN : 0;
    M.fondo.avancePEN = M.fondo.metaPEN ? Math.min(M.fondo.tienePEN / M.fondo.metaPEN, 1) : 0;
    M.fondo.avanceUSD = M.fondo.metaUSD ? Math.min(M.fondo.tieneUSD / M.fondo.metaUSD, 1) : "";
    M.metas = S.metas.map((g) => {
      const o = { g };
      if (!g.nombre) return o;
      if (g.cuenta) { const a = acc[g.cuenta]; o.ahorrado = !a ? "Cuenta no existe" : a.moneda !== g.moneda ? "Moneda distinta" : M.saldo(g.cuenta); }
      else o.ahorrado = n(g.manual);
      const ok = typeof o.ahorrado === "number";
      o.avance = ok && n(g.objetivo) ? Math.min(o.ahorrado / n(g.objetivo), 1) : "";
      o.falta = ok ? Math.max(n(g.objetivo) - o.ahorrado, 0) : "";
      o.meses = g.fecha ? Math.max(mIdx(g.fecha) - HOYN, 0) : "";
      o.mensual = o.falta === "" || o.meses === "" ? "" : o.meses <= 0 ? o.falta : o.falta / o.meses;
      o.estado = !g.moneda ? "Error: falta la moneda" : !ok ? "Error: " + o.ahorrado : o.falta === 0 ? "✓ Lograda" : o.meses === "" ? "En curso" : o.meses <= 0 ? "Vencida" : "En curso";
      return o;
    });
    M.metaDe = (g) => M.metas[S.metas.indexOf(g)] || {};

    // ---------- 10. Planes de pago
    M.planes = S.planes.map((p) => {
      const o = { p };
      if (!p.nombre) return o;
      const a = acc[p.cuentaDestino];
      o.moneda = a ? a.moneda : "?";
      o.pagado = a ? M.saldo(p.cuentaDestino) : 0;
      o.falta = Math.max(n(p.objetivo) - o.pagado, 0);
      o.avance = n(p.objetivo) ? Math.min(o.pagado / n(p.objetivo), 1) : "";
      o.suma = sum(S.planPagos.filter((x) => x.plan === p.nombre), (x) => x.monto);
      o.revisar = !p.cuentaDestino ? "Aviso: elige la cuenta donde se acumula lo pagado" : !a ? "Error: la cuenta destino no existe en Cuentas"
        : o.suma > 0 && Math.abs(o.suma - n(p.objetivo)) > TOL ? "Aviso: los pagos suman distinto al objetivo" : "";
      return o;
    });
    M.planDe = (p) => M.planes[S.planes.indexOf(p)] || {};
    const planPagado = (nombre) => { const o = M.planes.find((x) => x.p.nombre === nombre); return o ? o.pagado : 0; };
    M.planPagos = S.planPagos.map((x) => {
      const o = { x };
      if (!x.plan || !x.fecha) { o.estado = ""; return o; }
      o.acum = sum(S.planPagos.filter((y) => y.plan === x.plan && y.fecha && y.fecha <= x.fecha), (y) => y.monto);
      o.estado = planPagado(x.plan) >= o.acum - TOL ? "✓ Pagado" : x.fecha < HOY ? "Vencido" : "Pendiente";
      o.dias = o.estado === "✓ Pagado" ? "" : U.diffDays(x.fecha, HOY);
      o.saldoFuente = x.fuente ? (acc[x.fuente] ? M.saldo(x.fuente) : "?") : "";
      return o;
    });
    M.pagoDe = (x) => M.planPagos[S.planPagos.indexOf(x)] || {};
    M.planes.forEach((o) => {
      if (!o.p.nombre) return;
      const pend = M.planPagos.filter((y) => y.x.plan === o.p.nombre && y.estado && y.estado !== "✓ Pagado");
      o.pendientes = pend.length;
      o.proximo = pend.length ? pend.reduce((a, y) => (y.x.fecha < a ? y.x.fecha : a), "9999") : "";
      o.montoProx = o.proximo ? sum(pend.filter((y) => y.x.fecha === o.proximo), (y) => y.x.monto) : "";
    });
    M.planes.forEach((o) => {
      if (!o.p.nombre) return;
      const ca = (o.p.cuentasAhorro || []).filter((k) => acc[k] && acc[k].moneda === o.moneda);
      o.guardadoTotal = sum(ca, (k) => M.saldo(k));
      // ----- Aportes de cada uno a las cuentas de ahorro del proyecto (desde aporteDesde)
      const p = o.p, desde = p.aporteDesde || "", enCa = (k) => ca.includes(k);
      const aps = movs.filter((x) => x.m.tipo === "Transferencia" && enCa(x.m.destino) && !enCa(x.m.cuenta) && (!desde || x.mes >= desde));
      o.aportes = aps.map((x) => {
        const quien = x.m.aportePor || (acc[x.m.cuenta] || {}).titular || P1;
        const total = n(x.recibidoEf), apart = Math.min(n(x.m.aporteApartado), total);
        return { x, mes: x.mes, quien, tipo: x.m.aporteTipo === "extra" ? "extra" : "mensual", monto: r2(total - apart), apartado: apart };
      });
      // Lo apartado (ej. la cuota del préstamo de mamá) que está dentro de esas cuentas, menos lo que ya se pagó desde ellas
      const PRESTAMO_CATS = ["Pago a capital (préstamo)", "Intereses y seguros de préstamos"];
      const pagosAp = movs.filter((x) => enCa(x.m.cuenta) && PRESTAMO_CATS.includes(x.m.categoria) && !(x.m.tipo === "Transferencia" && enCa(x.m.destino)) && (!desde || x.mes >= desde));
      o.apartadoPagado = sum(pagosAp, (x) => x.monto);
      o.apartadoEn = Math.max(r2(sum(o.aportes, (a) => a.apartado) - o.apartadoPagado), 0);
      o.guardado = r2(o.guardadoTotal - o.apartadoEn);
      o.mesAportes = (mes) => {
        const r = {};
        [P1, P2].forEach((w) => {
          const mine = o.aportes.filter((a) => a.quien === w && a.mes === mes);
          r[w] = { mensual: sum(mine.filter((a) => a.tipo === "mensual"), (a) => a.monto), extra: sum(mine.filter((a) => a.tipo === "extra"), (a) => a.monto), apartado: sum(mine, (a) => a.apartado),
            totalExtra: sum(o.aportes.filter((a) => a.quien === w && a.tipo === "extra"), (a) => a.monto), totalMensual: sum(o.aportes.filter((a) => a.quien === w && a.tipo === "mensual"), (a) => a.monto) };
        });
        return r;
      };
      o.difGuardado = o.guardado - n(o.falta);
      o.pagosOrden = M.planPagos.filter((y) => y.x.plan === o.p.nombre).sort((a, b) => (a.x.fecha < b.x.fecha ? -1 : 1));
    });
    M.planPorId = (id) => M.planes.find((o) => o.p.id === id);
    const planSel = M.planes.find((o) => o.p.nombre === S.config.planSaldos) || M.planes.find((o) => o.p.nombre && o.p.tipo === "Inmueble") || M.planes.find((o) => o.p.nombre) || { pagado: 0, falta: 0, guardado: 0, p: {} };
    M.depa = { plan: planSel, guardado: n(planSel.guardado),
      inmueble: M.saldoWhere((c) => c.tipo === "Inmueble" && c.moneda === "PEN") };
    M.depa.dif = M.depa.guardado - n(planSel.falta);

    // ---------- 11. Inversiones
    const mesStart = mesSel + "-01", mesEnd = eom(mesSel);
    M.inversiones = S.inversiones.filter(Boolean).map((name) => {
      const c = acc[name], o = { name };
      if (!c) { o.error = "?"; return o; }
      o.entidad = c.entidad; o.moneda = c.moneda; o.titular = c.titular;
      const vs = valsBy[name] || [];
      o.metodo = vs.length ? "Valorización" : "Intereses cobrados";
      const tin = (f) => M.sumMov((x) => x.m.tipo === "Transferencia" && x.m.destino === name && f(x), (x) => x.recibidoEf);
      const tout = (f) => M.sumMov((x) => x.m.tipo === "Transferencia" && x.m.cuenta === name && f(x));
      o.aportes = n(c.saldoInicial) + tin(() => true) - tout(() => true);
      o.valor = M.saldo(name);
      const ints = (f) => M.sumMov((x) => x.m.tipo === "Ingreso" && x.m.cuenta === name && x.m.categoria === INTERES_CAT && f(x));
      o.ganancia = o.metodo === "Valorización" ? o.valor - o.aportes : ints(() => true);
      o.rent = o.aportes > 0 ? o.ganancia / o.aportes : "";
      if (o.metodo === "Intereses cobrados") o.mes = ints((x) => x.mes === mesSel);
      else {
        const ds = vs.filter((v) => v.fecha < mesStart).reduce((a, v) => (v.fecha > a ? v.fecha : a), "");
        const de = vs.filter((v) => v.fecha <= mesEnd).reduce((a, v) => (v.fecha > a ? v.fecha : a), "");
        if (!ds || !de || de < mesStart) o.mes = "Falta valorización";
        else {
          const vAt = (f) => sum(vs.filter((v) => v.fecha === f), (v) => v.valor);
          const between = (x) => x.m.fecha > ds && x.m.fecha <= de;
          o.mes = vAt(de) - vAt(ds) - (tin(between) - tout(between));
        }
      }
      o.tasa = A[name] ? A[name].tasa : "";
      return o;
    });

    // ---------- 12. Tasas
    M.tasas = S.tasas.map((t) => {
      const o = { t };
      const prev = S.tasas.filter((x) => x.cuenta === t.cuenta && x.desde && t.desde && x.desde < t.desde);
      o.anterior = prev.length ? prev.reduce((a, x) => (x.desde > a.desde ? x : a)).tasa : "";
      o.cambio = o.anterior === "" || blank(t.tasa) ? "" : n(t.tasa) - n(o.anterior);
      o.tendencia = o.cambio === "" ? "" : o.cambio > 0 ? "▲ Subió" : o.cambio < 0 ? "▼ Bajó" : "= Igual";
      return o;
    });
    M.tasaDe = (t) => M.tasas[S.tasas.indexOf(t)] || {};

    // ---------- 13. Deudas
    const proxPago = (dia) => { if (!n(dia)) return ""; const [y, mo, d] = HOY.split("-").map(Number); return d <= n(dia) ? U.dateYMD(y, mo, n(dia)) : U.dateYMD(y, mo + 1, n(dia)); };
    M.tarjetas = S.tarjetas.map((t) => {
      const o = { t }, c = acc[t.cuenta];
      if (!t.cuenta) return o;
      o.entidad = c ? c.entidad : "?"; o.moneda = c ? c.moneda : "?"; o.titular = c ? c.titular : "";
      o.deuda = Math.max(-M.saldo(t.cuenta), 0);
      o.cuotas = sum(movs.filter((x) => x.m.cuenta === t.cuenta), (x) => x.cuotasPend);
      o.porPagar = Math.max(o.deuda - o.cuotas, 0);
      o.disponible = n(t.linea) ? Math.max(n(t.linea) - o.deuda, 0) : "";
      o.uso = n(t.linea) ? o.deuda / n(t.linea) : "";
      o.proximo = proxPago(t.diaPago);
      o.revisar = !c ? "Error: la tarjeta no existe en Cuentas" : c.tipo !== "Tarjeta de crédito" ? "Error: la cuenta no es de tipo Tarjeta de crédito" : o.cuotas > o.deuda + TOL ? "Error: cuotas pendientes mayores que la deuda" : "";
      return o;
    });
    M.tarjetaDe = (t) => M.tarjetas[S.tarjetas.indexOf(t)] || {};
    M.compromisoCuotas = [0, 1, 2, 3, 4, 5].map((k) => {
      const mi = HOYN + k, sel = movs.filter((x) => x.cuota > 0 && mi - x.mesN >= 1 && mi - x.mesN <= n(x.m.cuotas));
      return { mes: U.ymFromIdx(mi), n: sel.length, pen: sum(sel.filter((x) => x.moneda === "PEN"), (x) => x.cuota), usd: sum(sel.filter((x) => x.moneda === "USD"), (x) => x.cuota) };
    });
    // Préstamos: cada uno con su cronograma (método francés). Lo pagado sale de los movimientos:
    //  capital = lo que se desembolsó − lo que se debe hoy (la cuenta del préstamo);  intereses = gastos marcados con ese préstamo.
    M.tasaMesPrestamo = (p) => (p.tipoTasa === "Sin interés" || blank(p.tasa) ? 0 : p.tipoTasa === "TNA" ? n(p.tasa) / 12 : Math.pow(1 + n(p.tasa), 1 / 12) - 1);
    M.cronogramaPrestamo = (p) => {
      const i = M.tasaMesPrestamo(p), N = Math.round(n(p.plazo)), P = n(p.monto);
      if (!(P > 0) || !(N > 0) || !p.primeraFecha) return [];
      const cuota = !blank(p.cuota) && n(p.cuota) > 0 ? n(p.cuota) : r2(i === 0 ? P / N : (P * i) / (1 - Math.pow(1 + i, -N)));
      const [y, mo, d0] = p.primeraFecha.split("-").map(Number), dia = n(p.diaPago) || d0;
      const rows = []; let saldo = P, acum = 0;
      for (let k = 1; k <= N && saldo > TOL; k++) {
        const int = r2(saldo * i), cap = k === N ? saldo : Math.min(r2(cuota - int), saldo);
        acum = r2(acum + cap);
        rows.push({ k, fecha: U.dateYMD(y, mo + k - 1, dia), saldo, int, cap, cuota: r2(int + cap), fin: r2(saldo - cap), capAcum: acum });
        saldo = r2(saldo - cap);
      }
      return rows;
    };
    M.prestamos = S.prestamos.map((p) => {
      const o = { p }, c = acc[p.cuenta];
      o.nombre = p.nombre || p.cuenta || "Préstamo";
      o.entidad = c ? c.entidad : ""; o.moneda = c ? c.moneda : "PEN";
      o.deuda = c ? Math.max(-M.saldo(p.cuenta), 0) : 0;
      o.saldo = o.deuda;
      o.desembolsado = c ? Math.max(-n(c.saldoInicial), 0) + M.sumMov((x) => x.m.tipo === "Transferencia" && x.m.cuenta === p.cuenta) : 0;
      o.capitalPagado = Math.max(o.desembolsado - o.deuda, 0);
      o.interesesPagados = M.sumMov((x) => x.m.tipo === "Gasto" && ((p.id && x.m.prestamo === p.id) || x.m.cuenta === p.cuenta));
      o.pagosPor = {}; movs.filter((x) => x.m.tipo === "Transferencia" && x.m.destino === p.cuenta).forEach((x) => (o.pagosPor[x.pagoEf] = (o.pagosPor[x.pagoEf] || 0) + x.recibidoEf));
      const i = M.tasaMesPrestamo(p);
      o.tasaMes = i;
      o.rows = M.cronogramaPrestamo(p);
      o.cuotaFija = o.rows.length ? o.rows[0].cuota : n(p.cuota);
      o.totalInteres = sum(o.rows, (r) => r.int);
      o.rows.forEach((r) => { r.pagada = o.capitalPagado >= r.capAcum - TOL; r.estado = r.pagada ? "✓ Pagada" : r.fecha < HOY ? "Vencida" : "Pendiente"; });
      o.pagadas = o.rows.filter((r) => r.pagada).length;
      o.vencidas = o.rows.filter((r) => r.estado === "Vencida").length;
      o.proxima = o.rows.find((r) => !r.pagada) || null;
      o.proximo = o.proxima ? o.proxima.fecha : proxPago(p.diaPago);
      o.interesMes = o.deuda * i;
      o.meses = "";
      const cu = o.cuotaFija;
      if (o.rows.length) o.meses = o.rows.length - o.pagadas;
      else if (cu > 0) {
        if (o.deuda < TOL) o.meses = 0;
        else if (i === 0) o.meses = Math.ceil(o.deuda / cu);
        else if (i * o.deuda >= cu) o.meses = "No alcanza";
        else o.meses = Math.ceil(-Math.log(1 - (i * o.deuda) / cu) / Math.log(1 + i));
      }
      o.avance = o.desembolsado > 0 ? Math.min(o.capitalPagado / o.desembolsado, 1) : "";
      o.revisar = !p.cuenta ? "Error: elige la cuenta del préstamo" : !c ? "Error: la cuenta no existe en Cuentas" : c.tipo !== "Préstamo" ? "Aviso: la cuenta no es de tipo Préstamo"
        : o.vencidas ? "Aviso: " + o.vencidas + " cuota(s) vencida(s) sin registrar" : "";
      return o;
    });
    M.prestamoDe = (p) => M.prestamos[S.prestamos.indexOf(p)] || {};
    M.prestamoPorId = (id) => M.prestamos.find((o) => o.p.id === id);
    M.deudaTotal = (cur) => -M.saldoWhere((c) => c.moneda === cur && A[c.nombre].saldo < 0);

    // ---------- 14. Pareja y lo compartido
    const inMes = (mes) => (x) => !mes || x.mes === mes;
    M.deuda = (cur, mes) => M.sumMov((x) => x.monedaPareja === cur && inMes(mes)(x), (x) => x.efecto);
    M.deudaMsg = (v) => (Math.abs(v) < TOL ? "Están a mano" : v > 0 ? P2 + " le debe a " + P1 : P1 + " le debe a " + P2);
    M.deudaPara = (v, yo) => { // desde el punto de vista de "yo"
      if (Math.abs(v) < TOL) return { txt: "Están a mano", signo: 0 };
      const otro = yo === P1 ? P2 : P1, s = yo === P1 ? v : -v;
      return s > 0 ? { txt: otro + " te debe", signo: 1 } : { txt: "Le debes a " + otro, signo: -1 };
    };
    M.comp = (mes, cur = "PEN") => {
      const f = (x) => x.m.tipo === "Gasto" && x.moneda === cur && x.paraEf === COMP && inMes(mes)(x);
      return { total: M.sumMov(f), pag1: M.sumMov((x) => f(x) && x.pagoEf === P1), pag2: M.sumMov((x) => f(x) && x.pagoEf === P2),
        pagC: M.sumMov((x) => f(x) && x.pagoEf === "Común"), toca1: M.sumMov(f, (x) => x.parteP1), toca2: M.sumMov(f, (x) => x.parteP2) };
    };
    // Libreta: todo lo que cambia lo que se deben, con el saldo acumulado por moneda
    const lib = movs.filter((x) => Math.abs(n(x.efecto)) > 0).slice().sort((a, b) => (a.m.fecha < b.m.fecha ? -1 : a.m.fecha > b.m.fecha ? 1 : a.i - b.i));
    const run = { PEN: 0, USD: 0 };
    M.libreta = lib.map((x) => { run[x.monedaPareja] = (run[x.monedaPareja] || 0) + x.efecto; return { x, saldo: run[x.monedaPareja] }; }).reverse();
    const cDepa = S.config.pareja.cuentaDepa, cHip = S.config.pareja.cuentaHipoteca;
    M.aportes = (cur, who) => M.sumMov((x) => x.m.tipo === "Transferencia" && x.moneda === cur && x.pagoEf === who && ((cDepa && x.m.destino === cDepa) || (cHip && x.m.destino === cHip)));

    // Lo que deben otras personas (mamá, un amigo…): gastos que pagaron por ellos menos lo que ya devolvieron
    const T = {};
    const tAdd = (persona, acreedor, moneda, v, x) => {
      const k = persona + "|" + acreedor + "|" + moneda;
      const t = T[k] || (T[k] = { persona, acreedor, moneda, saldo: 0, prestado: 0, devuelto: 0, items: [] });
      t.saldo += v; if (v > 0) t.prestado += v; else t.devuelto -= v; t.items.push(x);
    };
    movs.forEach((x) => {
      if (x.tercero > 0) tAdd(String(x.m.tercero).trim(), x.pagoEf === "Común" ? COMP : x.pagoEf, x.moneda, x.tercero, x);
      if (x.devol > 0) tAdd(String(x.m.devolucionDe).trim(), x.paraEf, x.moneda, -x.devol, x);
    });
    M.terceros = Object.values(T).map((t) => Object.assign(t, { saldo: r2(t.saldo) })).sort((a, b) => b.saldo - a.saldo);
    M.tercerosDe = (who) => M.terceros.filter((t) => (!who || t.acreedor === who || t.acreedor === COMP) && Math.abs(t.saldo) > TOL);
    M.nombresTerceros = [...new Set(movs.filter((x) => x.tercero > 0 || x.devol > 0).map((x) => String(x.m.tercero || x.m.devolucionDe).trim()))].sort();

    // ---------- 15. Vista de cada persona
    M.persona = (who, mes) => {
      const r = {};
      ["PEN", "USD"].forEach((cur) => {
        const ing = M.sumMov((x) => x.m.tipo === "Ingreso" && x.moneda === cur && x.paraEf === who && x.mes === mes);
        const gas = M.sumMov((x) => x.m.tipo === "Gasto" && x.moneda === cur && x.mes === mes, (x) => M.parte(x, who));
        r[cur] = { ing, gas, aho: ing - gas, disp: M.disponible(cur, who), deuda: M.deuda(cur) };
      });
      r.cats = S.categorias.gasto.map((c) => {
        const base = (x) => x.m.tipo === "Gasto" && x.m.categoria === c.nombre && x.mes === mes;
        const per = M.sumMov((x) => base(x) && x.moneda === "PEN" && x.paraEf === who, (x) => M.parte(x, who));
        const com = M.sumMov((x) => base(x) && x.moneda === "PEN" && x.paraEf === COMP, (x) => M.parte(x, who));
        const pres = c.noPresupuesto ? 0 : n(c.presupuesto[keyB(who)]);
        return { c, per, com, tot: per + com, pres, disp: pres - per, usd: M.sumMov((x) => base(x) && x.moneda === "USD", (x) => M.parte(x, who)) };
      });
      r.grupos = S.categorias.grupos.map((g) => {
        const cs = r.cats.filter((k) => k.c.grupo === g);
        return { g, tot: sum(cs, (k) => k.tot), pres: sum(cs, (k) => k.pres) + sum(cs, (k) => (k.c.noPresupuesto ? 0 : n(k.c.presupuesto.comp))) / 2 };
      });
      r.ingresos = S.categorias.ingreso.map((c) => ({ c, pen: M.sumMov((x) => x.m.tipo === "Ingreso" && x.m.categoria === c.nombre && x.moneda === "PEN" && x.paraEf === who && x.mes === mes),
        usd: M.sumMov((x) => x.m.tipo === "Ingreso" && x.m.categoria === c.nombre && x.moneda === "USD" && x.paraEf === who && x.mes === mes) }));
      return r;
    };

    // ---------- 16. Resumen de los dos (lo que se pasan entre ustedes no cuenta)
    const esGastoReal = (x) => x.m.tipo === "Gasto" && x.m.categoria !== PAREJA_G;
    const esIngresoReal = (x) => x.m.tipo === "Ingreso" && x.m.categoria !== PAREJA_I;
    M.ingresosMes = (cur, mes) => M.sumMov((x) => esIngresoReal(x) && x.moneda === cur && x.mes === mes);
    M.gastosMes = (cur, mes) => M.sumMov((x) => esGastoReal(x) && x.moneda === cur && x.mes === mes);
    M.gruposMes = (mes) => S.categorias.grupos.map((g) => ({ g,
      gas: M.sumMov((x) => esGastoReal(x) && x.grupo === g && x.moneda === "PEN" && x.mes === mes),
      usd: M.sumMov((x) => esGastoReal(x) && x.grupo === g && x.moneda === "USD" && x.mes === mes),
      pres: sum(S.categorias.gasto.filter((c) => c.grupo === g), M.presCat) }));
    M.topCats = (mes, k = 8) => S.categorias.gasto.filter((c) => c.nombre !== PAREJA_G)
      .map((c) => ({ c: c.nombre, v: M.sumMov((x) => x.m.tipo === "Gasto" && x.m.categoria === c.nombre && x.moneda === "PEN" && x.mes === mes) }))
      .filter((r) => r.v > 0).sort((a, b) => b.v - a.v).slice(0, k);

    // ---------- 17. Hipoteca (simulador, método francés): varias simulaciones, cuotas dobles y pagos a capital
    const pmt = (P, i, N) => (N <= 0 ? P : i === 0 ? P / N : (P * i) / (1 - Math.pow(1 + i, -N)));
    M.simHipoteca = (h, sinExtras) => {
      h = h || {};
      const monto = Math.max(n(h.valor) - n(h.inicial), 0);
      const tem = Math.pow(1 + n(h.tea), 1 / 12) - 1, N = Math.round(n(h.plazoAnios) * 12);
      const dob = h.dobles || {}, dMeses = (dob.meses || []).map(Number);
      // "plan": cuotas dobles del banco (ej. BBVA, julio y diciembre): el plazo NO cambia; la cuota se calcula para 14 pagos al año
      //         y en esos meses se paga 2 veces la cuota (la 2da va toda a capital).  "extra": la 2da cuota es un pago adicional que adelanta capital.
      const plan = !sinExtras && dob.activo && (dob.tipo || "plan") === "plan" && dMeses.length > 0;
      const fechaK = (k) => { if (!h.primeraCuota) return ""; const [y, m, d] = h.primeraCuota.split("-").map(Number); return U.dateYMD(y, m + k - 1, d); };
      const mesDe = (k) => { const f = fechaK(k); return f ? +f.slice(5, 7) : ((k - 1) % 12) + 1; };
      // cuota que deja el saldo P en cero en la cuota N, empezando en la cuota k0 (con pesos 2 en los meses dobles si es "plan")
      const cuotaDesde = (P, k0) => {
        const rest = N - k0 + 1; if (rest <= 0) return P;
        if (!plan) return pmt(P, tem, rest);
        let den = 0; for (let k = k0; k <= N; k++) den += (dMeses.includes(mesDe(k)) ? 2 : 1) * Math.pow(1 + tem, N - k);
        return (P * Math.pow(1 + tem, rest)) / den;
      };
      const cuota0 = N > 0 ? r2(cuotaDesde(monto, 1)) : 0;
      const pre = {}; if (!sinExtras) (h.prepagos || []).forEach((p) => { if (n(p.n)) pre[n(p.n)] = (pre[n(p.n)] || 0) + n(p.monto); });
      const reducirCuota = h.modoPrepago === "cuota";
      const rows = []; let saldo = monto, k = 1, cuota = cuota0;
      while (saldo > TOL && k <= 600 && monto > 0 && N > 0) {
        const fecha = fechaK(k), esDoble = dMeses.includes(mesDe(k));
        const int = r2(saldo * tem);
        const amort = k >= N ? saldo : Math.min(r2(cuota - int), saldo);
        let doble = 0;
        if (plan && esDoble) doble = cuota;
        else if (!sinExtras && dob.activo && !plan && esDoble) doble = !blank(dob.monto) && n(dob.monto) > 0 ? n(dob.monto) : cuota;
        const extra = sinExtras ? 0 : n(h.extraMensual) + (pre[k] || 0);
        const rest = r2(saldo - amort);
        const dobleR = Math.min(doble, rest), extraR = Math.min(extra, r2(rest - dobleR));
        const des = r2(saldo * n(h.desgravamenMensual)), seg = r2((n(h.valor) * n(h.seguroInmuebleAnual)) / 12);
        const fin = r2(rest - dobleR - extraR);
        rows.push({ k, fecha, saldo, int, amort, des, seg, cuota, cuotaMes: r2(int + amort + des + seg), doble: dobleR, prep: extraR, pagoTotal: r2(int + amort + des + seg + dobleR + extraR), fin });
        const adelanto = extraR + (plan ? 0 : dobleR);
        if (reducirCuota && adelanto > 0 && k < N && fin > TOL) cuota = r2(cuotaDesde(fin, k + 1));
        saldo = fin; k++;
      }
      const totInt = sum(rows, (r) => r.int), totSeg = sum(rows, (r) => r.des + r.seg);
      return { h, monto, tem, N, cuota: cuota0, plan, rows, totInt, totSeg, totPagado: sum(rows, (r) => r.pagoTotal), meses: rows.length,
        primera: rows[0] ? rows[0].cuotaMes : 0, ultimaCuota: rows.length ? rows[rows.length - 1].cuota : 0,
        totDobles: sum(rows, (r) => r.doble), totExtra: sum(rows, (r) => r.prep), fin: rows.length ? rows[rows.length - 1].fecha : "" };
    };
    M.hipoteca = (h) => {
      h = h || S.hipotecas[0] || S.config.hipoteca;
      const R = M.simHipoteca(h), B = M.simHipoteca(h, true);
      R.base = B;
      R.ahorroMeses = Math.max(B.meses - R.meses, 0);
      R.ahorroInt = Math.max(B.totInt - R.totInt, 0);
      R.ahorroSeg = Math.max(B.totSeg - R.totSeg, 0);
      return R;
    };

    // ---------- 18. Control (mismos 17 controles del Excel)
    const cnt = (arr, f) => arr.filter(f).length;
    const pmVals = Object.values(PM);
    const c35 = U.addDays(HOY, -35);
    const gastoTot = (cur) => sum(movs.filter((x) => x.m.tipo === "Gasto" && x.moneda === cur), (x) => x.montoG);
    const parteTot = (cur) => sum(movs.filter((x) => x.m.tipo === "Gasto" && x.moneda === cur), (x) => n(x.parteP1) + n(x.parteP2));
    const presBajo = sum(M.quienes, (w) => cnt(M.presupuesto(mesSel, w), (p) => !p.noap && p.pres < p.fijos - TOL));
    M.controles = [
      { k: "E", t: "Errores en movimientos", v: cnt(movs, (x) => x.revisar.startsWith("Error")), tip: "Movimientos → filtro 'Con problemas'.", go: "movimientos?f=problemas" },
      { k: "E", t: "Errores en cuentas", v: cnt(cuentasOk, (c) => M.cuentaRevisar(c).startsWith("Error")), tip: "Cuentas → mira las marcadas en rojo.", go: "cuentas" },
      { k: "E", t: "Cuentas que NO cuadran con el banco", v: cnt(cuentasOk, (c) => A[c.nombre].cuadre === "✗ No cuadra"), tip: "Cuentas → la diferencia es un movimiento que falta o sobra.", go: "cuentas" },
      { k: "E", t: "Errores en reglas de reparto", v: cnt(S.reglasReparto, (r) => (r.regla === "Fijo" && blank(r.pctP1)) || (r.regla && !r.desde) || (r.desde && !r.regla)), tip: "Compartido → Reglas: 'Fijo' sin %, o fila sin fecha / sin regla.", go: "compartido" },
      { k: "E", t: "Errores en tarjetas", v: cnt(M.tarjetas, (o) => (o.revisar || "").startsWith("Error")), tip: "Deudas → tarjetas marcadas.", go: "deudas" },
      { k: "E", t: "Errores en metas", v: cnt(M.metas, (o) => (o.estado || "").startsWith("Error")), tip: "Metas → estado.", go: "metas" },
      { k: "Z", t: "Reparto en soles: partes − gastos (debe ser 0)", v: r2(parteTot("PEN") - gastoTot("PEN")), tip: "Si no es 0, algún gasto tiene 'De quién es' inválido.", go: "movimientos?f=problemas" },
      { k: "Z", t: "Reparto en dólares: partes − gastos (debe ser 0)", v: r2(parteTot("USD") - gastoTot("USD")), tip: "Si no es 0, algún gasto tiene 'De quién es' inválido.", go: "movimientos?f=problemas" },
      { k: "A", t: "Avisos en movimientos (pueden estar bien)", v: cnt(movs, (x) => x.revisar.startsWith("Aviso")), tip: "Posibles duplicados (escribe OK al inicio de Notas), fechas futuras, comisiones.", go: "movimientos?f=problemas" },
      { k: "A", t: "Avisos en cuentas", v: cnt(cuentasOk, (c) => M.cuentaRevisar(c).startsWith("Aviso")), tip: "Ej.: movimientos anteriores al saldo inicial.", go: "cuentas" },
      { k: "A", t: "Meses con ingresos en US$ sin ningún cambio registrado", v: cnt(pmVals, (r) => r.base.startsWith("Sin cambios")), tip: "Registra sus cambios de moneda para que el % proporcional sea exacto.", go: "compartido" },
      { k: "E", t: "Errores en proyectos", v: cnt(M.planes, (o) => (o.revisar || "").startsWith("Error")), tip: "Proyectos → marcados en rojo.", go: "planes" },
      { k: "A", t: "Pagos de proyectos vencidos y no cubiertos", v: cnt(M.planPagos, (o) => o.estado === "Vencido"), tip: "Proyectos → ¿ya pagaste? registra la transferencia, o corrige la fecha.", go: "planes" },
      { k: "A", t: "Avisos en proyectos (falta la cuenta o los pagos no suman el objetivo)", v: cnt(M.planes, (o) => (o.revisar || "").startsWith("Aviso")), tip: "Proyectos → completa la cuenta o ajusta montos y objetivo.", go: "planes" },
      { k: "A", t: "Inversiones sin valor actualizado en más de 35 días", v: cnt(cuentasOk, (c) => c.tipo === "Inversión" && (!A[c.nombre].ultVal || A[c.nombre].ultVal < c35)), tip: "Inversiones → anota el valor de la app (1 vez al mes basta).", go: "inversiones" },
      { k: "A", t: "Categorías con presupuesto menor que sus gastos fijos", v: presBajo, tip: "Presupuesto → sube el presupuesto de esas categorías (salen en naranja).", go: "presupuesto" },
      { k: "A", t: "Cuentas sin comprobar contra el banco", v: cnt(cuentasOk, (c) => A[c.nombre].sinComprobar), tip: "Cuentas → anota el saldo que muestra el banco.", go: "cuentas" },
      { k: "E", t: "Errores en préstamos", v: cnt(M.prestamos, (o) => (o.revisar || "").startsWith("Error")), tip: "Préstamos → revisa la cuenta de cada préstamo.", go: "prestamos" },
      { k: "A", t: "Cuotas de préstamos vencidas sin registrar", v: sum(M.prestamos, (o) => o.vencidas || 0), tip: "Préstamos → registra el pago de la cuota (o corrige la fecha del cronograma).", go: "prestamos" },
      { k: "A", t: "Movimientos importados por revisar", v: cnt(movs, (x) => x.m.porRevisar), tip: "Movimientos → filtro 'Por revisar' y apruébalos.", go: "movimientos?f=revisar" },
    ];
    M.controles.forEach((c) => (c.ok = c.k === "Z" ? Math.abs(c.v) < TOL : c.v === 0));
    M.nErrores = cnt(M.controles, (c) => !c.ok && c.k !== "A");
    M.nAvisos = cnt(M.controles, (c) => !c.ok && c.k === "A");
    M.estado = M.nErrores === 0 ? "✓ Todo cuadra" : "✗ " + M.nErrores + " control(es) por corregir";

    // ---------- 19. Saldos por persona
    M.resumenPersona = (who) => {
      const f = (cur, tipos) => M.saldoWhere((c) => c.titular === who && c.moneda === cur && tipos.includes(c.tipo));
      const o = {};
      ["PEN", "USD"].forEach((cur) => {
        o[cur] = { banco: f(cur, BANK), inv: f(cur, ["Inversión"]), tarj: f(cur, ["Tarjeta de crédito"]), prest: f(cur, ["Préstamo"]), otros: f(cur, ["Otro"]) };
        o[cur].disp = o[cur].banco + o[cur].inv + o[cur].tarj;
      });
      return o;
    };
    return M;
  }

  window.Calc = { compute, BANK, DEBT, LIQ, PAREJA_G, PAREJA_I };
})();
