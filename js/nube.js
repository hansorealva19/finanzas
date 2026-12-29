/* Nube (Supabase): inicio de sesión de Hans y Fiorella + sincronización automática.
   Cada tabla de datos (movimientos, cuentas, config…) es una fila en "finanzas_tablas" con un número de versión.
   - Al guardar, se sube solo lo que cambió, diciendo "esto reemplaza la versión N".
   - Si mientras tanto la otra persona subió otra versión, la nube lo rechaza; entonces se bajan sus cambios,
     se juntan con los tuyos (merge.js) y se vuelve a subir. Nadie pisa lo del otro.
   - Sin internet: todo se guarda en el celular y se sube solo al volver la conexión. */
(function () {
  const KEY_CFG = "finanzas-nube-config", KEY_BASE = "finanzas-nube-base-v1", KEY_YO = "finanzas-nube-yo",
    KEY_PREVIA = "finanzas-copia-antes-de-nube", KEY_RESPALDO = "finanzas-ultimo-respaldo";
  const T_TABLAS = "finanzas_tablas", T_MIEMBROS = "finanzas_miembros", T_HIST = "finanzas_historial";
  const LOCAL_CONFIG = ["mesSel", "yo"]; // preferencias de cada dispositivo: no se sincronizan
  const N = { client: null, user: null, persona: null, estado: "local", detalle: "", pulled: false, ocupado: false, otraVez: false,
    modoClave: null, errorUrl: null, errorLogin: null, ultimaSync: null, aviso: null, sinConexionAlAbrir: false };
  const st = (x) => Merge.stable(x);

  // ---------------------------------------------------------------- configuración
  N.cfg = () => { try { const o = JSON.parse(localStorage.getItem(KEY_CFG) || "null"); if (o && o.url && o.anonKey) return o; } catch (e) { /* nada */ } return window.NUBE || {}; };
  N.configurada = () => { const c = N.cfg(); return !!(c.url && c.anonKey); };
  N.cfgEnArchivo = () => !!(window.NUBE && window.NUBE.url && window.NUBE.anonKey);
  N.setCfg = (url, key) => { if (url && key) localStorage.setItem(KEY_CFG, JSON.stringify({ url: url.trim(), anonKey: key.trim() })); else localStorage.removeItem(KEY_CFG); };
  N.activa = () => !!(N.client && N.user && N.persona);

  // "base" = lo último que este dispositivo sabe que está en la nube: { tabla: { version, json } }
  let base = {};
  const loadBase = () => { try { base = JSON.parse(localStorage.getItem(KEY_BASE) || "{}") || {}; } catch (e) { base = {}; } };
  const saveBase = () => localStorage.setItem(KEY_BASE, JSON.stringify(base));
  N.yaSincronizo = () => Object.keys(base).length > 0;
  N.necesitaPrimeraCarga = () => N.activa() && !N.pulled && !N.yaSincronizo();

  function serial(t) {
    let v = Store.S[t];
    if (t === "config" && v) { v = Object.assign({}, v); LOCAL_CONFIG.forEach((k) => delete v[k]); }
    return v === undefined ? null : v;
  }
  function aplicar(t, datos) {
    if (t === "config") {
      const loc = {}; LOCAL_CONFIG.forEach((k) => { if (Store.S.config && Store.S.config[k] !== undefined) loc[k] = Store.S.config[k]; });
      Store.S.config = Object.assign({}, datos || {}, loc);
    } else Store.S[t] = datos;
  }
  N.pendientes = () => Store.TABLAS.filter((t) => !base[t] || st(serial(t)) !== base[t].json);

  // ---------------------------------------------------------------- estado visible
  const ESTADOS = {
    local: ["💾", "Solo en este navegador"], ok: ["☁️", "Sincronizado"], pendiente: ["⏳", "Cambios por subir…"], subiendo: ["⏫", "Guardando en la nube…"],
    bajando: ["⏬", "Trayendo cambios…"], offline: ["📴", "Sin conexión: se subirá al volver"], error: ["⚠️", "Error de sincronización"],
  };
  function estado(e, detalle) { N.estado = e; N.detalle = detalle || ""; N.pintar(); }
  N.textoEstado = () => {
    const [ic, tx] = ESTADOS[N.estado] || ESTADOS.local;
    let t = ic + " " + tx;
    if (N.estado === "ok" && N.ultimaSync) t += " " + N.ultimaSync.toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" });
    return t;
  };
  N.chipHijos = () => { const t = N.textoEstado(), i = t.indexOf(" "); return [U.h("span", { class: "ic" }, t.slice(0, i)), U.h("span", { class: "tx" }, t.slice(i + 1))]; };
  N.pintar = () => {
    const el = document.getElementById("nube-chip"); if (!el) return;
    el.replaceChildren(...N.chipHijos()); el.className = "nube-chip n-" + N.estado; el.title = N.detalle || N.textoEstado();
  };
  const esRed = (e) => !navigator.onLine || /fetch|network|Load failed|timeout|ECONN|Failed to/i.test(String((e && (e.message || e.details)) || e));
  function fallo(e) {
    console.warn("Nube:", e);
    if (esRed(e)) estado("offline", "Se reintentará automáticamente.");
    else estado("error", (e && (e.message || e.hint)) || String(e));
  }

  // ---------------------------------------------------------------- bajar (pull)
  async function traer(soloSiCambio) {
    // 1) versiones (muy liviano)  2) datos solo de las tablas que cambiaron
    const { data: vers, error } = await N.client.from(T_TABLAS).select("tabla,version");
    if (error) throw error;
    const cambiadas = vers.filter((r) => Store.TABLAS.includes(r.tabla) && (!base[r.tabla] || base[r.tabla].version !== r.version)).map((r) => r.tabla);
    let fusion = false;
    if (cambiadas.length) {
      if (!soloSiCambio) estado("bajando");
      const { data: rows, error: e2 } = await N.client.from(T_TABLAS).select("tabla,datos,version,actualizado_por").in("tabla", cambiadas);
      if (e2) throw e2;
      const primeraVez = !N.yaSincronizo();
      if (primeraVez && Store.S.movimientos && Store.S.movimientos.length && rows.length) {
        try { localStorage.setItem(KEY_PREVIA, JSON.stringify(Store.S)); } catch (e) { /* sin espacio */ }
      }
      for (const row of rows) {
        const t = row.tabla, b = base[t], rj = st(row.datos), lj = st(serial(t));
        if (!b || lj === b.json || lj === rj) aplicar(t, row.datos);           // aquí no había cambios propios: se toma lo de la nube
        else {                                                                // ambos cambiaron: se juntan
          aplicar(t, Merge.mergeTabla(t, JSON.parse(b.json), Store.clone(serial(t)), row.datos));
          fusion = row.actualizado_por || true;
        }
        base[t] = { version: row.version, json: rj };
      }
      Store.S = Store.normalizar(Store.S);
      Store.saveNow();   // primero los datos…
      saveBase();        // …y recién después la versión (si se corta aquí, no se pierde nada)
    }
    N.pulled = true;
    if (fusion) N.aviso = "Se juntaron tus cambios con los de " + (fusion === true ? "la otra persona" : fusion) + ". Revisa que todo esté bien.";
    if (cambiadas.length && window.App) App.render();
    return cambiadas.length;
  }

  // ---------------------------------------------------------------- subir (push)
  async function subir() {
    for (let vuelta = 0; vuelta < 6; vuelta++) {
      const pend = N.pendientes();
      if (!pend.length) return;
      estado("subiendo");
      let conflicto = false;
      for (const t of pend) {
        const datos = Store.clone(serial(t)), j = st(datos), b = base[t];
        if (!b) {
          const { error } = await N.client.from(T_TABLAS).insert({ tabla: t, datos, version: 1, actualizado_por: N.persona });
          if (error) { if (error.code === "23505") { conflicto = true; continue; } throw error; }
          base[t] = { version: 1, json: j }; saveBase();
        } else {
          const { data, error } = await N.client.from(T_TABLAS).update({ datos, version: b.version + 1, actualizado_por: N.persona })
            .eq("tabla", t).eq("version", b.version).select("version");
          if (error) throw error;
          if (data && data.length) { base[t] = { version: b.version + 1, json: j }; saveBase(); }
          else conflicto = true; // otra persona guardó antes: hay que traer y juntar
        }
      }
      if (conflicto) await traer(true);
    }
    throw new Error("No se pudo guardar después de varios intentos. Vuelve a intentar en un momento.");
  }

  // ---------------------------------------------------------------- ciclo completo
  N.sync = async function () {
    if (!N.activa()) return;
    if (N.ocupado) { N.otraVez = true; return; }
    N.ocupado = true;
    try {
      Store.saveNow();
      await traer(true);
      await subir();
      N.ultimaSync = new Date();
      estado("ok");
    } catch (e) { fallo(e); }
    finally {
      N.ocupado = false;
      if (window.App && N.necesitaPrimeraCarga() === false && document.getElementById("primera-carga")) App.render();
      if (N.otraVez) { N.otraVez = false; N.programar(); }
    }
  };
  let timer = null;
  N.programar = function () {
    if (!N.activa()) return;
    if (N.estado !== "subiendo") estado("pendiente");
    clearTimeout(timer); timer = setTimeout(N.sync, 1500);
  };
  // Descarta lo que no se subió y vuelve a bajar todo
  N.recargar = async function () { base = {}; saveBase(); N.pulled = false; await N.sync(); if (window.App) App.render(); };

  // ---------------------------------------------------------------- sesión
  const traducir = (e) => {
    const m = String((e && e.message) || e);
    if (/Invalid login credentials/i.test(m)) return "Correo o contraseña incorrectos.";
    if (/Email not confirmed/i.test(m)) return "El correo aún no está confirmado. Pídele al administrador que marque 'Auto Confirm' en Supabase.";
    if (/at least|characters/i.test(m)) return "La contraseña debe tener al menos 8 caracteres (mejor 12 o más).";
    if (/different from the old/i.test(m)) return "La contraseña nueva debe ser distinta a la anterior.";
    if (/rate limit|too many/i.test(m)) return "Demasiados intentos. Espera unos minutos.";
    if (/weak|pwned|leaked/i.test(m)) return "Esa contraseña es muy débil o apareció en filtraciones. Usa otra.";
    if (esRed(e)) return navigator.onLine ? "No se pudo conectar con el servidor de la app. Tu internet funciona: puede que este navegador o un bloqueador de anuncios esté bloqueando la conexión. Prueba en otro navegador." : "Sin conexión a internet.";
    return m;
  };
  async function alEntrar(user) {
    N.user = user; N.errorLogin = null;
    const { data, error } = await N.client.from(T_MIEMBROS).select("email,persona");
    if (error) {
      const yo = JSON.parse(localStorage.getItem(KEY_YO) || "null");
      if (esRed(error) && yo && yo.email === (user.email || "").toLowerCase()) { N.persona = yo.persona; fallo(error); return; }
      throw error;
    }
    const yo = (data || []).find((r) => (r.email || "").toLowerCase() === (user.email || "").toLowerCase());
    if (!yo) {
      await N.client.auth.signOut({ scope: "local" });
      N.user = null; N.persona = null;
      N.errorLogin = "Este correo no está autorizado para esta app. El administrador debe agregarlo en Supabase (tabla finanzas_miembros).";
      return;
    }
    N.persona = yo.persona;
    localStorage.setItem(KEY_YO, JSON.stringify({ email: yo.email.toLowerCase(), persona: yo.persona }));
    await N.sync();
  }
  N.entrar = async function (email, pass) {
    const { data, error } = await N.client.auth.signInWithPassword({ email: email.trim(), password: pass });
    if (error) throw new Error(traducir(error));
    await alEntrar(data.user);
    if (!N.persona) throw new Error(N.errorLogin || "No se pudo entrar.");
  };
  N.olvide = async function (email) {
    const { error } = await N.client.auth.resetPasswordForEmail(email.trim(), { redirectTo: location.origin + location.pathname });
    if (error) throw new Error(traducir(error));
  };
  N.cambiarClave = async function (pass) {
    const { error } = await N.client.auth.updateUser({ password: pass });
    if (error) throw new Error(traducir(error));
    N.modoClave = null;
  };
  N.salir = async function () {
    if (N.pendientes().length && N.pulled) {
      if (navigator.onLine) await N.sync();
      if (N.pendientes().length && !confirm("Hay cambios que todavía no se subieron a la nube y se perderán en este dispositivo. ¿Salir igual?")) return;
    }
    N.user = null; N.persona = null; // antes de signOut, para que el aviso SIGNED_OUT no redibuje dos veces
    try { await N.client.auth.signOut({ scope: "local" }); } catch (e) { /* sin conexión: igual se borra la sesión local */ }
    // Al salir se borran los datos de este dispositivo (por si es prestado). Al entrar se vuelven a bajar.
    localStorage.removeItem(Store.KEY); localStorage.removeItem(KEY_YO); localStorage.removeItem(KEY_PREVIA);
    base = {}; saveBase();
    Store.S = Store.normalizar(Store.clone(window.DATOS_INICIALES));
    N.user = null; N.persona = null; N.pulled = false; estado("local");
    if (window.App) App.render();
  };

  // ---------------------------------------------------------------- historial (copias automáticas en la nube)
  N.historial = async function () {
    const { data, error } = await N.client.from(T_HIST).select("id,tabla,version,guardado_en,guardado_por").order("id", { ascending: false }).limit(60);
    if (error) throw error;
    return data;
  };
  N.restaurarVersion = async function (id) {
    const { data, error } = await N.client.from(T_HIST).select("tabla,datos").eq("id", id).single();
    if (error) throw error;
    aplicar(data.tabla, data.datos);
    Store.S = Store.normalizar(Store.S); Store.saveNow();
    N.programar();
    return data.tabla;
  };
  N.copiaPrevia = () => localStorage.getItem(KEY_PREVIA);
  N.marcarRespaldo = () => localStorage.setItem(KEY_RESPALDO, U.today());
  N.diasSinRespaldo = () => { const d = localStorage.getItem(KEY_RESPALDO); return d ? U.diffDays(d, U.today()) : null; };

  // ---------------------------------------------------------------- arranque
  N.init = async function () {
    loadBase();
    if (!N.configurada()) { estado("local"); return; }
    if (!window.supabase || !window.supabase.createClient) { estado("error", "No cargó la librería de Supabase (js/vendor/supabase.js)."); return; }
    const hash = location.hash || "";
    const tipo = (hash.match(/[#&]type=([a-z_]+)/) || [])[1];
    if (/access_token=/.test(hash) && (tipo === "invite" || tipo === "recovery")) N.modoClave = tipo;
    const errDesc = (hash.match(/error_description=([^&]+)/) || [])[1];
    if (errDesc) N.errorUrl = decodeURIComponent(errDesc.replace(/\+/g, " ")) + ". Pide un enlace nuevo.";
    const c = N.cfg();
    N.client = window.supabase.createClient(c.url, c.anonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "implicit", storageKey: "finanzas-auth" },
    });
    N.client.auth.onAuthStateChange((ev) => {
      // No llamar a Supabase dentro de este aviso (recomendación de la librería): solo marcar y redibujar.
      if (ev === "PASSWORD_RECOVERY") { N.modoClave = "recovery"; setTimeout(() => window.App && App.render(), 0); }
      if (ev === "SIGNED_OUT" && N.user) { N.user = null; N.persona = null; N.pulled = false; setTimeout(() => window.App && App.render(), 0); }
    });
    let session = null;
    try { const r = await N.client.auth.getSession(); session = r.data && r.data.session; } catch (e) { console.warn(e); }
    if (/access_token=|error=|error_code=/.test(location.hash)) history.replaceState(null, "", location.pathname + location.search + "#/inicio");
    if (session) {
      try { await alEntrar(session.user); } catch (e) { fallo(e); }
    } else if (!navigator.onLine) {
      // Sin internet y con la sesión vencida: se deja trabajar con lo guardado; se sube al volver.
      const yo = JSON.parse(localStorage.getItem(KEY_YO) || "null");
      if (yo && N.yaSincronizo()) { N.user = { email: yo.email }; N.persona = yo.persona; N.sinConexionAlAbrir = true; estado("offline"); }
    }
    Store.onChange.push(() => N.programar());
    window.addEventListener("online", () => { if (N.sinConexionAlAbrir) location.reload(); else N.sync(); });
    window.addEventListener("offline", () => { if (N.activa()) estado("offline"); });
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") N.sync(); else Store.saveNow(); });
    window.addEventListener("pagehide", () => Store.saveNow());
    setInterval(() => { if (document.visibilityState === "visible" && !N.ocupado) N.sync(); }, 60000);
  };

  window.Nube = N;
})();
