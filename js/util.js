/* Utilidades generales: números, fechas, formato y DOM. */
(function () {
  const U = {};

  U.n = (x) => (x === null || x === undefined || x === "" || isNaN(+x) ? 0 : +x);
  U.r2 = (x) => Math.round((U.n(x) + Number.EPSILON) * 100) / 100;
  U.isNum = (x) => x !== null && x !== undefined && x !== "" && !isNaN(+x);
  U.sum = (arr, f) => arr.reduce((a, x) => a + U.n(f ? f(x) : x), 0);
  U.blank = (x) => x === null || x === undefined || x === "";

  const nf2 = new Intl.NumberFormat("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const nf0 = new Intl.NumberFormat("es-PE", { maximumFractionDigits: 0 });
  U.num = (x, dec = 2) => (dec === 0 ? nf0 : nf2).format(U.r2(x));
  U.money = (x, cur, opts = {}) => {
    if (x === "" || x === null || x === undefined) return "";
    if (typeof x === "string") return x;
    const v = opts.abs ? Math.abs(x) : x;
    if (Math.abs(v) < 0.005 && opts.dash !== false) return "–";
    const p = cur === "USD" ? "US$ " : cur === "PEN" ? "S/ " : "";
    return (v < 0 ? "-" : "") + p + U.num(Math.abs(v), opts.dec === 0 ? 0 : 2);
  };
  U.pct = (x, dec = 1) => (x === "" || x === null || x === undefined || isNaN(x) ? "" : (x * 100).toFixed(dec) + "%");
  U.curOf = (m) => (m === "USD" ? "USD" : "PEN");

  // Fechas: siempre texto ISO "AAAA-MM-DD" en hora local
  U.pad = (n) => String(n).padStart(2, "0");
  U.isoOf = (d) => d.getFullYear() + "-" + U.pad(d.getMonth() + 1) + "-" + U.pad(d.getDate());
  U.today = () => U.isoOf(new Date());
  U.parse = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d || 1); };
  U.ym = (s) => (s ? s.slice(0, 7) : "");
  U.mIdx = (s) => { if (!s) return 0; const [y, m] = s.split("-").map(Number); return y * 12 + m; };
  U.ymFromIdx = (i) => { const y = Math.floor((i - 1) / 12), m = i - y * 12; return y + "-" + U.pad(m); };
  U.addMonths = (ym, k) => U.ymFromIdx(U.mIdx(ym + "-01") + k);
  U.daysInMonth = (y, m) => new Date(y, m, 0).getDate();
  U.eom = (ym) => { const [y, m] = ym.split("-").map(Number); return ym + "-" + U.pad(U.daysInMonth(y, m)); };
  U.dateYMD = (y, m, d) => { while (m > 12) { m -= 12; y++; } while (m < 1) { m += 12; y--; } return y + "-" + U.pad(m) + "-" + U.pad(Math.min(d, U.daysInMonth(y, m))); };
  U.addDays = (s, k) => { const d = U.parse(s); d.setDate(d.getDate() + k); return U.isoOf(d); };
  U.diffDays = (a, b) => Math.round((U.parse(a) - U.parse(b)) / 86400000);
  U.fdate = (s) => (s ? s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4) : "");
  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  U.fmonth = (ym) => (ym ? MESES[+ym.slice(5, 7) - 1] + " " + ym.slice(0, 4) : "");
  U.fmonthShort = (ym) => (ym ? MESES[+ym.slice(5, 7) - 1].slice(0, 3) + "-" + ym.slice(2, 4) : "");

  // DOM
  U.esc = (s) => String(s === null || s === undefined ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  U.h = function (tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "html") el.innerHTML = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else if (k === "style" && typeof v === "object") Object.assign(el.style, v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const k of kids.flat()) if (k !== null && k !== undefined && k !== false) el.append(k.nodeType ? k : document.createTextNode(k));
    return el;
  };
  U.download = (name, text, type = "application/json") => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: type + ";charset=utf-8" }));
    a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
  U.csv = (rows, cols) => {
    const q = (v) => { const s = v === null || v === undefined ? "" : String(v); return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    return "﻿" + [cols.map((c) => q(c.label)).join(",")].concat(rows.map((r) => cols.map((c) => q(c.get(r))).join(","))).join("\n");
  };
  U.uid = () => Date.now() + Math.floor(Math.random() * 1000);

  window.U = U;
})();
