/* Estado y almacenamiento: este dispositivo (localStorage) y respaldos JSON. La nube (Supabase) está en nube.js. */
(function () {
  const KEY = "finanzas-hf-v2";
  const TABLAS = ["config", "categorias", "tiposCuenta", "usos", "cuentas", "movimientos", "reglasReparto", "gastosFijos", "planes", "planPagos",
    "metas", "valorizaciones", "tasas", "inversiones", "tarjetas", "prestamos", "hipotecas"];
  const Store = { S: null, TABLAS, KEY, listeners: [], onChange: [], dirty: false };

  const clone = (x) => JSON.parse(JSON.stringify(x));
  Store.clone = clone;
  // Completa lo que falte y migra respaldos de la versión anterior (Hogar → Compartido, mesadas fuera)
  function normalizar(S) {
    const teniaHipotecas = Array.isArray(S.hipotecas);
    const base = clone(window.DATOS_INICIALES);
    for (const k of Object.keys(base)) if (S[k] === undefined || S[k] === null) S[k] = base[k];
    S.config = Object.assign({}, base.config, S.config);
    ["fondo", "pareja", "hipoteca", "personas"].forEach((k) => (S.config[k] = Object.assign({}, base.config[k], S.config[k] || {})));
    delete S.config.github; delete S.config.vistaPresupuesto;
    delete S.config.pareja.mesadaP1; delete S.config.pareja.mesadaP2;
    if (S.config.hipoteca.inicialPct !== undefined && S.config.hipoteca.inicial === undefined) S.config.hipoteca.inicial = U.n(S.config.hipoteca.valor) * U.n(S.config.hipoteca.inicialPct);
    delete S.config.hipoteca.inicialPct;
    (S.categorias.gasto || []).forEach((c) => {
      c.presupuesto = c.presupuesto || {};
      if (c.presupuesto.hogar !== undefined) { if (c.presupuesto.comp === undefined) c.presupuesto.comp = c.presupuesto.hogar; delete c.presupuesto.hogar; }
      ["comp", "p1", "p2"].forEach((k) => { if (c.presupuesto[k] === undefined) c.presupuesto[k] = 0; });
      if (c.noPresupuesto === undefined) c.noPresupuesto = false;
    });
    S.movimientos.forEach((m) => { if (m.para === "Hogar") m.para = "Compartido"; if (m.montoP1 === undefined) m.montoP1 = null; });
    S.gastosFijos.forEach((g) => { if (g.para === "Hogar") g.para = "Compartido"; });
    let maxId = 0; S.movimientos.forEach((m) => { if (m.id > maxId) maxId = m.id; });
    S.movimientos.forEach((m) => { if (!m.id) m.id = ++maxId; });
    migrarV3(S, teniaHipotecas);
    S.config.version = 3;
    return S;
  }
  // v3: cada proyecto, meta, préstamo e hipoteca con su propio id (para separarlos y sincronizarlos bien).
  // Los ids de la migración son fijos (no aleatorios): si los dos celulares migran a la vez, quedan iguales.
  const nuevoId = (pre) => pre + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  Store.nuevoId = nuevoId;
  const conIds = (arr, pre) => { const usados = new Set(arr.map((x) => x && x.id).filter(Boolean)); let k = 1;
    arr.forEach((x) => { if (x && !x.id) { while (usados.has(pre + k)) k++; x.id = pre + k; usados.add(x.id); } }); };
  function migrarV3(S, teniaHipotecas) {
    const acc = {}; S.cuentas.forEach((c) => { if (c.nombre) acc[c.nombre] = c; });
    // Proyectos (antes "Plan del depa")
    S.planes = (S.planes || []).filter(Boolean);
    // Si un mismo proyecto quedó dos veces (al juntar cambios de los dos), se deja solo la última versión.
    S.planes = S.planes.filter((p, i, arr) => !p.id || arr.findIndex((q, j) => j > i && q.id === p.id) < 0);
    const planCmp = S.planes.find((p) => p.nombre === S.config.planSaldos) || S.planes[0];
    S.planes.forEach((p) => {
      if (p.tipo === undefined) p.tipo = (acc[p.cuentaDestino] || {}).tipo === "Inmueble" ? "Inmueble" : "Otro";
      if (!Array.isArray(p.cuentasAhorro)) p.cuentasAhorro = p === planCmp ? S.cuentas.filter((c) => c.uso === "Ahorro depa" && c.nombre).map((c) => c.nombre) : [];
      if (p.notas === undefined) p.notas = "";
    });
    conIds(S.planes, "pl");
    S.metas = (S.metas || []).filter(Boolean); conIds(S.metas, "mt");
    // Préstamos: de {cuenta, tea, cuota, diaPago} a uno con cronograma propio
    S.prestamos = (S.prestamos || []).filter(Boolean).map((p) => {
      if (p.tipoTasa !== undefined) return p;
      const o = { id: p.id, nombre: p.cuenta || "Préstamo", cuenta: p.cuenta || null, acreedor: (acc[p.cuenta] || {}).entidad || null, deQuien: null,
        monto: null, tipoTasa: U.blank(p.tea) ? "Sin interés" : "TEA", tasa: U.blank(p.tea) ? null : p.tea, plazo: null, cuota: U.blank(p.cuota) ? null : p.cuota,
        primeraFecha: null, diaPago: U.blank(p.diaPago) ? null : p.diaPago, notas: "" };
      if (!o.id) delete o.id;
      return o;
    });
    conIds(S.prestamos, "pr");
    // Hipotecas: varias simulaciones (antes una sola en config.hipoteca)
    if (!teniaHipotecas) {
      const hc = clone(S.config.hipoteca || {});
      S.hipotecas = hc && (U.n(hc.valor) || U.n(hc.inicial)) ? [Object.assign({ nombre: "Hipoteca", banco: "", plan: (planCmp || {}).nombre || null }, hc)] : [];
    }
    S.hipotecas = S.hipotecas.filter(Boolean);
    S.hipotecas.forEach((hp) => {
      hp.prepagos = Array.isArray(hp.prepagos) ? hp.prepagos : [];
      hp.dobles = Object.assign({ activo: false, tipo: "plan", meses: [7, 12], monto: null }, hp.dobles || {});
      if (!Array.isArray(hp.dobles.meses)) hp.dobles.meses = [7, 12];
      if (!hp.modoPrepago) hp.modoPrepago = "plazo";
      if (hp.extraMensual === undefined) hp.extraMensual = 0;
    });
    conIds(S.hipotecas, "hp");
  }

  Store.load = function () {
    let S = null;
    try { const raw = localStorage.getItem(KEY); if (raw) S = JSON.parse(raw); } catch (e) { console.warn("No se pudo leer el dispositivo", e); }
    Store.S = normalizar(S || clone(window.DATOS_INICIALES));
    return Store.S;
  };
  let t = null;
  Store.saveNow = function () {
    clearTimeout(t); t = null;
    try { localStorage.setItem(KEY, JSON.stringify(Store.S)); Store.savedAt = new Date(); }
    catch (e) { alert("No se pudo guardar en este dispositivo: " + e.message + "\nDescarga un respaldo desde Ajustes."); }
    Store.listeners.forEach((f) => f());
  };
  Store.save = function () {
    Store.dirty = true;
    clearTimeout(t);
    t = setTimeout(Store.saveNow, 250);
    Store.onChange.forEach((f) => f());
  };
  Store.replace = function (S) { Store.S = normalizar(S); Store.saveNow(); };
  Store.normalizar = (S) => normalizar(S);
  Store.change = function (fn) { fn(Store.S); Store.save(); if (window.App) App.render(); };
  Store.reset = function () { Store.S = normalizar(clone(window.DATOS_INICIALES)); Store.save(); };
  Store.nextId = () => Store.S.movimientos.reduce((a, m) => Math.max(a, m.id || 0), 0) + 1;
  Store.vacio = () => !Store.S.cuentas.length && !Store.S.movimientos.length;

  // ---- Respaldos
  Store.exportAll = () => U.download("finanzas-respaldo-" + U.today() + ".json", JSON.stringify(Store.S, null, 1));
  Store.importAll = function (text) {
    const S = JSON.parse(text);
    if (!S.cuentas || !S.movimientos) throw new Error("El archivo no parece un respaldo de esta app.");
    delete S._app; delete S._exportado;
    const loc = {}; ["mesSel", "yo"].forEach((k) => { if (Store.S && Store.S.config && Store.S.config[k] !== undefined) loc[k] = Store.S.config[k]; });
    Store.S = normalizar(S); Object.assign(Store.S.config, loc); Store.save();
  };
  // Lote de movimientos (por ejemplo, el que prepara Claude a partir de capturas)
  // Lote (por ejemplo, el que prepara Claude a partir de capturas): [movimientos] o { movimientos: [...], valorizaciones: [...] }
  Store.importLote = function (text) {
    const data = JSON.parse(text);
    const arr = Array.isArray(data) ? data : data.movimientos || [];
    const vals = Array.isArray(data) ? [] : data.valorizaciones || [];
    let id = Store.nextId(), k = 0, v = 0;
    arr.forEach((m) => {
      Store.S.movimientos.push(Object.assign({ fecha: "", tipo: "", categoria: "", descripcion: "", cuenta: "", monto: null, cuotas: null,
        para: null, pago: null, destino: null, recibido: null, pctP1: null, montoP1: null, notas: "" }, m, { id: id++, porRevisar: true },
        window.Nube && Nube.activa() ? { registradoPor: Nube.persona } : {}));
      k++;
    });
    vals.forEach((x) => {
      if (!x || !x.cuenta || !x.fecha || U.blank(x.valor)) return;
      const ya = Store.S.valorizaciones.find((y) => y.cuenta === x.cuenta && y.fecha === x.fecha);
      if (ya) Object.assign(ya, x); else Store.S.valorizaciones.push({ fecha: x.fecha, cuenta: x.cuenta, valor: x.valor, nota: x.nota || "" });
      v++;
    });
    Store.save();
    Store.ultimoLote = { movimientos: k, valorizaciones: v };
    return k;
  };

  window.Store = Store;
})();
