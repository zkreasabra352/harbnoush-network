/* =====================================================================
   core.js — النواة المشتركة بين كل الصفحات
   ===================================================================== */
(function () {
  "use strict";
  const A = (window.App = { views: {}, V: {} });
  const COLS = window.COLS;

  /* ───────────────────────── أدوات عامة ───────────────────────── */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  A.$ = $; A.$$ = $$;
  const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ESC[c]);
  A.esc = esc;
  A.debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  A.raf = fn => { let q = false; return () => { if (q) return; q = true; requestAnimationFrame(() => { q = false; fn(); }); }; };
  A.uid = () => Math.random().toString(36).slice(2, 10);

  const MONTHS = ["كانون الثاني", "شباط", "آذار", "نيسان", "أيار", "حزيران", "تموز", "آب", "أيلول", "تشرين الأول", "تشرين الثاني", "كانون الأول"];
  A.MONTHS = MONTHS;
  const p2 = n => String(n).padStart(2, "0");
  A.today = () => { const d = new Date(); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
  A.monthKey = d => { d = d || new Date(); if (typeof d === "string") return d.slice(0, 7); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}`; };
  A.addMonths = (key, n) => { let [y, m] = key.split("-").map(Number); m = m - 1 + n; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12; return `${y}-${p2(m + 1)}`; };
  A.diffMonths = (a, b) => { const [y1, m1] = a.split("-").map(Number), [y2, m2] = b.split("-").map(Number); return (y1 - y2) * 12 + (m1 - m2); };
  A.fmtMonth = key => { if (!key) return "—"; const [y, m] = key.split("-").map(Number); return `${MONTHS[m - 1]} ${y}`; };
  A.fmtMonthShort = key => { const [y, m] = key.split("-").map(Number); return `${MONTHS[m - 1]}`; };
  A.fmtDate = s => { if (!s) return "—"; const [y, m, d] = String(s).slice(0, 10).split("-"); return `${d}/${m}/${y}`; };
  A.toDate = t => { if (!t) return null; if (t.toDate) return t.toDate(); if (typeof t === "number") return new Date(t); if (t instanceof Date) return t; return null; };
  A.fmtDateTime = t => { const d = A.toDate(t); if (!d) return "—"; return `${p2(d.getDate())}/${p2(d.getMonth() + 1)}/${d.getFullYear()} ${p2(d.getHours())}:${p2(d.getMinutes())}`; };
  A.ago = t => {
    const d = A.toDate(t); if (!d) return "الآن"; const s = Math.max(0, (Date.now() - d.getTime()) / 1000);
    if (s < 45) return "الآن"; if (s < 3600) return `منذ ${Math.floor(s / 60)} د`; if (s < 86400) return `منذ ${Math.floor(s / 3600)} س`;
    if (s < 86400 * 7) return `منذ ${Math.floor(s / 86400)} يوم`; return A.fmtDate(`${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`);
  };
  const nf = new Intl.NumberFormat("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  A.num = n => nf.format(Number(n) || 0);
  /* ── العملات: دولار، ليرة تركية، ليرة سورية (لا تُجمع معاً أبداً — كل عملة لها مجموعها) ── */
  A.CUR = { USD: { sym: "$", name: "دولار أمريكي", pre: true }, TRY: { sym: "₺", name: "ليرة تركية", pre: true }, SYP: { sym: "ل.س", name: "ليرة سورية", pre: false } };
  A.CURS = ["USD", "TRY", "SYP"];
  A.defCur = () => (A.S.settings.defaultCurrency && A.CUR[A.S.settings.defaultCurrency] ? A.S.settings.defaultCurrency : "USD");
  A.curOf = x => (x && x.currency && A.CUR[x.currency] ? x.currency : A.defCur());
  A.moneyT = (n, cur) => { cur = cur || A.defCur(); const c = A.CUR[cur] || { sym: cur, pre: false }, v = A.num(Math.abs(n)), neg = n < 0 ? "-" : ""; return c.pre ? `${neg}${c.sym}${v}` : `${neg}${v} ${c.sym}`; };
  A.money = (n, cur) => `<span class="num">${esc(A.moneyT(n, cur))}</span>`;
  A.sumBy = (arr, amt, curf) => { const o = {}; arr.forEach(x => { const c = curf ? curf(x) : A.curOf(x); o[c] = (o[c] || 0) + (Number(amt(x)) || 0); }); return o; };
  A.curEntries = o => { const ks = Object.keys(o || {}).filter(k => Math.abs(o[k]) > 0.0001); ks.sort((a, b) => (A.CURS.indexOf(a) + 9) % 9 - (A.CURS.indexOf(b) + 9) % 9); return ks.map(k => [k, o[k]]); };
  A.hasAmt = o => A.curEntries(o).length > 0;
  A.mmT = (o, sep) => { const e = A.curEntries(o); return e.length ? e.map(([c, v]) => A.moneyT(v, c)).join(sep || " + ") : A.moneyT(0); };
  A.mm = o => { const e = A.curEntries(o); return e.length ? e.map(([c, v]) => `<span class="num mm">${esc(A.moneyT(v, c))}</span>`).join("") : `<span class="num mm">${esc(A.moneyT(0))}</span>`; };
  A.METHODS = { cash: "نقداً", shamcash: "شام كاش" };
  A.methodLabel = m => A.METHODS[m] || ({ transfer: "حوالة", other: "أخرى" }[m]) || "—";
  A.curSelect = (name, val) => `<select class="select" name="${name}">${A.CURS.map(c => `<option value="${c}" ${val === c ? "selected" : ""}>${A.CUR[c].name} (${A.CUR[c].sym})</option>`).join("")}</select>`;
  A.initials = n => { const p = String(n || "?").trim().split(/\s+/); return (p[0][0] + (p[1] ? p[1][0] : "")).toUpperCase(); };
  A.hue = s => { let h = 0; s = String(s || ""); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360; return h; };
  A.avatarStyle = s => { const h = A.hue(s); return `background:linear-gradient(135deg,hsl(${h} 75% 55%),hsl(${(h + 50) % 360} 80% 52%))`; };
  A.avatar = (name, cls, online) => `<span class="avatar ${cls || ""}" style="${A.avatarStyle(name)}">${esc(A.initials(name))}${online ? '<i class="dot"></i>' : ""}</span>`;
  A.waLink = (phone, text) => { const d = String(phone || "").replace(/[^\d]/g, ""); return d ? `https://wa.me/${d}?text=${encodeURIComponent(text || "")}` : ""; };
  A.sum = (arr, f) => arr.reduce((s, x) => s + (Number(f(x)) || 0), 0);
  A.download = (name, content, type) => { const b = new Blob([content], { type: type || "text/plain" }); const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); };
  A.csv = (name, rows) => { const body = rows.map(r => r.map(c => { c = c == null ? "" : String(c); return /[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c; }).join(",")).join("\r\n"); A.download(name, "\ufeff" + body, "text/csv;charset=utf-8"); };

  /* ───────────────────────── الأيقونات ───────────────────────── */
  const P = {
    home: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    userplus: '<path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><path d="M20 8v6M23 11h-6"/>',
    card: '<rect x="1" y="4" width="22" height="16" rx="2"/><path d="M1 10h22"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
    chart: '<path d="M12 20V10M18 20V4M6 20v-4"/>',
    activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
    sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
    bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
    printer: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
    chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/>',
    x: '<path d="M18 6L6 18M6 6l12 12"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4M12 17h.01"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5M12 15V3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M17 8l-5-5-5 5M12 3v12"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    wifi: '<path d="M5 12.55a11 11 0 0 1 14.08 0M1.42 9a16 16 0 0 1 21.16 0M8.53 16.11a6 6 0 0 1 6.95 0M12 20h.01"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    sun: '<circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>',
    menu: '<path d="M3 12h18M3 6h18M3 18h18"/>',
    right: '<path d="M9 18l6-6-6-6"/>', left: '<path d="M15 18l-6-6 6-6"/>', down: '<path d="M6 9l6 6 6-6"/>',
    dollar: '<path d="M12 1v22"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
    trend: '<path d="M23 6l-9.5 9.5-5-5L1 18"/><path d="M17 6h6v6"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    filter: '<path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    mail: '<path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/><path d="M22 6l-10 7L2 6"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    pin: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
    zap: '<path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>',
    undo: '<path d="M1 4v6h6"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>',
    more: '<circle cx="12" cy="5" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="12" cy="19" r="1.2"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19M14.12 14.12a3 3 0 1 1-4.24-4.24M1 1l22 22"/>',
    receipt: '<path d="M4 2v20l3-2 3 2 3-2 3 2 3-2 1 .67V2l-1 .67L17 2l-3 2-3-2-3 2-3-2z"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    box: '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="M3.27 6.96L12 12.01l8.73-5.05M12 22.08V12"/>',
    key: '<path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.78 7.78 5.5 5.5 0 0 1 7.78-7.78zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/>',
    refresh: '<path d="M23 4v6h-6M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
    star: '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>',
    ext: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6M10 14L21 3"/>',
    db: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>'
  };
  A.ic = (n, cls) => `<svg class="ico ${cls || ""}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || P.info}</svg>`;

  /* ───────────────────────── الحالة العامة ───────────────────────── */
  const DEFAULT_SETTINGS = {
    companyName: "Harbnoush Network", companyPhone: "", companyAddress: "", defaultCurrency: "USD", invoicePrefix: "HN", activeYear: "2027", workStart: 7, workEnd: 23, featClosing: false, featMonthLock: false, alertOffHours: false, winbackTemplate: "مرحباً {name} 🌟\nلاحظنا أنك لم تجدّد اشتراك الإنترنت منذ {months} أشهر، ونفتقدك في {company}!\nيسعدنا عودتك — المبلغ المعتاد {amount} فقط.\nنحن بخدمتك دائماً.", remindTemplate: "مرحباً {name} 🌟\nنذكّرك من {company} بأن اشتراك الإنترنت {when}.\nالمبلغ المعتاد: {amount}\nنشكر لك ثقتك بنا.",
    invoiceFooter: "شكراً لثقتكم بنا.", staffCanDelete: false, dueDay: 10, plans: []
  };
  const S = (A.S = {
    user: null, me: null, audit: {}, locks: {}, _permSig: "", customers: [], payments: [], debts: [], allCustomers: [], allPayments: [], allDebts: [], expenses: [], reminders: {}, _pay: [], _debt: [], _xPay: {}, _xDebt: {}, _subYear: "", year: "2027", logs: [], profiles: [], presence: {},
    settings: { ...DEFAULT_SETTINGS }, cMap: {}, pMap: {}, agg: {}, ready: {}, notifs: [], logLimit: 400,
    online: navigator.onLine, pending: false, sessionStart: Date.now()
  });
  const listeners = {};
  A.on = (ev, fn) => { (listeners[ev] = listeners[ev] || []).push(fn); return () => { listeners[ev] = listeners[ev].filter(f => f !== fn); }; };
  A.emit = (ev, d) => (listeners[ev] || []).slice().forEach(f => { try { f(d); } catch (e) { console.error(e); } });

  /* ───────── الصلاحيات الدقيقة (لكل موظف) ───────── */
  A.PERMS = [
    ["pay", "تسجيل دفعات جديدة"], ["editPay", "تعديل الدفعات"], ["delPay", "حذف الدفعات"],
    ["debt", "إدارة الديون (إضافة / تعديل / تسديد)"], ["delDebt", "حذف الديون"],
    ["cust", "إضافة وتعديل الزبائن"], ["delCust", "حذف الزبائن"],
    ["reports", "رؤية التقارير"], ["export", "تصدير Excel وطباعة التقارير"], ["logs", "رؤية سجل النشاط ونشاط بقية الموظفين"], ["expenses", "إدارة المصاريف ورؤية صافي الربح"]
  ];
  A.PRESETS = {
    collector: { label: "موظف تحصيل", perms: { pay: true, editPay: false, delPay: false, debt: true, delDebt: false, cust: true, delCust: false, reports: false, export: false, logs: false, expenses: false } },
    full: { label: "موظف كامل (بلا حذف)", perms: { pay: true, editPay: true, delPay: false, debt: true, delDebt: false, cust: true, delCust: false, reports: true, export: true, logs: false, expenses: false } },
    manager: { label: "مشرف", perms: { pay: true, editPay: true, delPay: true, debt: true, delDebt: true, cust: true, delCust: false, reports: true, export: true, logs: true, expenses: false } }
  };
  /** الصلاحيات الفعلية لحساب: المدير كل شيء، المراقب عرض فقط، والموظف حسب perms (وإن لم تُحدَّد فالسلوك القديم) */
  A.permOf = p => {
    const all = k => Object.fromEntries(A.PERMS.map(x => [x[0], k]));
    if (!p) return all(false); if (p.role === "admin") return all(true);
    if (p.role === "viewer") return { ...all(false), reports: true, export: true, logs: true };
    const del = !!S.settings.staffCanDelete;
    return { ...all(false), pay: true, editPay: true, debt: true, cust: true, reports: true, export: true, logs: true, delPay: del, delDebt: del, delCust: false, ...(p.perms || {}) };
  };
  A.can = act => {
    const me = S.me; if (!me || me.active === false) return false;
    if (act === "admin") return me.role === "admin"; if (me.role === "admin") return true;
    const P = A.permOf(me);
    if (act === "write") return me.role === "staff" && !!(P.pay || P.editPay || P.debt || P.cust);
    if (act === "delete") return me.role === "staff" && !!(P.delPay || P.delDebt || P.delCust);
    return !!P[act];
  };
  A.need = k => { if (A.can(k)) return true; A.toast("ليست لديك صلاحية لهذا الإجراء — اطلبها من المدير", { type: "warn" }); return false; };
  A.roleLabel = r => ({ admin: "مدير", staff: "موظف", viewer: "مراقب (قراءة فقط)" }[r] || "—");

  /* ───────────────────────── Firebase ───────────────────────── */
  A.initFirebase = () => {
    if (!firebase.apps.length) firebase.initializeApp(window.FIREBASE_CONFIG);
    A.auth = firebase.auth();
    A.db = firebase.firestore();
    try { A.db.enablePersistence({ synchronizeTabs: true }).catch(() => { }); } catch (e) { }
  };
  A.FV = () => firebase.firestore.FieldValue;
  A.TS = () => firebase.firestore.Timestamp;
  const col = n => A.db.collection(COLS[n] || n);
  A.col = col;

  A.createAuthUser = async (email, pass) => {
    const app = firebase.initializeApp(window.FIREBASE_CONFIG, "sec" + Date.now());
    try { const cred = await app.auth().createUserWithEmailAndPassword(email, pass); await app.auth().signOut(); return cred.user.uid; }
    finally { try { app.delete(); } catch (e) { } }
  };

  /** تحميل ملف المستخدم الحالي. يرجع: ok | pending | inactive */
  A.loadProfile = async user => {
    const ref = col("profiles").doc(user.uid);
    let snap = await ref.get();
    if (!snap.exists) {
      // هل النظام جديد؟ أول مستخدم يصبح مديراً
      const boot = await col("meta").doc("bootstrap").get();
      if (!boot.exists) {
        const b = A.batch();
        const prof = { name: user.displayName || (user.email || "").split("@")[0], email: user.email, role: "admin", active: true, createdAt: A.FV().serverTimestamp() };
        b.set(ref, prof); b.set(col("meta").doc("bootstrap"), { by: user.uid, at: A.FV().serverTimestamp() });
        await b.commit();
        // الإعدادات تُكتب بعد إنشاء الملف الشخصي (القواعد تقرأ الحالة السابقة للدفعة)
        await col("meta").doc("settings").set({ ...DEFAULT_SETTINGS, createdAt: A.FV().serverTimestamp() }, { merge: true });
        snap = await ref.get();
      } else return "pending";
    }
    S.me = { id: user.uid, ...snap.data() };
    return S.me.active === false ? "inactive" : "ok";
  };

  /* ───────────────────────── الاشتراكات اللحظية ───────────────────────── */
  const unsubs = [];
  const pad2 = n => String(n).padStart(2, "0");
  A.daysBetween = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 86400000);
  /** موعد التجديد القادم: يوم التجديد المحدد للزبون، وإلا يوم آخر دفعة، وإلا يوم بدء الاشتراك — في الشهر التالي لآخر شهر مدفوع */
  A.nextDue = (c, a) => {
    const day = Number(c.renewDay) || Number(String(a.last || c.startDate || "").slice(8, 10)) || 1, nm = A.addMonths(a.paidUntil, 1), [y, m] = nm.split("-").map(Number), dim = new Date(y, m, 0).getDate();
    return `${y}-${pad2(m)}-${pad2(Math.min(day, dim))}`;
  };
  A.dueLabel = a => { const d = a.daysLeft; return d == null ? "—" : d < 0 ? `انتهى منذ ${-d} يوم` : d === 0 ? "ينتهي اليوم" : d === 1 ? "ينتهي غداً" : `بعد ${d} أيام`; };
  A.remindText = c => {
    const a = S.agg[c.id] || {}, tpl = S.settings.remindTemplate || DEFAULT_SETTINGS.remindTemplate, d = a.nextDue ? A.fmtDate(a.nextDue) : "";
    const when = a.daysLeft == null ? "يحتاج تجديداً" : a.daysLeft < 0 ? `انتهى بتاريخ ${d}` : a.daysLeft === 0 ? `ينتهي اليوم (${d})` : a.daysLeft === 1 ? `ينتهي غداً (${d})` : `ينتهي بتاريخ ${d}`;
    return tpl.replace(/\{name\}/g, c.name).replace(/\{company\}/g, S.settings.companyName || "").replace(/\{when\}/g, when).replace(/\{date\}/g, d).replace(/\{amount\}/g, a.count ? A.moneyT(a.lastAmt, a.lastCur) : "");
  };
  A.winbackText = c => { const a = S.agg[c.id] || {}, tpl = S.settings.winbackTemplate || DEFAULT_SETTINGS.winbackTemplate; return tpl.replace(/\{name\}/g, c.name).replace(/\{company\}/g, S.settings.companyName || "").replace(/\{months\}/g, String(a.late || 2)).replace(/\{amount\}/g, a.count ? A.moneyT(a.lastAmt, a.lastCur) : "").replace(/\{date\}/g, a.paidUntil ? A.fmtMonth(a.paidUntil) : ""); };
  A.markReminded = (c, kind) => { const a = S.agg[c.id] || {}; return A.write(b => b.set(col("reminders").doc(c.id), { customerId: c.id, name: c.name, kind: kind || "renew", atMs: Date.now(), at: A.FV().serverTimestamp(), due: a.nextDue || "", by: S.user.uid, byName: (S.me && S.me.name) || "" }), logBase("customer.remind", "customer", c.id, kind === "winback" ? `إرسال رسالة استعادة للزبون المتراجع «${c.name}» (${a.late} أشهر)` : `إرسال تذكير تجديد للزبون «${c.name}» (${A.dueLabel(a)})`, { customerId: c.id, customerName: c.name })); };
  A.activeYear = () => String(S.settings.activeYear || "2027");
  const compute = () => {
    const today = A.today(), cur = A.monthKey(), dueDay = Number(S.settings.dueDay) || 10, dom = new Date().getDate();
    S.year = A.activeYear(); S.cMap = {}; S.pMap = {}; S.agg = {};
    { const sp = new Set(S._pay.map(p => p.id)), sd = new Set(S._debt.map(d => d.id)); S.allPayments = S._pay.concat(Object.values(S._xPay).filter(p => !sp.has(p.id))); S.allDebts = S._debt.concat(Object.values(S._xDebt).filter(d => !sd.has(d.id))); }
    // كل سنة لها زبائنها ودفعاتها وديونها: القوائم الرئيسية تعرض «سنة العمل» فقط، والسنوات الأخرى في قسم الجرد
    S.allCustomers.forEach(c => { c._y = String(c.year || (c.legacy ? "2026" : S.year)); S.cMap[c.id] = c; S.agg[c.id] = { paid: {}, count: 0, last: "", lastCreated: 0, paidUntil: "", openDebt: {}, hasDebt: false, debtCount: 0, overdueDebt: 0, pay: "na", late: 0, speed: "", lastAmt: 0, lastCur: A.defCur(), monthly: {} }; });
    S.allPayments.forEach(p => { const c = S.cMap[p.customerId]; p._y = String(p.year || (c ? c._y : String(p.date).slice(0, 4))); });
    S.allDebts.forEach(d => { const c = S.cMap[d.customerId]; d._y = String(d.year || (c ? c._y : String(d.date).slice(0, 4))); });
    S.customers = S.allCustomers.filter(c => c._y === S.year); S.payments = S.allPayments.filter(p => p._y === S.year); S.debts = S.allDebts.filter(d => d._y === S.year);
    S.allPayments.forEach(p => {
      const a = S.agg[p.customerId]; if (!a) return; const pc = A.curOf(p), n = Math.max(1, Number(p.months) || 1);
      a.paid[pc] = (a.paid[pc] || 0) + (Number(p.amount) || 0); a.count++;
      const cr = (A.toDate(p.createdAt) || 0) * 1;
      if (!a.last || p.date > a.last || (p.date === a.last && cr >= a.lastCreated)) { a.last = p.date; a.lastCreated = cr; a.speed = p.speed || a.speed; a.lastAmt = (Number(p.amount) || 0) / n; a.lastCur = pc; }
      const end = A.addMonths(p.period || String(p.date).slice(0, 7), n - 1);
      if (!a.paidUntil || end > a.paidUntil) a.paidUntil = end;
    });
    S.allCustomers.forEach(c => { const a = S.agg[c.id]; if (a.count) a.monthly = { [a.lastCur]: a.lastAmt }; });
    S.allDebts.forEach(d => {
      const a = S.agg[d.customerId]; if (!a) return; const dc = A.curOf(d);
      const rem = (Number(d.amount) || 0) - (Number(d.paid) || 0);
      if (rem > 0.0001) { a.openDebt[dc] = (a.openDebt[dc] || 0) + rem; a.hasDebt = true; a.debtCount++; if (d.dueDate && d.dueDate < today) a.overdueDebt++; }
    });
    S.allCustomers.forEach(c => {
      const a = S.agg[c.id];
      if (c._y !== S.year) a.pay = "archived";
      else if (c.status !== "active") a.pay = "inactive";
      else if (a.paidUntil && a.paidUntil >= cur) a.pay = "paid";
      else {
        a.late = a.paidUntil ? A.diffMonths(cur, a.paidUntil) : 0;
        a.pay = (a.late <= 1 && dom < dueDay && a.paidUntil) ? "due" : "late";
      }
    });
    // ── مواعيد التجديد: متى يستحق الاشتراك القادم لكل زبون فعّال ──
    const ex = { late: 0, d0: 0, d1: 0, d3: 0, d7: 0 }, churn = { m2: 0, m3: 0, m4: 0, all: 0 };
    S.customers.forEach(c => { const a = S.agg[c.id]; if (c.status === "active" && a.paidUntil && a.late >= 2 && a.pay === "late") { churn.all++; if (a.late === 2) churn.m2++; else if (a.late === 3) churn.m3++; else churn.m4++; } });
    S.allCustomers.forEach(c => { const a = S.agg[c.id]; a.nextDue = ""; a.daysLeft = null; if (c._y !== S.year || c.status !== "active" || !a.paidUntil) return; a.nextDue = A.nextDue(c, a); a.daysLeft = A.daysBetween(today, a.nextDue); const dl = a.daysLeft; if (dl < 0) ex.late++; else { if (dl === 0) ex.d0++; if (dl === 1) ex.d1++; if (dl <= 3) ex.d3++; if (dl <= 7) ex.d7++; } });
    const od = {}; S.debts.forEach(d => { const r = (Number(d.amount) || 0) - (Number(d.paid) || 0); if (r > 0.0001) { const k = A.curOf(d); od[k] = (od[k] || 0) + r; } });
    S.totals = {
      customers: S.customers.length, active: S.customers.filter(c => c.status === "active").length,
      late: S.customers.filter(c => S.agg[c.id].pay === "late").length, due: S.customers.filter(c => S.agg[c.id].pay === "due").length,
      openDebt: od, debtors: S.customers.filter(c => S.agg[c.id].hasDebt).length,
      exp: ex, churn, overdueDebts: S.debts.filter(d => d.dueDate && d.dueDate < today && (Number(d.amount) - Number(d.paid || 0)) > 0.0001).length
    };
  };
  A.recompute = compute;
  const flush = A.raf(() => { compute(); A.emit("data"); if (S.ready.customers && S.allCustomers.some(c => !c.year) && A.can("admin")) setTimeout(A.fixYears, 800); });
  const sub = (name, q, apply, opts) => {
    let first = true;
    const u = q.onSnapshot(snap => {
      apply(snap, first); first = false; S.ready[name] = true; A.usage.read(snap.docChanges ? snap.docChanges().length || (snap.empty ? 0 : 0) : 1);
      S.pending = !!(snap.metadata && snap.metadata.hasPendingWrites); S.fromCache = !!(snap.metadata && snap.metadata.fromCache);
      A.emit("sync"); flush();
    }, err => { A.logError("snapshot:" + name, err); console.error("snapshot error", name, err); S.ready[name] = true; if (err && err.code === "permission-denied") A.toast("لا تملك صلاحية قراءة «" + name + "» — راجع قواعد Firestore", { type: "bad" }); flush(); });
    unsubs.push(u); return u;
  };
  const docsOf = snap => snap.docs.map(d => ({ id: d.id, ...d.data() }));
  /* ───── عدّاد الاستخدام (تقديري): قراءات وكتابات وحذف لكل مستخدم يومياً ───── */
  const U = { r: 0, w: 0, d: 0, fr: 0, fw: 0, fd: 0 };
  A.usage = { read: n => { U.r += Number(n) || 0; }, write: n => { U.w += Number(n) || 0; }, del: n => { U.d += Number(n) || 0; }, snap: () => ({ ...U }) };
  A.batch = () => {
    const raw = A.db.batch(), b = {
      set: (r, d, o) => { A.usage.write(1); o ? raw.set(r, d, o) : raw.set(r, d); return b; }, update: (r, d) => { A.usage.write(1); raw.update(r, d); return b; },
      delete: r => { A.usage.del(1); raw.delete(r); return b; }, commit: () => { A.usage.read(2); return raw.commit(); } // +2 قراءة تقريبية لتقييم القواعد
    };
    return b;
  };
  A.flushUsage = () => {
    if (!S.user) return Promise.resolve(); const r = U.r - U.fr, w = U.w - U.fw, d = U.d - U.fd; if (!r && !w && !d) return Promise.resolve();
    U.fr = U.r; U.fw = U.w; U.fd = U.d; const FV = A.FV(), day = A.today();
    return col("usage").doc(day + "_" + S.user.uid).set({ date: day, uid: S.user.uid, name: (S.me && S.me.name) || S.user.email, reads: FV.increment(r), writes: FV.increment(w), deletes: FV.increment(d), updatedMs: Date.now() }, { merge: true }).catch(() => { U.fr -= r; U.fw -= w; U.fd -= d; });
  };
  A.startUsage = () => { clearInterval(A._usageT); A._usageT = setInterval(A.flushUsage, 300000); document.addEventListener("visibilitychange", () => { if (document.hidden) A.flushUsage(); }); window.addEventListener("pagehide", () => { A.flushUsage(); }); };

  A.start = () => {
    S.sessionStart = Date.now(); S.ready = {}; S.epochAtLogin = Number((S.me && S.me.sessionEpoch) || 0); S._kicked = false;
    try { S.notifs = JSON.parse(localStorage.getItem("hn_notifs_" + S.user.uid) || "[]"); } catch (e) { S.notifs = []; }
    sub("customers", col("customers"), s => { S.allCustomers = docsOf(s); });
    sub("profiles", col("profiles"), s => { S.profiles = docsOf(s); const me = S.profiles.find(p => p.id === S.user.uid); if (me) { const sig0 = S._permSig, sig = me.role + JSON.stringify(me.perms || {}); S.me = me; S._permSig = sig; if (sig0 && sig0 !== sig) A.emit("role"); if (me.active === false) A.emit("deactivated"); if (Number(me.sessionEpoch || 0) > Number(S.epochAtLogin || 0)) A.emit("kicked"); } });
    sub("presence", col("presence"), s => { S.presence = {}; s.docs.forEach(d => (S.presence[d.id] = d.data())); });
    sub("settings", col("meta").doc("settings"), d => { S.settings = { ...DEFAULT_SETTINGS, ...(d.exists ? d.data() : {}) }; A.subYear(); });
    if (A.can("logs")) A.subLogs(); else S.ready.logs = true;
    sub("reminders", col("reminders").where("atMs", ">=", Date.now() - 7 * 86400000), s => { S.reminders = {}; s.docs.forEach(d => (S.reminders[d.id] = d.data())); });
    if (A.can("admin")) sub("audit", col("meta").doc("audit"), d => { S.audit = d.exists ? (d.data().reviewed || {}) : {}; });
    sub("locks", col("meta").doc("locks"), d => { S.locks = d.exists ? (d.data().months || {}) : {}; });
    A.startPresence(); A.startUsage();
  };
  /** الدفعات والديون تُحمَّل لسنة العمل فقط (سرعة وتوفير قراءات). باقي السنوات عند الطلب من ملف الزبون */
  A.subYear = () => {
    const y = A.activeYear(); if (S._subYear === y) return; S._subYear = y;
    if (A._unPay) A._unPay(); if (A._unDebt) A._unDebt();
    S.ready.payments = false; S.ready.debts = false; S._xPay = {}; S._xDebt = {}; S._hist = {};
    A._unPay = sub("payments", col("payments").where("year", "==", y), s => { S._pay = docsOf(s); });
    A._unDebt = sub("debts", col("debts").where("year", "==", y), s => { S._debt = docsOf(s); });
    if (A._unExp) A._unExp(); S.expenses = [];
    if (A.can("expenses")) A._unExp = sub("expenses", col("expenses").where("year", "==", y), s => { S.expenses = docsOf(s); }); else { A._unExp = null; S.ready.expenses = true; }
  };
  /** يجلب دفعات وديون زبون من سنة غير سنة العمل (مرة واحدة) */
  A.loadHistory = async id => {
    S._hist = S._hist || {}; if (S._hist[id]) return; S._hist[id] = true;
    try {
      const [ps, ds] = await Promise.all([col("payments").where("customerId", "==", id).get(), col("debts").where("customerId", "==", id).get()]);
      ps.docs.forEach(d => { S._xPay[d.id] = { id: d.id, ...d.data() }; }); ds.docs.forEach(d => { S._xDebt[d.id] = { id: d.id, ...d.data() }; }); flush();
    } catch (e) { console.error(e); S._hist[id] = false; }
  };
  /** ترقية البيانات القديمة (بلا حقل سنة): يُثبَّت للزبون ولدفعاته وديونه مرة واحدة. للمدير فقط */
  A.fixYears = async () => {
    if (S._fixing || !A.can("admin")) return; const todo = S.allCustomers.filter(c => !c.year); if (!todo.length) return; S._fixing = true;
    try {
      for (let i = 0; i < todo.length; i += 20) {
        await Promise.all(todo.slice(i, i + 20).map(async c => {
          const y = c._y, [ps, ds] = await Promise.all([col("payments").where("customerId", "==", c.id).get(), col("debts").where("customerId", "==", c.id).get()]);
          const b = A.batch(); b.update(col("customers").doc(c.id), { year: y });
          ps.docs.forEach(d => { if (!d.data().year) b.update(d.ref, { year: y }); }); ds.docs.forEach(d => { if (!d.data().year) b.update(d.ref, { year: y }); });
          await b.commit();
        }));
      }
    } catch (e) { console.error("fixYears", e); } finally { S._fixing = false; }
  };
  A.subLogs = () => {
    unsubLogs();
    A._unLogs = col("logs").orderBy("ts", "desc").limit(S.logLimit).onSnapshot(snap => {
      const initial = !S.ready.logs;
      S.logs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      if (!initial) snap.docChanges().forEach(ch => { if (ch.type === "added" && !ch.doc.metadata.hasPendingWrites) { const l = { id: ch.doc.id, ...ch.doc.data() }; if (l.uid !== S.user.uid) A.notifyFromLog(l); } });
      S.ready.logs = true; A.emit("sync"); flush();
    }, err => { console.error(err); S.ready.logs = true; flush(); });
  };
  const unsubLogs = () => { if (A._unLogs) { A._unLogs(); A._unLogs = null; } };
  A.stop = () => { A.flushUsage(); unsubs.splice(0).forEach(u => { try { u(); } catch (e) { } }); unsubLogs(); clearInterval(A._pres); clearInterval(A._usageT); S.customers = []; S.payments = []; S.debts = []; S.allCustomers = []; S.allPayments = []; S.allDebts = []; S._pay = []; S._debt = []; S._xPay = {}; S._xDebt = {}; S._subYear = ""; S.logs = []; S.profiles = []; S.ready = {}; S.me = null; };

  /* ───────────────────────── الحضور (من متصل الآن) ───────────────────────── */
  A.startPresence = () => {
    const beat = () => { if (!S.user) return; col("presence").doc(S.user.uid).set({ name: (S.me && S.me.name) || S.user.email, lastSeen: A.FV().serverTimestamp(), online: !document.hidden, device: A.deviceLabel() }, { merge: true }).catch(() => { }); };
    beat(); clearInterval(A._pres); A._pres = setInterval(beat, 60000);
    document.addEventListener("visibilitychange", beat);
    window.addEventListener("pagehide", () => { try { col("presence").doc(S.user.uid).set({ online: false, lastSeen: A.FV().serverTimestamp() }, { merge: true }); } catch (e) { } });
  };
  A.isOnline = uid => { const p = S.presence[uid]; if (!p || !p.online) return false; const d = A.toDate(p.lastSeen); return !!d && Date.now() - d.getTime() < 150000; };

  /* ───────────────────────── الكتابة + السجل ───────────────────────── */
  const logBase = (action, entity, entityId, summary, extra) => ({
    action, entity, entityId: entityId || "", summary, customerId: "", customerName: "", uid: S.user.uid, userName: (S.me && S.me.name) || S.user.email,
    userEmail: S.user.email, ts: A.FV().serverTimestamp(), tsClient: Date.now(), ...(extra || {})
  });
  /** ينفّذ مجموعة عمليات + سجل بشكل ذري. لا ننتظر الخادم (سرعة) — نعالج الخطأ فقط */
  A.write = (build, log) => {
    const b = A.batch(); build(b); if (log) b.set(col("logs").doc(), log);
    const p = b.commit(); p.catch(e => A.writeError(e)); return p;
  };
  /* ───── سجل أخطاء محلي (يساعد في كشف الخلل قبل التشغيل الفعلي) ───── */
  A.errs = () => { try { return JSON.parse(localStorage.getItem("hn_errlog") || "[]"); } catch (e) { return []; } };
  A.logError = (src, e) => { try { const l = A.errs(); l.unshift({ at: Date.now(), src, msg: String((e && (e.message || e.code)) || e).slice(0, 300), code: (e && e.code) || "", where: location.hash }); localStorage.setItem("hn_errlog", JSON.stringify(l.slice(0, 40))); } catch (x) { } };
  window.addEventListener("error", ev => A.logError("js", ev.error || ev.message)); window.addEventListener("unhandledrejection", ev => A.logError("promise", ev.reason));
  A.writeError = e => {
    A.logError("write", e);
    console.error(e);
    const m = e && e.code === "permission-denied" ? "ليس لديك صلاحية لهذه العملية" : "تعذّر الحفظ: " + ((e && e.message) || "خطأ غير معروف");
    A.toast(m, { type: "bad", title: "فشلت العملية" });
  };
  const byMe = () => ({ by: S.user.uid, byName: (S.me && S.me.name) || S.user.email });
  const stamp = () => ({ ...byMe(), createdAt: A.FV().serverTimestamp() });
  const upd = () => ({ updatedBy: S.user.uid, updatedByName: (S.me && S.me.name) || S.user.email, updatedAt: A.FV().serverTimestamp() });

  // ----- الزبائن -----
  const nnCache = new Map();
  A.normName = n => { n = String(n == null ? "" : n); let v = nnCache.get(n); if (v === undefined) { v = n.replace(/[\u064B-\u065F\u0670\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/\s+/g, " ").trim().toLowerCase(); if (nnCache.size > 30000) nnCache.clear(); nnCache.set(n, v); } return v; };
  /** يرجع الزبون المكرَّر داخل نفس السنة (بالاسم العربي أو الإنكليزي) أو null */
  A.dupCustomer = (id, name, nameEn) => {
    const y = id && S.cMap[id] ? S.cMap[id]._y : S.year, a = A.normName(name), e = A.normName(nameEn);
    for (const c of S.allCustomers) { if (c.id === id || c._y !== y) continue; if (a && A.normName(c.name) === a) return { ...c, _by: "ar" }; if (e && c.nameEn && A.normName(c.nameEn) === e) return { ...c, _by: "en" }; }
    return null;
  };
  /** زبائن سنوات أخرى لم تُنسخ بعد إلى سنة العمل */
  A.copyCandidates = () => {
    const have = new Set(S.customers.map(c => c.copiedFrom).filter(Boolean)), names = new Set(S.customers.map(c => A.normName(c.name)));
    return S.allCustomers.filter(c => c._y !== S.year && !have.has(c.id) && !names.has(A.normName(c.name)));
  };
  A.copyCustomersToActive = async ids => {
    const target = S.year, ok = new Set(A.copyCandidates().map(c => c.id)), list = ids.map(id => S.cMap[id]).filter(c => c && ok.has(c.id));
    if (!list.length) return 0;
    const ops = list.map(c => [col("customers").doc("y" + target + "_" + c.id), { name: c.name, nameEn: c.nameEn || "", phone: c.phone || "", address: c.address || "", status: "active", startDate: c.startDate || A.today(), notes: c.notes || "", year: target, copiedFrom: c.id, copiedFromYear: c._y, ...stamp() }]);
    for (let i = 0; i < ops.length; i += 400) {
      const part = ops.slice(i, i + 400);
      await A.write(b => part.forEach(([r, d]) => b.set(r, d)), i === 0 ? logBase("customer.add", "customer", "", `نسخ ${list.length} زبون من جرد ${[...new Set(list.map(c => c._y))].join("، ")} إلى سنة ${target}`, {}) : null);
    }
    return list.length;
  };
  A.yearOfCustomer = id => (S.cMap[id] && S.cMap[id]._y) || S.year;
  A.saveCustomer = (id, d) => {
    const clean = { name: d.name.trim().replace(/\s+/g, " "), nameEn: (d.nameEn || "").trim().replace(/\s+/g, " "), phone: (d.phone || "").trim(), address: (d.address || "").trim(), renewDay: Math.min(28, Math.max(0, Number(d.renewDay) || 0)), status: d.status || "active", startDate: d.startDate || A.today(), notes: (d.notes || "").trim() };
    const dup = A.dupCustomer(id, clean.name, clean.nameEn); if (dup) throw new Error(dup._by === "en" ? "يوجد زبون بنفس هذا الاسم الإنكليزي مسبقاً" : "يوجد زبون بنفس هذا الاسم مسبقاً");
    if (id) {
      const ref = col("customers").doc(id), old = S.cMap[id] || {};
      const changes = Object.keys(clean).filter(k => String(old[k] ?? "") !== String(clean[k])).map(k => k), LBL = { name: "الاسم", nameEn: "الاسم EN", phone: "الهاتف", address: "العنوان", status: "الحالة", startDate: "تاريخ البدء", notes: "ملاحظات" }, fmtV = (o, k) => `${LBL[k] || k}: ${o[k] == null || o[k] === "" ? "—" : o[k]}`;
      A.write(b => { b.update(ref, { ...clean, ...upd() }); if (old.name !== clean.name) S.allPayments.filter(p => p.customerId === id).concat(S.allDebts.filter(x => x.customerId === id)).forEach(x => b.update(A.db.collection(S.allPayments.includes(x) ? COLS.payments : COLS.debts).doc(x.id), { customerName: clean.name })); },
        logBase("customer.edit", "customer", id, `تعديل بيانات الزبون «${clean.name}»`, { customerId: id, customerName: clean.name, changes: changes.join("، "), before: changes.map(k => fmtV(old, k)).join(" • "), after: changes.map(k => fmtV(clean, k)).join(" • ") }));
      return id;
    }
    const ref = col("customers").doc();
    A.write(b => b.set(ref, { ...clean, year: S.year, ...stamp() }), logBase("customer.add", "customer", ref.id, `إضافة زبون جديد «${clean.name}»`, { customerId: ref.id, customerName: clean.name }));
    return ref.id;
  };
  A.deleteCustomer = async id => {
    const c = S.cMap[id]; if (!c) return;
    const ps = S.allPayments.filter(p => p.customerId === id), ds = S.allDebts.filter(p => p.customerId === id);
    const refs = [...ps.map(p => col("payments").doc(p.id)), ...ds.map(d => col("debts").doc(d.id)), col("customers").doc(id)];
    const log = logBase("customer.delete", "customer", id, `حذف الزبون «${c.name}» مع ${ps.length} دفعة و${ds.length} دين`, { customerId: id, customerName: c.name, amount: A.sum(ps, p => p.amount), before: `${c.name} • ${ps.length} دفعة • ${ds.length} دين` });
    const children = { payments: ps.map(p => ({ id: p.id, data: clean(p) })), debts: ds.map(d => ({ id: d.id, data: clean(d) })) };
    const tr = col("trash").doc(), big = ps.length + ds.length > 900;
    for (let i = 0; i < refs.length; i += 400) {
      const part = refs.slice(i, i + 400);
      await A.write(b => { part.forEach(r => b.delete(r)); if (i === 0) b.set(tr, trashDoc("customer", id, `زبون «${c.name}» مع ${ps.length} دفعة و${ds.length} دين`, clean(c), { customerId: id, customerName: c.name, children: big ? { payments: [], debts: [], truncated: true } : children })); }, i === 0 ? log : null);
    }
  };
  /** استعادة عنصر من السلة (للمدير) */
  A.restoreTrash = async t => {
    const refOf = { payment: "payments", debt: "debts", customer: "customers", expense: "expenses" }[t.type]; if (!refOf) throw new Error("نوع غير معروف");
    if ((t.type === "payment" || t.type === "debt") && !S.cMap[t.customerId]) throw new Error("الزبون صاحب هذا السجل محذوف — استعد الزبون أولاً");
    const ops = [[col(refOf).doc(t.origId), t.data]];
    if (t.type === "customer" && t.children) { (t.children.payments || []).forEach(x => ops.push([col("payments").doc(x.id), x.data])); (t.children.debts || []).forEach(x => ops.push([col("debts").doc(x.id), x.data])); }
    for (let i = 0; i < ops.length; i += 400) { const part = ops.slice(i, i + 400), last = i + 400 >= ops.length; await A.write(b => { part.forEach(([r, d]) => b.set(r, d)); if (last) b.delete(col("trash").doc(t.id)); }, last ? logBase("trash.restore", t.type, t.origId, `استعادة من السلة: ${t.label}`, { customerId: t.customerId || "", customerName: t.customerName || "" }) : null); }
    return ops.length;
  };
  A.purgeTrash = async (ids, why) => {
    for (let i = 0; i < ids.length; i += 400) { const part = ids.slice(i, i + 400); await A.write(b => part.forEach(id => b.delete(col("trash").doc(id))), i === 0 ? logBase("trash.purge", "system", "", why || `حذف نهائي من السلة (${ids.length} عنصر)`, {}) : null); }
  };

  // ----- الدفعات -----
  A.receiptNo = () => { const d = new Date(); return `${S.settings.invoicePrefix || "INV"}-${String(d.getFullYear()).slice(2)}${p2(d.getMonth() + 1)}${p2(d.getDate())}-${Math.floor(1000 + Math.random() * 9000)}`; };
  /** الأشهر المُقفلة: لا يعدّل الموظفون دفعاتها وديونها (المدير يستطيع) */
  A.feat = k => !!S.settings[k];
  A.isLocked = date => A.feat("featMonthLock") && !!S.locks[String(date || "").slice(0, 7)] && !A.can("admin");
  A.lockMsg = "هذا الشهر مُقفل من المدير — لا يمكن إضافة أو تعديل أو حذف سجلاته";
  A.setLock = (month, on) => A.write(b => b.set(col("meta").doc("locks"), { months: { [month]: on ? { by: S.user.uid, byName: (S.me && S.me.name) || "", at: Date.now() } : A.FV().delete() } }, { merge: true }), logBase(on ? "month.lock" : "month.unlock", "system", "", `${on ? "إقفال" : "فتح"} شهر ${A.fmtMonth(month)}`, {}));
  A.savePayment = (id, d) => {
    const c = S.cMap[d.customerId]; if (!c) throw new Error("زبون غير موجود");
    if (A.isLocked(d.date) || (id && A.isLocked((S.allPayments.find(x => x.id === id) || {}).date))) throw new Error(A.lockMsg);
    const data = { customerId: d.customerId, customerName: c.name, amount: Number(d.amount), currency: d.currency || A.defCur(), speed: (d.speed || "").trim(), date: d.date, period: d.period, months: Math.max(1, Math.min(24, Number(d.months) || 1)), method: d.method || "cash", note: (d.note || "").trim() };
    if (id) {
      const old = S.allPayments.find(p => p.id === id) || {};
      A.write(b => b.update(col("payments").doc(id), { ...data, ...upd() }), logBase("payment.edit", "payment", id, `تعديل دفعة «${c.name}» من ${A.moneyT(old.amount, A.curOf(old))} إلى ${A.moneyT(data.amount, data.currency)}`, { customerId: c.id, customerName: c.name, amount: data.amount, currency: data.currency, beforeAmount: Number(old.amount) || 0, beforeCurrency: A.curOf(old), before: `${A.moneyT(old.amount, A.curOf(old))} / ${old.period}`, after: `${A.moneyT(data.amount, data.currency)} / ${data.period}` }));
      return id;
    }
    const ref = col("payments").doc();
    A.write(b => b.set(ref, { ...data, year: A.yearOfCustomer(d.customerId), receipt: A.receiptNo(), ...stamp() }), logBase("payment.add", "payment", ref.id, `دفعة ${A.moneyT(data.amount, data.currency)} من «${c.name}» عن ${A.fmtMonth(data.period)}${data.months > 1 ? ` (${data.months} أشهر)` : ""}`, { customerId: c.id, customerName: c.name, amount: data.amount, currency: data.currency }));
    return ref.id;
  };
  /** أعضاء «الدفعة المشتركة» (عدة عملات بإيصال واحد). تشمل الدفعات المستوردة من نوع 100+5$ */
  A.groupOf = p => p.group || (p.legacy && p.legacyData && /\+/.test(String(p.legacyData.amount || "")) ? `lg|${p.customerId}|${p.date}|${p.legacyData.amount}` : p.id);
  A.groupMembers = p => { const g = A.groupOf(p); return S.allPayments.filter(x => A.groupOf(x) === g).sort((a, b) => A.CURS.indexOf(A.curOf(a)) - A.CURS.indexOf(A.curOf(b))); };
  /** دفعة واحدة بعدة عملات: مستند لكل عملة (لتبقى كل المجاميع صحيحة) بإيصال ومجموعة واحدة وسجل واحد */
  A.savePaymentSplit = (d, lines) => {
    const c = S.cMap[d.customerId]; if (!c) throw new Error("زبون غير موجود"); if (A.isLocked(d.date)) throw new Error(A.lockMsg);
    const seen = new Set(); lines = lines.map(l => ({ amount: Number(l.amount), currency: l.currency })).filter(l => l.amount > 0);
    if (lines.length < 2) throw new Error("أضف مبلغين بعملتين مختلفتين");
    lines.forEach(l => { if (seen.has(l.currency)) throw new Error("العملة " + A.CUR[l.currency].name + " مكررة في نفس الدفعة — اجمع المبلغين في سطر واحد"); seen.add(l.currency); });
    const receipt = A.receiptNo(), group = col("payments").doc().id, year = A.yearOfCustomer(c.id), ids = [];
    const common = { customerId: c.id, customerName: c.name, speed: (d.speed || "").trim(), date: d.date, period: d.period, months: Math.max(1, Math.min(24, Number(d.months) || 1)), method: d.method || "cash", note: (d.note || "").trim(), receipt, group, year };
    A.write(b => lines.forEach(l => { const r = col("payments").doc(); ids.push(r.id); b.set(r, { ...common, amount: l.amount, currency: l.currency, ...stamp() }); }),
      logBase("payment.add", "payment", ids[0] || "", `دفعة مشتركة ${lines.map(l => A.moneyT(l.amount, l.currency)).join(" + ")} من «${c.name}» عن ${A.fmtMonth(d.period)}`, { customerId: c.id, customerName: c.name, amount: lines[0].amount, currency: lines[0].currency }));
    return ids;
  };
  /* ───── سلة المحذوفات: لا شيء يُحذف نهائياً — يُنقل للسلة ويستعيده المدير ───── */
  const trashDoc = (type, origId, label, data, x) => ({ type, origId, label, customerId: (x && x.customerId) || "", customerName: (x && x.customerName) || "", data: data || null, children: (x && x.children) || null, year: S.year, deletedBy: S.user.uid, deletedByName: (S.me && S.me.name) || S.user.email, deletedAt: A.FV().serverTimestamp(), tsClient: Date.now() });
  const clean = o => { const c = { ...o }; delete c.id; delete c._y; return c; };
  A.deletePayment = id => {
    const p = S.allPayments.find(x => x.id === id); if (!p) return; if (A.isLocked(p.date)) return A.toast(A.lockMsg, { type: "warn" });
    const copy = clean(p), tr = col("trash").doc(), money = A.moneyT(p.amount, A.curOf(p));
    A.write(b => { b.delete(col("payments").doc(id)); b.set(tr, trashDoc("payment", id, `دفعة ${money} • ${A.fmtDate(p.date)} • عن ${A.fmtMonth(p.period)}`, copy, { customerId: p.customerId, customerName: p.customerName })); }, logBase("payment.delete", "payment", id, `حذف دفعة ${money} للزبون «${p.customerName}» (${A.fmtDate(p.date)})`, { customerId: p.customerId, customerName: p.customerName, amount: p.amount, currency: A.curOf(p), before: `${money} • ${A.fmtDate(p.date)} • عن ${A.fmtMonth(p.period)} • سجّلها ${p.byName || "—"}` }));
    A.toast(`تم حذف الدفعة ${money}${A.can("admin") ? "" : " — نُقلت لسلة المحذوفات"}`, { type: "warn", action: A.can("admin") ? { label: "تراجع", fn: () => { A.write(b => { b.set(col("payments").doc(id), copy); b.delete(tr); }, logBase("payment.add", "payment", id, `استرجاع دفعة ${money} للزبون «${p.customerName}»`, { customerId: p.customerId, customerName: p.customerName, amount: p.amount, currency: A.curOf(p) })); A.toast("تمت استعادة الدفعة", { type: "ok" }); } } : null, ms: 9000 });
  };

  // ----- الديون -----
  A.CATS = { cable: "كبل", equipment: "قطع / معدات", router: "راوتر / جهاز", service: "خدمة / تركيب", cut: "قطع انترنت", other: "أخرى" };
  A.saveDebt = (id, d) => {
    const c = S.cMap[d.customerId]; if (!c) throw new Error("زبون غير موجود"); if (A.isLocked(d.date)) throw new Error(A.lockMsg);
    const amount = Number(d.amount);
    if (id) {
      const old = S.allDebts.find(x => x.id === id) || {};
      const paid = Number(old.paid) || 0, status = paid >= amount ? "paid" : paid > 0 ? "partial" : "open";
      A.write(b => b.update(col("debts").doc(id), { category: d.category, title: d.title.trim(), amount, currency: d.currency || A.curOf(old), date: d.date, dueDate: d.dueDate || "", note: (d.note || "").trim(), status, customerName: c.name, ...upd() }),
        logBase("debt.edit", "debt", id, `تعديل دين «${d.title}» على «${c.name}» (${A.moneyT(amount, d.currency || A.curOf(old))})`, { customerId: c.id, customerName: c.name, amount, currency: d.currency || A.curOf(old) }));
      return id;
    }
    const ref = col("debts").doc();
    A.write(b => b.set(ref, { customerId: c.id, customerName: c.name, category: d.category, title: d.title.trim(), amount, currency: d.currency || A.defCur(), year: A.yearOfCustomer(c.id), paid: 0, status: "open", date: d.date, dueDate: d.dueDate || "", note: (d.note || "").trim(), settlements: [], ...stamp() }),
      logBase("debt.add", "debt", ref.id, `تسجيل دين ${A.moneyT(amount, d.currency || A.defCur())} (${d.title.trim()}) على «${c.name}»`, { customerId: c.id, customerName: c.name, amount, currency: d.currency || A.defCur() }));
    return ref.id;
  };
  A.settleDebt = (id, amount, note, date) => {
    const d = S.allDebts.find(x => x.id === id); if (!d) return;
    amount = Number(amount); const total = (Number(d.paid) || 0) + amount, status = total >= Number(d.amount) - 0.0001 ? "paid" : "partial";
    const entry = { amount, date: date || A.today(), by: S.user.uid, byName: (S.me && S.me.name) || S.user.email, note: note || "" };
    A.write(b => b.update(col("debts").doc(id), { paid: A.FV().increment(amount), status, settlements: A.FV().arrayUnion(entry), ...upd() }),
      logBase("debt.settle", "debt", id, `تسديد ${A.moneyT(amount, A.curOf(d))} من دين «${d.title}» للزبون «${d.customerName}»${status === "paid" ? " — تم السداد بالكامل" : ""}`, { customerId: d.customerId, customerName: d.customerName, amount, currency: A.curOf(d) }));
  };
  A.deleteDebt = id => {
    const d = S.allDebts.find(x => x.id === id); if (!d) return; if (A.isLocked(d.date)) return A.toast(A.lockMsg, { type: "warn" }); const copy = clean(d), tr = col("trash").doc(), money = A.moneyT(d.amount, A.curOf(d));
    A.write(b => { b.delete(col("debts").doc(id)); b.set(tr, trashDoc("debt", id, `دين «${d.title}» ${money}`, copy, { customerId: d.customerId, customerName: d.customerName })); }, logBase("debt.delete", "debt", id, `حذف دين «${d.title}» (${money}) للزبون «${d.customerName}»`, { customerId: d.customerId, customerName: d.customerName, amount: d.amount, currency: A.curOf(d), before: `${d.title} • ${money} • مسدّد ${A.moneyT(d.paid || 0, A.curOf(d))}` }));
    A.toast("تم حذف الدين" + (A.can("admin") ? "" : " — نُقل لسلة المحذوفات"), { type: "warn", action: A.can("admin") ? { label: "تراجع", fn: () => { A.write(b => { b.set(col("debts").doc(id), copy); b.delete(tr); }, logBase("debt.add", "debt", id, `استرجاع دين «${d.title}» للزبون «${d.customerName}»`, { customerId: d.customerId, customerName: d.customerName, amount: d.amount, currency: A.curOf(d) })); A.toast("تمت استعادة الدين", { type: "ok" }); } } : null, ms: 9000 });
  };
  /* ───── المصاريف ───── */
  A.EXP_CATS = { salary: "رواتب", rent: "إيجار", equipment: "معدات وقطع", power: "كهرباء ومولدة", bandwidth: "سعات واشتراكات إنترنت", maintenance: "صيانة", transport: "مواصلات", other: "أخرى" };
  A.saveExpense = (id, d) => {
    const data = { title: d.title.trim(), category: d.category || "other", amount: Number(d.amount), currency: d.currency || A.defCur(), date: d.date, note: (d.note || "").trim() };
    const money = A.moneyT(data.amount, data.currency);
    if (id) { A.write(b => b.update(col("expenses").doc(id), { ...data, ...upd() }), logBase("expense.edit", "expense", id, `تعديل مصروف «${data.title}» ${money}`, { amount: data.amount, currency: data.currency })); return id; }
    const ref = col("expenses").doc();
    A.write(b => b.set(ref, { ...data, year: S.year, ...stamp() }), logBase("expense.add", "expense", ref.id, `تسجيل مصروف «${data.title}» ${money} (${A.EXP_CATS[data.category] || ""})`, { amount: data.amount, currency: data.currency }));
    return ref.id;
  };
  A.deleteExpense = id => {
    const e = S.expenses.find(x => x.id === id); if (!e) return; const tr = col("trash").doc(), money = A.moneyT(e.amount, A.curOf(e));
    A.write(b => { b.delete(col("expenses").doc(id)); b.set(tr, trashDoc("expense", id, `مصروف «${e.title}» ${money}`, clean(e), {})); }, logBase("expense.delete", "expense", id, `حذف مصروف «${e.title}» (${money})`, { amount: e.amount, currency: A.curOf(e) }));
    A.toast("تم حذف المصروف — نُقل لسلة المحذوفات", { type: "warn" });
  };
  /* ───── إغلاق الصندوق اليومي ───── */
  A.localDay = t => { const d = A.toDate(t); return d ? `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}` : ""; };
  /** المتوقَّع لموظف في يوم: مجموع دفعاته المسجَّلة ذلك اليوم لكل طريقة وعملة */
  A.closingExpected = (uid, day) => {
    const out = { cash: {}, shamcash: {} };
    S.allPayments.forEach(p => { if (p.by !== uid || A.localDay(p.createdAt) !== day) return; const m = p.method === "shamcash" ? "shamcash" : "cash", c = A.curOf(p); out[m][c] = (out[m][c] || 0) + (Number(p.amount) || 0); });
    return out;
  };
  A.saveClosing = (day, expected, declared, note) => {
    const diff = {}; ["cash", "shamcash"].forEach(m => { diff[m] = {}; A.CURS.forEach(c => { const dd = (Number((declared[m] || {})[c]) || 0) - (Number((expected[m] || {})[c]) || 0); if (Math.abs(dd) > 0.0001) diff[m][c] = Math.round(dd * 100) / 100; }); });
    const has = ["cash", "shamcash"].some(m => Object.keys(diff[m]).length), id = S.user.uid + "_" + day;
    A.write(b => b.set(col("closings").doc(id), { uid: S.user.uid, userName: (S.me && S.me.name) || S.user.email, date: day, expected, declared, diff, hasDiff: has, note: (note || "").trim(), confirmed: false, at: A.FV().serverTimestamp(), atMs: Date.now() }), logBase("closing.submit", "closing", id, `إغلاق صندوق ${A.fmtDate(day)}${has ? " — يوجد فرق" : " — مطابق"}`, {}));
    return has;
  };
  /* ───── مركز البيانات: عدّ وتقدير وتصدير ودمج وتنظيف ───── */
  const OPS = { "==": "EQUAL", "<": "LESS_THAN", "<=": "LESS_THAN_OR_EQUAL", ">": "GREATER_THAN", ">=": "GREATER_THAN_OR_EQUAL" };
  const fval = v => typeof v === "number" ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }) : typeof v === "boolean" ? { booleanValue: v } : { stringValue: String(v) };
  /** عدد وثائق مجموعة (مع شروط اختيارية) بالتجميع على الخادم — تكلفته قراءة واحدة تقريباً لكل 1000 وثيقة */
  A.countDocs = async (coll, filters) => {
    filters = filters || [];
    if (window.IS_DEMO) { let q = col(coll); filters.forEach(f => (q = q.where(f[0], f[1], f[2]))); return (await q.get()).size; }
    const tok = await A.auth.currentUser.getIdToken(), pid = window.FIREBASE_CONFIG.projectId, fl = f => ({ fieldFilter: { field: { fieldPath: f[0] }, op: OPS[f[1]], value: fval(f[2]) } });
    const sq = { from: [{ collectionId: COLS[coll] || coll }] }; if (filters.length) sq.where = filters.length === 1 ? fl(filters[0]) : { compositeFilter: { op: "AND", filters: filters.map(fl) } };
    const r = await fetch(`https://firestore.googleapis.com/v1/projects/${pid}/databases/(default)/documents:runAggregationQuery`, { method: "POST", headers: { Authorization: "Bearer " + tok, "Content-Type": "application/json" }, body: JSON.stringify({ structuredAggregationQuery: { structuredQuery: sq, aggregations: [{ alias: "c", count: {} }] } }) });
    const j = await r.json(); if (!r.ok) throw new Error((j.error && j.error.message) || "تعذّر العدّ"); A.usage.read(1);
    const row = Array.isArray(j) ? j[0] : j; return Number(row && row.result && row.result.aggregateFields && row.result.aggregateFields.c && row.result.aggregateFields.c.integerValue || 0);
  };
  const enc = x => new TextEncoder().encode(String(x)).length;
  const vsz = v => v == null ? 1 : typeof v === "string" ? enc(v) + 1 : typeof v === "boolean" ? 1 : (typeof v === "number" || (v && (v.toDate || v.seconds !== undefined || v.ms !== undefined))) ? 8 : Array.isArray(v) ? v.reduce((t, x) => t + vsz(x), 0) : typeof v === "object" ? Object.entries(v).reduce((t, [k, x]) => t + enc(k) + 1 + vsz(x), 0) : 8;
  /** تقدير حجم وثيقة في Firestore: الاسم + الحقول + 32 بايت + مداخل الفهارس التلقائية (تصاعدي وتنازلي لكل حقل) */
  A.estimateDocBytes = (coll, id, data) => {
    const name = enc(coll) + 1 + enc(id) + 1 + 16; let body = 0, idx = 0;
    const walk = (o, pre) => Object.entries(o || {}).forEach(([k, v]) => { const path = pre + k; if (v && typeof v === "object" && !Array.isArray(v) && !v.toDate && v.seconds === undefined && v.ms === undefined) { walk(v, path + "."); return; } body += enc(k) + 1 + vsz(v); idx += 2 * (name + enc(path) + 1 + Math.min(vsz(v), 1500) + 32); });
    walk(data, ""); return name + body + 32 + idx;
  };
  A.jsonSafe = o => JSON.parse(JSON.stringify(o, (k, v) => (v && v.toDate ? v.toDate().toISOString() : v)));
  /** يجلب كل وثائق مجموعة (للتصدير). يستهلك قراءات بعدد الوثائق */
  A.fetchAll = async (coll, onProgress) => {
    if (window.IS_DEMO) { const s = await col(coll).get(); return s.docs.map(d => ({ id: d.id, ...d.data() })); }
    const out = []; let last = null;
    for (;;) {
      let q = col(coll).orderBy(firebase.firestore.FieldPath.documentId()).limit(1000); if (last) q = q.startAfter(last);
      const s = await q.get(); A.usage.read(s.size); s.docs.forEach(d => out.push({ id: d.id, ...d.data() })); if (onProgress) onProgress(out.length);
      if (s.size < 1000) break; last = s.docs[s.docs.length - 1];
    }
    return out;
  };
  /** دمج زبائن مكررين: تُنقل دفعاتهم وديونهم (كل السنوات) للأساسي، وتُنقل نسخهم لسلة المحذوفات */
  A.mergeCustomers = async (primaryId, dupIds) => {
    const p = S.cMap[primaryId]; if (!p) throw new Error("الزبون الأساسي غير موجود"); dupIds = dupIds.filter(id => id !== primaryId && S.cMap[id]);
    const ops = [], fill = {};
    for (const id of dupIds) {
      const [ps, ds] = await Promise.all([col("payments").where("customerId", "==", id).get(), col("debts").where("customerId", "==", id).get()]); A.usage.read(ps.size + ds.size);
      ps.docs.forEach(d => ops.push(["u", d.ref, { customerId: primaryId, customerName: p.name }])); ds.docs.forEach(d => ops.push(["u", d.ref, { customerId: primaryId, customerName: p.name }]));
      const dc = S.cMap[id]; ["phone", "nameEn", "address"].forEach(k => { if (!p[k] && !fill[k] && dc[k]) fill[k] = dc[k]; }); if (dc.notes && !String(p.notes || "").includes(dc.notes)) fill.notes = [fill.notes || p.notes, dc.notes].filter(Boolean).join(" • ");
      ops.push(["t", col("customers").doc(id), clean(dc), id]);
    }
    if (Object.keys(fill).length) ops.push(["u", col("customers").doc(primaryId), fill]);
    for (let i = 0; i < ops.length; i += 380) {
      const part = ops.slice(i, i + 380), last = i + 380 >= ops.length;
      await A.write(b => part.forEach(o => { if (o[0] === "u") b.update(o[1], o[2]); else { b.delete(o[1]); b.set(col("trash").doc(), trashDoc("customer", o[3], `زبون مكرر «${o[2].name}» (دُمج في «${p.name}»)`, o[2], { customerId: o[3], customerName: o[2].name })); } }), last ? logBase("customer.merge", "customer", primaryId, `دمج ${dupIds.length} زبون مكرر في «${p.name}»`, { customerId: primaryId, customerName: p.name }) : null);
    }
    return dupIds.length;
  };
  /** تفريغ سجل النشاط الأقدم من تاريخ، مع ملخص شهري اختياري لكل موظف */
  A.purgeLogs = async ({ cutoffMs, summary, onProgress }) => {
    let total = 0; const sums = {}, kind = a => (/^payment\.add/.test(a) ? "pay" : /^payment\.edit/.test(a) ? "payEdit" : /^payment\.delete/.test(a) ? "payDel" : /^debt\./.test(a) ? "debt" : /^customer\./.test(a) ? "cust" : /^auth\.login/.test(a) ? "login" : "other");
    for (;;) {
      const s = await col("logs").where("tsClient", "<", cutoffMs).orderBy("tsClient").limit(400).get(); A.usage.read(s.size); if (s.empty) break;
      if (summary) s.docs.forEach(d => { const l = d.data(), m = A.localDay(l.tsClient || 0).slice(0, 7), u = ((sums[m] = sums[m] || {})[l.uid] = sums[m][l.uid] || { name: l.userName || "", total: 0, pay: 0, payEdit: 0, payDel: 0, debt: 0, cust: 0, login: 0, other: 0, collected: {} }); u.total++; u[kind(l.action || "")]++; if (l.action === "payment.add" && l.amount) { const c = l.currency || A.defCur(); u.collected[c] = (u.collected[c] || 0) + Number(l.amount); } });
      const b = A.batch(); s.docs.forEach(d => b.delete(d.ref)); await b.commit(); total += s.size; if (onProgress) onProgress(total); if (s.size < 400) break;
    }
    if (summary && total) {
      const FV = A.FV(); for (const [m, users] of Object.entries(sums)) { const u = {}; Object.entries(users).forEach(([uid, x]) => { u[uid] = { name: x.name, total: FV.increment(x.total), pay: FV.increment(x.pay), payEdit: FV.increment(x.payEdit), payDel: FV.increment(x.payDel), debt: FV.increment(x.debt), cust: FV.increment(x.cust), login: FV.increment(x.login), other: FV.increment(x.other), collected: Object.fromEntries(Object.entries(x.collected).map(([c, v]) => [c, FV.increment(v)])) }; }); await col("logSummaries").doc(m).set({ month: m, users: u, updatedMs: Date.now() }, { merge: true }); }
    }
    await A.logSimple("logs.purge", "system", `تفريغ سجل النشاط الأقدم من ${A.fmtDate(A.localDay(cutoffMs))}: حُذف ${total} سجل${summary ? " (مع حفظ ملخص شهري)" : ""}`, {});
    return total;
  };
  /* ───── بيانات تجريبية للاختبار على Firebase الحقيقي (تُحذف بزر واحد) ───── */
  const DEMO_FIRST = ["محمد", "أحمد", "عبد الله", "يوسف", "عمر", "خالد", "حسن", "إبراهيم", "سامر", "طارق", "ليلى", "سلمى", "مريم", "هدى", "رنا", "نور", "زينب", "فاطمة", "بلال", "ماهر"];
  const DEMO_LAST = ["الأحمد", "الخطيب", "الحلبي", "الشامي", "النجار", "الدمشقي", "القاسم", "الشيخ", "الحموي", "العلي", "درويش", "الصباغ", "الحداد", "الخياط", "المصري", "العمر"];
  const rndp = a => a[Math.floor(Math.random() * a.length)];
  A.seedDemoData = async ({ customers = 30, months = 6, debts = true, expenses = true, onProgress } = {}) => {
    const Y = S.year, ops = [], me = { by: S.user.uid, byName: (S.me && S.me.name) || "" }, TS = A.TS(), stamp0 = Date.now().toString(36);
    const monthsList = Array.from({ length: Math.max(1, Math.min(12, months)) }, (_, i) => `${Y}-${pad2(i + 1)}`);
    let nP = 0, nD = 0;
    for (let i = 0; i < customers; i++) {
      const id = `demo_${stamp0}_${i}`, name = `${rndp(DEMO_FIRST)} ${rndp(DEMO_LAST)} (تجريبي ${i + 1})`, cur = Math.random() < .6 ? "USD" : Math.random() < .65 ? "TRY" : "SYP", mult = cur === "TRY" ? 32 : cur === "SYP" ? 14000 : 1, price = rndp([10, 15, 25, 40]) * mult, speed = "سرعة " + rndp([1, 1, 2, 3]);
      ops.push([col("customers").doc(id), { name, nameEn: "", phone: "+90 5" + String(Math.floor(Math.random() * 1e9)).padStart(9, "0").slice(0, 2) + " " + String(Math.floor(1000000 + Math.random() * 8999999)), address: "حي " + (1 + Math.floor(Math.random() * 40)), status: Math.random() < .05 ? "suspended" : "active", startDate: `${Y}-01-01`, renewDay: 1 + Math.floor(Math.random() * 28), notes: "", year: Y, demo: true, ...me, createdAt: TS.fromDate(new Date(`${Y}-01-01T10:00:00`)) }]);
      const stopAfter = Math.random() < .15 ? Math.floor(Math.random() * monthsList.length) : monthsList.length;   // بعضهم يتوقف عن الدفع (للمتراجعين)
      monthsList.forEach((m, k) => {
        if (k >= stopAfter || Math.random() < .08) return;
        const day = 1 + Math.floor(Math.random() * 27), date = `${m}-${pad2(day)}`, uid = S.user.uid, base = { customerId: id, customerName: name, speed, date, period: m, months: 1, method: Math.random() < .7 ? "cash" : "shamcash", note: "", year: Y, demo: true, ...me, createdAt: TS.fromDate(new Date(date + "T12:00:00")) };
        if (Math.random() < .05) { const g = `demo_g_${stamp0}_${i}_${k}`, rc = `${S.settings.invoicePrefix || "HN"}-DEMO-${i}${k}`; ops.push([col("payments").doc(`demo_p_${stamp0}_${i}_${k}_a`), { ...base, amount: price / 2, currency: cur, receipt: rc, group: g }]); ops.push([col("payments").doc(`demo_p_${stamp0}_${i}_${k}_b`), { ...base, amount: cur === "USD" ? 120 : 5, currency: cur === "USD" ? "TRY" : "USD", receipt: rc, group: g }]); nP += 2; }
        else { ops.push([col("payments").doc(`demo_p_${stamp0}_${i}_${k}`), { ...base, amount: price, currency: cur, receipt: `${S.settings.invoicePrefix || "HN"}-D${i}-${k}` }]); nP++; }
      });
      if (debts && Math.random() < .15) { const amt = rndp([12, 20, 35]) * mult, paid = Math.random() < .4 ? Math.round(amt / 2) : 0, dt = `${monthsList[0]}-${pad2(1 + Math.floor(Math.random() * 25))}`; ops.push([col("debts").doc(`demo_d_${stamp0}_${i}`), { customerId: id, customerName: name, category: rndp(["cable", "equipment", "router", "service"]), title: rndp(["كبل شبكة 30م", "راوتر TP-Link", "قطعة وصل", "أجرة تمديد"]), amount: amt, currency: cur, paid, status: paid ? "partial" : "open", date: dt, dueDate: "", note: "", settlements: paid ? [{ amount: paid, date: dt, by: S.user.uid, byName: me.byName, note: "" }] : [], year: Y, demo: true, ...me, createdAt: TS.fromDate(new Date(dt + "T12:00:00")) }]); nD++; }
    }
    let nE = 0; if (expenses) [["راتب موظف", "salary", 300], ["إيجار المكتب", "rent", 150], ["كبل ومعدات", "equipment", 90], ["كهرباء ومولدة", "power", 60], ["اشتراك سعات", "bandwidth", 400], ["صيانة", "maintenance", 45]].forEach(([t, cat, amt], k) => { ops.push([col("expenses").doc(`demo_e_${stamp0}_${k}`), { title: t + " (تجريبي)", category: cat, amount: amt, currency: "USD", date: `${monthsList[k % monthsList.length]}-05`, note: "", year: Y, demo: true, ...me, createdAt: TS.fromDate(new Date(`${monthsList[k % monthsList.length]}-05T12:00:00`)) }]); nE++; });
    for (let i = 0; i < ops.length; i += 400) { const b = A.batch(); ops.slice(i, i + 400).forEach(([r, d]) => b.set(r, d)); await b.commit(); if (onProgress) onProgress(Math.min(i + 400, ops.length), ops.length); }
    await A.logSimple("data.demo", "system", `إنشاء بيانات تجريبية: ${customers} زبون، ${nP} دفعة، ${nD} دين، ${nE} مصروف`, {});
    return { customers, payments: nP, debts: nD, expenses: nE, total: ops.length };
  };
  A.demoCounts = async () => { const out = {}; for (const k of ["customers", "payments", "debts", "expenses"]) out[k] = await A.countDocs(k, [["demo", "==", true]]).catch(() => 0); return out; };
  A.purgeDemoData = async onProgress => {
    let total = 0;
    for (const k of ["payments", "debts", "expenses", "customers"]) for (;;) { const s = await col(k).where("demo", "==", true).limit(400).get(); A.usage.read(s.size); if (s.empty) break; const b = A.batch(); s.docs.forEach(d => b.delete(d.ref)); await b.commit(); total += s.size; if (onProgress) onProgress(total); if (s.size < 400) break; }
    for (;;) { const s = await col("trash").where("data.demo", "==", true).limit(400).get(); A.usage.read(s.size); if (s.empty) break; const b = A.batch(); s.docs.forEach(d => b.delete(d.ref)); await b.commit(); total += s.size; if (s.size < 400) break; }
    await A.logSimple("data.demo", "system", `حذف البيانات التجريبية (${total} سجل)`, {}); return total;
  };
  /** فحص ذاتي حيّ: ينفّذ عمليات حقيقية بصلاحية المدير ويتأكد من القواعد والاستماع والتزامن ثم ينظّف */
  A.selfTest = async onStep => {
    const out = [], sl = ms => new Promise(r => setTimeout(r, ms)), until = async (f, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (f()) return true; await sl(80); } return false; };
    const created = { customers: [], payments: [], debts: [], expenses: [] }, T = {};
    const step = async (name, fn) => { const t0 = performance.now(); try { const note = await fn(); out.push({ name, ok: true, ms: Math.round(performance.now() - t0), note: note || "" }); } catch (e) { A.logError("selftest:" + name, e); out.push({ name, ok: false, ms: Math.round(performance.now() - t0), err: (e.code === "permission-denied" ? "رفضت القواعد العملية (permission-denied) — تأكد من نشر firestore.rules الجديد. " : "") + (e.message || e.code || String(e)) }); } if (onStep) onStep(out.slice()); };
    const mark = async (coll, id) => { await col(coll).doc(id).update({ demo: true, selftest: true }); created[coll].push(id); };
    await step("الدور والصلاحيات (مدير)", async () => { if (!A.can("admin")) throw new Error("الحساب الحالي ليس مديراً"); return "مدير ✔"; });
    await step("قراءة الإعدادات وسنة العمل", async () => { if (!S.ready.settings) throw new Error("الإعدادات لم تُحمَّل"); return `السنة ${S.year} • العملة ${A.defCur()}`; });
    await step("إنشاء زبون", async () => { const id = A.saveCustomer(null, { name: "زبون فحص ذاتي " + Date.now().toString(36), phone: "", address: "", status: "active", startDate: A.today() }); T.c = id; if (!(await until(() => S.cMap[id]))) throw new Error("لم يظهر الزبون في القائمة بعد الحفظ (الاستماع اللحظي)"); await mark("customers", id); return "ظهر لحظياً ✔"; });
    await step("تسجيل دفعة عادية", async () => { const id = A.savePayment(null, { customerId: T.c, amount: 11, currency: "USD", date: A.today(), period: A.monthKey(), months: 1, method: "cash", speed: "", note: "فحص" }); T.p = id; if (!(await until(() => S.allPayments.some(p => p.id === id)))) throw new Error("الدفعة لم تظهر"); await mark("payments", id); return "✔"; });
    await step("دفعة مشتركة بعملتين", async () => { const ids = A.savePaymentSplit({ customerId: T.c, date: A.today(), period: A.monthKey(), months: 1, method: "cash", speed: "", note: "" }, [{ amount: 5, currency: "USD" }, { amount: 100, currency: "TRY" }]); if (!(await until(() => ids.every(i => S.allPayments.some(p => p.id === i))))) throw new Error("الدفعتان لم تظهرا"); for (const i of ids) await mark("payments", i); return "إيصال واحد ✔"; });
    await step("تعديل دفعة", async () => { A.savePayment(T.p, { customerId: T.c, amount: 12, currency: "USD", date: A.today(), period: A.monthKey(), months: 1, method: "cash", speed: "", note: "فحص" }); if (!(await until(() => (S.allPayments.find(p => p.id === T.p) || {}).amount === 12))) throw new Error("التعديل لم يصل"); return "✔"; });
    await step("دين + تسديد جزئي", async () => { const id = A.saveDebt(null, { customerId: T.c, category: "cable", title: "دين فحص", amount: 20, currency: "USD", date: A.today(), dueDate: "", note: "" }); if (!(await until(() => S.allDebts.some(d => d.id === id)))) throw new Error("الدين لم يظهر"); await mark("debts", id); A.settleDebt(id, 8, "فحص", A.today()); if (!(await until(() => (S.allDebts.find(d => d.id === id) || {}).paid === 8))) throw new Error("التسديد لم يصل"); return "مسدّد 8 من 20 ✔"; });
    await step("مصروف", async () => { if (!A.can("expenses")) throw new Error("صلاحية المصاريف غير متاحة"); const id = A.saveExpense(null, { title: "مصروف فحص", category: "other", amount: 3, currency: "USD", date: A.today(), note: "" }); if (!(await until(() => S.expenses.some(e => e.id === id)))) throw new Error("المصروف لم يظهر"); await mark("expenses", id); return "✔"; });
    await step("حذف دفعة → السلة → استعادة", async () => { const id = A.savePayment(null, { customerId: T.c, amount: 2, currency: "USD", date: A.today(), period: A.monthKey(), months: 1, method: "cash", speed: "", note: "سلة" }); await until(() => S.allPayments.some(p => p.id === id)); await mark("payments", id); A.deletePayment(id); if (!(await until(() => !S.allPayments.some(p => p.id === id)))) throw new Error("الحذف لم يصل"); const tr = (await col("trash").where("origId", "==", id).get()).docs[0]; if (!tr) throw new Error("لم تُنشأ نسخة في السلة"); await A.restoreTrash({ id: tr.id, ...tr.data() }); if (!(await until(() => S.allPayments.some(p => p.id === id)))) throw new Error("الاستعادة لم تصل"); return "حُذفت ثم استُعيدت ✔"; });
    await step("سجل النشاط", async () => { const l = await A.fetchLogs(Date.now() - 600000, 200); if (!l.some(x => x.customerId === T.c)) throw new Error("عمليات الفحص لم تُسجَّل في السجل"); return `${l.length} سجل حديث ✔`; });
    await step("العدّ بالتجميع (مركز البيانات)", async () => { const n = await A.countDocs("customers"); if (!(n >= 1)) throw new Error("عدّ غير صالح"); return `${n} زبون`; });
    await step("تذكير التجديد", async () => { await A.markReminded(S.cMap[T.c]); return "✔"; });
    await step("عدّاد الاستخدام", async () => { A.usage.read(1); await A.flushUsage(); return "✔"; });
    await step("تنظيف بيانات الفحص", async () => { const refs = []; created.payments.forEach(i => refs.push(col("payments").doc(i))); created.debts.forEach(i => refs.push(col("debts").doc(i))); created.expenses.forEach(i => refs.push(col("expenses").doc(i))); created.customers.forEach(i => refs.push(col("customers").doc(i))); const tr = await col("trash").where("data.selftest", "==", true).get(); tr.docs.forEach(d => refs.push(d.ref)); for (let i = 0; i < refs.length; i += 400) { const b = A.batch(); refs.slice(i, i + 400).forEach(r => b.delete(r)); await b.commit(); } return `حُذف ${refs.length} سجل فحص`; });
    return out;
  };
  A.errorReport = () => { const L = A.errs(), me = S.me || {}; return ["تقرير النظام — " + new Date().toLocaleString("ar"), `الإصدار: ${window.APP_VERSION} • المتصفح: ${A.deviceLabel()} • الدور: ${me.role || "?"} • سنة العمل: ${S.year}`, `البيانات: ${S.allCustomers.length} زبون • ${S.payments.length} دفعة • ${S.debts.length} دين`, `الصفحة: ${location.hash}`, "", L.length ? "آخر الأخطاء:" : "لا أخطاء مسجّلة", ...L.map(e => `- [${new Date(e.at).toLocaleTimeString("ar")}] ${e.src}: ${e.msg} ${e.code ? "(" + e.code + ")" : ""} @ ${e.where}`)].join("\n"); };
  A.deviceLabel = () => {
    const u = navigator.userAgent, os = /Android/i.test(u) ? "أندرويد" : /iPhone|iPad/i.test(u) ? "آيفون/آيباد" : /Windows/i.test(u) ? "ويندوز" : /Mac/i.test(u) ? "ماك" : /Linux/i.test(u) ? "لينكس" : "جهاز";
    const br = /Edg\//.test(u) ? "Edge" : /OPR\//.test(u) ? "Opera" : /Chrome\//.test(u) ? "Chrome" : /Firefox\//.test(u) ? "Firefox" : /Safari\//.test(u) ? "Safari" : "";
    return br ? `${os} • ${br}` : os;
  };
  /** إنهاء جلسات موظف على كل أجهزته (يعمل فوراً للمتصفحات المفتوحة)؛ للمدير فقط. الحماية القوية: تعطيل الحساب */
  A.endSessions = async uids => {
    uids = [].concat(uids); const ps = S.profiles.filter(p => uids.includes(p.id) && p.id !== S.user.uid); if (!ps.length) return 0;
    await A.write(b => ps.forEach(p => b.update(col("profiles").doc(p.id), { sessionEpoch: A.FV().increment(1), sessionsEndedAt: A.FV().serverTimestamp(), sessionsEndedBy: S.user.uid })), logBase("user.kick", "user", ps[0].id, `إنهاء جلسات ${ps.map(p => "«" + p.name + "»").join("، ")} عن بُعد`, {}));
    return ps.length;
  };
  A.logSession = kind => A.logSimple(kind === "in" ? "auth.login" : "auth.logout", "auth", (kind === "in" ? "فتح الموقع من " : "تسجيل الخروج من ") + A.deviceLabel(), { device: A.deviceLabel() });
  /** سجل نشاط لفترة محددة (للوحة مراقبة الموظفين) */
  A.fetchLogs = async (sinceMs, limit) => { const s = await col("logs").where("tsClient", ">=", sinceMs).orderBy("tsClient", "desc").limit(limit || 3000).get(); return s.docs.map(d => ({ id: d.id, ...d.data() })); };
  A.markReviewed = ids => col("meta").doc("audit").set({ reviewed: Object.fromEntries(ids.map(id => [id, { by: S.user.uid, byName: (S.me && S.me.name) || "", at: Date.now() }])) }, { merge: true });
  A.logSimple = (action, entity, summary, extra) => A.write(() => { }, logBase(action, entity, "", summary, extra));

  /* ───────────────────────── Toast ───────────────────────── */
  const ICO = { ok: "check", bad: "alert", warn: "alert", info: "info" };
  A.toast = (msg, o) => {
    o = o || {}; const type = o.type || "info", box = $("#toasts"); if (!box) return;
    const el = document.createElement("div"); el.className = "toast " + type; const ms = o.ms || 4200;
    el.innerHTML = `<div class="t-ico">${A.ic(o.icon || ICO[type])}</div><div class="t-body">${o.title ? `<b>${esc(o.title)}</b>` : ""}<span>${esc(msg)}</span></div>${o.action ? `<button class="t-act">${esc(o.action.label)}</button>` : ""}<i class="bar" style="animation-duration:${ms}ms"></i>`;
    const close = () => { el.classList.add("out"); setTimeout(() => el.remove(), 300); };
    if (o.action) $(".t-act", el).onclick = () => { o.action.fn(); close(); };
    el.addEventListener("click", e => { if (!e.target.closest(".t-act")) close(); });
    box.appendChild(el); while (box.children.length > 4) box.firstChild.remove(); setTimeout(close, ms);
  };

  /* ───────────────────────── النوافذ المنبثقة ───────────────────────── */
  const stack = [];
  A.modal = o => {
    const root = $("#modalRoot"), ov = document.createElement("div"); ov.className = "overlay";
    ov.innerHTML = `<div class="modal ${o.size || ""}" role="dialog" aria-modal="true"><div class="modal-h"><h3>${o.title || ""}</h3><button class="icon-btn sm" data-x aria-label="إغلاق">${A.ic("x")}</button></div><div class="modal-b">${o.body || ""}</div>${o.footer ? `<div class="modal-f">${o.footer}</div>` : ""}</div>`;
    const api = { el: ov, box: $(".modal", ov), close: () => { const i = stack.indexOf(api); if (i > -1) stack.splice(i, 1); ov.remove(); if (o.onClose) o.onClose(); } };
    $("[data-x]", ov).onclick = api.close;
    if (!o.sticky) { let down = false; ov.addEventListener("mousedown", e => { down = e.target === ov; }); ov.addEventListener("mouseup", e => { if (down && e.target === ov) api.close(); }); }
    root.appendChild(ov); stack.push(api);
    const f = $("input:not([type=hidden]):not([readonly]),select,textarea", ov); if (f && !o.noFocus && window.innerWidth > 920) setTimeout(() => f.focus(), 60);
    if (o.onMount) o.onMount(api); return api;
  };
  document.addEventListener("keydown", e => { if (e.key === "Escape" && stack.length) { stack[stack.length - 1].close(); } });
  A.closeModals = () => stack.slice().forEach(m => m.close());
  A.confirm = o => new Promise(res => {
    let decided = false;
    const m = A.modal({
      title: o.title || "تأكيد", body: `<div style="text-align:center"><div class="confirm-ico ${o.danger === false ? "warn" : ""}">${A.ic(o.icon || "trash")}</div><p style="font-size:15px">${o.text || ""}</p></div>`,
      footer: `<button class="btn btn-soft" data-n>${o.cancel || "إلغاء"}</button><button class="btn ${o.danger === false ? "btn-primary" : "btn-danger"}" data-y>${o.ok || "تأكيد"}</button>`,
      onClose: () => { if (!decided) { decided = true; res(false); } }, noFocus: true
    });
    $("[data-n]", m.el).onclick = () => m.close();
    $("[data-y]", m.el).onclick = () => { decided = true; res(true); m.close(); };
  });
  A.formVals = el => { const o = {}; $$("[name]", el).forEach(i => { o[i.name] = i.type === "checkbox" ? i.checked : i.value; }); return o; };
  A.go = h => { if (location.hash === h) A.emit("route"); else location.hash = h; };

  /* ───────────────────────── الإشعارات ───────────────────────── */
  A.beep = () => {
    if (localStorage.getItem("hn_sound") === "0") return;
    try {
      const c = new (window.AudioContext || window.webkitAudioContext)(), t = c.currentTime;
      [[880, 0], [1320, .12]].forEach(([f, d]) => { const o = c.createOscillator(), g = c.createGain(); o.type = "sine"; o.frequency.value = f; g.gain.setValueAtTime(.0001, t + d); g.gain.exponentialRampToValueAtTime(.12, t + d + .02); g.gain.exponentialRampToValueAtTime(.0001, t + d + .35); o.connect(g); g.connect(c.destination); o.start(t + d); o.stop(t + d + .4); });
    } catch (e) { }
  };
  const saveNotifs = () => { try { localStorage.setItem("hn_notifs_" + S.user.uid, JSON.stringify(S.notifs.slice(0, 60))); } catch (e) { } };
  A.notifyFromLog = l => {
    if (String(l.action || "").startsWith("auth.")) return;
    const n = { id: l.id, text: l.summary, by: l.userName, at: l.tsClient || Date.now(), action: l.action, customerId: l.customerId, read: false };
    S.notifs.unshift(n); saveNotifs(); A.emit("notifs");
    A.toast(l.summary, { type: l.action.endsWith("delete") ? "warn" : "info", title: l.userName + " • " + (l.action.startsWith("payment") ? "دفعات" : l.action.startsWith("debt") ? "ديون" : "زبائن"), icon: "users" });
    A.beep();
    if (document.hidden && "Notification" in window && Notification.permission === "granted" && localStorage.getItem("hn_push") !== "0") {
      try { const o = { body: l.summary, icon: "./icons/icon-192.png", tag: l.id, dir: "rtl", lang: "ar" }; navigator.serviceWorker && navigator.serviceWorker.ready ? navigator.serviceWorker.ready.then(r => r.showNotification(l.userName + " — Harbnoush Network", o)) : new Notification(l.userName, o); } catch (e) { }
    }
  };
  A.markNotifsRead = () => { S.notifs.forEach(n => (n.read = true)); saveNotifs(); A.emit("notifs"); };
  A.unreadCount = () => S.notifs.filter(n => !n.read).length;
  A.alerts = () => {
    const t = S.totals || {}, out = [];
    if (t.late) out.push({ icon: "clock", cls: "bad", text: `${t.late} زبون متأخر عن الدفع`, href: "#/customers?f=late" });
    if (t.exp && t.exp.d0) out.push({ icon: "bell", cls: "warn", text: `${t.exp.d0} زبون ينتهي اشتراكهم اليوم`, href: "#/expiring?f=0" });
    if (t.exp && t.exp.d1) out.push({ icon: "bell", cls: "info", text: `${t.exp.d1} زبون ينتهي اشتراكهم غداً`, href: "#/expiring?f=1" });
    if (t.churn && t.churn.all) out.push({ icon: "trend", cls: "bad", text: `${t.churn.all} زبون متراجع (توقفوا عن الدفع شهرين أو أكثر)`, href: "#/churn" });
    if (t.overdueDebts) out.push({ icon: "alert", cls: "warn", text: `${t.overdueDebts} دين تجاوز موعد استحقاقه`, href: "#/debts?f=overdue" });
    if (A.hasAmt(t.openDebt)) out.push({ icon: "dollar", cls: "info", text: `إجمالي الديون المفتوحة ${A.mmT(t.openDebt)} على ${t.debtors} زبون`, href: "#/debts" });
    return out;
  };
  A.askPush = async () => {
    if (!("Notification" in window)) return "unsupported";
    const r = await Notification.requestPermission(); localStorage.setItem("hn_push", r === "granted" ? "1" : "0"); return r;
  };

  /* ───────────────────────── مزامنة الحالة ───────────────────────── */
  window.addEventListener("online", () => { S.online = true; A.emit("sync"); });
  window.addEventListener("offline", () => { S.online = false; A.emit("sync"); });
})();
