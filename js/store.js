/* Estado y almacenamiento: este dispositivo (localStorage) y respaldos JSON. La nube (Supabase) está en nube.js. */
(function () {
  const KEY = "finanzas-hf-v2";
  const TABLAS = ["config", "categorias", "tiposCuenta", "usos", "cuentas", "movimientos", "reglasReparto", "gastosFijos", "planes", "planPagos",
    "metas", "valorizaciones", "tasas", "inversiones", "tarjetas", "prestamos"];
  const Store = { S: null, TABLAS, KEY, listeners: [], onChange: [], dirty: false };

  const clone = (x) => JSON.parse(JSON.stringify(x));
  Store.clone = clone;
  // Completa lo que falte y migra respaldos de la versión anterior (Hogar → Compartido, mesadas fuera)
  function normalizar(S) {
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
    S.config.version = 2;
    return S;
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
  Store.importLote = function (text) {
    let arr = JSON.parse(text);
    if (!Array.isArray(arr)) arr = arr.movimientos || [];
    let id = Store.nextId(), k = 0;
    arr.forEach((m) => {
      Store.S.movimientos.push(Object.assign({ fecha: "", tipo: "", categoria: "", descripcion: "", cuenta: "", monto: null, cuotas: null,
        para: null, pago: null, destino: null, recibido: null, pctP1: null, montoP1: null, notas: "" }, m, { id: id++, porRevisar: true },
        window.Nube && Nube.activa() ? { registradoPor: Nube.persona } : {}));
      k++;
    });
    Store.save();
    return k;
  };

  window.Store = Store;
})();
