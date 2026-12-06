/* "Descargar Excel": una foto de todo (datos + lo calculado) en un .xlsx. Usa SheetJS (se carga solo al descargar). */
(function () {
  const { n, r2, fdate } = U;
  const Excel = {};
  const cargar = () => new Promise((ok, err) => {
    if (window.XLSX) return ok();
    const s = document.createElement("script"); s.src = "js/vendor/xlsx.full.min.js"; s.onload = ok; s.onerror = () => err(new Error("No se pudo cargar la librería de Excel (¿sin internet la primera vez?)."));
    document.head.append(s);
  });
  const fecha = (s) => { if (!s) return null; const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d || 1); };
  // cols: [encabezado, getter, tipo ('t' texto, 'm' monto, 'p' %, 'd' fecha, 'n' número, 'x' tc), ancho]
  function hoja(wb, nombre, cols, rows, arriba) {
    const pre = arriba || [];
    const aoa = pre.concat([cols.map((c) => c[0])]).concat(rows.map((r) => cols.map((c) => {
      let v = c[1](r);
      if (v === undefined || v === "" || (typeof v === "number" && isNaN(v))) return null;
      if (c[2] === "d") return fecha(v);
      if ((c[2] === "m" || c[2] === "p") && typeof v === "number") return c[2] === "m" ? r2(v) : Math.round(v * 10000) / 10000;
      return v;
    })));
    const ws = XLSX.utils.aoa_to_sheet(aoa, { cellDates: true });
    const h0 = pre.length;
    cols.forEach((c, j) => {
      for (let i = h0 + 1; i < aoa.length; i++) {
        const cell = ws[XLSX.utils.encode_cell({ r: i, c: j })]; if (!cell) continue;
        if (c[2] === "d") cell.z = "dd/mm/yyyy";
        else if (c[2] === "m" && cell.t === "n") cell.z = "#,##0.00";
        else if (c[2] === "p" && cell.t === "n") cell.z = "0.0%";
        else if (c[2] === "x" && cell.t === "n") cell.z = "0.0000";
      }
    });
    ws["!cols"] = cols.map((c) => ({ wch: c[3] || Math.max(10, Math.min(40, String(c[0]).length + 2)) }));
    ws["!autofilter"] = { ref: XLSX.utils.encode_range({ s: { r: h0, c: 0 }, e: { r: Math.max(h0, aoa.length - 1), c: cols.length - 1 } }) };
    if (h0 === 0) ws["!freeze"] = { xSplit: 0, ySplit: 1 };
    XLSX.utils.book_append_sheet(wb, ws, nombre.slice(0, 31));
  }

  Excel.libro = function (M) {
    const S = Store.S, P1 = M.P1, P2 = M.P2, mes = M.mesSel;
    const wb = XLSX.utils.book_new();
    wb.Props = { Title: "Finanzas de " + P1 + " y " + P2, Author: "App de finanzas", CreatedDate: new Date() };
    // LEEME
    const leeme = [["Finanzas de " + P1 + " y " + P2], ["Descargado el " + fdate(U.today()) + " desde la app. Mes del resumen y presupuesto: " + U.fmonth(mes) + "."],
      ["Es una foto: los cambios se hacen en la app. Soles y dólares nunca se suman entre sí."], ["Estado del control: " + M.estado], [],
      ["Hoja", "Qué tiene"], ["Resumen", "Números del mes para cada uno, lo compartido y los dos juntos"], ["Movimientos", "Todo lo registrado, con lo que calcula la app (de quién es, partes, efecto en la deuda, revisar)"],
      ["Cuentas", "Saldos actuales y cuadre con el banco"], ["Presupuesto", "Los tres bloques del mes: presupuesto, fijos, gastado y disponible"], ["Ingresos esperados", "Plan de ingresos"],
      ["Gastos fijos", "Con historial y estado"], ["Compartido", "Quién le debe a quién y la libreta"], ["Planes / Pagos de planes", "Proyectos y sus pagos"], ["Préstamos / Cron.", "Cada préstamo y su cronograma"],
      ["Tarjetas, Préstamos, Inversiones, Valores, Tasas, Metas, Reglas, Control", "El resto de la app"]];
    const wl = XLSX.utils.aoa_to_sheet(leeme); wl["!cols"] = [{ wch: 30 }, { wch: 90 }]; XLSX.utils.book_append_sheet(wb, wl, "Léeme");
    // Resumen
    const res = [];
    [P1, P2].forEach((w) => { const p = M.persona(w, mes), pr = M.presTot(M.presupuesto(mes, w));
      ["PEN", "USD"].forEach((cur) => { res.push([w, cur === "PEN" ? "S/" : "US$", p[cur].ing, p[cur].gas, p[cur].aho, p[cur].disp, cur === "PEN" ? pr.pres : null, cur === "PEN" ? pr.disp : null]); }); });
    const pc = M.presTot(M.presupuesto(mes, "Compartido")), c = M.comp(mes);
    res.push(["Compartido", "S/", null, c.total, null, M.disponible("PEN", "Ambos"), pc.pres, pc.disp]);
    ["PEN", "USD"].forEach((cur) => res.push(["Los dos (sin lo que se pasan entre ustedes)", cur === "PEN" ? "S/" : "US$", M.ingresosMes(cur, mes), M.gastosMes(cur, mes), M.ingresosMes(cur, mes) - M.gastosMes(cur, mes), M.disponible(cur), null, null]));
    const al = M.alcanza(mes);
    const deu = ["PEN", "USD"].map((cur) => [M.deudaMsg(M.deuda(cur)), Math.abs(M.deuda(cur))]);
    hoja(wb, "Resumen", [["Quién", (r) => r[0], "t", 42], ["Moneda", (r) => r[1], "t", 8], ["Ingresos", (r) => r[2], "m", 14], ["Gastos", (r) => r[3], "m", 14], ["Ahorro", (r) => r[4], "m", 14],
      ["Dinero disponible", (r) => r[5], "m", 16], ["Presupuesto S/", (r) => r[6], "m", 14], ["Presupuesto disponible S/", (r) => r[7], "m", 18]], res,
      [["Resumen de " + U.fmonth(mes)], ["Entre ustedes (S/): " + deu[0][0] + (deu[0][1] > 0.005 ? " S/ " + U.num(deu[0][1]) : "") + "  ·  (US$): " + deu[1][0] + (deu[1][1] > 0.005 ? " US$ " + U.num(deu[1][1]) : "")],
        ["¿Alcanza el sueldo? Ingresos esperados ≈ S/ " + U.num(al.ing, 0) + " − presupuesto S/ " + U.num(al.presTotal, 0) + " − ahorro S/ " + U.num(al.ahorro, 0) + " = " + (al.sobra >= 0 ? "sobran" : "FALTAN") + " S/ " + U.num(Math.abs(al.sobra), 0) + " al mes"], []]);
    // Movimientos
    hoja(wb, "Movimientos", [["Fecha", (x) => x.m.fecha, "d", 11], ["Tipo", (x) => x.m.tipo, "t", 13], ["Categoría", (x) => x.m.categoria, "t", 26], ["Descripción", (x) => x.m.descripcion, "t", 32],
      ["Cuenta", (x) => x.m.cuenta, "t", 24], ["Monto", (x) => n(x.m.monto), "m", 12], ["Moneda", (x) => x.moneda, "t", 8], ["Cuotas", (x) => x.m.cuotas, "n", 7],
      ["De quién es (anotado)", (x) => x.m.para, "t", 14], ["De quién es (efectivo)", (x) => x.paraEf, "t", 14], ["Pagó", (x) => x.pagoEf, "t", 10],
      ["Cuenta destino", (x) => x.m.destino, "t", 24], ["Monto recibido", (x) => (x.m.tipo === "Transferencia" ? x.recibidoEf : null), "m", 12], ["TC operación", (x) => x.tcOp, "x", 10],
      ["% " + P1 + " (anotado)", (x) => x.m.pctP1, "p", 10], ["Parte " + P1 + " en monto (anotado)", (x) => x.m.montoP1, "m", 12], ["Regla", (x) => x.regla, "t", 16],
      ["Parte " + P1, (x) => x.parteP1, "m", 11], ["Parte " + P2, (x) => x.parteP2, "m", 11], ["Efecto pareja (+ = " + P2 + " debe)", (x) => x.efecto || null, "m", 14],
      ["Te lo devuelve", (x) => x.m.tercero || "", "t", 14], ["Monto que devuelve", (x) => x.tercero || "", "m", 12], ["Devolución de", (x) => x.m.devolucionDe || "", "t", 14], ["Revisar", (x) => x.revisar, "t", 30], ["Notas", (x) => x.m.notas, "t", 40], ["Registrado por", (x) => x.m.registradoPor, "t", 10], ["Mes", (x) => x.mes, "t", 8], ["Grupo", (x) => x.grupo, "t", 16]],
      M.movs.slice().sort((a, b) => (a.m.fecha < b.m.fecha ? -1 : a.m.fecha > b.m.fecha ? 1 : a.i - b.i)));
    // Cuentas
    hoja(wb, "Cuentas", [["Cuenta", (c) => c.nombre, "t", 28], ["Entidad", (c) => c.entidad, "t", 18], ["Tipo", (c) => c.tipo, "t", 16], ["Moneda", (c) => c.moneda, "t", 8], ["Titular", (c) => c.titular, "t", 10],
      ["Uso", (c) => c.uso, "t", 12], ["Saldo inicial", (c) => c.saldoInicial, "m", 13], ["Saldo inicial al", (c) => c.fechaSaldoInicial, "d", 11], ["Fondo de emergencia", (c) => (c.fondoEmergencia ? "Sí" : ""), "t", 8],
      ["Saldo actual", (c) => M.A[c.nombre].saldo, "m", 13], ["Saldo según el banco", (c) => c.saldoBanco, "m", 13], ["Fecha de ese saldo", (c) => c.fechaSaldoBanco, "d", 11],
      ["Calculado a esa fecha", (c) => (typeof M.A[c.nombre].calcBanco === "number" ? M.A[c.nombre].calcBanco : null), "m", 13], ["Diferencia", (c) => M.A[c.nombre].dif, "m", 11],
      ["Cuadre", (c) => M.A[c.nombre].cuadre, "t", 14], ["Última valorización", (c) => M.A[c.nombre].ultVal, "d", 11], ["Revisar", (c) => M.cuentaRevisar(c), "t", 30], ["Notas", (c) => c.notas, "t", 50]], M.cuentasOk);
    // Presupuesto
    const B = M.quienes.map((w) => M.presupuesto(mes, w));
    const pcols = [["Categoría", (i) => S.categorias.gasto[i].nombre, "t", 30], ["Grupo", (i) => S.categorias.gasto[i].grupo, "t", 16], ["Esencial", (i) => (S.categorias.gasto[i].esencial ? "Sí" : ""), "t", 8]];
    M.quienes.forEach((w, k) => { const L = w === "Compartido" ? "Compartido" : w;
      pcols.push([L + " · presupuesto", (i) => (B[k][i].noap ? "No aplica" : B[k][i].pres), "m", 13], [L + " · fijos", (i) => B[k][i].fijos, "m", 11], [L + " · gastado", (i) => B[k][i].gas, "m", 12], [L + " · disponible", (i) => B[k][i].disp, "m", 12]); });
    pcols.push(["Total presupuesto", (i) => M.presCat(S.categorias.gasto[i]), "m", 13], ["Gastado US$ (aparte)", (i) => M.sumMov((x) => x.m.tipo === "Gasto" && x.m.categoria === S.categorias.gasto[i].nombre && x.mes === mes && x.moneda === "USD"), "m", 12]);
    hoja(wb, "Presupuesto", pcols, S.categorias.gasto.map((_, i) => i), [["Presupuesto de " + U.fmonth(mes) + " (soles)"], []]);
    hoja(wb, "Ingresos esperados", [["Categoría", (c) => c.nombre, "t", 28], ["Esperado S/", (c) => c.esperadoPEN, "m", 13], ["Esperado US$", (c) => c.esperadoUSD, "m", 13],
      ["Recibido S/ (mes)", (c) => M.sumMov((x) => x.m.tipo === "Ingreso" && x.m.categoria === c.nombre && x.mes === mes && x.moneda === "PEN"), "m", 14],
      ["Recibido US$ (mes)", (c) => M.sumMov((x) => x.m.tipo === "Ingreso" && x.m.categoria === c.nombre && x.mes === mes && x.moneda === "USD"), "m", 14]], S.categorias.ingreso);
    hoja(wb, "Gastos fijos", [["Concepto", (g) => g.concepto, "t", 30], ["De quién es", (g) => g.para, "t", 12], ["Vigente desde", (g) => g.desde, "d", 11], ["Monto", (g) => g.monto, "m", 12], ["Te cubren", (g) => g.cubren, "m", 11],
      ["Moneda", (g) => g.moneda, "t", 8], ["Frecuencia", (g) => g.frecuencia, "t", 10], ["Día", (g) => g.dia, "n", 6], ["Categoría", (g) => g.categoria, "t", 26], ["Medio de pago", (g) => g.medio, "t", 22], ["Tipo", (g) => g.tipo, "t", 8],
      ["Equivalente mensual", (g) => M.fijoDe(g).mensual, "m", 13], ["Costo neto mensual", (g) => M.fijoDe(g).neto, "m", 13], ["Estado", (g) => M.fijoDe(g).estado, "t", 11], ["Próximo cobro", (g) => M.fijoDe(g).proximo, "d", 11], ["Notas", (g) => g.notas, "t", 50]], S.gastosFijos);
    hoja(wb, "Compartido", [["Fecha", (r) => r.x.m.fecha, "d", 11], ["Descripción", (r) => r.x.m.descripcion, "t", 30], ["Categoría", (r) => r.x.m.categoria, "t", 22], ["Monto", (r) => n(r.x.m.monto), "m", 11], ["Moneda", (r) => r.x.moneda, "t", 7],
      ["Pagó", (r) => r.x.pagoEf, "t", 10], ["Reparto", (r) => (r.x.m.tipo === "Transferencia" ? "Liquidación" : r.x.paraEf === "Compartido" ? r.x.regla : "Para " + r.x.paraEf), "t", 16],
      ["Parte " + P1, (r) => (r.x.m.tipo === "Gasto" ? r.x.parteP1 : null), "m", 11], ["Parte " + P2, (r) => (r.x.m.tipo === "Gasto" ? r.x.parteP2 : null), "m", 11],
      ["Efecto (+ = " + P2 + " debe)", (r) => r.x.efecto, "m", 14], ["Saldo después", (r) => r.saldo, "m", 13], ["Cómo quedan", (r) => (Math.abs(r.saldo) < 0.005 ? "A mano" : (r.saldo > 0 ? P2 : P1) + " debe " + U.num(Math.abs(r.saldo))), "t", 24]], M.libreta,
      [["Lo compartido: " + deu[0][0] + (deu[0][1] > 0.005 ? " S/ " + U.num(deu[0][1]) : "") + " · " + deu[1][0] + (deu[1][1] > 0.005 ? " US$ " + U.num(deu[1][1]) : "")], ["Libreta (lo más reciente arriba)"], []]);
    hoja(wb, "Planes", [["Plan", (o) => o.p.nombre, "t", 30], ["Cuenta destino", (o) => o.p.cuentaDestino, "t", 26], ["Objetivo", (o) => o.p.objetivo, "m", 13], ["Pagado", (o) => o.pagado, "m", 13], ["Falta", (o) => o.falta, "m", 13],
      ["Avance", (o) => o.avance, "p", 9], ["Próximo pago", (o) => o.proximo, "d", 11], ["Monto próximo", (o) => o.montoProx, "m", 13], ["Revisar", (o) => o.revisar, "t", 30], ["Notas", (o) => o.p.notas, "t", 60]], M.planes.filter((o) => o.p.nombre));
    hoja(wb, "Pagos de planes", [["Plan", (o) => o.x.plan, "t", 28], ["Pago", (o) => o.x.pago, "t", 28], ["Fecha", (o) => o.x.fecha, "d", 11], ["Monto", (o) => o.x.monto, "m", 12], ["Cuenta de donde sale", (o) => o.x.fuente, "t", 24],
      ["Acumulado", (o) => o.acum, "m", 12], ["Estado", (o) => o.estado, "t", 11], ["Notas", (o) => o.x.notas, "t", 50]], M.planPagos);
    hoja(wb, "Tarjetas", [["Tarjeta", (o) => o.t.cuenta, "t", 24], ["Moneda", (o) => o.moneda, "t", 8], ["Día cierre", (o) => o.t.diaCierre, "n", 8], ["Día pago", (o) => o.t.diaPago, "n", 8], ["Línea", (o) => o.t.linea, "m", 12],
      ["Deuda", (o) => o.deuda, "m", 12], ["Cuotas que vienen", (o) => o.cuotas, "m", 12], ["Por pagar este mes", (o) => o.porPagar, "m", 13], ["Disponible", (o) => o.disponible, "m", 12], ["Próximo pago", (o) => o.proximo, "d", 11], ["Revisar", (o) => o.revisar, "t", 30]], M.tarjetas.filter((o) => o.t.cuenta));
    hoja(wb, "Préstamos", [["Préstamo", (o) => o.nombre, "t", 26], ["Cuenta", (o) => o.p.cuenta, "t", 24], ["Acreedor", (o) => o.p.acreedor, "t", 24], ["Tasa", (o) => o.p.tipoTasa === "Sin interés" ? "Sin interés" : o.p.tipoTasa + " " + U.num(n(o.p.tasa) * 100, 2) + "%", "t", 14],
      ["Cuota", (o) => o.cuotaFija, "m", 11], ["Cuotas pagadas", (o) => (o.rows.length ? o.pagadas + "/" + o.rows.length : ""), "t", 10], ["Próxima cuota", (o) => (o.proxima ? o.proxima.fecha : ""), "d", 11], ["Debe hoy", (o) => o.deuda, "m", 13],
      ["Capital pagado", (o) => o.capitalPagado, "m", 13], ["Intereses pagados", (o) => o.interesesPagados, "m", 13], ["Revisar", (o) => o.revisar, "t", 30]], M.prestamos);
    M.prestamos.filter((o) => o.rows.length).forEach((o) => hoja(wb, ("Cron. " + o.nombre).slice(0, 31).replace(/[\\/?*\[\]:]/g, " "), [["N°", (r) => r.k, "n", 5], ["Fecha", (r) => r.fecha, "d", 11], ["Saldo", (r) => r.saldo, "m", 13], ["Interés", (r) => r.int, "m", 11],
      ["Capital", (r) => r.cap, "m", 11], ["Cuota", (r) => r.cuota, "m", 11], ["Estado", (r) => r.estado, "t", 11]], o.rows));
    hoja(wb, "Inversiones", [["Cuenta", (o) => o.name, "t", 24], ["Moneda", (o) => o.moneda, "t", 8], ["Cómo se mide", (o) => o.metodo, "t", 18], ["Aportes netos", (o) => o.aportes, "m", 13], ["Valor actual", (o) => o.valor, "m", 13],
      ["Ganancia", (o) => o.ganancia, "m", 12], ["Rentabilidad", (o) => o.rent, "p", 10], ["Ganado en el mes", (o) => o.mes, "m", 14], ["Tasa (ref.)", (o) => o.tasa, "p", 9]], M.inversiones);
    hoja(wb, "Valores", [["Fecha", (v) => v.fecha, "d", 11], ["Cuenta", (v) => v.cuenta, "t", 24], ["Valor", (v) => v.valor, "m", 13], ["Nota", (v) => v.nota, "t", 40]], S.valorizaciones);
    hoja(wb, "Tasas", [["Vigente desde", (t) => t.desde, "d", 11], ["Cuenta", (t) => t.cuenta, "t", 24], ["Tasa anual", (t) => t.tasa, "p", 10], ["Nota", (t) => t.nota, "t", 40]], S.tasas);
    hoja(wb, "Metas", [["Meta", (o) => o.g.nombre, "t", 30], ["Moneda", (o) => o.g.moneda, "t", 8], ["Objetivo", (o) => o.g.objetivo, "m", 12], ["Fecha", (o) => o.g.fecha, "d", 11], ["Ahorrado", (o) => o.ahorrado, "m", 12], ["Avance", (o) => o.avance, "p", 9], ["Estado", (o) => o.estado, "t", 14]], M.metas);
    hoja(wb, "Reglas", [["Vigente desde", (r) => r.desde, "d", 11], ["Regla", (r) => r.regla, "t", 22], ["% " + P1 + " (si es Fijo)", (r) => r.pctP1, "p", 12], ["Nota", (r) => r.nota, "t", 40]], S.reglasReparto);
    hoja(wb, "Control", [["Control", (c) => c.t, "t", 60], ["Resultado", (c) => c.v, "n", 10], ["Estado", (c) => (c.ok ? "✓" : c.k === "A" ? "⚠ Mirar" : "✗ Corregir"), "t", 12], ["Dónde mirar", (c) => c.tip, "t", 70]], M.controles, [[M.estado], []]);
    return wb;
  };

  Excel.descargar = async function (M, btn) {
    const t = btn ? btn.textContent : "";
    try {
      if (btn) { btn.disabled = true; btn.textContent = "Preparando…"; }
      await cargar();
      XLSX.writeFile(Excel.libro(M), "Finanzas_" + M.P1 + "_" + M.P2 + "_" + U.today() + ".xlsx", { compression: true });
    } catch (e) { alert("No se pudo crear el Excel: " + e.message); }
    finally { if (btn) { btn.disabled = false; btn.textContent = t; } }
  };
  window.Excel = Excel;
})();
