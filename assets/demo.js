/* =====================================================================
   وضع التجربة (Demo) — يعمل عند فتح الموقع بالشكل:  index.html?demo=1
   يحاكي واجهة Firebase (Auth + Firestore) بالكامل داخل المتصفح مع بيانات تجريبية،
   لتجربة كل الميزات بدون أي إعداد. لا يتصل بأي خادم ولا يمس بياناتك الحقيقية.
   ===================================================================== */
(function () {
  if (!/[?&]demo\b/.test(location.search)) return;
  window.IS_DEMO = true;

  const KEY = "hn_demo_db_v3", UKEY = "hn_demo_uid";
  const rnd = (() => { let a = 20270101; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })();
  const pick = arr => arr[Math.floor(rnd() * arr.length)];
  const rid = () => { const c = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"; let s = ""; for (let i = 0; i < 20; i++) s += c[Math.floor(Math.random() * c.length)]; return s; };

  class TS {
    constructor(ms) { this.ms = ms; }
    toDate() { return new Date(this.ms); } toMillis() { return this.ms; }
    get seconds() { return Math.floor(this.ms / 1000); } get nanoseconds() { return (this.ms % 1000) * 1e6; }
    static now() { return new TS(Date.now()); } static fromDate(d) { return new TS(d.getTime()); } static fromMillis(m) { return new TS(m); }
  }
  const SV = { __sv: 1 };
  const FV = { serverTimestamp: () => SV, increment: n => ({ __inc: n }), arrayUnion: (...a) => ({ __au: a }), arrayRemove: (...a) => ({ __ar: a }), delete: () => ({ __del: 1 }) };

  const ser = v => JSON.stringify(v, (k, x) => (x instanceof TS ? { __ts: x.ms } : x));
  const deser = s => JSON.parse(s, (k, x) => (x && typeof x === "object" && "__ts" in x ? new TS(x.__ts) : x));
  const clone = o => deser(ser(o));

  let DB = null, saveT = null;
  const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, ser(DB)); } catch (e) { } }, 250); };

  function resolve(prev, data, merge) {
    const out = merge ? { ...(prev || {}) } : {};
    for (const [k, v] of Object.entries(data)) {
      if (v === SV) out[k] = TS.now();
      else if (v && v.__inc !== undefined) out[k] = (Number((prev || {})[k]) || 0) + v.__inc;
      else if (v && v.__au) { const cur = Array.isArray(out[k]) ? out[k].slice() : []; v.__au.forEach(x => { if (!cur.some(y => ser(y) === ser(x))) cur.push(x); }); out[k] = cur; }
      else if (v && v.__ar) { out[k] = (Array.isArray(out[k]) ? out[k] : []).filter(y => !v.__ar.some(x => ser(y) === ser(x))); }
      else if (v && v.__del) delete out[k];
      else if (v && typeof v === "object" && !Array.isArray(v) && !(v instanceof TS) && v.__sv === undefined) out[k] = resolve(merge && out[k] && typeof out[k] === "object" && !Array.isArray(out[k]) && !(out[k] instanceof TS) ? out[k] : {}, v, merge);
      else out[k] = v;
    }
    return out;
  }

  const listeners = [];
  const val = x => (x instanceof TS ? x.ms : x);
  function runQuery(col, q) {
    let docs = Object.entries(DB.cols[col] || {}).map(([id, d]) => ({ id, d }));
    (q.wh || []).forEach(([f, op, v]) => {
      docs = docs.filter(({ d }) => {
        const a = val(d[f]), b = val(v);
        return op === "==" ? a === b : op === ">=" ? a >= b : op === "<=" ? a <= b : op === ">" ? a > b : op === "<" ? a < b : op === "in" ? v.includes(d[f]) : op === "!=" ? a !== b : true;
      });
    });
    (q.ob || []).slice().reverse().forEach(([f, dir]) => docs.sort((x, y) => { const a = val(x.d[f]), b = val(y.d[f]); return (a > b ? 1 : a < b ? -1 : 0) * (dir === "desc" ? -1 : 1); }));
    if (q.lim) docs = docs.slice(0, q.lim);
    return docs;
  }
  const mkDoc = (col, id, d) => ({ id, exists: true, ref: mkRef(col, id), data: () => clone(d), get: f => clone(d)[f], metadata: { fromCache: false, hasPendingWrites: false } });
  const mkSnap = (docs, changes) => ({
    docs, size: docs.length, empty: !docs.length, metadata: { fromCache: false, hasPendingWrites: false },
    forEach: fn => docs.forEach(fn), docChanges: () => changes || docs.map((doc, i) => ({ type: "added", doc, newIndex: i, oldIndex: -1 }))
  });
  function fire(col) { listeners.filter(l => l.col === col && !l.dead).forEach(l => l.run()); }

  function mkRef(col, id) {
    const ref = {
      id, path: col + "/" + id, parent: { id: col },
      async get() { const d = (DB.cols[col] || {})[id]; return d ? mkDoc(col, id, d) : { id, exists: false, data: () => undefined, metadata: {} }; },
      async set(data, opt) { write(col, id, data, opt && opt.merge); },
      async update(data) { if (!(DB.cols[col] || {})[id]) throw Object.assign(new Error("not-found"), { code: "not-found" }); write(col, id, data, true); },
      collection: sub => mkQuery(col + "/" + id + "/" + sub, {}),
      async delete() { if (DB.cols[col]) delete DB.cols[col][id]; save(); fire(col); },
      onSnapshot(cb, err) {
        let prev = null;
        const l = { col, dead: false, run() { const d = (DB.cols[col] || {})[id]; const s = d ? ser(d) : null; if (prev === s && prev !== null) return; prev = s; setTimeout(() => !l.dead && cb(d ? mkDoc(col, id, d) : { id, exists: false, data: () => undefined, metadata: {} }), 0); } };
        listeners.push(l); l.run(); return () => { l.dead = true; };
      }
    };
    return ref;
  }
  function write(col, id, data, merge) {
    DB.cols[col] = DB.cols[col] || {};
    DB.cols[col][id] = resolve(DB.cols[col][id], data, merge);
    save(); setTimeout(() => fire(col), 0);
  }
  function mkQuery(col, q) {
    const api = {
      where: (f, op, v) => mkQuery(col, { ...q, wh: [...(q.wh || []), [f, op, v]] }),
      orderBy: (f, dir) => mkQuery(col, { ...q, ob: [...(q.ob || []), [f, dir || "asc"]] }),
      limit: n => mkQuery(col, { ...q, lim: n }),
      async get() { return mkSnap(runQuery(col, q).map(({ id, d }) => mkDoc(col, id, d))); },
      onSnapshot(cb) {
        let prev = new Map(), first = true;
        const l = { col, dead: false, run() {
          const res = runQuery(col, q), cur = new Map(res.map(({ id, d }) => [id, ser(d)]));
          const changes = [];
          res.forEach(({ id, d }, i) => { const doc = mkDoc(col, id, d); if (!prev.has(id)) changes.push({ type: "added", doc, newIndex: i, oldIndex: -1 }); else if (prev.get(id) !== cur.get(id)) changes.push({ type: "modified", doc, newIndex: i, oldIndex: i }); });
          prev.forEach((s, id) => { if (!cur.has(id)) changes.push({ type: "removed", doc: mkDoc(col, id, {}), newIndex: -1, oldIndex: 0 }); });
          if (!first && !changes.length) return; first = false; prev = cur;
          const docs = res.map(({ id, d }) => mkDoc(col, id, d));
          setTimeout(() => !l.dead && cb(mkSnap(docs, changes)), 0);
        } };
        listeners.push(l); l.run(); return () => { l.dead = true; };
      },
      doc: id => mkRef(col, id || rid()),
      async add(data) { const id = rid(); write(col, id, data, false); return mkRef(col, id); }
    };
    return api;
  }
  const firestore = () => ({
    collection: name => mkQuery(name, {}),
    batch() { const ops = []; const b = { set: (r, d, o) => (ops.push(() => write(r.path.split("/")[0], r.id, d, o && o.merge)), b), update: (r, d) => (ops.push(() => write(r.path.split("/")[0], r.id, d, true)), b), delete: r => (ops.push(() => { const c = r.path.split("/")[0]; if (DB.cols[c]) delete DB.cols[c][r.id]; save(); setTimeout(() => fire(c), 0); }), b), async commit() { ops.forEach(f => f()); } }; return b; },
    enablePersistence: async () => { }, waitForPendingWrites: async () => { }, settings: () => { }
  });
  firestore.FieldValue = FV; firestore.Timestamp = TS;

  // ---------- المصادقة ----------
  const authSubs = [];
  let curUid = localStorage.getItem(UKEY) || null;
  const userObj = u => u && ({ uid: u.uid, email: u.email, displayName: u.name });
  const mkAuth = secondary => ({
    get currentUser() { return secondary ? null : userObj(DB.users.find(u => u.uid === curUid)); },
    onAuthStateChanged(cb) { if (secondary) return () => { }; authSubs.push(cb); setTimeout(() => cb(this.currentUser), 60); return () => { }; },
    async signInWithEmailAndPassword(email, pass) {
      const u = DB.users.find(x => x.email.toLowerCase() === String(email).trim().toLowerCase());
      if (!u) throw Object.assign(new Error("x"), { code: "auth/user-not-found" });
      if (u.password !== pass) throw Object.assign(new Error("x"), { code: "auth/wrong-password" });
      if (secondary) return { user: userObj(u) };
      curUid = u.uid; localStorage.setItem(UKEY, curUid); authSubs.forEach(f => f(userObj(u))); return { user: userObj(u) };
    },
    async createUserWithEmailAndPassword(email, pass) {
      if (DB.users.some(x => x.email.toLowerCase() === email.toLowerCase())) throw Object.assign(new Error("x"), { code: "auth/email-already-in-use" });
      const u = { uid: "u_" + rid().slice(0, 10), email, password: pass, name: email.split("@")[0] }; DB.users.push(u); save();
      if (!secondary) { curUid = u.uid; localStorage.setItem(UKEY, curUid); authSubs.forEach(f => f(userObj(u))); }
      return { user: userObj(u) };
    },
    async signOut() { if (secondary) return; curUid = null; localStorage.removeItem(UKEY); authSubs.forEach(f => f(null)); },
    async sendPasswordResetEmail() { },
    async setPersistence() { },
    async updateProfile() { }
  });
  const apps = {};
  const fb = {
    apps: [], app: n => apps[n || "[DEFAULT]"],
    initializeApp(cfg, name) { const n = name || "[DEFAULT]"; if (!apps[n]) { apps[n] = { name: n, auth: () => mkAuth(n !== "[DEFAULT]"), firestore, delete: async () => { } }; fb.apps.push(apps[n]); } return apps[n]; },
    auth: () => mkAuth(false), firestore
  };
  fb.auth.Auth = { Persistence: { LOCAL: "local" } };
  window.firebase = fb;

  // ---------- بيانات تجريبية ----------
  function seed() {
    const now = new Date(), y = now.getFullYear(), m = now.getMonth();
    const ds = (yy, mm, dd) => `${yy}-${String(mm + 1).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;
    const mon = (off) => { const d = new Date(y, m - off, 1); return { y: d.getFullYear(), m: d.getMonth() }; };
    const users = [
      { uid: "u_admin", email: "admin@demo.com", password: "123456", name: "خالد المدير" },
      { uid: "u_ahmad", email: "ahmad@demo.com", password: "123456", name: "أحمد" },
      { uid: "u_sara", email: "sara@demo.com", password: "123456", name: "سارة" },
      { uid: "u_view", email: "viewer@demo.com", password: "123456", name: "مراقب" }
    ];
    const cols = { profiles: {}, presence: {}, meta: {}, customers: {}, payments: {}, debts: {}, activity: {} };
    const roles = { u_admin: "admin", u_ahmad: "staff", u_sara: "staff", u_view: "viewer" };
    users.forEach(u => { cols.profiles[u.uid] = { name: u.name, email: u.email, role: roles[u.uid], active: true, createdAt: new TS(Date.now() - 86400000 * 120) }; });
    cols.profiles.u_ahmad.perms = { pay: true, editPay: false, delPay: false, debt: true, delDebt: false, cust: true, delCust: false, reports: false, export: false, logs: false };
    cols.presence.u_ahmad = { name: "أحمد", lastSeen: new TS(Date.now() - 20000), online: true };
    cols.presence.u_sara = { name: "سارة", lastSeen: new TS(Date.now() - 3600000 * 5), online: false };
    cols.meta.bootstrap = { by: "u_admin", at: new TS(Date.now()) };
    cols.meta.settings = {
      companyName: "Harbnoush Network", companyPhone: "+90 555 000 00 00", companyAddress: "أنطاكيا — هاتاي", defaultCurrency: "USD", activeYear: "2027", featClosing: true, featMonthLock: true, alertOffHours: true, invoicePrefix: "HN",
      invoiceFooter: "شكراً لثقتكم بنا — نتمنى لكم تجربة إنترنت سريعة ومستقرة.", staffCanDelete: false, dueDay: 10,
      plans: [{ name: "اقتصادية", speed: "5 Mbps", price: 10, currency: "USD" }, { name: "عادية", speed: "10 Mbps", price: 15, currency: "USD" }, { name: "مميزة", speed: "20 Mbps", price: 25, currency: "USD" }, { name: "بلاتينية", speed: "50 Mbps", price: 40, currency: "USD" }]
    };
    const names = ["محمد الأحمد", "عبد الله الخطيب", "فاطمة الزهراء", "يوسف الحمصي", "ليلى العلي", "عمر درويش", "سلمى الشامي", "إبراهيم النجار", "رنا الحلبي", "حسن الدمشقي", "هدى المصري", "طارق القاسم", "نور الهدى", "بلال الشيخ", "مريم الأتاسي", "زيد الحموي", "دانية صالح", "كريم عثمان", "آية البكري", "ماهر الصباغ", "جنى المرادي", "سامر الحداد", "رغد العمر", "وائل الخياط", "أسماء تللو", "فراس النعيمي", "ريم الجابر", "أنس الكردي", "هبة الله موسى", "نادر الحسن", "لمى عيسى", "مصطفى برهان", "شهد الأيوبي", "غسان رزق", "تالا منصور", "عدنان فرحات"];
    const addrs = ["حي الجبل", "الحي الغربي", "شارع الجامعة", "المنطقة الصناعية", "حي السلام", "الساحة", "حي الورود", "شارع الأطباء"];
    const plans = cols.meta.settings.plans, staffIds = ["u_admin", "u_ahmad", "u_sara"], staffName = { u_admin: "خالد المدير", u_ahmad: "أحمد", u_sara: "سارة" };
    const logs = [];
    const L = (action, entity, entityId, c, summary, uid, ms, extra) => logs.push({ action, entity, entityId, customerId: c ? c.id : "", customerName: c ? c.d.name : "", summary, uid, userName: staffName[uid], userEmail: users.find(u => u.uid === uid).email, ts: new TS(ms), tsClient: ms, ...(extra || {}) });
    const cust = [];
    names.forEach((n, i) => {
      const plan = pick(plans), id = rid(), startOff = 1 + Math.floor(rnd() * 14);
      const st = rnd() < .08 ? "suspended" : rnd() < .04 ? "cancelled" : "active";
      const sd = new Date(y, m - startOff, 1 + Math.floor(rnd() * 25));
      const d = { name: n, year: "2027", phone: rnd() < .85 ? "+90 5" + String(Math.floor(rnd() * 90 + 10)) + " " + String(Math.floor(rnd() * 9000000 + 1000000)) : "", address: pick(addrs) + " — بناء " + (1 + Math.floor(rnd() * 40)), status: st, startDate: ds(sd.getFullYear(), sd.getMonth(), sd.getDate()), notes: rnd() < .2 ? "يفضّل الدفع نقداً في بداية الشهر" : "", by: "u_admin", byName: staffName.u_admin, createdAt: new TS(sd.getTime()) };
      cols.customers[id] = d; cust.push({ id, d, startOff, reliab: rnd(), plan, cur: rnd() < .7 ? "USD" : rnd() < .6 ? "TRY" : "SYP" });
      L("customer.add", "customer", id, { id, d }, `إضافة الزبون «${n}»`, "u_admin", sd.getTime());
    });
    cust.forEach(c => {
      if (c.d.status === "cancelled") return;
      const lag = c.reliab < .18 ? 1 + Math.floor(rnd() * 3) : 0;
      for (let k = Math.min(c.startOff, 9); k >= lag; k--) {
        if (k === 0 && rnd() < .35) continue;
        if (rnd() > .55 + c.reliab * .45) continue;
        const mm = mon(k), uid = pick(staffIds), day = 1 + Math.floor(rnd() * 26), id = rid();
        const dt = new Date(mm.y, mm.m, day, 10 + Math.floor(rnd() * 8), Math.floor(rnd() * 60));
        if (dt.getTime() > Date.now()) continue;
        const method = rnd() < .7 ? "cash" : "shamcash";
        const mult = c.cur === "TRY" ? 32 : c.cur === "SYP" ? 14000 : 1, pl = rnd() < .85 ? c.plan : pick(plans), amount = pl.price * mult;
        const p = { year: "2027", customerId: c.id, customerName: c.d.name, amount, currency: c.cur, speed: pl.speed, date: ds(dt.getFullYear(), dt.getMonth(), dt.getDate()), period: `${mm.y}-${String(mm.m + 1).padStart(2, "0")}`, months: 1, method, note: "", receipt: "HN-" + String(dt.getFullYear()).slice(2) + String(dt.getMonth() + 1).padStart(2, "0") + "-" + String(Math.floor(rnd() * 9000) + 1000), by: uid, byName: staffName[uid], createdAt: new TS(dt.getTime()) };
        cols.payments[id] = p;
        L("payment.add", "payment", id, c, `دفعة ${p.amount} ${c.cur} من «${c.d.name}» عن ${p.period}`, uid, dt.getTime(), { amount: p.amount, currency: c.cur });
      }
    });
    const cats = [["cable", "كبل شبكة 30 متر", 12], ["equipment", "قطعة وصل/ماك", 8], ["router", "راوتر TP-Link", 35], ["service", "أجرة تمديد", 15], ["other", "قطع انترنت — اشتراك متأخر", 20], ["cable", "كبل فايبر", 25]];
    for (let i = 0; i < 11; i++) {
      const c = pick(cust), [cat, title, amt] = pick(cats), id = rid(), dt = new Date(y, m, 1 - Math.floor(rnd() * 70)), uid = pick(staffIds);
      const mult2 = c.cur === "TRY" ? 32 : c.cur === "SYP" ? 14000 : 1, amtC = amt * mult2, paid = rnd() < .25 ? amtC : rnd() < .4 ? Math.round(amtC / 2) : 0;
      const due = rnd() < .5 ? ds(new Date(dt.getTime() + 86400000 * 20).getFullYear(), new Date(dt.getTime() + 86400000 * 20).getMonth(), new Date(dt.getTime() + 86400000 * 20).getDate()) : "";
      cols.debts[id] = { year: "2027", customerId: c.id, customerName: c.d.name, category: cat, title, amount: amtC, currency: c.cur, paid, status: paid >= amtC ? "paid" : paid > 0 ? "partial" : "open", date: ds(dt.getFullYear(), dt.getMonth(), dt.getDate()), dueDate: due, note: "", settlements: paid ? [{ amount: paid, date: ds(dt.getFullYear(), dt.getMonth(), dt.getDate()), by: uid, byName: staffName[uid], note: "" }] : [], by: uid, byName: staffName[uid], createdAt: new TS(dt.getTime()) };
      L("debt.add", "debt", id, c, `تسجيل دين ${amtC} ${c.cur} (${title}) على «${c.d.name}»`, uid, dt.getTime(), { amount: amtC, currency: c.cur });
    }
    // ---- بيانات «النظام القديم» التجريبية (لتجربة زر استيراد جرد 2026) ----
    const OC = (n, nEn, pays) => ({ nameAr: n, nameEn: nEn, note: "", createdAt: "2026-01-01", pays });
    const old = [
      OC("محمود الحلبي", "mahmoud1alhalabi", [["220", "0", "1", "", "2026-01-28T16:37:31.000Z", ""], ["220", "0", "1", "", "2026-03-01T08:24:46.000Z", ""], ["225", "", "1", "", "2026-04-27", ""], ["5$", "", "1", "شام كاش", "2026-08-05", ""], ["670", "", "1", "", "2026-09-06", ""], ["230", "", "1", "", "2026-05-24", ""]]),
      OC("سامي الخطيب", "sami1alkhatib", [["585", "", "1", "سوري", "2026-03-05", ""], ["650", "15", "1", "", "2026-05-03", ""], ["100+5$", "20$", "", "", "2026-08-07", ""], ["5$+240", "5$", "", "", "2026-08-09", ""], ["تم", "0", "", "", "2026-01-04T08:50:18.000Z", "2026-01-01"], ["230", "", "1", "", "2026-06-04", ""]]),
      OC("هبة الشامي", "hiba1alshami", [["10$", "", "1", "", "2026-05-31", ""], ["20$+130", "", "", "كامل", "2026-05-06", ""], ["130+200س", "", "1", "", "2026-08-30", ""], ["625 س", "", "1", "", "2026-04-04", ""], ["1120 س", "", "2", "", "2026-06-01", ""], ["8$", "", "2", "", "2026-07-06", ""], ["8$", "", "2", "", "2026-08-06", ""]]),
      OC("وليد عمر", "waleed1omar", [["500س+60 ت", "", "1", "", "2026-07-09", ""], ["64000", "", "1", "", "2026-04-06", ""], ["220", "28$", "1", "", "2026-03-10", ""], ["230", "28$", "1", "", "2026-04-08", ""], ["220", "27$", "1", "", "", ""], ["2500", "16.3$", "", "سوري", "2026-05-12", ""]]),
      OC("ليلى ناصر", "layla1nasser", [["220", "0", "1", "", "2026-01-10T21:22:57.000Z", ""], ["220", "0", "1", "", "2026-02-10T14:31:15.000Z", ""], ["230", "", "1", "", "2026-04-09", ""], ["250", "", "1", "", "2026-09-10", ""], ["43$+35$", "", "", "مع البيت", "2026-10-01", ""]]),
      OC("محمود الحلبي", "dup", [["220", "", "1", "", "2026-02-02", ""]])
    ];
    old.forEach((c, i) => {
      const id = String(i + 1); cols.users = cols.users || {}; cols.users[id] = { nameAr: c.nameAr, nameEn: c.nameEn, note: c.note, createdAt: c.createdAt };
      c.pays.forEach(([amount, remaining, speed, note, paymentDate, paidFor], k) => { const d = { amount, remaining, speed, note, paymentDate }; if (paidFor) d.paidFor = paidFor; cols["users/" + id + "/payments"] = cols["users/" + id + "/payments"] || {}; cols["users/" + id + "/payments"]["p" + k] = d; });
    });
    cols.users_2027 = {}; Object.entries(cols.users).slice(0, 4).forEach(([k, v]) => { cols.users_2027[k] = { ...v, copiedFrom2026: true, createdAt: "2026-10-05" }; });
    cols.old_debts = { d1: { customerId: "1", amount: "35$", cableShare: "كبل 30 متر", cutShare: "", macShare: "", noteShare: "", date: "2026-03-01" }, d2: { customerId: "3", amount: "200", cableShare: "", cutShare: "قطعة وصل", macShare: "", noteShare: "", date: "2026-04-01" } };
    // ---- زبائن تقترب مواعيد تجديدهم (يوم التجديد = يوم/غداً/أمس) ----
    { const dd = k => { const t = new Date(Date.now() + k * 86400000); return Math.min(28, t.getDate()); };
      [[cust[6], 0], [cust[7], 1], [cust[8], 1], [cust[9], 3], [cust[10], -2]].forEach(([c, k]) => { c.d.renewDay = dd(k); c.d.status = "active"; const pm = mon(1), id = rid(); const dt = new Date(pm.y, pm.m, c.d.renewDay, 11); cols.payments[id] = { year: "2027", customerId: c.id, customerName: c.d.name, amount: c.d.fee || 10, currency: "USD", speed: "سرعة 1", date: ds(pm.y, pm.m, c.d.renewDay), period: `${pm.y}-${String(pm.m + 1).padStart(2, "0")}`, months: 1, method: "cash", note: "", receipt: "HN-EXP" + k, by: "u_ahmad", byName: "أحمد", createdAt: new TS(dt.getTime()) }; Object.keys(cols.payments).forEach(pid => { const p = cols.payments[pid]; if (p.customerId === c.id && pid !== id) { const pd = p.period; if (pd >= `${pm.y}-${String(pm.m + 1).padStart(2, "0")}`) delete cols.payments[pid]; } }); }); }
    cols.expenses = {}; [["راتب الموظف أحمد", "salary", 300], ["إيجار المكتب", "rent", 150], ["كبل ومعدات", "equipment", 80]].forEach(([t, cat, amt]) => { cols.expenses[rid()] = { title: t, category: cat, amount: amt, currency: "USD", date: ds(y, m, 1 + Math.floor(rnd() * 10)), note: "", year: "2027", by: "u_admin", byName: "خالد المدير", createdAt: new TS(Date.now()) }; });
    cols.trash = { t1: { type: "payment", origId: "demo_old_pay", label: "دفعة $15 • قبل أسبوع • عن الشهر الماضي", customerId: cust[1].id, customerName: cust[1].d.name, data: { customerId: cust[1].id, customerName: cust[1].d.name, amount: 15, currency: "USD", date: ds(y, m, 1), period: `${y}-${String(m + 1).padStart(2, "0")}`, months: 1, method: "cash", year: "2027", by: "u_ahmad", byName: "أحمد", receipt: "HN-TR1" }, children: null, year: "2027", deletedBy: "u_sara", deletedByName: "سارة", deletedAt: new TS(Date.now() - 3600000 * 30), tsClient: Date.now() - 3600000 * 30 } };
    // ---- سجلات قديمة (لتجربة تفريغ السجلات) + عدّاد استخدام لآخر 5 أيام ----
    for (let q = 0; q < 25; q++) { const uid = q % 2 ? "u_ahmad" : "u_sara", ms = Date.now() - (380 + q) * 86400000; L("payment.add", "payment", rid(), cust[q % cust.length], `دفعة قديمة $${5 + q} من «${cust[q % cust.length].d.name}»`, uid, ms, { amount: 5 + q, currency: "USD" }); }
    cols.usage = {}; for (let k = 4; k >= 0; k--) { const dd = new Date(Date.now() - k * 86400000), dk = ds(dd.getFullYear(), dd.getMonth(), dd.getDate()); [["u_admin", "خالد المدير", 2200], ["u_ahmad", "أحمد", 5400], ["u_sara", "سارة", 3100]].forEach(([u, n, base]) => { cols.usage[dk + "_" + u] = { date: dk, uid: u, name: n, reads: base + k * 311, writes: Math.round(base / 40), deletes: u === "u_sara" ? 2 : 0, updatedMs: Date.now() }; }); }
    // ---- نشاط تجريبي لمراقبة الموظفين: حذف، تخفيض مبلغ، نشاط ليلي، دخول، دفعات بتاريخ قديم ومكررة ----
    const nowMs = Date.now(), H1 = 3600000, cA = cust[0], cB = cust[1], cC = cust[2];
    [["u_ahmad", 5], ["u_sara", 4], ["u_admin", 6]].forEach(([u, h]) => L("auth.login", "auth", "", null, "فتح الموقع من " + (u === "u_admin" ? "ويندوز • Chrome" : "أندرويد • Chrome"), u, nowMs - h * H1, { device: "demo" }));
    [3, 2, 1].forEach(h => L("payment.delete", "payment", rid(), cA, `حذف دفعة 10$ للزبون «${cA.d.name}» (اليوم)`, "u_sara", nowMs - h * H1, { amount: 10, currency: "USD", before: `$10 • اليوم • عن الشهر الحالي • سجّلها أحمد` }));
    L("payment.edit", "payment", rid(), cB, `تعديل دفعة «${cB.d.name}» من $25 إلى $15`, "u_ahmad", nowMs - 2 * H1, { amount: 15, currency: "USD", beforeAmount: 25, beforeCurrency: "USD", before: "$25 / 2026-10", after: "$15 / 2026-10" });
    const night = new Date(); night.setHours(2, 40, 0, 0); L("payment.add", "payment", rid(), cC, `دفعة $5 من «${cC.d.name}» (ليلاً)`, "u_ahmad", night.getTime(), { amount: 5, currency: "USD" });
    L("customer.delete", "customer", rid(), null, "حذف الزبون «زبون قديم» مع 4 دفعة و0 دين", "u_sara", nowMs - 26 * H1, {});
    const today0 = new Date(), tds = ds(today0.getFullYear(), today0.getMonth(), today0.getDate()), old0 = new Date(nowMs - 20 * 86400000), ods = ds(old0.getFullYear(), old0.getMonth(), old0.getDate());
    cols.payments[rid()] = { year: "2027", customerId: cB.id, customerName: cB.d.name, amount: 15, currency: "USD", speed: "سرعة 1", date: ods, period: ods.slice(0, 7), months: 1, method: "cash", note: "", receipt: "HN-OLD1", by: "u_sara", byName: "سارة", createdAt: new TS(nowMs - H1) };
    for (let q = 0; q < 2; q++) cols.payments[rid()] = { year: "2027", customerId: cC.id, customerName: cC.d.name, amount: 5, currency: "USD", speed: "سرعة 1", date: tds, period: tds.slice(0, 7), months: 1, method: "cash", note: "", receipt: "HN-DUP" + q, by: "u_ahmad", byName: "أحمد", createdAt: new TS(nowMs - 40 * 60000 + q * 60000) };
    logs.forEach(l => { cols.activity[rid()] = l; });
    return { cols, users };
  }

  try { const s = localStorage.getItem(KEY); DB = s ? deser(s) : null; } catch (e) { DB = null; }
  if (window.__DEMO_DB) DB = deser(JSON.stringify(window.__DEMO_DB)); // اختبارات الحمل: قاعدة ضخمة جاهزة
  if (!DB || !DB.cols) { DB = seed(); try { localStorage.setItem(KEY, ser(DB)); } catch (e) { } }
  window.__demoReset = () => { localStorage.removeItem(KEY); localStorage.removeItem(UKEY); location.reload(); };

  // محاكاة نشاط مستخدم آخر لإظهار الإشعارات الفورية
  setTimeout(() => {
    setInterval(() => {
      if (document.hidden || !curUid) return;
      const cs = Object.entries(DB.cols.customers || {}); if (!cs.length) return;
      const [cid, c] = cs[Math.floor(Math.random() * cs.length)], uid = curUid === "u_ahmad" ? "u_sara" : "u_ahmad", name = uid === "u_ahmad" ? "أحمد" : "سارة";
      const dt = new Date(), id = rid(), per = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
      write("payments", id, { year: "2027", customerId: cid, customerName: c.name, amount: 15, currency: "USD", speed: "10 Mbps", date: dt.toISOString().slice(0, 10), period: per, months: 1, method: "cash", note: "", receipt: "HN-" + Math.floor(Math.random() * 90000 + 10000), by: uid, byName: name, createdAt: TS.now() }, false);
      write("activity", rid(), { action: "payment.add", entity: "payment", entityId: id, customerId: cid, customerName: c.name, summary: `دفعة $15 من «${c.name}» عن ${per}`, uid, userName: name, userEmail: uid + "@demo.com", amount: 15, currency: "USD", ts: TS.now(), tsClient: Date.now() }, false);
    }, 45000);
  }, 20000);
})();
