/* Fusión de cambios (3 vías) cuando Hans y Fiorella editan a la vez.
   base   = lo último que este dispositivo vio en la nube
   local  = lo que hay ahora en este dispositivo
   remoto = lo que hay ahora en la nube
   Regla: se conservan los cambios de los dos; si ambos cambiaron EXACTAMENTE el mismo dato, gana el de este dispositivo. */
(function () {
  // JSON con las claves ordenadas: la base de datos (jsonb) reordena las claves, así que se compara siempre en forma canónica.
  function stable(x) {
    if (x === undefined || x === null) return "null";
    if (Array.isArray(x)) return "[" + x.map(stable).join(",") + "]";
    if (typeof x === "object") return "{" + Object.keys(x).filter((k) => x[k] !== undefined).sort().map((k) => JSON.stringify(k) + ":" + stable(x[k])).join(",") + "}";
    return JSON.stringify(x);
  }
  const J = stable;
  const eq = (a, b) => J(a) === J(b);
  const isObj = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
  const conId = (arr) => Array.isArray(arr) && arr.length > 0 && arr.every((x) => isObj(x) && x.id !== undefined && x.id !== null);

  function mergeVal(b, l, r) {
    if (eq(l, r)) return l;
    if (eq(l, b)) return r;
    if (eq(r, b)) return l;
    if (isObj(l) && isObj(r)) return mergeObj(isObj(b) ? b : {}, l, r);
    if (Array.isArray(l) && Array.isArray(r)) {
      const bb = Array.isArray(b) ? b : [];
      if ((conId(l) || l.length === 0) && (conId(r) || r.length === 0) && (conId(bb) || bb.length === 0) && (l.length || r.length)) return mergeById(bb, l, r).lista;
      return mergeSet(bb, l, r);
    }
    return l; // conflicto real en un valor simple: gana este dispositivo
  }
  function mergeObj(b, l, r) {
    const out = {};
    const keys = [...new Set([...Object.keys(r), ...Object.keys(l), ...Object.keys(b)])];
    keys.forEach((k) => {
      const inB = k in b, inL = k in l, inR = k in r;
      if (inL && inR) out[k] = mergeVal(b[k], l[k], r[k]);
      else if (inL && !inR) { if (!inB || !eq(l[k], b[k])) out[k] = l[k]; }      // borrado en la nube: se respeta salvo que aquí se haya cambiado
      else if (!inL && inR) { if (!inB || !eq(r[k], b[k])) out[k] = r[k]; }      // borrado aquí: idem
    });
    return out;
  }
  // Listas sin id (cuentas, gastos fijos, valorizaciones…): cada fila se identifica por su contenido.
  // Editar una fila = quitar la versión vieja y poner la nueva, así que los cambios de ambos lados se suman
  // y cada fila queda en su lugar.
  function mergeSet(b, l, r) {
    const cnt = (arr) => { const m = new Map(); arr.forEach((x) => { const k = J(x); m.set(k, (m.get(k) || 0) + 1); }); return m; };
    const cb = cnt(b), cl = cnt(l);
    // 1) se parte del orden de la nube, quitando lo que aquí se borró o editó
    const quitar = new Map();
    cb.forEach((nb, k) => { const d = nb - (cl.get(k) || 0); if (d > 0) quitar.set(k, d); });
    const out = [];
    r.forEach((x) => { const k = J(x), d = quitar.get(k) || 0; if (d > 0) { quitar.set(k, d - 1); return; } out.push({ k, x, usado: false }); });
    // 2) se insertan las filas nuevas/editadas de aquí, justo después de la fila que tenían antes
    const usadosB = new Map();
    let pos = -1;
    const buscar = (k) => out.findIndex((o) => !o.usado && o.k === k);
    l.forEach((x) => {
      const k = J(x), ub = usadosB.get(k) || 0;
      const i = buscar(k);
      if (ub < (cb.get(k) || 0)) {          // fila que ya estaba: solo sirve de referencia de posición
        usadosB.set(k, ub + 1);
        if (i >= 0) { out[i].usado = true; pos = i; }
      } else if (i >= 0) { out[i].usado = true; pos = i; } // la nube ya tiene exactamente esta fila nueva
      else { out.splice(pos + 1, 0, { k, x, usado: true }); pos++; }
    });
    return out.map((o) => o.x);
  }
  // Movimientos: cada uno tiene id.
  function mergeById(b, l, r) {
    const mb = new Map(b.map((x) => [x.id, x])), ml = new Map(l.map((x) => [x.id, x])), mr = new Map(r.map((x) => [x.id, x]));
    const out = [], renumerar = [];
    const ids = [...new Set([...r.map((x) => x.id), ...l.map((x) => x.id)])];
    ids.forEach((id) => {
      const xb = mb.get(id), xl = ml.get(id), xr = mr.get(id);
      if (xb) {
        if (xl && xr) out.push(mergeVal(xb, xl, xr));
        else if (xl && !xr) { if (!eq(xl, xb)) out.push(xl); }   // borrado en la nube, pero aquí lo editaron: se conserva
        else if (!xl && xr) { if (!eq(xr, xb)) out.push(xr); }   // borrado aquí, pero en la nube lo editaron: se conserva
      } else {
        if (xl && xr) { out.push(xr); if (!eq(xl, xr)) renumerar.push(xl); } // ambos crearon el mismo número: se renumera el de aquí
        else out.push(xl || xr);
      }
    });
    let max = out.reduce((a, x) => Math.max(a, Number(x.id) || 0), 0);
    renumerar.forEach((x) => out.push(Object.assign({}, x, { id: ++max })));
    return { lista: out, renumerados: renumerar.length };
  }
  function mergeTabla(nombre, b, l, r) {
    if (b === undefined || b === null) return r === undefined ? l : (l === undefined ? r : mergeVal(Array.isArray(r) ? [] : {}, l, r));
    return mergeVal(b, l, r);
  }
  window.Merge = { mergeTabla, mergeVal, mergeSet, mergeById, eq, stable };
})();
