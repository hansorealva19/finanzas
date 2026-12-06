/* Componentes de interfaz pensados primero para el celular: tarjetas, listas, pestañas, formularios en ventana, gráficas. */
(function () {
  const { h, esc, money, pct, n } = U;
  const UI = { charts: [], infoAbierta: {} };

  UI.badge = (txt, cls) => {
    if (!txt) return "";
    const t = String(txt);
    const c = cls || (t.startsWith("Error") || t.startsWith("✗") || t === "Vencido" || t === "Vencida" ? "b-err"
      : t.startsWith("Aviso") || t === "Sin comprobar" || t.startsWith("⚠") || t === "Sin presup." ? "b-warn"
      : t.startsWith("✓") || t === "Sí" || t === "Vigente" ? "b-ok" : t === "Futuro" || t === "Pendiente" || t === "En curso" ? "b-info" : "b-mute");
    return `<span class="badge ${c}">${esc(t)}</span>`;
  };
  UI.mcell = (v, cur, opts) => {
    if (v === "" || v === null || v === undefined) return "";
    if (typeof v === "string") return esc(v);
    return `<span class="${v < -0.004 ? "neg" : ""}">${esc(money(v, cur, opts))}</span>`;
  };
  UI.bar = (v, label) => (v === "" || v === null || isNaN(v) ? "" :
    `<div class="pbar"><span style="width:${Math.max(0, Math.min(v, 1)) * 100}%" class="${v > 1 ? "over" : v > 0.8 ? "warn" : ""}"></span><em>${label !== undefined ? label : pct(v, 0)}</em></div>`);
  UI.card = (label, value, sub, cls) => `<div class="card ${cls || ""}"><div class="card-l">${esc(label)}</div><div class="card-v">${value}</div>${sub ? `<div class="card-s">${sub}</div>` : ""}</div>`;
  UI.cards = (html, cls) => h("div", { class: "cards " + (cls || ""), html });
  UI.section = (title, ...kids) => h("section", { class: "block" }, title ? h("h3", { html: title }) : null, ...kids);
  UI.note = (txt) => h("p", { class: "note", html: txt });
  UI.empty = (txt) => h("div", { class: "empty-box", html: txt });

  // Tabla de lectura. En el celular cada fila se ve como tarjeta (CSS con data-label).
  UI.table = (cols, rows, opts = {}) => {
    const th = cols.map((c) => `<th class="${c.cls || ""}">${esc(c.label)}</th>`).join("");
    const tb = rows.map((r) => `<tr class="${opts.rowCls ? opts.rowCls(r) : ""}">` + cols.map((c) => `<td class="${c.cls || ""}" data-label="${esc(c.label)}">${c.html(r)}</td>`).join("") + "</tr>").join("");
    const tf = opts.foot ? `<tfoot><tr>${opts.foot.map((f, i) => `<td class="${f.cls || ""}" data-label="${esc((cols[i] || {}).label || "")}">${f.html}</td>`).join("")}</tr></tfoot>` : "";
    return h("div", { class: "tbl-wrap", html: `<table class="tbl ${opts.cls || ""} ${opts.stack === false ? "" : "stack"}"><thead><tr>${th}</tr></thead><tbody>${tb || `<tr><td colspan="${cols.length}" class="empty">${opts.empty || "Sin datos"}</td></tr>`}</tbody>${tf}</table>` });
  };

  // Pestañas / segmentos
  UI.seg = (opts, value, onChange, cls) => h("div", { class: "seg " + (cls || ""), role: "tablist" },
    ...opts.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o];
      return h("button", { type: "button", class: String(v) === String(value) ? "on" : "", onclick: () => onChange(v) }, l); }));

  // Campo de entrada
  UI.input = function (f, value, onCommit) {
    const t = f.type || "text";
    let el;
    if (t === "select") {
      const opts = typeof f.options === "function" ? f.options() : f.options || [];
      el = h("select", null, f.noBlank ? null : h("option", { value: "" }, f.placeholder || "—"));
      const addOpt = (parent, o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; parent.append(h("option", { value: v, selected: String(v) === String(value ?? "") }, l)); };
      opts.forEach((o) => {
        if (o && o.group) { const g = h("optgroup", { label: o.group }); o.items.forEach((x) => addOpt(g, x)); el.append(g); }
        else addOpt(el, o);
      });
      const flat = opts.flatMap((o) => (o && o.group ? o.items : [o])).map((o) => String(Array.isArray(o) ? o[0] : o));
      if (!U.blank(value) && !flat.includes(String(value))) el.append(h("option", { value, selected: true }, value + " (?)"));
    } else if (t === "checkbox") {
      el = h("input", { type: "checkbox", checked: !!value });
    } else if (t === "textarea") {
      el = h("textarea", { rows: 2 }); el.value = value ?? "";
    } else if (t === "seg") {
      let cur = value;
      const opts = typeof f.options === "function" ? f.options() : f.options;
      const draw = () => el.replaceChildren(...UI.seg(opts, cur, (v) => { cur = f.toggle && String(v) === String(cur) ? null : v; draw(); onCommit(cur); }, f.segCls).childNodes);
      el = h("div", { class: "seg " + (f.segCls || "") }); draw();
      return el;
    } else {
      const num = t === "money" || t === "number" || t === "percent";
      el = h("input", { type: num ? "text" : t, inputmode: num ? "decimal" : null, autocomplete: "off" });
      el.value = U.blank(value) ? "" : t === "percent" ? +(n(value) * 100).toFixed(4) : value;
      if (f.placeholder) el.placeholder = f.placeholder;
    }
    const commit = () => {
      let v;
      if (t === "checkbox") v = el.checked;
      else if (["money", "number", "percent"].includes(t)) {
        const s = el.value.replace(/\s/g, "").replace(/,/g, ".");
        v = s === "" ? null : isNaN(+s) ? null : t === "percent" ? +s / 100 : +s;
      } else v = el.value === "" ? null : el.value;
      onCommit(v);
    };
    el.addEventListener("change", commit);
    if (["money", "number", "percent", "text", "textarea"].includes(t)) el.addEventListener("input", () => { if (f.live) commit(); });
    return el;
  };

  // Formulario sobre un borrador (obj). fields: {key, label, type, options, help, show(obj), get, set, cls, live}
  UI.form = function (fields, obj, onAnyChange) {
    const box = h("div", { class: "form" });
    const draw = () => {
      const act = document.activeElement && box.contains(document.activeElement) ? document.activeElement.dataset.k : null;
      box.replaceChildren();
      fields.forEach((f) => {
        if (f.show && !f.show(obj)) return;
        if (f.type === "html") { box.append(typeof f.html === "function" ? f.html(obj) : f.html); return; }
        const val = f.get ? f.get(obj) : obj[f.key];
        const el = UI.input(f, val, (v) => {
          if (f.set) f.set(obj, v); else obj[f.key] = v;
          if (onAnyChange) onAnyChange(f.key, v);
          if (!f.live || f.redraw) draw();
        });
        if (el.dataset) el.dataset.k = f.key;
        const lab = typeof f.label === "function" ? f.label(obj) : f.label;
        const help = typeof f.help === "function" ? f.help(obj) : f.help;
        const info = typeof f.info === "function" ? f.info(obj) : f.info;
        const infoBox = info ? h("div", { class: "info-box", html: info, hidden: !UI.infoAbierta[f.key] }) : null;
        // "?" como span (no botón): dentro de un <label> un botón recibiría también el clic del label
        const q = info ? h("span", { class: "qmark", role: "button", tabindex: "0", title: "¿Qué es esto?", onclick: (e) => { e.preventDefault(); e.stopPropagation(); infoBox.hidden = !infoBox.hidden; UI.infoAbierta[f.key] = !infoBox.hidden; } }, "?") : null;
        box.append(h("label", { class: "fld " + (f.cls || "") + (f.type === "checkbox" ? " chk" : "") },
          lab || q ? h("span", { class: "fl" }, lab || "", q) : null, infoBox, el, help ? h("small", { html: help }) : null));
      });
      if (act) { const e = box.querySelector(`[data-k="${act}"]`); if (e && e.focus) e.focus(); }
    };
    draw();
    box.redraw = draw;
    return box;
  };

  // Ventana: en el celular ocupa la pantalla (hoja que sube desde abajo)
  UI.modal = function (title, body, buttons, opts = {}) {
    const bg = h("div", { class: "modal-bg" });
    const close = () => { bg.remove(); document.body.classList.remove("modal-open"); };
    const foot = h("div", { class: "modal-f" }, ...buttons.map((b) => h("button", { type: "button", class: "btn " + (b.cls || ""), onclick: async () => { if ((await b.onclick()) !== false) close(); } }, b.label)));
    const box = h("div", { class: "modal " + (opts.cls || "") }, h("div", { class: "modal-h" }, h("h3", null, title), h("button", { class: "icon", type: "button", "aria-label": "Cerrar", onclick: close }, "✕")),
      h("div", { class: "modal-b" }, body), foot);
    bg.append(box); bg.addEventListener("click", (e) => { if (e.target === bg) close(); });
    document.body.append(bg); document.body.classList.add("modal-open");
    if (opts.focus !== false && window.innerWidth > 700) { const f = box.querySelector(".modal-b input,.modal-b select"); if (f) f.focus(); }
    return close;
  };
  UI.confirm = (msg) => window.confirm(msg);
  UI.toast = (msg, cls) => {
    const t = h("div", { class: "toast " + (cls || "") }, msg);
    document.body.append(t); setTimeout(() => t.classList.add("in"), 10);
    setTimeout(() => { t.classList.remove("in"); setTimeout(() => t.remove(), 300); }, 3200);
  };

  // Lista editable como tarjetas (CRUD): tocar = editar en ventana
  UI.crud = function ({ rows, fields, title, sub, right, badge, newRow, addLabel = "Agregar", name = "fila", rowCls, onDelete, onSave, empty, filter, extra, help, sort, afterSave }) {
    const box = h("div", { class: "crud" });
    let list = rows.map((r, i) => ({ r, i })).filter((o) => !filter || filter(o.r));
    if (sort) list = list.sort((a, b) => sort(a.r, b.r));
    const editar = (r, nuevo) => {
      const draft = Store.clone(r);
      const form = UI.form(fields, draft);
      const btns = [];
      if (!nuevo) btns.push({ label: "Borrar", cls: "danger ghost", onclick: () => {
        if (!UI.confirm("¿Borrar " + name + "?")) return false;
        Store.change(() => { if (onDelete) onDelete(r); const k = rows.indexOf(r); if (k >= 0) rows.splice(k, 1); });
      } });
      (extra || []).forEach((e) => { if (!nuevo && (!e.show || e.show(r))) btns.push({ label: e.label, cls: "ghost", onclick: () => e.onclick(r, draft) }); });
      btns.push({ label: "Guardar", cls: "primary", onclick: () => {
        if (onSave) { const err = onSave(draft, r, nuevo); if (err) { alert(err); return false; } }
        Store.change(() => { if (nuevo) rows.push(draft); else { const old = Store.clone(r); Object.keys(r).forEach((k) => delete r[k]); Object.assign(r, draft); if (afterSave) afterSave(r, old); } });
      } });
      UI.modal((nuevo ? "Nuevo: " : "Editar: ") + name, form, btns);
    };
    if (!list.length) box.append(UI.empty(empty || "Aún no hay nada aquí."));
    const ul = h("div", { class: "items" });
    list.forEach(({ r, i }) => {
      ul.append(h("button", { type: "button", class: "item " + (rowCls ? rowCls(r, i) : ""), onclick: () => editar(r, false) },
        h("div", { class: "it-main" }, h("div", { class: "it-t", html: title(r, i) }), sub ? h("div", { class: "it-s", html: sub(r, i) || "" }) : null),
        h("div", { class: "it-r" }, right ? h("div", { class: "it-v", html: right(r, i) || "" }) : null, badge ? h("div", { html: badge(r, i) || "" }) : null)));
    });
    box.append(ul);
    if (newRow) box.append(h("button", { type: "button", class: "btn add", onclick: () => editar(newRow(), true) }, "+ " + addLabel));
    if (help) box.append(UI.note(help));
    box.editar = editar;
    box.newRowFn = newRow;
    return box;
  };

  UI.details = (summary, ...kids) => h("details", { class: "more" }, h("summary", null, summary), ...kids);

  // Gráficas (ECharts)
  UI.disposeCharts = () => { UI.charts.forEach((c) => c.dispose()); UI.charts = []; };
  UI.chart = function (option, height = 300) {
    const el = h("div", { class: "chart", style: { height: height + "px" } });
    if (!window.echarts) { el.innerHTML = '<p class="note">No se cargó la librería de gráficas.</p>'; return el; }
    requestAnimationFrame(() => {
      if (!el.isConnected) return;
      const c = echarts.init(el, null, { renderer: "canvas" });
      c.setOption(Object.assign({ textStyle: { fontFamily: "inherit" }, color: UI.palette, animationDuration: 300 }, option));
      UI.charts.push(c);
    });
    return el;
  };
  UI.palette = ["#2563eb", "#f59e0b", "#10b981", "#ef4444", "#8b5cf6", "#06b6d4", "#ec4899", "#84cc16", "#64748b", "#f97316"];
  window.addEventListener("resize", () => UI.charts.forEach((c) => c.resize()));

  window.UI = UI;
})();
