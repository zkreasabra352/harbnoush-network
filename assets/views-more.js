/* =====================================================================
   views-more.js — الديون، التقارير، السجلات، المستخدمون، الإعدادات، الطباعة
   ===================================================================== */
(function () {
  "use strict";
  const A = window.App, S = A.S, $ = A.$, $$ = A.$$, esc = A.esc, ic = A.ic, V = A.views, H = A.V;
  const wr = () => A.need("debt");
  const METHOD = { cash: "نقداً", shamcash: "شام كاش", transfer: "حوالة", other: "أخرى" };

  /* ═════════════════ الديون ═════════════════ */
  V.debts = {
    title: "الديون", f: "open", q: "",
    mount(el, params) {
      this.el = el; this.f = params.f || "open";
      el.innerHTML = `<div class="page"><div class="page-head"><div><h1>الديون</h1><p>كبل، قطع، أجهزة أو أي شيء أخذه الزبون دون دفع</p></div><div class="row wrap">${A.can("export") ? `<button class="btn btn-soft" data-a="csv">${ic("download")} تصدير</button>` : ""}${A.can("debt") ? `<button class="btn btn-primary" data-a="add">${ic("plus")} دين جديد</button>` : ""}</div></div>
        <div id="dKpi" class="kpis"></div><div class="toolbar"><div class="input-wrap">${ic("search")}<input class="input" id="dQ" placeholder="ابحث باسم الزبون أو وصف الدين..." value="${esc(this.q)}"></div></div><div class="chips" id="dChips" style="margin-bottom:16px"></div><div class="card flush" id="dList">${H.skeleton(4)}</div></div>`;
      const q = $("#dQ", el); q.oninput = A.debounce(() => { this.q = q.value; this.update(); }, 120);
      el.onclick = e => {
        const b = e.target.closest("[data-a],[data-chip]"); if (!b) return;
        if (b.dataset.chip) { this.f = b.dataset.chip; return this.update(); }
        const a = b.dataset.a, id = b.dataset.id;
        if (a === "add") return wr() && H.debtForm(); if (a === "csv") return this.csv();
        if (a === "settle") return wr() && H.settleForm(id); if (a === "edit") return wr() && H.debtForm({ id });
        if (a === "del") return A.can("delDebt") ? A.confirm({ title: "حذف الدين", text: "هل تريد حذف هذا الدين؟" }).then(ok => ok && A.deleteDebt(id)) : A.need("delDebt");
      };
    },
    rows() {
      const today = A.today(), q = this.q.trim().toLowerCase();
      return S.debts.filter(d => { const rem = d.amount - (d.paid || 0); if (this.f === "open" && rem <= 0.0001) return false; if (this.f === "paid" && rem > 0.0001) return false; if (this.f === "overdue" && !(rem > 0.0001 && d.dueDate && d.dueDate < today)) return false; return !q || (d.customerName + " " + d.title).toLowerCase().includes(q); }).sort((a, b) => b.date.localeCompare(a.date));
    },
    csv() { A.csv(`debts-${A.today()}.csv`, [["الزبون", "النوع", "الوصف", "التاريخ", "الموعد", "العملة", "المبلغ", "المسدّد", "المتبقي"], ...this.rows().map(d => [d.customerName, A.CATS[d.category], d.title, d.date, d.dueDate, A.curOf(d), d.amount, d.paid || 0, d.amount - (d.paid || 0)])]); },
    update() {
      const el = this.el; if (!el || !S.ready.debts || !S.ready.customers) return; const today = A.today(), T = S.totals;
      const all = A.sumBy(S.debts, d => d.amount), paid = A.sumBy(S.debts, d => d.paid);
      $("#dKpi", el).innerHTML = [["box", "#fbbf24", A.mm(T.openDebt), "إجمالي المتبقي"], ["users", "#fb7185", `<span class="num">${T.debtors}</span>`, "زبائن مدينون"], ["alert", "#f43f5e", `<span class="num">${T.overdueDebts}</span>`, "ديون متأخرة"], ["check", "#34d399", A.mm(paid), "إجمالي المسدّد"]].map(([i, c, v, l]) => `<div class="kpi" style="--k:${c}"><div class="k-ico">${ic(i)}</div><div class="k-val">${v}</div><div class="k-lbl">${l}</div></div>`).join("");
      const cnt = k => S.debts.filter(d => { const r = d.amount - (d.paid || 0); return k === "all" || (k === "open" && r > 0.0001) || (k === "paid" && r <= 0.0001) || (k === "overdue" && r > 0.0001 && d.dueDate && d.dueDate < today); }).length;
      $("#dChips", el).innerHTML = [["open", "مفتوحة"], ["overdue", "متأخرة"], ["paid", "مسدّدة"], ["all", "الكل"]].map(([k, l]) => `<button class="chip ${this.f === k ? "on" : ""}" data-chip="${k}">${l} <small>${cnt(k)}</small></button>`).join("");
      const rows = this.rows(), can = A.can("debt"), del = A.can("delDebt");
      $("#dList", el).innerHTML = !rows.length ? H.empty("box", "لا توجد ديون هنا", this.f === "open" ? "رائع! لا ديون مفتوحة حالياً" : "") : `<div class="table-wrap to-cards"><table class="tbl"><thead><tr><th>الزبون</th><th>الوصف</th><th>التاريخ</th><th>المبلغ</th><th>المسدّد</th><th>المتبقي</th><th>الحالة</th><th></th></tr></thead><tbody>${rows.slice(0, 200).map(d => { const rem = d.amount - (d.paid || 0), od = d.dueDate && d.dueDate < today && rem > 0.0001, dc = A.curOf(d); return `<tr><td class="first"><div class="cell-user">${A.avatar(d.customerName, "sm")}<a class="link" href="#/customer/${d.customerId}">${esc(d.customerName)}</a></div></td><td data-l="الوصف"><b>${esc(d.title)}</b> <small class="faint">${esc(A.CATS[d.category] || "")}</small></td><td data-l="التاريخ"><span class="num">${A.fmtDate(d.date)}</span></td><td data-l="المبلغ">${A.money(d.amount, dc)}</td><td data-l="المسدّد" class="ok">${A.money(d.paid || 0, dc)}</td><td data-l="المتبقي"><b class="${rem > 0.0001 ? "bad" : "ok"}">${A.money(rem, dc)}</b></td><td data-l="الحالة">${rem <= 0.0001 ? '<span class="badge ok">مسدّد</span>' : od ? '<span class="badge bad">متأخر</span>' : d.paid > 0 ? '<span class="badge warn">جزئي</span>' : '<span class="badge info">مفتوح</span>'}</td><td class="act">${can && rem > 0.0001 ? `<button class="btn sm btn-ok" data-a="settle" data-id="${d.id}">تسديد</button>` : ""}${can ? `<button class="icon-btn sm" data-a="edit" data-id="${d.id}">${ic("edit", "sm")}</button>` : ""}${del ? `<button class="icon-btn sm danger" data-a="del" data-id="${d.id}">${ic("trash", "sm")}</button>` : ""}</td></tr>`; }).join("")}</tbody></table></div>`;
    }
  };

  /* ═════════════════ التقارير ═════════════════ */
  V.reports = {
    title: "التقارير", tab: "overview", preset: "year", from: "", to: "", staff: "", method: "", cur: "",
    mount(el, params) {
      this.el = el; this.tab = params.tab || this.tab;
      el.innerHTML = `<div class="page"><div class="page-head"><div><h1>التقارير</h1><p id="rSub"></p></div><div class="row wrap">${A.can("export") ? `<button class="btn btn-soft" data-a="print">${ic("printer")} طباعة التقرير</button><button class="btn btn-primary" data-a="csv">${ic("download")} تصدير Excel</button>` : ""}</div></div>
        <div class="toolbar"><select class="select fit" id="rPre"><option value="month">هذا الشهر</option><option value="last">الشهر الماضي</option><option value="year">هذه السنة</option><option value="lastyear">السنة الماضية</option><option value="all">كل الفترات</option><option value="custom">فترة مخصّصة</option></select><input class="input fit hide" type="date" id="rFrom"><input class="input fit hide" type="date" id="rTo"></div>
        <div class="tabs" id="rTabs"></div><div id="rBody">${H.skeleton(3)}</div></div>`;
      const pre = $("#rPre", el), fr = $("#rFrom", el), to = $("#rTo", el); pre.value = this.preset;
      const sync = () => { this.preset = pre.value; fr.classList.toggle("hide", pre.value !== "custom"); to.classList.toggle("hide", pre.value !== "custom"); this.from = fr.value; this.to = to.value; this.update(); };
      pre.onchange = sync; fr.onchange = sync; to.onchange = sync; fr.value = this.from; to.value = this.to; sync();
      el.onclick = e => {
        const b = e.target.closest("[data-tab],[data-a],[data-rc]"); if (!b) return;
        if (b.dataset.rc) { this.cur = b.dataset.rc; return this.update(); }
        if (b.dataset.tab) { this.tab = b.dataset.tab; return this.update(); } if (b.dataset.a === "csv") return this.export(false); if (b.dataset.a === "print") return this.export(true);
        if (b.dataset.a === "wa") { const c = S.cMap[b.dataset.id], a = S.agg[b.dataset.id]; if (!c.phone) return A.toast("لا يوجد رقم هاتف", { type: "warn" }); window.open(A.waLink(c.phone, `مرحباً ${c.name}،\nتذكير ودّي من ${S.settings.companyName}: اشتراك الإنترنت ${a.paidUntil ? "مدفوع حتى " + A.fmtMonth(a.paidUntil) : "غير مسدّد"}${a.count ? `، المبلغ المعتاد ${A.moneyT(a.lastAmt, a.lastCur)}` : ""}.\nشكراً لك 🌟`), "_blank", "noopener"); }
      };
      el.addEventListener("change", e => { if (e.target.id === "rStaff") { this.staff = e.target.value; this.update(); } if (e.target.id === "rMethod") { this.method = e.target.value; this.update(); } });
    },
    range() {
      const cur = A.monthKey(), y = Number(cur.slice(0, 4)), p = this.preset;
      if (p === "month") return [cur + "-01", cur + "-31"]; if (p === "last") { const k = A.addMonths(cur, -1); return [k + "-01", k + "-31"]; }
      if (p === "year") return [`${y}-01-01`, `${y}-12-31`]; if (p === "lastyear") return [`${y - 1}-01-01`, `${y - 1}-12-31`]; if (p === "all") return ["0000-01-01", "9999-12-31"];
      return [this.from || "0000-01-01", this.to || "9999-12-31"];
    },
    data() {
      const [f, t] = this.range(), inR = d => d >= f && d <= t;
      let pays = S.payments.filter(p => inR(p.date)); if (this.staff) pays = pays.filter(p => p.by === this.staff); if (this.method) pays = pays.filter(p => p.method === this.method);
      pays.sort((a, b) => b.date.localeCompare(a.date));
      return { f, t, pays, exps: (S.expenses || []).filter(e => inR(e.date)), debts: S.debts.filter(d => inR(d.date)), newC: S.customers.filter(c => { const d = A.toDate(c.createdAt); return d && inR(d.toISOString().slice(0, 10)); }) };
    },
    export(print) {
      const D = this.data(), tab = this.tab;
      let head, rows, title;
      if (tab === "late") { title = "تقرير المتأخرين عن الدفع"; head = ["الزبون", "الهاتف", "السرعة", "مدفوع حتى", "أشهر التأخير", "آخر دفعة", "المستحق التقريبي"]; rows = this.lateList().map(c => { const a = S.agg[c.id], n = Math.max(1, a.late); return [c.name, c.phone, a.speed, a.paidUntil ? A.fmtMonth(a.paidUntil) : "لم يدفع", n, a.count ? A.moneyT(a.lastAmt, a.lastCur) : "—", a.count ? A.moneyT(a.lastAmt * n, a.lastCur) : "—"]; }); }
      else if (tab === "debts") { title = "تقرير الديون المفتوحة"; head = ["الزبون", "الوصف", "التاريخ", "العملة", "المبلغ", "المسدّد", "المتبقي"]; rows = S.debts.filter(d => d.amount - (d.paid || 0) > 0.0001).map(d => [d.customerName, d.title, d.date, A.curOf(d), d.amount, d.paid || 0, d.amount - (d.paid || 0)]); }
      else if (tab === "aging") { title = "تقادم الديون"; const g = this.aging(); head = ["الزبون", "عدد الديون", "أقدم دين (يوم)", "المتبقي"]; rows = g.list.map(o => [o.name, o.n, o.oldest, A.mmT(o.sums, " | ")]); }
      else if (tab === "staff") { title = "أداء الموظفين"; head = ["الموظف", "عدد الدفعات", "إجمالي المحصّل", "ديون سجّلها"]; rows = this.staffRows(D).map(r => [r.name, r.n, A.mmT(r.sum, " | "), r.debts]); }
      else { title = "تقرير الدفعات"; head = ["التاريخ", "الزبون", "عن شهر", "السرعة", "العملة", "المبلغ", "الطريقة", "الإيصال", "سجّلها"]; rows = D.pays.map(p => [A.fmtDate(p.date), p.customerName, A.fmtMonth(p.period), p.speed || "", A.curOf(p), p.amount, METHOD[p.method], p.receipt, p.byName]); }
      if (!print) { A.csv(`report-${tab}-${A.today()}.csv`, [head, ...rows]); return A.toast("تم تصدير التقرير", { type: "ok" }); }
      const periodTxt = this.preset === "all" ? "كل الفترات" : `${A.fmtDate(D.f)} — ${A.fmtDate(D.t)}`;
      H.printReport(title, head, rows, tab === "payments" || tab === "overview" ? `الفترة: ${periodTxt} • الإجمالي: ${A.mmT(A.sumBy(D.pays, p => p.amount), " • ")}` : "");
    },
    aging() {
      const today = A.today(), B = [["0 – 30 يوماً", 0, 30], ["31 – 60 يوماً", 31, 60], ["61 – 90 يوماً", 61, 90], ["أكثر من 90 يوماً", 91, 99999]], buckets = B.map(([l, a, b]) => ({ l, a, b, sum: {} })), by = {};
      S.debts.forEach(d => { const rem = d.amount - (d.paid || 0); if (rem <= 0.0001) return; const age = Math.max(0, A.daysBetween(d.date, today)), cu = A.curOf(d), bk = buckets.find(x => age >= x.a && age <= x.b); bk.sum[cu] = (bk.sum[cu] || 0) + rem; const o = (by[d.customerId] = by[d.customerId] || { id: d.customerId, name: d.customerName, oldest: 0, sums: {}, n: 0 }); o.oldest = Math.max(o.oldest, age); o.sums[cu] = (o.sums[cu] || 0) + rem; o.n++; });
      return { buckets, list: Object.values(by).sort((a, b) => b.oldest - a.oldest) };
    },
    lateList() { return S.customers.filter(c => ["late", "due"].includes(S.agg[c.id].pay)).sort((a, b) => S.agg[b.id].late - S.agg[a.id].late); },
    staffRows(D) { return S.profiles.map(p => { const mine = D.pays.filter(x => x.by === p.id); return { id: p.id, name: p.name, role: p.role, n: mine.length, sum: A.sumBy(mine, x => x.amount), debts: D.debts.filter(d => d.by === p.id).length }; }).sort((a, b) => b.n - a.n); },
    update() {
      const el = this.el; if (!el || !S.ready.payments || !S.ready.customers) return; const D = this.data(), tab = this.tab;
      $("#rSub", el).textContent = this.preset === "all" ? "كل الفترات" : `من ${A.fmtDate(D.f)} إلى ${A.fmtDate(D.t)}`;
      $("#rTabs", el).innerHTML = [["overview", "نظرة عامة"], ["payments", "الدفعات"], ["late", "المتأخرون"], ["debts", "الديون"], ["aging", "تقادم الديون"], ["staff", "الموظفون"]].map(([k, l]) => `<button class="tab ${tab === k ? "on" : ""}" data-tab="${k}">${l}</button>`).join("");
      const body = $("#rBody", el), totals = A.sumBy(D.pays, p => p.amount);
      const used = A.CURS.filter(c => D.pays.some(p => A.curOf(p) === c)); if (!this.cur || !used.includes(this.cur)) this.cur = used.slice().sort((a, b) => D.pays.filter(p => A.curOf(p) === b).length - D.pays.filter(p => A.curOf(p) === a).length)[0] || A.defCur();
      const C = this.cur, paysC = D.pays.filter(p => A.curOf(p) === C);
      if (tab === "overview") {
        const months = {}; paysC.forEach(p => { const k = p.date.slice(0, 7); months[k] = (months[k] || 0) + p.amount; });
        let keys = Object.keys(months).sort(); if (keys.length) { const first = keys[0], last = this.preset === "all" ? A.monthKey() : keys[keys.length - 1]; keys = []; for (let k = first; k <= last && keys.length < 60; k = A.addMonths(k, 1)) keys.push(k); keys = keys.slice(-24); }
        const bars = keys.map(k => ({ label: A.fmtMonth(k), short: A.fmtMonthShort(k).slice(0, 4), v: months[k] || 0 }));
        const meth = [{ l: "نقداً", v: A.sum(paysC.filter(p => p.method === "cash"), p => p.amount), c: "#34d399" }, { l: "شام كاش", v: A.sum(paysC.filter(p => p.method === "shamcash"), p => p.amount), c: "#818cf8" }, { l: "أخرى", v: A.sum(paysC.filter(p => p.method !== "cash" && p.method !== "shamcash"), p => p.amount), c: "#fbbf24" }].filter((x, i) => i < 2 || x.v);
        const byC = {}; paysC.forEach(p => { byC[p.customerName] = (byC[p.customerName] || 0) + p.amount; }); const top = Object.entries(byC).sort((a, b) => b[1] - a[1]).slice(0, 7).map(([l, v]) => ({ l, v }));
        const k = [["dollar", "#22d3ee", A.mm(totals), "إجمالي التحصيل"], ["receipt", "#818cf8", `<span class="num">${A.num(D.pays.length)}</span>`, "عدد الدفعات"], ["trend", "#34d399", A.moneyT(paysC.length ? A.sum(paysC, p => p.amount) / paysC.length : 0, C) , "متوسط الدفعة (" + A.CUR[C].name + ")"], ["userplus", "#a855f7", `<span class="num">${A.num(D.newC.length)}</span>`, "زبائن جدد"], ["box", "#fbbf24", A.mm(A.sumBy(D.debts, d => d.amount)), "ديون جديدة"]];
        if (A.can("expenses")) { const ex = A.sumBy(D.exps, e => e.amount), netO = {}; A.CURS.forEach(c => { const v = (totals[c] || 0) - (ex[c] || 0); if (Math.abs(v) > 0.0001) netO[c] = v; }); k.push(["card", "#fb7185", A.mm(ex), "المصاريف"], ["trend", "#22d3ee", A.mm(netO), "صافي الربح"]); }
        const chips = used.length > 1 ? `<div class="chips" style="margin-bottom:12px">${used.map(c => `<button class="chip ${c === C ? "on" : ""}" data-rc="${c}">${A.CUR[c].name}</button>`).join("")}</div>` : "";
        body.innerHTML = `<div class="kpis">${k.map(([i, c, v, l]) => `<div class="kpi" style="--k:${c}"><div class="k-ico">${ic(i)}</div><div class="k-val">${/^</.test(v) ? v : `<span class="num">${esc(v)}</span>`}</div><div class="k-lbl">${l}</div></div>`).join("")}</div>
          <div class="grid-dash"><div class="card"><div class="card-head"><h3>التحصيل الشهري — ${A.CUR[C].name}</h3></div>${chips}${bars.length ? H.barChart(bars, { cur: C }) : H.empty("chart", "لا بيانات في هذه الفترة")}</div><div class="card"><div class="card-head"><h3>طرق الدفع</h3></div>${H.donut(meth, C)}</div></div>
          <div class="card"><div class="card-head"><h3>أعلى الزبائن دفعاً — ${A.CUR[C].name}</h3></div>${top.length ? H.hbars(top, C) : H.empty("users", "لا بيانات")}</div>`;
      } else if (tab === "payments") {
        body.innerHTML = `<div class="toolbar"><select class="select fit" id="rStaff"><option value="">كل الموظفين</option>${S.profiles.map(p => `<option value="${p.id}" ${this.staff === p.id ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select><select class="select fit" id="rMethod"><option value="">كل الطرق</option>${["cash", "shamcash", ...["transfer", "other"].filter(k => S.payments.some(p => p.method === k))].map(k => `<option value="${k}" ${this.method === k ? "selected" : ""}>${METHOD[k]}</option>`).join("")}</select><b style="margin-inline-start:auto">${D.pays.length} دفعة • ${A.mm(totals)}</b></div>
          <div class="card flush">${!D.pays.length ? H.empty("receipt", "لا دفعات في هذه الفترة") : `<div class="table-wrap to-cards"><table class="tbl"><thead><tr><th>التاريخ</th><th>الزبون</th><th>عن شهر</th><th>السرعة</th><th>المبلغ</th><th>الطريقة</th><th>سجّلها</th></tr></thead><tbody>${D.pays.slice(0, 300).map(p => `<tr><td class="first"><span class="num">${A.fmtDate(p.date)}</span></td><td data-l="الزبون"><a class="link" href="#/customer/${p.customerId}">${esc(p.customerName)}</a></td><td data-l="عن شهر">${esc(A.fmtMonth(p.period))}</td><td data-l="السرعة" dir="ltr">${esc(p.speed || "—")}</td><td data-l="المبلغ"><b class="ok">${A.money(p.amount, A.curOf(p))}</b></td><td data-l="الطريقة">${METHOD[p.method] || "—"}</td><td data-l="سجّلها">${esc(p.byName || "—")}</td></tr>`).join("")}</tbody></table></div>${D.pays.length > 300 ? `<div class="pager faint">يعرض أول 300 دفعة — صدّر الملف للحصول على الكل</div>` : ""}`}</div>`;
      } else if (tab === "late") {
        const L = this.lateList(), exp = {}; L.forEach(c => { const a = S.agg[c.id]; if (a.count) exp[a.lastCur] = (exp[a.lastCur] || 0) + a.lastAmt * Math.max(1, a.late); });
        body.innerHTML = `<div class="toolbar"><b>${L.length} زبون • مبلغ مستحق تقريبي ${A.mm(exp)}</b><span class="faint" style="font-size:12.5px">(التقدير حسب آخر دفعة لكل زبون)</span></div><div class="card flush">${!L.length ? H.empty("check", "لا يوجد متأخرون 🎉") : `<div class="table-wrap to-cards"><table class="tbl"><thead><tr><th>الزبون</th><th>السرعة</th><th>آخر دفعة</th><th>مدفوع حتى</th><th>التأخير</th><th>المستحق</th><th></th></tr></thead><tbody>${L.map(c => { const a = S.agg[c.id], n = Math.max(1, a.late); return `<tr><td class="first"><div class="cell-user">${A.avatar(c.name, "sm")}<div><a class="link" href="#/customer/${c.id}">${esc(c.name)}</a><small>${esc(c.phone || "")}</small></div></div></td><td data-l="السرعة" dir="ltr">${esc(a.speed || "—")}</td><td data-l="آخر دفعة">${a.count ? A.money(a.lastAmt, a.lastCur) : "—"}</td><td data-l="مدفوع حتى">${a.paidUntil ? esc(A.fmtMonth(a.paidUntil)) : "—"}</td><td data-l="التأخير">${H.payBadge(c, a)}</td><td data-l="المستحق"><b class="bad">${a.count ? A.money(a.lastAmt * n, a.lastCur) : "—"}</b></td><td class="act">${c.phone ? `<button class="btn sm btn-ok" data-a="wa" data-id="${c.id}">${ic("chat", "sm")} تذكير</button>` : ""}</td></tr>`; }).join("")}</tbody></table></div>`}</div>`;
      } else if (tab === "aging") {
        const g = this.aging(), cur = A.CURS.filter(c => g.buckets.some(b => b.sum[c]));
        body.innerHTML = `<div class="kpis">${g.buckets.map((b, i) => `<div class="kpi" style="--k:${["#34d399", "#fbbf24", "#fb923c", "#fb7185"][i]}"><div class="k-ico">${ic("clock")}</div><div class="k-val">${A.mm(b.sum)}</div><div class="k-lbl">${b.l}</div></div>`).join("")}</div>
          <div class="card flush"><div style="padding:20px 20px 0"><div class="card-head"><h3>الزبائن حسب عمر الدين (الأقدم أولاً)</h3></div></div>${!g.list.length ? H.empty("check", "لا توجد ديون مفتوحة") : `<div class="table-wrap to-cards"><table class="tbl"><thead><tr><th>الزبون</th><th>عدد الديون</th><th>أقدم دين</th><th>المتبقي</th></tr></thead><tbody>${g.list.slice(0, 150).map(o => `<tr><td class="first"><a class="link" href="#/customer/${o.id}">${esc(o.name)}</a></td><td data-l="الديون">${o.n}</td><td data-l="أقدم دين"><span class="badge ${o.oldest > 90 ? "bad" : o.oldest > 60 ? "warn" : o.oldest > 30 ? "info" : "ok"}">${o.oldest} يوم</span></td><td data-l="المتبقي"><b class="bad">${A.mm(o.sums)}</b></td></tr>`).join("")}</tbody></table></div>`}</div>`;
      } else if (tab === "debts") {
        const by = {}; S.debts.filter(d => d.amount - (d.paid || 0) > 0.0001).forEach(d => { const o = (by[d.customerId] = by[d.customerId] || { name: d.customerName, v: {}, n: 0 }); const k = A.curOf(d); o.v[k] = (o.v[k] || 0) + d.amount - (d.paid || 0); o.n++; });
        const rows = Object.entries(by).sort((a, b) => b[1].n - a[1].n);
        body.innerHTML = `<div class="toolbar"><b>${rows.length} زبون مدين • الإجمالي ${A.mm(S.totals.openDebt)}</b></div><div class="card flush">${rows.length ? `<div class="table-wrap to-cards"><table class="tbl"><thead><tr><th>الزبون</th><th>عدد الديون</th><th>المتبقي</th></tr></thead><tbody>${rows.slice(0, 100).map(([id, r]) => `<tr><td class="first"><a class="link" href="#/customer/${id}">${esc(r.name)}</a></td><td data-l="عدد الديون">${r.n}</td><td data-l="المتبقي"><b class="bad">${A.mm(r.v)}</b></td></tr>`).join("")}</tbody></table></div>` : H.empty("check", "لا توجد ديون مفتوحة")}</div>`;
      } else {
        const R = this.staffRows(D);
        body.innerHTML = `<div class="card flush"><div class="table-wrap to-cards"><table class="tbl"><thead><tr><th>الموظف</th><th>الدفعات</th><th>إجمالي المحصّل</th><th>الديون المسجّلة</th></tr></thead><tbody>${R.map(r => `<tr><td class="first"><div class="cell-user">${A.avatar(r.name, "sm", A.isOnline(r.id))}<div><b>${esc(r.name)}</b><small>${A.roleLabel(r.role)}</small></div></div></td><td data-l="الدفعات">${r.n}</td><td data-l="المحصّل"><b class="ok">${A.mm(r.sum)}</b></td><td data-l="الديون">${r.debts}</td></tr>`).join("")}</tbody></table></div></div>`;
      }
    }
  };

  /* ═════════════════ السجلات ═════════════════ */
  V.logs = {
    title: "السجلات", user: "", ent: "", q: "", from: "", to: "", limit: 80,
    mount(el, params) {
      this.el = el; this.limit = 80; if (params && params.u !== undefined) this.user = params.u;
      el.innerHTML = `<div class="page"><div class="page-head"><div><h1>سجل النشاط</h1><p>كل عملية يقوم بها أي حساب — لا يمكن تعديله أو حذفه</p></div>${A.can("export") ? `<button class="btn btn-soft" data-a="csv">${ic("download")} تصدير</button>` : ""}</div>
        <div id="lUsers" class="kpis" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr))"></div>
        <div class="toolbar"><div class="input-wrap">${ic("search")}<input class="input" id="lQ" placeholder="ابحث في السجل..." value="${esc(this.q)}"></div>
        <select class="select fit" id="lUser"></select><select class="select fit" id="lEnt"><option value="">كل الأنواع</option><option value="payment">الدفعات</option><option value="debt">الديون</option><option value="customer">الزبائن</option><option value="user">المستخدمون</option><option value="auth">الدخول والخروج</option><option value="system">النظام</option></select>
        <input class="input fit" type="date" id="lFrom" title="من"><input class="input fit" type="date" id="lTo" title="إلى"></div><div class="card" id="lList">${H.skeleton(5)}</div></div>`;
      const q = $("#lQ", el), us = $("#lUser", el), en = $("#lEnt", el), fr = $("#lFrom", el), to = $("#lTo", el);
      en.value = this.ent; fr.value = this.from; to.value = this.to;
      q.oninput = A.debounce(() => { this.q = q.value; this.limit = 80; this.update(); }, 150);
      us.onchange = () => { this.user = us.value; this.limit = 80; this.update(); }; en.onchange = () => { this.ent = en.value; this.limit = 80; this.update(); };
      fr.onchange = () => { this.from = fr.value; this.update(); }; to.onchange = () => { this.to = to.value; this.update(); };
      el.onclick = e => { const b = e.target.closest("[data-a],[data-u]"); if (!b) return; if (b.dataset.u !== undefined) { this.user = this.user === b.dataset.u ? "" : b.dataset.u; return this.update(); } if (b.dataset.a === "more") { this.limit += 80; if (this.limit > S.logs.length && S.logs.length >= S.logLimit) { S.logLimit += 400; A.subLogs(); } return this.update(); } if (b.dataset.a === "csv") this.csv(); };
    },
    list() {
      const q = this.q.trim().toLowerCase(), f = this.from, t = this.to;
      return S.logs.filter(l => { if (this.user && l.uid !== this.user) return false; if (this.ent && l.entity !== this.ent) return false; const d = A.toDate(l.ts) || new Date(l.tsClient || 0), ds = d.toISOString().slice(0, 10); if (f && ds < f) return false; if (t && ds > t) return false; return !q || (l.summary + " " + l.userName + " " + l.customerName).toLowerCase().includes(q); });
    },
    csv() { A.csv(`activity-${A.today()}.csv`, [["الوقت", "المستخدم", "العملية", "التفاصيل", "الزبون", "المبلغ", "العملة"], ...this.list().map(l => [A.fmtDateTime(l.ts || l.tsClient), l.userName, l.action, l.summary, l.customerName, l.amount || "", l.amount ? A.curOf(l) : ""])]); },
    update() {
      const el = this.el; if (!el || !S.ready.logs) return; const today = A.today(), list = this.list();
      const us = $("#lUser", el); us.innerHTML = `<option value="">كل الحسابات</option>${S.profiles.map(p => `<option value="${p.id}" ${this.user === p.id ? "selected" : ""}>${esc(p.name)}</option>`).join("")}`;
      $("#lUsers", el).innerHTML = S.profiles.filter(p => p.active !== false).map(p => { const mine = S.logs.filter(l => l.uid === p.id), tod = mine.filter(l => (A.toDate(l.ts) || new Date(l.tsClient || 0)).toISOString().slice(0, 10) === today), last = mine[0]; return `<button class="kpi" data-u="${p.id}" style="text-align:start;${this.user === p.id ? "border-color:var(--primary);box-shadow:var(--glow)" : ""}"><div class="row">${A.avatar(p.name, "", A.isOnline(p.id))}<div style="min-width:0"><b style="display:block">${esc(p.name)}</b><small class="faint">${A.roleLabel(p.role)}</small></div></div><div class="row between" style="margin-top:14px"><div><div class="k-val num" style="font-size:22px">${tod.length}</div><div class="k-lbl">عملية اليوم</div></div><div style="text-align:end"><div class="faint" style="font-size:12px">آخر نشاط</div><b style="font-size:13px">${last ? A.ago(last.ts || last.tsClient) : "—"}</b></div></div></button>`; }).join("");
      let html = "", cur = "", n = 0;
      for (const l of list.slice(0, this.limit)) { const d = A.toDate(l.ts) || new Date(l.tsClient || 0), ds = d.toISOString().slice(0, 10); if (ds !== cur) { cur = ds; html += `<div class="row" style="margin:${n ? 18 : 0}px 0 6px"><span class="badge brand">${ds === today ? "اليوم" : A.fmtDate(ds)}</span><div style="height:1px;background:var(--border);flex:1"></div></div>`; } html += H.logItem(l); n++; }
      $("#lList", el).innerHTML = !list.length ? H.empty("activity", "لا يوجد نشاط مطابق") : `<div class="timeline">${html}</div>${list.length > this.limit || S.logs.length >= S.logLimit ? `<div class="pager"><button class="btn btn-soft" data-a="more">تحميل المزيد</button></div>` : ""}`;
    }
  };

  /* ═════════════════ المستخدمون ═════════════════ */
  V.users = {
    title: "المستخدمون",
    mount(el) {
      this.el = el;
      if (!A.can("admin")) { el.innerHTML = `<div class="page">${H.empty("lock", "هذه الصفحة للمدير فقط")}</div>`; return; }
      el.innerHTML = `<div class="page"><div class="page-head"><div><h1>المستخدمون والصلاحيات</h1><p>أنشئ حسابات لفريقك — كلهم يرون نفس البيانات لحظياً</p></div><div class="row wrap"><button class="btn btn-soft" data-a="kickall">${ic("logout")} إنهاء جلسات الجميع</button><button class="btn btn-primary" data-a="add">${ic("userplus")} مستخدم جديد</button></div></div><div class="card flush" id="uList">${H.skeleton(3)}</div>
        <div class="card" style="margin-top:16px"><div class="card-head"><h3>الأدوار</h3></div><div class="stack muted" style="font-size:14px"><div><span class="badge brand">مدير</span> كل شيء: إدارة المستخدمين والإعدادات والحذف.</div><div><span class="badge info">موظف</span> إضافة وتعديل الزبائن والدفعات والديون (الحذف حسب إعدادات المدير).</div><div><span class="badge">مراقب</span> عرض التقارير والبيانات فقط دون أي تعديل.</div></div></div></div>`;
      el.onclick = async e => {
        const b = e.target.closest("[data-a]"); if (!b) return; const a = b.dataset.a, id = b.dataset.id, p = S.profiles.find(x => x.id === id);
        if (a === "add") return this.addForm(); if (a === "perms") return H.permsDialog(id); if (a === "kick") return H.kickDialog([id]); if (a === "kickall") return H.kickDialog(S.profiles.filter(x => x.id !== S.user.uid && x.active !== false).map(x => x.id));
        if (a === "toggle") { if (id === S.user.uid) return A.toast("لا يمكنك تعطيل حسابك", { type: "warn" }); const on = p.active === false; A.write(w => w.update(A.col("profiles").doc(id), { active: on }), { action: "user.edit", entity: "user", entityId: id, summary: `${on ? "تفعيل" : "تعطيل"} حساب «${p.name}»`, customerId: "", customerName: "", uid: S.user.uid, userName: S.me.name, userEmail: S.user.email, ts: A.FV().serverTimestamp(), tsClient: Date.now() }); A.toast(on ? "تم تفعيل الحساب" : "تم تعطيل الحساب", { type: "ok" }); }
      };
      el.onchange = e => { const s = e.target.closest("[data-role]"); if (!s) return; const id = s.dataset.role, p = S.profiles.find(x => x.id === id); if (id === S.user.uid) { s.value = p.role; return A.toast("لا يمكنك تغيير دور حسابك", { type: "warn" }); } A.write(w => w.update(A.col("profiles").doc(id), { role: s.value }), { action: "user.edit", entity: "user", entityId: id, summary: `تغيير دور «${p.name}» إلى ${A.roleLabel(s.value)}`, customerId: "", customerName: "", uid: S.user.uid, userName: S.me.name, userEmail: S.user.email, ts: A.FV().serverTimestamp(), tsClient: Date.now() }); A.toast("تم تغيير الدور", { type: "ok" }); };
    },
    addForm() {
      const m = A.modal({ title: "إضافة مستخدم", body: `<form id="uF" autocomplete="off"><div class="field"><label>الاسم *</label><input class="input" name="name" required></div><div class="field"><label>البريد الإلكتروني *</label><input class="input" name="email" type="email" dir="ltr" required></div><div class="grid2"><div class="field"><label>كلمة المرور * (6 أحرف فأكثر)</label><input class="input" name="pass" type="text" dir="ltr" minlength="6" required value="${Math.random().toString(36).slice(2, 10)}"></div><div class="field"><label>الدور</label><select class="select" name="role"><option value="staff">موظف</option><option value="viewer">مراقب</option><option value="admin">مدير</option></select></div></div>
        <div class="field" id="presetBox"><label>قالب صلاحيات الموظف</label><select class="select" name="preset">${Object.entries(A.PRESETS).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join("")}</select><div class="hint">يمكنك تخصيص كل صلاحية لاحقاً من زر «الصلاحيات».</div></div><p class="muted" style="font-size:13px">سيتمكن المستخدم من تسجيل الدخول فوراً. شاركه كلمة المرور بشكل آمن. (لتغيير كلمة مرور أي حساب لاحقاً استخدم Firebase Console ← Authentication.)</p></form>`, footer: `<button class="btn btn-soft" data-x2>إلغاء</button><button class="btn btn-primary" data-save>${ic("check")} إنشاء الحساب</button>` });
      $("[data-x2]", m.el).onclick = m.close;
      $("[data-save]", m.el).onclick = async ev => {
        const f = $("#uF", m.el); if (!f.reportValidity()) return; const d = A.formVals(f), btn = ev.currentTarget; btn.disabled = true;
        try {
          const uid = await A.createAuthUser(d.email.trim(), d.pass);
          await A.write(w => w.set(A.col("profiles").doc(uid), { name: d.name.trim(), email: d.email.trim(), role: d.role, active: true, ...(d.role === "staff" ? { perms: { ...(A.PRESETS[d.preset] || A.PRESETS.collector).perms } } : {}), createdAt: A.FV().serverTimestamp(), createdBy: S.user.uid }), { action: "user.add", entity: "user", entityId: uid, summary: `إنشاء حساب جديد «${d.name.trim()}» بدور ${A.roleLabel(d.role)}`, customerId: "", customerName: "", uid: S.user.uid, userName: S.me.name, userEmail: S.user.email, ts: A.FV().serverTimestamp(), tsClient: Date.now() });
          m.close(); A.toast("تم إنشاء الحساب. كلمة المرور: " + d.pass, { type: "ok", title: "✔ " + d.name, ms: 12000 });
        } catch (err) { btn.disabled = false; A.toast(err.code === "auth/email-already-in-use" ? "هذا البريد مستخدم مسبقاً" : err.code === "auth/weak-password" ? "كلمة المرور ضعيفة" : "تعذّر إنشاء الحساب: " + (err.message || err.code), { type: "bad" }); }
      };
    },
    update() {
      const el = this.el; if (!el || !A.can("admin") || !S.ready.profiles) return; const box = $("#uList", el); if (!box) return;
      box.innerHTML = `<div class="table-wrap to-cards"><table class="tbl"><thead><tr><th>المستخدم</th><th>الدور</th><th>الصلاحيات</th><th>الحالة</th><th>آخر ظهور</th><th>دفعاته</th><th></th></tr></thead><tbody>${S.profiles.map(p => { const pr = S.presence[p.id], on = A.isOnline(p.id), me = p.id === S.user.uid, n = S.payments.filter(x => x.by === p.id).length; return `<tr><td class="first"><div class="cell-user">${A.avatar(p.name, "", on)}<div><b>${esc(p.name)} ${me ? '<span class="badge brand">أنت</span>' : ""}</b><small dir="ltr" style="text-align:start;display:block">${esc(p.email)}</small></div></div></td><td data-l="الدور"><select class="select" data-role="${p.id}" style="min-height:38px;padding:6px 12px;width:auto" ${me ? "disabled" : ""}><option value="admin" ${p.role === "admin" ? "selected" : ""}>مدير</option><option value="staff" ${p.role === "staff" ? "selected" : ""}>موظف</option><option value="viewer" ${p.role === "viewer" ? "selected" : ""}>مراقب</option></select></td><td data-l="الصلاحيات">${p.role === "staff" ? `<button class="btn sm btn-soft" data-a="perms" data-id="${p.id}">${ic("shield", "sm")} ${Object.values(A.permOf(p)).filter(Boolean).length}/${A.PERMS.length}</button>` : `<span class="faint">${p.role === "admin" ? "كل شيء" : "عرض فقط"}</span>`}</td><td data-l="الحالة">${p.active === false ? '<span class="badge bad">معطّل</span>' : on ? '<span class="badge ok">متصل الآن</span>' : '<span class="badge">غير متصل</span>'}</td><td data-l="آخر ظهور">${pr ? A.ago(pr.lastSeen) : "—"}${pr && pr.device ? `<br><small class="faint">${esc(pr.device)}</small>` : ""}</td><td data-l="الدفعات">${n}</td><td class="act">${me ? "" : `<button class="icon-btn sm" data-a="kick" data-id="${p.id}" title="إنهاء جلساته عن بُعد">${ic("logout", "sm")}</button><button class="btn sm ${p.active === false ? "btn-ok" : "btn-danger"}" data-a="toggle" data-id="${p.id}">${p.active === false ? "تفعيل" : "تعطيل"}</button>`}</td></tr>`; }).join("")}</tbody></table></div>`;
    }
  };

  /* ═════════════════ الإعدادات ═════════════════ */
  V.settings = {
    title: "الإعدادات", plans: [], loaded: false,
    mount(el) {
      this.el = el; this.loaded = false; el.innerHTML = '<div class="page" id="sRoot"></div>'; el.onclick = e => this.click(e);
    },
    click(e) {
      const b = e.target.closest("[data-a]"); if (!b) return; const a = b.dataset.a, root = $("#sRoot", this.el);
      if (a === "addplan") { this.readPlans(); this.plans.push({ name: "", speed: "", price: "" }); return this.draw(); }
      if (a === "delplan") { this.readPlans(); this.plans.splice(Number(b.dataset.i), 1); return this.draw(); }
      if (a === "save") return this.save();
      if (a === "theme") { A.setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"); return this.draw(); }
      if (a === "push") return A.askPush().then(r => { A.toast(r === "granted" ? "تم تفعيل إشعارات المتصفح" : r === "unsupported" ? "المتصفح لا يدعم الإشعارات" : "تم رفض الإذن — فعّله من إعدادات المتصفح", { type: r === "granted" ? "ok" : "warn" }); this.draw(); });
      if (a === "backup") return this.backup(); if (a === "import") return H.legacyImport(); if (a === "purge") return H.purgeArchive(); if (a === "saveplans") return this.savePlans();
      if (a === "name") { const v = $("#myName", root).value.trim(); if (v.length < 2) return; A.write(w => w.update(A.col("profiles").doc(S.user.uid), { name: v })); A.toast("تم تحديث اسمك", { type: "ok" }); }
      if (a === "demoreset") window.__demoReset && window.__demoReset();
    },
    readPlans() { this.plans = $$("[data-plan]", this.el).map(r => ({ name: $("[name=pn]", r).value.trim(), speed: $("[name=ps]", r).value.trim(), price: Number($("[name=pp]", r).value) || 0, currency: $("[name=pc]", r).value })); },
    savePlans() {
      if (!A.can("admin")) return; this.readPlans(); const ok = this.plans.filter(p => p.name);
      A.write(w => w.set(A.col("meta").doc("settings"), { plans: ok }, { merge: true }), { action: "settings.edit", entity: "system", entityId: "settings", summary: `تحديث الباقات (${ok.length} باقة)`, customerId: "", customerName: "", uid: S.user.uid, userName: S.me.name, userEmail: S.user.email, ts: A.FV().serverTimestamp(), tsClient: Date.now() });
      this.plans = JSON.parse(JSON.stringify(ok)); A.toast(`تم حفظ ${ok.length} باقة`, { type: "ok", title: "✔ تم الحفظ" }); this.draw();
    },
    save() {
      if (!A.can("admin")) return; this.readPlans(); const root = $("#sRoot", this.el), g = n => ($(`[name=${n}]`, root) || {}).value;
      const data = { companyName: g("companyName").trim() || "Harbnoush Network", companyPhone: g("companyPhone").trim(), companyAddress: g("companyAddress").trim(), defaultCurrency: g("defaultCurrency") || "USD", activeYear: g("activeYear") || "2027", workStart: Math.min(23, Math.max(0, Number(g("workStart")))), workEnd: Math.min(24, Math.max(1, Number(g("workEnd")) || 23)), invoicePrefix: (g("invoicePrefix").trim() || "INV").toUpperCase(), invoiceFooter: g("invoiceFooter").trim(), remindTemplate: g("remindTemplate").trim(), winbackTemplate: g("winbackTemplate").trim(), dueDay: Math.min(28, Math.max(1, Number(g("dueDay")) || 10)), staffCanDelete: $("[name=staffCanDelete]", root).checked, featClosing: $("[name=featClosing]", root).checked, featMonthLock: $("[name=featMonthLock]", root).checked, alertOffHours: $("[name=alertOffHours]", root).checked, plans: this.plans.filter(p => p.name) };
      A.write(w => w.set(A.col("meta").doc("settings"), data, { merge: true }), { action: "settings.edit", entity: "system", entityId: "settings", summary: "تحديث إعدادات النظام", customerId: "", customerName: "", uid: S.user.uid, userName: S.me.name, userEmail: S.user.email, ts: A.FV().serverTimestamp(), tsClient: Date.now() });
      if (!data.featMonthLock && Object.keys(S.locks || {}).length) A.write(b => b.set(A.col("meta").doc("locks"), { months: {} }));
      A.toast("تم حفظ الإعدادات", { type: "ok", title: "✔ تم الحفظ" });
    },
    backup() {
      const strip = o => JSON.parse(JSON.stringify(o, (k, v) => (v && v.toDate ? v.toDate().toISOString() : v)));
      A.download(`backup-${A.today()}.json`, JSON.stringify({ version: window.APP_VERSION, exportedAt: new Date().toISOString(), settings: strip(S.settings), customers: strip(S.allCustomers), payments: strip(S.allPayments), debts: strip(S.allDebts), note: "الدفعات والديون في هذه النسخة تخص سنة العمل ومن فتحتَ ملفه فقط", profiles: strip(S.profiles.map(p => ({ id: p.id, name: p.name, email: p.email, role: p.role }))) }, null, 1), "application/json");
      A.toast("تم تنزيل النسخة الاحتياطية الكاملة", { type: "ok" });
    },
    dataExtra() {
      const n = H.archiveCustomers().length;
      return `<button class="btn btn-soft block" data-a="import">${ic("upload")} استيراد زبائن ${esc(S.year)} من النظام القديم (أسماء فقط)</button>${n ? `<button class="btn btn-danger block" data-a="purge">${ic("trash")} حذف جرد 2026 المستورد من الموقع الجديد (${n} زبون + دفعاتهم وديونهم)</button>` : ""}<p class="faint" style="font-size:12.5px">${S.allCustomers.length} زبون كل السنوات • ${S.payments.length} دفعة و${S.debts.length} دين في سنة العمل ${esc(S.year)}</p>`;
    },
    update() {
      if (!this.loaded && S.ready.settings) { this.loaded = true; this.plans = JSON.parse(JSON.stringify(S.settings.plans || [])); this.draw(); }
      else if (this.loaded) { const d = $("#sDataExtra", this.el); if (d) d.innerHTML = this.dataExtra(); }
    },
    draw() {
      const root = $("#sRoot", this.el), s = S.settings, admin = A.can("admin"), dark = document.documentElement.dataset.theme === "dark", perm = "Notification" in window ? Notification.permission : "unsupported";
      const dis = admin ? "" : "disabled";
      root.innerHTML = `<div class="page-head"><div><h1>الإعدادات</h1><p>${admin ? "خصّص النظام والفاتورة والباقات" : "تفضيلاتك الشخصية"}</p></div>${admin ? `<button class="btn btn-primary" data-a="save">${ic("check")} حفظ الإعدادات</button>` : ""}</div>
      <div class="grid-dash two" style="align-items:start">
        <div class="stack">
          <div class="card"><div class="card-head"><h3>بيانات الشركة والفاتورة</h3></div>
            <div class="field"><label>اسم الشركة (يظهر على الفاتورة)</label><input class="input" name="companyName" value="${esc(s.companyName)}" ${dis}></div>
            <div class="grid2"><div class="field"><label>هاتف الشركة</label><input class="input" name="companyPhone" dir="ltr" value="${esc(s.companyPhone)}" ${dis}></div><div class="field"><label>بادئة رقم الفاتورة</label><input class="input" name="invoicePrefix" dir="ltr" maxlength="6" value="${esc(s.invoicePrefix)}" ${dis}></div></div>
            <div class="field"><label>العنوان</label><input class="input" name="companyAddress" value="${esc(s.companyAddress)}" ${dis}></div>
            <div class="field"><label>نص رسالة تذكير التجديد (واتساب)</label><textarea class="textarea" name="remindTemplate" rows="4" ${dis}>${esc(s.remindTemplate || "")}</textarea><div class="hint">المتغيّرات: {name} اسم الزبون • {company} اسم الشركة • {when} «ينتهي غداً (التاريخ)» • {date} • {amount} المبلغ المعتاد</div></div>
            <div class="field"><label>نص رسالة استعادة المتراجعين (واتساب)</label><textarea class="textarea" name="winbackTemplate" rows="4" ${dis}>${esc(s.winbackTemplate || "")}</textarea><div class="hint">المتغيّرات: {name} • {company} • {months} عدد أشهر التوقف • {amount} المبلغ المعتاد • {date} آخر شهر مدفوع</div></div>
            <div class="field"><label>ملاحظة أسفل الفاتورة</label><textarea class="textarea" name="invoiceFooter" rows="2" ${dis}>${esc(s.invoiceFooter)}</textarea></div></div>
          <div class="card"><div class="card-head"><h3>العملات والاستحقاق</h3></div><div class="grid2"><div class="field"><label>العملة الافتراضية</label>${admin ? A.curSelect("defaultCurrency", s.defaultCurrency || "USD") : `<input class="input" disabled value="${esc((A.CUR[s.defaultCurrency] || {}).name || "")}">`}</div><div class="field"><label>سنة العمل الحالية</label>${admin ? `<select class="select" name="activeYear">${[2026, 2027, 2028, 2029].map(y => `<option value="${y}" ${String(s.activeYear || "2027") === String(y) ? "selected" : ""}>${y}</option>`).join("")}</select>` : `<input class="input" disabled value="${esc(s.activeYear || "2027")}">`}<div class="hint">الزبائن والدفعات والديون واللوحة والتقارير تعرض هذه السنة فقط. باقي السنوات في «الجرد».</div></div><div class="field"><label>ساعات العمل (لتنبيه النشاط خارج الدوام)</label><div class="row"><input class="input" name="workStart" type="number" min="0" max="23" dir="ltr" value="${esc(s.workStart ?? 7)}" ${dis} style="max-width:90px"><span class="muted">إلى</span><input class="input" name="workEnd" type="number" min="1" max="24" dir="ltr" value="${esc(s.workEnd ?? 23)}" ${dis} style="max-width:90px"></div></div><div class="field"><label>يوم الاستحقاق من كل شهر</label><input class="input" name="dueDay" type="number" min="1" max="28" dir="ltr" value="${esc(s.dueDay)}" ${dis}></div></div><p class="faint" style="font-size:12.5px">العملات المعتمدة: دولار ($)، ليرة تركية (₺)، ليرة سورية (ل.س). تُسجَّل العملة مع كل دفعة وكل دين، وتُحسب مجاميع كل عملة على حدة دون تحويل.<br>الزبون الذي لم يدفع بعد «يوم الاستحقاق» يُعدّ متأخراً، وقبله «مستحقاً».</p></div>
          <div class="card"><div class="card-head"><h3>الباقات الجاهزة</h3>${admin ? `<div class="row"><button class="btn sm btn-soft" data-a="addplan">${ic("plus", "sm")} باقة</button><button class="btn sm btn-primary" data-a="saveplans">${ic("check", "sm")} حفظ الباقات</button></div>` : ""}</div>${this.plans.length ? this.plans.map((p, i) => `<div class="row" data-plan style="gap:8px;margin-bottom:10px;flex-wrap:wrap"><input class="input" name="pn" placeholder="اسم الباقة" value="${esc(p.name)}" style="flex:1;min-width:110px" ${dis}><input class="input" name="ps" placeholder="السرعة" dir="ltr" value="${esc(p.speed)}" style="max-width:100px" ${dis}><input class="input" name="pp" type="number" step="any" placeholder="السعر" dir="ltr" value="${esc(p.price)}" style="max-width:96px" ${dis}><select class="select" name="pc" style="width:auto;min-width:92px" ${dis}>${A.CURS.map(c => `<option value="${c}" ${(p.currency || s.defaultCurrency || "USD") === c ? "selected" : ""}>${A.CUR[c].sym}</option>`).join("")}</select>${admin ? `<button class="icon-btn danger" data-a="delplan" data-i="${i}">${ic("x")}</button>` : ""}</div>`).join("") : '<p class="muted" style="font-size:14px">أضف باقاتك ليتم تعبئة السرعة والسعر والعملة تلقائياً عند تسجيل الدفعات. بعد التعديل اضغط «حفظ الباقات».</p>'}</div>
          ${admin ? `<div class="card"><div class="card-head"><div><h3>ميزات اختيارية</h3><small>فعّل ما يناسب طريقة عملك</small></div></div><div class="stack" style="gap:16px">
            <label class="row between" style="gap:16px"><span><b>إغلاق الصندوق اليومي</b><br><small class="faint">يُسلّم الموظف حصيلته آخر اليوم. لا يناسب من يستقبلون دفعات ليلاً بعد إغلاق المكتب</small></span><span class="switch"><input type="checkbox" name="featClosing" ${s.featClosing ? "checked" : ""}><i></i></span></label>
            <label class="row between" style="gap:16px"><span><b>إقفال الأشهر</b><br><small class="faint">يمنع الموظفين من تعديل شهر أُقفل. عند إيقافه تُفتح كل الأشهر</small></span><span class="switch"><input type="checkbox" name="featMonthLock" ${s.featMonthLock ? "checked" : ""}><i></i></span></label>
            <label class="row between" style="gap:16px"><span><b>تنبيه النشاط خارج الدوام</b><br><small class="faint">يُظهر في «مراقبة الموظفين» أي عملية خارج ساعات الدوام أعلاه. أوقفه إن كان زبائنك يتواصلون ليلاً</small></span><span class="switch"><input type="checkbox" name="alertOffHours" ${s.alertOffHours ? "checked" : ""}><i></i></span></label></div></div>` : ""}
          ${admin ? `<div class="card"><div class="card-head"><h3>الصلاحيات</h3></div><label class="row" style="justify-content:space-between;gap:16px"><span><b>السماح للموظفين بالحذف</b><br><small class="faint">الدفعات والديون (الزبائن يحذفهم المدير)</small></span><span class="switch"><input type="checkbox" name="staffCanDelete" ${s.staffCanDelete ? "checked" : ""}><i></i></span></label></div>` : ""}
        </div>
        <div class="stack">
          <div class="card"><div class="card-head"><h3>حسابي</h3></div><div class="row" style="margin-bottom:14px">${A.avatar((S.me && S.me.name) || "", "lg")}<div><b style="font-size:17px">${esc((S.me && S.me.name) || "")}</b><div class="muted" dir="ltr" style="text-align:start">${esc(S.user.email)}</div><span class="badge brand" style="margin-top:6px">${A.roleLabel(S.me && S.me.role)}</span></div></div>
            <div class="field"><label>الاسم المعروض</label><div class="row"><input class="input" id="myName" value="${esc((S.me && S.me.name) || "")}"><button class="btn btn-soft" data-a="name">حفظ</button></div></div></div>
          <div class="card"><div class="card-head"><h3>المظهر والإشعارات</h3></div><div class="stack" style="gap:16px">
            <div class="row between"><span><b>المظهر</b><br><small class="faint">${dark ? "داكن (افتراضي)" : "فاتح"}</small></span><button class="btn btn-soft" data-a="theme">${ic(dark ? "sun" : "moon")} ${dark ? "الفاتح" : "الداكن"}</button></div>
            <div class="row between"><span><b>إشعارات المتصفح</b><br><small class="faint">عند عمل أي مستخدم آخر وأنت خارج الصفحة</small></span>${perm === "granted" ? '<span class="badge ok">مفعّلة</span>' : perm === "unsupported" ? '<span class="badge">غير مدعومة</span>' : `<button class="btn btn-soft" data-a="push">${ic("bell")} تفعيل</button>`}</div>
            <label class="row between"><span><b>صوت التنبيه</b></span><span class="switch"><input type="checkbox" id="soundSw" ${localStorage.getItem("hn_sound") === "0" ? "" : "checked"} onchange="localStorage.setItem('hn_sound',this.checked?'1':'0')"><i></i></span></label></div></div>
          ${admin ? `<div class="card"><div class="card-head"><h3>البيانات</h3></div><div class="stack" style="gap:12px"><button class="btn btn-soft block" data-a="backup">${ic("download")} نسخة احتياطية كاملة (JSON)</button><div id="sDataExtra" class="stack" style="gap:12px">${this.dataExtra()}</div>${window.IS_DEMO ? `<button class="btn btn-danger block" data-a="demoreset">إعادة ضبط بيانات التجربة</button>` : ""}</div></div>` : ""}
          <div class="card"><div class="card-head"><h3>حول النظام</h3></div><p class="muted" style="font-size:13.5px">Harbnoush Network — إصدار ${esc(window.APP_VERSION)}${window.IS_DEMO ? " (وضع التجربة)" : ""}<br>مزامنة لحظية عبر Firebase • يعمل على الهاتف ويُثبَّت كتطبيق.</p></div>
        </div></div>`;
    }
  };


  /* ═════════════════ استيراد قائمة زبائن 2027 من النظام القديم (أسماء فقط) ═════════════════ */
  H.legacyImport = () => {
    if (!A.can("admin")) return A.toast("الاستيراد للمدير فقط", { type: "warn" });
    const Y = S.year, m = A.modal({
      title: `استيراد زبائن ${Y} من النظام القديم`, size: "wide", sticky: true,
      body: `<div id="liBody"><p class="muted" style="font-size:14px;margin-bottom:16px">يقرأ <b>قائمة الزبائن فقط</b> (الأسماء) من موقعك القديم للقراءة فقط، ولا يتغير فيه أي شيء. <b>لا تُستورد دفعات ولا ديون</b>: جرد 2026 يبقى في موقعه القديم، وسنة ${esc(Y)} هنا تبدأ نظيفة.</p>
        <div class="grid2"><div class="field"><label>بريد دخول النظام القديم</label><input class="input" id="liEmail" type="email" dir="ltr" autocomplete="off"></div><div class="field"><label>كلمة مرور النظام القديم</label><input class="input" id="liPass" type="password" dir="ltr" autocomplete="off"></div></div>
        <div class="field"><label>مجموعة الزبائن في النظام القديم</label><input class="input" id="liSrc" dir="ltr" value="users_2027"><div class="hint">«users_2027» قائمة زبائن 2027 — أو «users» قائمة 2026</div></div>
        <div id="liMsg" class="muted" style="margin-top:10px;font-size:13.5px"></div></div>`,
      footer: `<button class="btn btn-soft" data-x2>إغلاق</button><button class="btn btn-primary" id="liGo">${ic("search")} قراءة الزبائن</button>`
    });
    $("[data-x2]", m.el).onclick = m.close;
    const g = id => $("#" + id, m.el), msg = t => { const e = g("liMsg"); if (e) e.innerHTML = t; };
    let list = [];
    const idOf = oid => "c" + Y + "_old_" + oid, taken = nm => S.customers.some(c => A.normName(c.name) === A.normName(nm));
    function preview() {
      const sel = new Set(list.filter(c => !c.exists).map(c => c.id));
      g("liBody").innerHTML = `<div class="kpis" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))"><div class="kpi" style="--k:#34d399"><div class="k-val num" style="font-size:24px" id="liCnt">0</div><div class="k-lbl">سيُستورد كزبون ${esc(Y)}</div></div><div class="kpi" style="--k:#fbbf24"><div class="k-val num" style="font-size:24px">${list.filter(c => c.exists).length}</div><div class="k-lbl">موجود أو مكرر (يُتخطّى)</div></div></div>
        <div class="toolbar"><div class="input-wrap">${ic("search")}<input class="input" id="liQ" placeholder="بحث..."></div><button class="btn sm btn-soft" data-all="1">تحديد الكل</button><button class="btn sm btn-soft" data-all="0">إلغاء الكل</button></div>
        <div class="table-wrap" style="max-height:44vh;overflow:auto"><table class="tbl"><tbody id="liRows"></tbody></table></div><div id="liMsg" class="muted" style="margin-top:8px"></div>`;
      m.el.querySelector(".modal-f").innerHTML = `<button class="btn btn-soft" data-x2>إلغاء</button><button class="btn btn-ok" id="liSave">${ic("check")} استيراد المحدد</button>`;
      const draw = () => { const q = g("liQ").value.trim().toLowerCase(); g("liRows").innerHTML = list.filter(c => !q || (c.name + " " + c.nameEn).toLowerCase().includes(q)).map(c => `<tr><td style="width:40px"><input type="checkbox" data-id="${c.id}" ${sel.has(c.id) ? "checked" : ""} ${c.exists ? "disabled" : ""} style="accent-color:var(--brand-1);width:17px;height:17px"></td><td><b>${esc(c.name)}</b>${c.nameEn ? `<br><small class="faint" dir="ltr">${esc(c.nameEn)}</small>` : ""}</td><td>${c.exists ? '<span class="badge warn">موجود</span>' : ""}</td></tr>`).join(""); g("liCnt").textContent = sel.size; g("liSave").disabled = !sel.size; };
      $("[data-x2]", m.el).onclick = m.close; g("liQ").oninput = A.debounce(draw, 100);
      m.el.onchange = e => { const id = e.target.dataset && e.target.dataset.id; if (id) { e.target.checked ? sel.add(id) : sel.delete(id); g("liCnt").textContent = sel.size; g("liSave").disabled = !sel.size; } };
      m.el.onclick = e => { const b = e.target.closest("[data-all]"); if (b) { sel.clear(); if (b.dataset.all === "1") list.filter(c => !c.exists).forEach(c => sel.add(c.id)); draw(); } };
      draw();
      g("liSave").onclick = async ev => {
        ev.currentTarget.disabled = true; const me = { by: S.user.uid, byName: S.me.name }, chosen = list.filter(c => sel.has(c.id) && !c.exists);
        try {
          for (let i = 0; i < chosen.length; i += 400) { msg(`جارٍ الحفظ... ${Math.min(i + 400, chosen.length)} / ${chosen.length}`); const b = A.batch(); chosen.slice(i, i + 400).forEach(c => b.set(A.col("customers").doc(c.id), { name: c.name, nameEn: c.nameEn, phone: "", address: "", status: "active", startDate: Y + "-01-01", notes: c.notes, year: Y, fromOldSite: true, oldId: c.oldId, ...me, createdAt: A.FV().serverTimestamp() })); await b.commit(); }
          A.logSimple("import", "system", `استيراد ${chosen.length} زبون (أسماء فقط) من النظام القديم إلى سنة ${Y}`);
          m.close(); A.toast(`تم استيراد ${chosen.length} زبون إلى ${Y}`, { type: "ok", title: "✔ اكتمل", ms: 7000 }); A.go("#/customers");
        } catch (e) { msg(`<span class="bad">فشل الحفظ: ${esc(e.message || e.code)}</span>`); ev.currentTarget.disabled = false; }
      };
    }
    g("liGo").onclick = async () => {
      const email = g("liEmail").value.trim(), pass = g("liPass").value, src = g("liSrc").value.trim() || "users_2027";
      if (!email || !pass) return msg('<span class="bad">أدخل بريد وكلمة مرور النظام القديم</span>');
      g("liGo").disabled = true; let app;
      try {
        if (!window.LEGACY_FIREBASE_CONFIG) throw new Error("إعدادات المشروع القديم غير موجودة في config.js");
        msg("جارٍ تسجيل الدخول إلى النظام القديم (قراءة فقط)...");
        app = firebase.initializeApp(window.LEGACY_FIREBASE_CONFIG, "legacy" + Date.now());
        await app.auth().signInWithEmailAndPassword(email, pass);
        const snap = await app.firestore().collection(src).get();
        try { await app.auth().signOut(); } catch (e) { } try { app.delete(); } catch (e) { }
        if (snap.empty) throw new Error("لا توجد زبائن في المجموعة «" + src + "»");
        const seen = new Set();
        list = snap.docs.map(d => { const o = d.data(), name = String(o.nameAr || o.nameEn || "").replace(/\s+/g, " ").trim() || "زبون بدون اسم"; return { id: idOf(d.id), oldId: d.id, name, nameEn: String(o.nameEn || "").trim(), notes: String(o.note || "").trim() }; })
          .sort((a, b) => a.name.localeCompare(b.name, "ar")).map(c => { const k = A.normName(c.name), ex = taken(c.name) || !!S.cMap[c.id] || seen.has(k); seen.add(k); return { ...c, exists: ex }; });
        preview();
      } catch (e) {
        console.error(e); g("liGo").disabled = false; try { app && app.delete(); } catch (x) { }
        msg(`<span class="bad">${esc(["auth/invalid-credential", "auth/wrong-password", "auth/user-not-found"].includes(e.code) ? "بريد أو كلمة مرور النظام القديم غير صحيحة" : e.code === "permission-denied" ? "النظام القديم لا يسمح بالقراءة بهذا الحساب" : e.message || e.code)}</span>`);
      }
    };
  };

  /* ═════════════════ حذف بيانات جرد 2026 المستوردة من الموقع الجديد فقط ═════════════════ */
  H.archiveCustomers = () => S.allCustomers.filter(c => c.legacy && c._y === "2026");
  /** يجمع المستندات المستوردة (دفعات/ديون) بالاستعلام المباشر لأن سنة العمل فقط محمّلة في الذاكرة */
  H.archiveFetch = async () => {
    const cs = H.archiveCustomers(), ids = cs.map(c => c.id), idSet = new Set(ids), P = new Map(), D = new Map();
    const [lp, ld] = await Promise.all([A.col("payments").where("legacy", "==", true).get(), A.col("debts").where("legacy", "==", true).get()]);
    lp.docs.forEach(d => { const x = d.data(); if (String(x.year || "2026") === "2026" || idSet.has(x.customerId)) P.set(d.id, d.ref); });
    ld.docs.forEach(d => { const x = d.data(); if (String(x.year || "2026") === "2026" || idSet.has(x.customerId)) D.set(d.id, d.ref); });
    for (let i = 0; i < ids.length; i += 10) { const part = ids.slice(i, i + 10), [ps, ds] = await Promise.all([A.col("payments").where("customerId", "in", part).get(), A.col("debts").where("customerId", "in", part).get()]); ps.docs.forEach(d => P.set(d.id, d.ref)); ds.docs.forEach(d => D.set(d.id, d.ref)); }
    return { cs, P, D };
  };
  H.purgeArchive = async () => {
    if (!A.can("admin")) return A.toast("للمدير فقط", { type: "warn" });
    A.toast("جارٍ حصر بيانات جرد 2026 المستوردة...", { type: "info", ms: 2500 });
    let I; try { I = await H.archiveFetch(); } catch (e) { return A.toast("تعذّر حصر البيانات: " + (e.message || e.code), { type: "bad" }); }
    const total = I.cs.length + I.P.size + I.D.size;
    if (!total) return A.toast("لا توجد بيانات جرد 2026 مستوردة في الموقع الجديد", { type: "info" });
    const m = A.modal({
      title: "حذف جرد 2026 من الموقع الجديد", sticky: true,
      body: `<div style="text-align:center"><div class="confirm-ico">${ic("trash")}</div></div>
        <p style="font-size:15px;margin-bottom:12px">سيُحذف من <b>الموقع الجديد فقط</b> ما استوردته سابقاً من جرد 2026:</p>
        <div class="card" style="margin-bottom:14px;background:var(--bad-bg)"><b class="num">${I.cs.length}</b> زبون • <b class="num">${I.P.size}</b> دفعة • <b class="num">${I.D.size}</b> دين</div>
        <p class="muted" style="font-size:13.5px;margin-bottom:12px">✔ موقعك القديم ومشروعه <b>لا يتأثران إطلاقاً</b> (كل شيء فيه يبقى كما هو).<br>✔ بيانات ${esc(S.year)} لا تُمَس.<br>✖ هذا الحذف نهائي ولا يمكن التراجع عنه.</p>
        <div class="field"><label>للتأكيد اكتب <b>2026</b></label><input class="input" id="pgConfirm" dir="ltr" autocomplete="off" placeholder="2026"></div><div id="pgMsg" class="muted"></div>`,
      footer: `<button class="btn btn-soft" data-x2>إلغاء</button><button class="btn btn-danger" id="pgGo" disabled>${ic("trash")} حذف نهائياً</button>`
    });
    $("[data-x2]", m.el).onclick = m.close; const go = $("#pgGo", m.el); $("#pgConfirm", m.el).oninput = e => { go.disabled = e.target.value.trim() !== "2026"; };
    go.onclick = async () => {
      go.disabled = true; const refs = [...I.P.values(), ...I.D.values(), ...I.cs.map(c => A.col("customers").doc(c.id))];
      try {
        for (let i = 0; i < refs.length; i += 400) { $("#pgMsg", m.el).textContent = `جارٍ الحذف... ${Math.min(i + 400, refs.length)} / ${refs.length}`; const b = A.batch(); refs.slice(i, i + 400).forEach(r => b.delete(r)); await b.commit(); }
        A.logSimple("customer.delete", "system", `حذف جرد 2026 المستورد من الموقع الجديد: ${I.cs.length} زبون، ${I.P.size} دفعة، ${I.D.size} دين`);
        m.close(); A.toast("تم حذف جرد 2026 من الموقع الجديد", { type: "ok", title: "✔ تم" });
      } catch (e) { go.disabled = false; $("#pgMsg", m.el).innerHTML = `<span class="bad">فشل الحذف: ${esc(e.message || e.code)}</span>`; }
    };
  };


  /* ═════════════════ إنهاء جلسات موظف عن بُعد ═════════════════ */
  H.kickDialog = ids => {
    if (!A.can("admin")) return; const ps = S.profiles.filter(p => ids.includes(p.id) && p.id !== S.user.uid); if (!ps.length) return A.toast("لا يوجد من تُنهي جلسته", { type: "info" });
    A.confirm({ title: "إنهاء الجلسات عن بُعد", icon: "logout", danger: false, ok: "أنهِ الجلسات", text: `سيُسجَّل خروج <b>${ps.map(p => esc(p.name)).join("، ")}</b> من كل أجهزته المفتوحة خلال ثوانٍ، وسيحتاج لتسجيل الدخول من جديد.<br><span class="muted" style="font-size:13px">إن فقد جهازاً أو شككت بحسابه: عطّل الحساب (يمنعه فوراً من قراءة أي بيانات) وغيّر كلمة مروره من Firebase.</span>` }).then(async ok => { if (!ok) return; try { const n = await A.endSessions(ps.map(p => p.id)); A.toast(`تم إنهاء جلسات ${n} حساب`, { type: "ok", title: "✔ تم" }); } catch (e) { A.toast("تعذّر: " + (e.message || e.code), { type: "bad" }); } });
  };

  /* ═════════════════ نافذة صلاحيات الموظف ═════════════════ */
  H.permsDialog = uid => {
    if (!A.can("admin")) return; const p = S.profiles.find(x => x.id === uid); if (!p) return;
    if (p.role !== "staff") return A.toast(p.role === "admin" ? "المدير يملك كل الصلاحيات" : "المراقب للعرض فقط — غيّر دوره إلى «موظف» لتخصيص صلاحياته", { type: "info" });
    const cur = A.permOf(p), sel = { ...cur };
    const m = A.modal({
      title: `صلاحيات «${esc(p.name)}»`, size: "wide",
      body: `<p class="muted" style="font-size:13.5px;margin-bottom:12px">حدّد بدقة ما يستطيع هذا الموظف فعله. تُطبَّق الصلاحيات في الواجهة <b>وفي قواعد قاعدة البيانات</b> أيضاً (لا يمكن تجاوزها من المتصفح).</p>
        <div class="row wrap" style="gap:8px;margin-bottom:14px"><span class="muted" style="font-size:13px">قوالب جاهزة:</span>${Object.entries(A.PRESETS).map(([k, v]) => `<button class="btn sm btn-soft" data-preset="${k}">${v.label}</button>`).join("")}</div>
        <div class="stack" style="gap:2px" id="permList">${A.PERMS.map(([k, l]) => `<label class="row between" style="padding:12px 4px;border-bottom:1px solid var(--border);gap:14px"><span style="font-size:14.5px">${/^del/.test(k) ? '<span class="badge bad" style="margin-inline-end:8px">حساس</span>' : ""}${l}</span><span class="switch"><input type="checkbox" data-pk="${k}" ${sel[k] ? "checked" : ""}><i></i></span></label>`).join("")}</div>`,
      footer: `<button class="btn btn-soft" data-x2>إلغاء</button><button class="btn btn-primary" id="pmSave">${ic("check")} حفظ الصلاحيات</button>`
    });
    $("[data-x2]", m.el).onclick = m.close;
    m.el.addEventListener("change", e => { if (e.target.dataset.pk) sel[e.target.dataset.pk] = e.target.checked; });
    m.el.addEventListener("click", e => { const b = e.target.closest("[data-preset]"); if (!b) return; Object.assign(sel, A.PRESETS[b.dataset.preset].perms); $$("[data-pk]", m.el).forEach(i => (i.checked = !!sel[i.dataset.pk])); });
    $("#pmSave", m.el).onclick = () => {
      const perms = Object.fromEntries(A.PERMS.map(([k]) => [k, !!sel[k]])), lab = o => A.PERMS.filter(([k]) => o[k]).map(x => x[1]).join("، ") || "لا شيء";
      A.write(w => w.update(A.col("profiles").doc(uid), { perms }), { action: "user.edit", entity: "user", entityId: uid, summary: `تعديل صلاحيات «${p.name}»`, before: lab(cur), after: lab(perms), customerId: "", customerName: "", uid: S.user.uid, userName: S.me.name, userEmail: S.user.email, ts: A.FV().serverTimestamp(), tsClient: Date.now() });
      m.close(); A.toast("تم حفظ صلاحيات " + p.name, { type: "ok", title: "✔ تم الحفظ" });
    };
  };

  /* ═════════════════ مراقبة الموظفين (للمدير) ═════════════════ */
  V.staff = {
    title: "مراقبة الموظفين", days: 7, logs: [], loaded: false, showReviewed: false,
    mount(el) {
      this.el = el; this.loaded = false;
      if (!A.can("admin")) { el.innerHTML = `<div class="page">${H.empty("lock", "هذه الصفحة للمدير فقط")}</div>`; return; }
      el.innerHTML = `<div class="page"><div class="page-head"><div><h1>مراقبة الموظفين</h1><p>ماذا يفعل كل حساب، ومتى، وما يحتاج مراجعتك — لحظياً</p></div><div class="row wrap"><button class="btn btn-soft" data-a="refresh">${ic("refresh")} تحديث</button></div></div><div class="chips" id="stChips" style="margin-bottom:16px"></div><div id="stBody">${H.skeleton(4)}</div></div>`;
      el.onclick = e => {
        const b = e.target.closest("[data-d],[data-a],[data-rev],[data-perm],[data-logs],[data-showrev],[data-kick]"); if (!b) return;
        if (b.dataset.kick) return H.kickDialog([b.dataset.kick]);
        if (b.dataset.d) { this.days = Number(b.dataset.d); return this.load(); } if (b.dataset.a === "refresh") return this.load();
        if (b.dataset.rev) { A.markReviewed(b.dataset.rev === "*" ? this.openFlags.map(f => f.id) : [b.dataset.rev]).then(() => A.toast("تم تحديد المراجعة", { type: "ok" })).catch(A.writeError); return; }
        if (b.dataset.perm) return H.permsDialog(b.dataset.perm); if (b.dataset.logs !== undefined) return A.go("#/logs?u=" + b.dataset.logs);
        if (b.dataset.showrev) { this.showReviewed = !this.showReviewed; this.update(); }
      };
      this.load();
    },
    since() { if (this.days === 1) { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); } return Date.now() - this.days * 86400000; },
    async load() {
      this.loaded = false; this.update();
      try { this.logs = await A.fetchLogs(this.since(), 3000); this.err = null; try { if (!A.feat("featClosing")) throw new Error("off"); const sd = A.localDay(this.since()); this.closings = (await A.col("closings").where("date", ">=", sd).get()).docs.map(d => ({ id: d.id, ...d.data() })); } catch (e2) { this.closings = []; } } catch (e) { console.error(e); this.logs = []; this.err = e; }
      this.loaded = true; this.update();
    },
    allLogs() { const m = new Map(), since = this.since(); this.logs.forEach(l => m.set(l.id, l)); S.logs.forEach(l => { if ((l.tsClient || 0) >= since) m.set(l.id, l); }); return [...m.values()].sort((a, b) => (b.tsClient || 0) - (a.tsClient || 0)); },
    analyze(logs) {
      const since = this.since(), st = {}, flags = [], ws = Number(S.settings.workStart ?? 7), we = Number(S.settings.workEnd ?? 23);
      S.profiles.filter(p => p.active !== false).forEach(p => (st[p.id] = { p, pay: 0, payEdit: 0, payDel: 0, debt: 0, settle: 0, debtEdit: 0, debtDel: 0, custAdd: 0, custEdit: 0, custDel: 0, login: 0, total: 0, last: null, lastT: 0, days: {}, collected: {}, collectedN: 0 }));
      const MAP = { "payment.add": "pay", "payment.edit": "payEdit", "payment.delete": "payDel", "debt.add": "debt", "debt.settle": "settle", "debt.edit": "debtEdit", "debt.delete": "debtDel", "customer.add": "custAdd", "customer.edit": "custEdit", "customer.delete": "custDel", "auth.login": "login" };
      const hours = Array(24).fill(0), delByDay = {}, offBy = {};
      logs.forEach(l => {
        const t = l.tsClient || 0, d = new Date(t), dk = A.today === undefined ? "" : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, u = st[l.uid];
        if (u) { const k = MAP[l.action]; if (k) u[k]++; if (!String(l.action).startsWith("auth.")) u.total++; u.days[dk] = (u.days[dk] || 0) + 1; if (t > u.lastT) { u.lastT = t; u.last = l; } }
        if (!String(l.action).startsWith("auth.")) hours[d.getHours()]++;
        if (l.action === "payment.delete") { const k = l.uid + "|" + dk; delByDay[k] = (delByDay[k] || 0) + 1; }
        const isWork = /^(payment|debt|customer)\./.test(l.action || "");
        if (isWork && A.feat("alertOffHours") && (d.getHours() < ws || d.getHours() >= we)) { const k = l.uid + "|" + dk; (offBy[k] = offBy[k] || { l, n: 0, dk }).n++; }
      });
      const sevO = { high: 0, med: 1, low: 2 };
      logs.forEach(l => {
        const t = l.tsClient || 0, base = { uid: l.uid, userName: l.userName, at: t, customerId: l.customerId, customerName: l.customerName };
        if (l.action === "payment.delete") { const d = new Date(t), dk = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; const n = delByDay[l.uid + "|" + `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`] || 1; flags.push({ ...base, id: l.id, sev: n >= 3 ? "high" : "med", title: "حذف دفعة", detail: l.before || l.summary, extra: n >= 3 ? `${n} حذف لنفس الموظف في هذا اليوم` : "" }); }
        else if (l.action === "payment.edit" && l.beforeAmount != null && (Number(l.beforeAmount) !== Number(l.amount) || (l.beforeCurrency && l.beforeCurrency !== l.currency))) { const dec = Number(l.amount) < Number(l.beforeAmount) && l.beforeCurrency === l.currency; flags.push({ ...base, id: l.id, sev: dec ? "high" : "med", title: dec ? "تخفيض مبلغ دفعة" : "تعديل مبلغ دفعة", detail: `من ${A.moneyT(l.beforeAmount, l.beforeCurrency || l.currency)} إلى ${A.moneyT(l.amount, l.currency)}`, extra: l.summary }); }
        else if (l.action === "customer.delete") flags.push({ ...base, id: l.id, sev: "high", title: "حذف زبون", detail: l.summary });
        else if (l.action === "debt.delete") flags.push({ ...base, id: l.id, sev: "med", title: "حذف دين", detail: l.summary });
      });
      Object.entries(offBy).forEach(([k, o]) => flags.push({ id: "off_" + k, sev: "low", title: "نشاط خارج أوقات العمل", detail: `${o.n} عملية — الدوام ${ws}:00 إلى ${we}:00`, uid: o.l.uid, userName: o.l.userName, at: o.l.tsClient || 0 }));
      // من بيانات الدفعات: تواريخ قديمة، تكرار، مبالغ كبيرة
      const pays = S.payments.filter(p => { const c = +(A.toDate(p.createdAt) || 0); return c >= since; }), med = {};
      A.CURS.forEach(c => { const a = S.payments.filter(p => A.curOf(p) === c).map(p => Number(p.amount) || 0).sort((x, y) => x - y); if (a.length >= 20) med[c] = a[Math.floor(a.length / 2)]; });
      const seen = new Map();
      S.payments.forEach(p => { const k = [p.customerId, p.date, p.amount, A.curOf(p)].join("|"); (seen.get(k) || seen.set(k, []).get(k)).push(p); });
      pays.forEach(p => {
        const cd = A.toDate(p.createdAt), cday = cd ? `${cd.getFullYear()}-${String(cd.getMonth() + 1).padStart(2, "0")}-${String(cd.getDate()).padStart(2, "0")}` : p.date, diff = Math.round((new Date(cday) - new Date(p.date)) / 86400000);
        const b = { uid: p.by, userName: p.byName, at: +cd, customerId: p.customerId, customerName: p.customerName };
        if (diff > 7) flags.push({ ...b, id: "bd_" + p.id, sev: "med", title: "دفعة بتاريخ قديم", detail: `${A.moneyT(p.amount, A.curOf(p))} بتاريخ ${A.fmtDate(p.date)} سُجّلت قبل ${diff} يوماً`, extra: "" });
        const dups = seen.get([p.customerId, p.date, p.amount, A.curOf(p)].join("|")) || [];
        if (dups.length > 1 && !p.group && dups[dups.length - 1].id === p.id) flags.push({ ...b, id: "dup_" + p.id, sev: "med", title: "دفعتان متطابقتان", detail: `${A.moneyT(p.amount, A.curOf(p))} للزبون نفسه بتاريخ ${A.fmtDate(p.date)} (${dups.length} مرات)`, extra: "قد يكون إدخالاً مكرراً" });
        const m = med[A.curOf(p)]; if (m && p.amount >= m * 6) flags.push({ ...b, id: "big_" + p.id, sev: "low", title: "مبلغ كبير غير معتاد", detail: `${A.moneyT(p.amount, A.curOf(p))} (المعتاد نحو ${A.moneyT(m, A.curOf(p))})`, extra: "" });
        const u = st[p.by]; if (u) { const cu = A.curOf(p); u.collected[cu] = (u.collected[cu] || 0) + p.amount; u.collectedN++; }
      });
      (this.closings || []).forEach(x => { if (!x.hasDiff) return; const parts = []; let short = false; ["cash", "shamcash"].forEach(m => Object.entries(x.diff && x.diff[m] || {}).forEach(([c, v]) => { if (v < 0) short = true; parts.push(`${m === "cash" ? "نقد" : "شام كاش"}: ${v < 0 ? "عجز" : "زيادة"} ${A.moneyT(Math.abs(v), c)}`); })); flags.push({ id: "cl_" + x.id, sev: short ? "high" : "med", title: short ? "عجز في إغلاق الصندوق" : "زيادة في إغلاق الصندوق", detail: parts.join(" • "), extra: x.note || "", uid: x.uid, userName: x.userName, at: x.atMs || 0 }); });
      flags.sort((a, b) => sevO[a.sev] - sevO[b.sev] || b.at - a.at);
      return { st, flags, hours };
    },
    update() {
      const el = this.el; if (!el || !A.can("admin")) return; const body = $("#stBody", el); if (!body) return;
      $("#stChips", el).innerHTML = [[1, "اليوم"], [7, "آخر 7 أيام"], [30, "آخر 30 يوماً"]].map(([d, l]) => `<button class="chip ${this.days === d ? "on" : ""}" data-d="${d}">${l}</button>`).join("");
      if (!this.loaded) { body.innerHTML = H.skeleton(4); return; }
      if (this.err) { body.innerHTML = `<div class="card">${H.empty("alert", "تعذّر تحميل السجل", esc(this.err.message || this.err.code || ""))}</div>`; return; }
      const logs = this.allLogs(), R = this.analyze(logs), st = Object.values(R.st).sort((a, b) => b.total - a.total), rev = S.audit || {};
      const open = R.flags.filter(f => !rev[f.id]), shown = this.showReviewed ? R.flags : open; this.openFlags = open;
      const online = S.profiles.filter(p => A.isOnline(p.id)), delTot = A.sum(st, u => u.payDel + u.debtDel + u.custDel), act = A.sum(st, u => u.total);
      const coll = {}; st.forEach(u => Object.entries(u.collected).forEach(([c, v]) => (coll[c] = (coll[c] || 0) + v)));
      const kp = [["users", "#34d399", `<span class="num">${online.length}</span>`, "متصلون الآن", online.map(p => esc(p.name)).join("، ") || "لا أحد"], ["activity", "#818cf8", `<span class="num">${A.num(act)}</span>`, "عملية في الفترة", ""], ["dollar", "#22d3ee", A.mm(coll), "محصَّل في الفترة", ""], ["trash", "#fb7185", `<span class="num">${delTot}</span>`, "عمليات حذف", ""], ["alert", "#fbbf24", `<span class="num">${open.length}</span>`, "تنبيهات تحتاج مراجعة", `${open.filter(f => f.sev === "high").length} عالية`]];
      const maxH = Math.max(1, ...R.hours), nDays = Math.min(this.days === 1 ? 1 : this.days, 14);
      const dayKeys = Array.from({ length: Math.max(nDays, 7) }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (Math.max(nDays, 7) - 1 - i)); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; });
      const spark = u => { const mx = Math.max(1, ...dayKeys.map(k => u.days[k] || 0)); return `<div class="spark">${dayKeys.map(k => `<i style="height:${Math.max(6, (u.days[k] || 0) / mx * 100)}%;opacity:${u.days[k] ? 1 : .25}" title="${A.fmtDate(k)}: ${u.days[k] || 0}"></i>`).join("")}</div>`; };
      const SEV = { high: ["bad", "عالية"], med: ["warn", "متوسطة"], low: ["info", "منخفضة"] };
      body.innerHTML = `<div class="kpis five">${kp.map(([i, c, v, l, sub]) => `<div class="kpi" style="--k:${c}"><div class="k-ico">${ic(i)}</div><div class="k-val">${v}</div><div class="k-lbl">${l}</div>${sub ? `<div class="k-sub">${sub}</div>` : ""}</div>`).join("")}</div>
        <div class="emp-grid">${st.map(u => { const on = A.isOnline(u.p.id), pr = S.presence[u.p.id], last = u.last; return `<div class="card emp"><div class="row" style="gap:12px;margin-bottom:12px">${A.avatar(u.p.name, "", on)}<div class="grow" style="min-width:0"><b style="display:block">${esc(u.p.name)}</b><small class="faint">${A.roleLabel(u.p.role)} • ${on ? '<span class="ok">متصل الآن</span>' : pr ? "آخر ظهور " + A.ago(pr.lastSeen) : "لم يدخل بعد"}</small></div>${u.p.role === "staff" ? `<button class="icon-btn sm" data-perm="${u.p.id}" title="الصلاحيات">${ic("shield", "sm")}</button>` : ""}${u.p.id !== S.user.uid ? `<button class="icon-btn sm danger" data-kick="${u.p.id}" title="إنهاء جلساته عن بُعد">${ic("logout", "sm")}</button>` : ""}</div>
          <div class="muted" style="font-size:12.5px;margin-bottom:12px;min-height:38px">${last ? `<b>آخر عملية:</b> ${esc(last.summary)} <span class="faint">(${A.ago(last.tsClient)})</span>` : "لا نشاط في هذه الفترة"}</div>
          <div class="emp-stats"><div><b class="num">${u.pay}</b><small>دفعات</small></div><div><b class="num">${u.debt + u.settle}</b><small>ديون/تسديد</small></div><div><b class="num">${u.custAdd + u.custEdit + u.payEdit + u.debtEdit}</b><small>إضافة/تعديل</small></div><div class="${u.payDel + u.debtDel + u.custDel ? "bad" : ""}"><b class="num">${u.payDel + u.debtDel + u.custDel}</b><small>حذف</small></div><div><b class="num">${u.login}</b><small>دخول</small></div></div>
          <div class="row between" style="margin:12px 0 8px;font-size:13px"><span class="muted">المحصَّل</span><b class="ok">${A.mm(u.collected)}</b></div>${spark(u)}
          <button class="btn sm btn-soft block" style="margin-top:12px" data-logs="${u.p.id}">${ic("activity", "sm")} سجل هذا الموظف</button></div>`; }).join("")}</div>
        <div class="grid-dash two" style="align-items:start"><div class="card"><div class="card-head"><div><h3>⚠ تنبيهات تحتاج مراجعتك (${open.length})</h3><small>حذف، تخفيض مبالغ، تواريخ قديمة، تكرار، نشاط خارج الدوام</small></div><div class="row wrap">${open.length ? `<button class="btn sm btn-ok" data-rev="*">${ic("check", "sm")} تمت مراجعة الكل</button>` : ""}<button class="btn sm btn-ghost" data-showrev="1">${this.showReviewed ? "إخفاء المُراجَع" : "إظهار المُراجَع"}</button></div></div>
          ${shown.length ? shown.slice(0, 60).map(f => `<div class="flag ${f.sev} ${rev[f.id] ? "done" : ""}"><div class="row between" style="gap:10px;align-items:flex-start"><div style="min-width:0"><div class="row wrap" style="gap:8px"><span class="badge ${SEV[f.sev][0]}">${SEV[f.sev][1]}</span><b>${esc(f.title)}</b></div><div style="margin-top:4px;font-size:13.5px">${esc(f.detail || "")}${f.extra ? ` <span class="warn">• ${esc(f.extra)}</span>` : ""}</div><small class="faint" style="display:flex;gap:12px;flex-wrap:wrap;margin-top:4px"><span>${ic("user", "sm")} ${esc(f.userName || "—")}</span><span>${ic("clock", "sm")} ${A.fmtDateTime(f.at)}</span>${f.customerId ? `<a class="link" href="#/customer/${f.customerId}">${esc(f.customerName || "الزبون")}</a>` : ""}</small></div>${rev[f.id] ? '<span class="badge ok">مُراجَع</span>' : `<button class="btn sm btn-soft" data-rev="${esc(f.id)}">${ic("check", "sm")} تمت المراجعة</button>`}</div></div>`).join("") : H.empty("shield", "لا توجد تنبيهات 🎉", "لم يُرصد أي نشاط يحتاج مراجعتك في هذه الفترة")}</div>
          <div class="stack"><div class="card"><div class="card-head"><h3>النشاط حسب ساعات اليوم</h3><small>كل الموظفين</small></div><div class="hchart">${R.hours.map((n, h) => `<div class="hc"><i style="height:${Math.max(n ? 6 : 2, n / maxH * 100)}%" title="${h}:00 — ${n} عملية"></i><span>${h % 3 === 0 ? h : ""}</span></div>`).join("")}</div></div>
          <div class="card"><div class="card-head"><h3>البث المباشر للنشاط</h3><small>أحدث العمليات لحظة بلحظة</small></div><div class="timeline">${logs.filter(l => !String(l.action).startsWith("auth.")).slice(0, 12).map(l => H.logItem(l)).join("") || H.empty("activity", "لا نشاط")}</div><a class="link" href="#/logs">عرض السجل الكامل</a></div></div></div>`;
    }
  };


  /* ═════════════════ المنتهون قريباً (تجديد الاشتراك) ═════════════════ */
  V.expiring = {
    title: "المنتهون قريباً", f: "1", q: "",
    mount(el, params) {
      this.el = el; if (params && params.f !== undefined) this.f = String(params.f);
      el.innerHTML = `<div class="page"><div class="page-head"><div><h1>المنتهون قريباً</h1><p>زبائن يقترب موعد تجديد اشتراكهم — ذكّرهم قبل الانتهاء بيوم</p></div><div class="row wrap"><button class="btn btn-primary" data-a="queue">${ic("chat")} تذكير متسلسل</button></div></div><div id="exKpi" class="kpis"></div>
        <div class="toolbar"><div class="input-wrap">${ic("search")}<input class="input" id="exQ" placeholder="ابحث باسم الزبون أو هاتفه..." value="${esc(this.q)}"></div></div><div class="chips" id="exChips" style="margin-bottom:16px"></div><div class="card flush" id="exList">${H.skeleton(4)}</div></div>`;
      const q = $("#exQ", el); q.oninput = A.debounce(() => { this.q = q.value; this.update(); }, 120);
      el.onclick = e => {
        const b = e.target.closest("[data-chip],[data-a],[data-wa],[data-pay]"); if (!b) return;
        if (b.dataset.chip !== undefined) { this.f = b.dataset.chip; return this.update(); }
        if (b.dataset.wa) return this.send(S.cMap[b.dataset.wa]);
        if (b.dataset.pay) return A.need("pay") && H.paymentForm({ customerId: b.dataset.pay });
        if (b.dataset.a === "queue") return this.queue();
      };
    },
    rows() {
      const q = this.q.trim().toLowerCase(), f = this.f;
      return S.customers.filter(c => { const a = S.agg[c.id], d = a.daysLeft; if (d == null) return false; if (q && ![c.name, c.nameEn, c.phone].join(" ").toLowerCase().includes(q)) return false;
        return f === "all" || (f === "late" && d < 0) || (f === "0" && d === 0) || (f === "1" && d === 1) || (f === "3" && d >= 0 && d <= 3) || (f === "7" && d >= 0 && d <= 7); })
        .sort((x, y) => S.agg[x.id].daysLeft - S.agg[y.id].daysLeft || x.name.localeCompare(y.name, "ar"));
    },
    reminded(c) { const r = S.reminders[c.id], a = S.agg[c.id]; return r && r.due === a.nextDue ? r : null; },
    send(c) {
      if (!c) return; if (!c.phone) return A.toast("لا يوجد رقم هاتف لهذا الزبون", { type: "warn" });
      window.open(A.waLink(c.phone, A.remindText(c)), "_blank", "noopener"); if (A.can("write")) A.markReminded(c);
    },
    queue() {
      const list = this.rows().filter(c => c.phone && !this.reminded(c)); if (!list.length) return A.toast("لا يوجد زبائن بهواتف لم يُذكَّروا في هذه القائمة", { type: "info" });
      let i = 0; const m = A.modal({ title: "تذكير متسلسل", body: '<div id="qBody"></div>', footer: `<button class="btn btn-soft" data-x2>إنهاء</button><button class="btn btn-ghost" id="qSkip">تخطّي</button><button class="btn btn-ok" id="qSend">${ic("chat")} فتح واتساب وتسجيل التذكير</button>`, sticky: true });
      const draw = () => { if (i >= list.length) { m.close(); return A.toast("انتهت قائمة التذكير ✔", { type: "ok" }); } const c = list[i], a = S.agg[c.id]; $("#qBody", m.el).innerHTML = `<div class="row between" style="margin-bottom:10px"><b>${i + 1} / ${list.length}</b><span class="badge ${a.daysLeft < 0 ? "bad" : a.daysLeft <= 1 ? "warn" : "info"}">${A.dueLabel(a)}</span></div><div class="row" style="gap:12px;margin-bottom:12px">${A.avatar(c.name)}<div><b>${esc(c.name)}</b><div class="muted num" dir="ltr" style="text-align:start">${esc(c.phone)}</div></div></div><div class="field"><label>نص الرسالة (يمكن تعديله)</label><textarea class="textarea" id="qText" rows="6">${esc(A.remindText(c))}</textarea></div>`; };
      $("[data-x2]", m.el).onclick = m.close; $("#qSkip", m.el).onclick = () => { i++; draw(); };
      $("#qSend", m.el).onclick = () => { const c = list[i]; window.open(A.waLink(c.phone, $("#qText", m.el).value), "_blank", "noopener"); if (A.can("write")) A.markReminded(c); i++; draw(); }; draw();
    },
    update() {
      const el = this.el; if (!el || !S.ready.payments || !S.ready.customers) return; const T = S.totals.exp || {};
      $("#exKpi", el).innerHTML = [["alert", "#fb7185", T.late || 0, "انتهى اشتراكهم"], ["bell", "#fbbf24", T.d0 || 0, "ينتهي اليوم"], ["clock", "#818cf8", T.d1 || 0, "ينتهي غداً"], ["calendar", "#22d3ee", T.d7 || 0, "خلال 7 أيام"]].map(([i, c, v, l]) => `<div class="kpi" style="--k:${c}"><div class="k-ico">${ic(i)}</div><div class="k-val num">${v}</div><div class="k-lbl">${l}</div></div>`).join("");
      const all = S.customers.filter(c => S.agg[c.id].daysLeft != null), cnt = k => all.filter(c => { const d = S.agg[c.id].daysLeft; return k === "all" || (k === "late" && d < 0) || (k === "0" && d === 0) || (k === "1" && d === 1) || (k === "3" && d >= 0 && d <= 3) || (k === "7" && d >= 0 && d <= 7); }).length;
      $("#exChips", el).innerHTML = [["0", "اليوم"], ["1", "غداً"], ["3", "خلال 3 أيام"], ["7", "خلال 7 أيام"], ["late", "انتهى اشتراكهم"], ["all", "الكل"]].map(([k, l]) => `<button class="chip ${this.f === k ? "on" : ""}" data-chip="${k}">${l} <small>${cnt(k)}</small></button>`).join("");
      const rows = this.rows(), canW = A.can("write"), canPay = A.can("pay");
      $("#exList", el).innerHTML = !rows.length ? H.empty("check", "لا يوجد زبائن في هذه القائمة", this.f === "1" ? "لا أحد ينتهي اشتراكه غداً" : "") : `<div class="table-wrap to-cards"><table class="tbl"><thead><tr><th>الزبون</th><th>آخر دفعة</th><th>موعد التجديد</th><th>التذكير</th><th></th></tr></thead><tbody>${rows.slice(0, 300).map(c => { const a = S.agg[c.id], r = this.reminded(c); return `<tr><td class="first"><div class="cell-user">${A.avatar(c.name, "sm")}<div><a class="link" href="#/customer/${c.id}">${esc(c.name)}</a><small>${esc(c.phone || "بلا هاتف")}</small></div></div></td><td data-l="آخر دفعة">${a.count ? `${A.money(a.lastAmt, a.lastCur)}<br><small class="faint num">${A.fmtDate(a.last)}${a.speed ? " • " + esc(a.speed) : ""}</small>` : "—"}</td><td data-l="التجديد"><b class="num">${A.fmtDate(a.nextDue)}</b><br><span class="badge ${a.daysLeft < 0 ? "bad" : a.daysLeft <= 1 ? "warn" : "info"}">${A.dueLabel(a)}</span></td><td data-l="التذكير">${r ? `<span class="badge ok">✔ ${esc(r.byName || "")} • ${A.ago(r.atMs)}</span>` : '<span class="faint">لم يُذكَّر</span>'}</td><td class="act">${c.phone ? `<button class="btn sm btn-ok" data-wa="${c.id}">${ic("chat", "sm")} ${r ? "أعد التذكير" : "ذكّره"}</button>` : ""}${canPay ? `<button class="icon-btn sm ok" data-pay="${c.id}" title="تسجيل دفعة">${ic("dollar", "sm")}</button>` : ""}</td></tr>`; }).join("")}</tbody></table></div>`;
    }
  };

  /* ═════════════════ سلة المحذوفات (للمدير) ═════════════════ */
  const TT = { payment: ["دفعة", "ok", "dollar"], debt: ["دين", "warn", "box"], customer: ["زبون", "bad", "user"], expense: ["مصروف", "info", "card"] };
  V.trash = {
    title: "سلة المحذوفات", items: [], type: "", q: "", loaded: false,
    mount(el) {
      this.el = el; this.loaded = false;
      if (!A.can("admin")) { el.innerHTML = `<div class="page">${H.empty("lock", "هذه الصفحة للمدير فقط")}</div>`; return; }
      el.innerHTML = `<div class="page"><div class="page-head"><div><h1>سلة المحذوفات</h1><p>لا شيء يُحذف نهائياً: كل ما يحذفه الموظفون (أو أنت) يصل هنا، وتستعيده بنقرة</p></div><div class="row wrap"><button class="btn btn-soft" data-a="refresh">${ic("refresh")} تحديث</button><button class="btn btn-soft" data-a="old">${ic("trash")} إفراغ الأقدم من 30 يوماً</button><button class="btn btn-danger" data-a="all">إفراغ السلة</button></div></div>
        <div class="toolbar"><div class="input-wrap">${ic("search")}<input class="input" id="trQ" placeholder="ابحث في المحذوفات..."></div><select class="select fit" id="trT"><option value="">كل الأنواع</option><option value="payment">الدفعات</option><option value="debt">الديون</option><option value="customer">الزبائن</option><option value="expense">المصاريف</option></select></div><div class="card flush" id="trList">${H.skeleton(4)}</div></div>`;
      const q = $("#trQ", el); q.oninput = A.debounce(() => { this.q = q.value; this.update(); }, 120); $("#trT", el).onchange = e => { this.type = e.target.value; this.update(); };
      el.onclick = async e => {
        const b = e.target.closest("[data-r],[data-p],[data-a]"); if (!b) return;
        if (b.dataset.r) { const t = this.items.find(x => x.id === b.dataset.r); if (!t) return; try { const n = await A.restoreTrash(t); this.items = this.items.filter(x => x.id !== t.id); this.update(); A.toast(`تمت الاستعادة ✔ (${n} سجل)`, { type: "ok" }); } catch (err) { A.toast(err.message || "تعذّرت الاستعادة", { type: "bad" }); } }
        else if (b.dataset.p) { const t = this.items.find(x => x.id === b.dataset.p); if (!t) return; if (await A.confirm({ title: "حذف نهائي", text: `سيُحذف «${esc(t.label)}» نهائياً ولا يمكن استرجاعه.`, ok: "احذف نهائياً" })) { await A.purgeTrash([t.id], `حذف نهائي من السلة: ${t.label}`); this.items = this.items.filter(x => x.id !== t.id); this.update(); } }
        else if (b.dataset.a === "refresh") { this.loaded = false; this.update(); this.load(); }
        else if (b.dataset.a === "old" || b.dataset.a === "all") { const old = b.dataset.a === "old", cut = Date.now() - 30 * 86400000, ids = this.items.filter(t => !old || (t.tsClient || 0) < cut).map(t => t.id); if (!ids.length) return A.toast("لا يوجد ما يُحذف", { type: "info" }); if (await A.confirm({ title: old ? "إفراغ الأقدم من 30 يوماً" : "إفراغ السلة كلها", text: `سيُحذف <b>${ids.length}</b> عنصر نهائياً ولا يمكن استرجاعها.`, ok: "احذف نهائياً" })) { await A.purgeTrash(ids); this.items = this.items.filter(t => !ids.includes(t.id)); this.update(); A.toast("تم الإفراغ", { type: "ok" }); } }
      };
      this.load();
    },
    async load() { try { const s = await A.col("trash").orderBy("tsClient", "desc").limit(500).get(); this.items = s.docs.map(d => ({ id: d.id, ...d.data() })); this.err = null; } catch (e) { console.error(e); this.items = []; this.err = e; } this.loaded = true; this.update(); },
    update() {
      const el = this.el; if (!el || !A.can("admin")) return; const box = $("#trList", el); if (!box) return;
      if (!this.loaded) { box.innerHTML = H.skeleton(4); return; } if (this.err) { box.innerHTML = H.empty("alert", "تعذّر تحميل السلة", esc(this.err.message || this.err.code || "")); return; }
      const q = this.q.trim().toLowerCase(), list = this.items.filter(t => (!this.type || t.type === this.type) && (!q || (t.label + " " + (t.customerName || "") + " " + (t.deletedByName || "")).toLowerCase().includes(q)));
      box.innerHTML = !list.length ? H.empty("trash", "السلة فارغة", "ما يُحذف يظهر هنا لتستعيده") : `<div class="table-wrap to-cards"><table class="tbl"><thead><tr><th>العنصر</th><th>حذفه</th><th>متى</th><th></th></tr></thead><tbody>${list.map(t => { const k = TT[t.type] || ["—", "", "info"], cust = t.type !== "customer" && t.customerId && S.cMap[t.customerId]; return `<tr><td class="first"><div class="row" style="gap:10px"><span class="badge ${k[1]}">${k[0]}</span><div><b>${esc(t.label)}</b>${t.customerName && t.type !== "customer" ? `<br><small class="faint">الزبون: ${cust ? `<a class="link" href="#/customer/${t.customerId}">${esc(t.customerName)}</a>` : esc(t.customerName) + " (محذوف)"}</small>` : ""}${t.data && t.data.byName ? `<br><small class="faint">سجّله: ${esc(t.data.byName)}</small>` : ""}</div></div></td><td data-l="حذفه">${esc(t.deletedByName || "—")}</td><td data-l="متى"><span class="num">${A.fmtDateTime(t.deletedAt || t.tsClient)}</span></td><td class="act"><button class="btn sm btn-ok" data-r="${t.id}">${ic("undo", "sm")} استعادة</button><button class="icon-btn sm danger" data-p="${t.id}" title="حذف نهائي">${ic("x", "sm")}</button></td></tr>`; }).join("")}</tbody></table></div>`;
    }
  };

  /* ═════════════════ المصاريف وصافي الربح ═════════════════ */
  V.expenses = {
    title: "المصاريف", cat: "",
    mount(el) {
      this.el = el;
      if (!A.can("expenses")) { el.innerHTML = `<div class="page">${H.empty("lock", "ليست لديك صلاحية المصاريف")}</div>`; return; }
      el.innerHTML = `<div class="page"><div class="page-head"><div><h1>المصاريف وصافي الربح</h1><p>رواتب، معدات، إيجار، كهرباء... ليظهر ربحك الحقيقي وليس التحصيل فقط</p></div><button class="btn btn-primary" data-a="add">${ic("plus")} مصروف جديد</button></div><div id="exK" class="kpis"></div><div class="chips" id="exC" style="margin-bottom:16px"></div><div class="card flush" id="exL">${H.skeleton(3)}</div></div>`;
      el.onclick = e => { const b = e.target.closest("[data-a],[data-c],[data-e],[data-d]"); if (!b) return; if (b.dataset.c !== undefined) { this.cat = b.dataset.c; return this.update(); } if (b.dataset.a === "add") return this.form(); if (b.dataset.e) return this.form(b.dataset.e); if (b.dataset.d) return A.confirm({ title: "حذف المصروف", text: "سيُنقل المصروف لسلة المحذوفات." }).then(ok => ok && A.deleteExpense(b.dataset.d)); };
    },
    form(id) {
      const ed = id ? S.expenses.find(x => x.id === id) : null, v = ed || { title: "", category: "salary", amount: "", currency: A.defCur(), date: A.today(), note: "" };
      const m = A.modal({ title: ed ? "تعديل مصروف" : "تسجيل مصروف", body: `<form id="eF" autocomplete="off"><div class="field"><label>البيان *</label><input class="input" name="title" required value="${esc(v.title)}" placeholder="مثال: راتب أحمد / إيجار المكتب / كبل 100م"></div><div class="grid2"><div class="field"><label>التصنيف</label><select class="select" name="category">${Object.entries(A.EXP_CATS).map(([k, l]) => `<option value="${k}" ${v.category === k ? "selected" : ""}>${l}</option>`).join("")}</select></div><div class="field"><label>التاريخ *</label><input class="input" name="date" type="date" required value="${esc(v.date)}"></div></div><div class="grid2 keep"><div class="field"><label>المبلغ *</label><input class="input" name="amount" type="number" step="any" min="0" required dir="ltr" value="${esc(v.amount)}"></div><div class="field"><label>العملة</label>${A.curSelect("currency", A.curOf(v))}</div></div><div class="field"><label>ملاحظة</label><input class="input" name="note" value="${esc(v.note || "")}"></div></form>`, footer: `<button class="btn btn-soft" data-x2>إلغاء</button><button class="btn btn-primary" data-save>${ic("check")} حفظ</button>` });
      $("[data-x2]", m.el).onclick = m.close;
      $("[data-save]", m.el).onclick = () => { const f = $("#eF", m.el); if (!f.reportValidity()) return; const d = A.formVals(f); if (!(Number(d.amount) > 0)) return A.toast("أدخل مبلغاً صحيحاً", { type: "warn" }); A.saveExpense(ed ? ed.id : null, d); m.close(); A.toast("تم حفظ المصروف", { type: "ok", title: "✔ تم" }); };
    },
    update() {
      const el = this.el; if (!el || !A.can("expenses") || !S.ready.payments) return; const cur = A.monthKey(), ex = S.expenses, inM = d => String(d.date).slice(0, 7) === cur;
      const mInc = A.sumBy(S.payments.filter(inM), p => p.amount), mExp = A.sumBy(ex.filter(inM), e => e.amount), yInc = A.sumBy(S.payments, p => p.amount), yExp = A.sumBy(ex, e => e.amount);
      const net = (a, b) => { const o = {}; A.CURS.forEach(c => { const v = (a[c] || 0) - (b[c] || 0); if (Math.abs(v) > 0.0001) o[c] = v; }); return o; };
      $("#exK", el).innerHTML = [["trend", "#34d399", A.mm(mInc), "تحصيل هذا الشهر"], ["card", "#fb7185", A.mm(mExp), "مصاريف هذا الشهر"], ["dollar", "#22d3ee", A.mm(net(mInc, mExp)), "صافي ربح الشهر"], ["chart", "#a855f7", A.mm(net(yInc, yExp)), "صافي ربح " + S.year]].map(([i, c, v, l]) => `<div class="kpi" style="--k:${c}"><div class="k-ico">${ic(i)}</div><div class="k-val">${v}</div><div class="k-lbl">${l}</div></div>`).join("");
      $("#exC", el).innerHTML = [["", "الكل"], ...Object.entries(A.EXP_CATS)].map(([k, l]) => `<button class="chip ${this.cat === k ? "on" : ""}" data-c="${k}">${l}</button>`).join("");
      const rows = ex.filter(e => !this.cat || e.category === this.cat).sort((a, b) => String(b.date).localeCompare(a.date));
      $("#exL", el).innerHTML = !rows.length ? H.empty("card", "لا مصاريف مسجّلة", "سجّل رواتب ومصاريفك لترى صافي الربح") : `<div class="table-wrap to-cards"><table class="tbl"><thead><tr><th>البيان</th><th>التصنيف</th><th>التاريخ</th><th>المبلغ</th><th>سجّله</th><th></th></tr></thead><tbody>${rows.slice(0, 300).map(e => `<tr><td class="first"><b>${esc(e.title)}</b>${e.note ? `<br><small class="faint">${esc(e.note)}</small>` : ""}</td><td data-l="التصنيف"><span class="badge">${esc(A.EXP_CATS[e.category] || "")}</span></td><td data-l="التاريخ"><span class="num">${A.fmtDate(e.date)}</span></td><td data-l="المبلغ"><b class="bad">${A.money(e.amount, A.curOf(e))}</b></td><td data-l="سجّله">${esc(e.byName || "—")}</td><td class="act"><button class="icon-btn sm" data-e="${e.id}">${ic("edit", "sm")}</button><button class="icon-btn sm danger" data-d="${e.id}">${ic("trash", "sm")}</button></td></tr>`).join("")}</tbody></table></div>`;
    }
  };

  /* ═════════════════ إغلاق الصندوق اليومي ═════════════════ */
  V.closing = {
    title: "إغلاق الصندوق", day: "", tab: "mine", mine: null, all: [], loaded: false,
    mount(el) {
      this.el = el; this.day = A.today(); this.tab = "mine"; this.mine = null; this.loaded = false;
      el.innerHTML = `<div class="page"><div class="page-head"><div><h1>إغلاق الصندوق اليومي</h1><p>سلّم حصيلتك: اكتب ما سلّمته فعلاً ويقارنه النظام بما سجّلته</p></div></div>${A.can("admin") ? `<div class="tabs"><button class="tab on" data-t="mine">إغلاقي</button><button class="tab" data-t="all">إغلاقات الموظفين</button></div>` : ""}<div id="clBody">${H.skeleton(3)}</div></div>`;
      el.onclick = e => {
        const b = e.target.closest("[data-t],[data-save],[data-ok]"); if (!b) return;
        if (b.dataset.t) { this.tab = b.dataset.t; $$(".tab", el).forEach(x => x.classList.toggle("on", x.dataset.t === this.tab)); return this.tab === "all" ? this.loadAll() : this.loadMine(); }
        if (b.dataset.save) return this.save();
        if (b.dataset.ok) { A.write(w => w.update(A.col("closings").doc(b.dataset.ok), { confirmed: true, confirmedBy: S.user.uid, confirmedByName: S.me.name, confirmedAt: A.FV().serverTimestamp() }), { action: "closing.confirm", entity: "closing", entityId: b.dataset.ok, summary: "تأكيد استلام إغلاق صندوق", customerId: "", customerName: "", uid: S.user.uid, userName: S.me.name, userEmail: S.user.email, ts: A.FV().serverTimestamp(), tsClient: Date.now() }); this.all = this.all.map(x => (x.id === b.dataset.ok ? { ...x, confirmed: true, confirmedByName: S.me.name } : x)); this.update(); A.toast("تم تأكيد الاستلام", { type: "ok" }); }
      };
      el.addEventListener("change", e => { if (e.target.id === "clDay") { this.day = e.target.value || A.today(); this.loadMine(); } if (e.target.dataset && e.target.dataset.in) this.live(); });
      el.addEventListener("input", e => { if (e.target.dataset && e.target.dataset.in) this.live(); });
      this.loadMine();
    },
    async loadMine() { this.loaded = false; this.update(); try { const d = await A.col("closings").doc(S.user.uid + "_" + this.day).get(); this.mine = d.exists ? { id: d.id, ...d.data() } : null; } catch (e) { console.error(e); this.mine = null; } this.loaded = true; this.update(); },
    async loadAll() { this.loaded = false; this.update(); try { const s = await A.col("closings").orderBy("atMs", "desc").limit(120).get(); this.all = s.docs.map(d => ({ id: d.id, ...d.data() })); } catch (e) { console.error(e); this.all = []; } this.loaded = true; this.update(); },
    live() {
      const el = this.el, exp = A.closingExpected(S.user.uid, this.day); let html = "", bad = false;
      ["cash", "shamcash"].forEach(m => A.CURS.forEach(c => { const inp = $(`[data-in="${m}|${c}"]`, el); if (!inp) return; const dif = (Number(inp.value) || 0) - (exp[m][c] || 0), out = $(`[data-diff="${m}|${c}"]`, el); if (out) { out.innerHTML = Math.abs(dif) < 0.0001 ? '<span class="ok">✔ مطابق</span>' : `<b class="${dif < 0 ? "bad" : "warn"}">${dif < 0 ? "عجز" : "زيادة"} ${esc(A.moneyT(Math.abs(dif), c))}</b>`; } }));
    },
    save() {
      const el = this.el, exp = A.closingExpected(S.user.uid, this.day), dec = { cash: {}, shamcash: {} };
      ["cash", "shamcash"].forEach(m => A.CURS.forEach(c => { const i = $(`[data-in="${m}|${c}"]`, el); if (i && i.value !== "") dec[m][c] = Number(i.value) || 0; }));
      const has = A.saveClosing(this.day, exp, dec, ($("#clNote", el) || {}).value); A.toast(has ? "تم الإغلاق — يوجد فرق وسيراه المدير" : "تم إغلاق الصندوق — مطابق ✔", { type: has ? "warn" : "ok", title: "إغلاق الصندوق" }); setTimeout(() => this.loadMine(), 600);
    },
    update() {
      const el = this.el; if (!el) return; const body = $("#clBody", el); if (!body) return; if (!this.loaded) { body.innerHTML = H.skeleton(3); return; }
      if (this.tab === "all" && A.can("admin")) {
        const today = A.today(), doneToday = new Set(this.all.filter(x => x.date === today).map(x => x.uid)), pend = S.profiles.filter(p => p.active !== false && p.role === "staff" && !doneToday.has(p.id) && S.payments.some(x => x.by === p.id && A.localDay(x.createdAt) === today));
        const fmt = o => A.mmT(o || {}, " + ");
        body.innerHTML = (pend.length ? `<div class="card" style="margin-bottom:16px;border-color:var(--warn)"><b class="warn">⚠ لم يغلقوا صندوق اليوم:</b> ${pend.map(p => esc(p.name)).join("، ")}</div>` : "") + `<div class="card flush">${!this.all.length ? H.empty("receipt", "لا توجد إغلاقات بعد") : `<div class="table-wrap to-cards"><table class="tbl"><thead><tr><th>الموظف</th><th>اليوم</th><th>المتوقَّع (نقد | شام كاش)</th><th>المُسلَّم</th><th>الفرق</th><th>الحالة</th></tr></thead><tbody>${this.all.map(x => { const d = []; ["cash", "shamcash"].forEach(m => Object.entries(x.diff && x.diff[m] || {}).forEach(([c, v]) => d.push(`<span class="badge ${v < 0 ? "bad" : "warn"}">${m === "cash" ? "نقد" : "شام كاش"}: ${v < 0 ? "عجز" : "زيادة"} ${esc(A.moneyT(Math.abs(v), c))}</span>`))); return `<tr><td class="first"><b>${esc(x.userName)}</b></td><td data-l="اليوم"><span class="num">${A.fmtDate(x.date)}</span></td><td data-l="المتوقَّع">${esc(fmt(x.expected && x.expected.cash))}<br><small class="faint">${esc(fmt(x.expected && x.expected.shamcash))}</small></td><td data-l="المُسلَّم">${esc(fmt(x.declared && x.declared.cash))}<br><small class="faint">${esc(fmt(x.declared && x.declared.shamcash))}</small></td><td data-l="الفرق">${d.length ? d.join(" ") : '<span class="badge ok">مطابق</span>'}${x.note ? `<br><small class="faint">${esc(x.note)}</small>` : ""}</td><td class="act">${x.confirmed ? `<span class="badge ok">✔ استُلم (${esc(x.confirmedByName || "")})</span>` : `<button class="btn sm btn-ok" data-ok="${x.id}">تأكيد الاستلام</button>`}</td></tr>`; }).join("")}</tbody></table></div>`}</div>`;
        return;
      }
      const exp = A.closingExpected(S.user.uid, this.day), m = this.mine, locked = m && m.confirmed, METH = { cash: "نقداً", shamcash: "شام كاش" }, total = o => A.mmT(o || {}, " + ");
      body.innerHTML = `<div class="card" style="margin-bottom:16px"><div class="toolbar" style="margin:0"><label class="muted">اليوم:</label><input class="input fit" type="date" id="clDay" value="${esc(this.day)}" max="${A.today()}">${m ? `<span class="badge ${locked ? "ok" : "info"}">${locked ? "✔ استلمه المدير" : "مُغلَق — يمكنك تعديله قبل الاستلام"}</span>` : '<span class="badge warn">لم يُغلَق بعد</span>'}</div></div>
        <div class="card"><div class="card-head"><h3>المتوقَّع حسب دفعاتك المسجَّلة</h3></div>
          <div class="table-wrap"><table class="tbl"><thead><tr><th>الطريقة</th><th>العملة</th><th>المتوقَّع</th><th>ما سلّمته فعلاً</th><th>الفرق</th></tr></thead><tbody>${["cash", "shamcash"].map(mt => A.CURS.map(c => { const e = exp[mt][c] || 0, dv = m && m.declared && m.declared[mt] && m.declared[mt][c] != null ? m.declared[mt][c] : (e || ""); return `<tr><td>${METH[mt]}</td><td>${A.CUR[c].name}</td><td>${e ? `<b>${A.money(e, c)}</b>` : '<span class="faint">—</span>'}</td><td><input class="input" style="max-width:150px;min-height:40px" type="number" step="any" min="0" dir="ltr" data-in="${mt}|${c}" value="${esc(dv)}" ${locked ? "disabled" : ""}></td><td data-diff="${mt}|${c}"></td></tr>`; }).join("")).join("")}</tbody></table></div>
          <div class="field" style="margin-top:14px"><label>ملاحظة (اختياري — اشرح أي فرق)</label><input class="input" id="clNote" value="${esc((m && m.note) || "")}" ${locked ? "disabled" : ""}></div>
          ${locked ? "" : `<button class="btn btn-primary" data-save="1">${ic("check")} ${m ? "تحديث الإغلاق" : "إغلاق الصندوق وتسليم الحصيلة"}</button>`}</div>`;
      this.live();
    }
  };


  /* ═════════════════ المتراجعون (توقفوا عن الدفع شهرين أو أكثر) ═════════════════ */
  H.waQueue = (list, textOf, kind, title) => {
    if (!list.length) return A.toast("لا يوجد زبائن بهواتف لم يُراسَلوا في هذه القائمة", { type: "info" });
    let i = 0; const m = A.modal({ title: title || "رسائل متسلسلة", body: '<div id="qBody"></div>', footer: `<button class="btn btn-soft" data-x2>إنهاء</button><button class="btn btn-ghost" id="qSkip">تخطّي</button><button class="btn btn-ok" id="qSend">${ic("chat")} فتح واتساب وتسجيل الرسالة</button>`, sticky: true });
    const draw = () => { if (i >= list.length) { m.close(); return A.toast("انتهت القائمة ✔", { type: "ok" }); } const c = list[i], a = S.agg[c.id]; $("#qBody", m.el).innerHTML = `<div class="row between" style="margin-bottom:10px"><b>${i + 1} / ${list.length}</b><span class="badge bad">متأخر ${a.late} أشهر</span></div><div class="row" style="gap:12px;margin-bottom:12px">${A.avatar(c.name)}<div><b>${esc(c.name)}</b><div class="muted num" dir="ltr" style="text-align:start">${esc(c.phone)}</div></div></div><div class="field"><label>نص الرسالة (يمكن تعديله)</label><textarea class="textarea" id="qText" rows="6">${esc(textOf(c))}</textarea></div>`; };
    $("[data-x2]", m.el).onclick = m.close; $("#qSkip", m.el).onclick = () => { i++; draw(); };
    $("#qSend", m.el).onclick = () => { const c = list[i]; window.open(A.waLink(c.phone, $("#qText", m.el).value), "_blank", "noopener"); if (A.can("write")) A.markReminded(c, kind); i++; draw(); }; draw();
  };
  V.churn = {
    title: "المتراجعون", f: "all", q: "",
    mount(el, params) {
      this.el = el; if (params && params.f !== undefined) this.f = String(params.f);
      el.innerHTML = `<div class="page"><div class="page-head"><div><h1>المتراجعون</h1><p>زبائن توقفوا عن الدفع شهرين أو أكثر — استعدهم برسالة جاهزة قبل أن يضيعوا</p></div><div class="row wrap"><button class="btn btn-primary" data-a="queue">${ic("chat")} رسائل استعادة متسلسلة</button></div></div><div id="chK" class="kpis"></div>
        <div class="toolbar"><div class="input-wrap">${ic("search")}<input class="input" id="chQ" placeholder="ابحث باسم الزبون أو هاتفه..." value="${esc(this.q)}"></div></div><div class="chips" id="chC" style="margin-bottom:16px"></div><div class="card flush" id="chL">${H.skeleton(4)}</div></div>`;
      const q = $("#chQ", el); q.oninput = A.debounce(() => { this.q = q.value; this.update(); }, 120);
      el.onclick = async e => {
        const b = e.target.closest("[data-chip],[data-a],[data-wa],[data-pay],[data-stop]"); if (!b) return;
        if (b.dataset.chip !== undefined) { this.f = b.dataset.chip; return this.update(); }
        if (b.dataset.wa) { const c = S.cMap[b.dataset.wa]; if (!c.phone) return A.toast("لا يوجد رقم هاتف لهذا الزبون", { type: "warn" }); window.open(A.waLink(c.phone, A.winbackText(c)), "_blank", "noopener"); if (A.can("write")) A.markReminded(c, "winback"); return; }
        if (b.dataset.pay) return A.need("pay") && H.paymentForm({ customerId: b.dataset.pay });
        if (b.dataset.stop) { if (!A.need("cust")) return; const c = S.cMap[b.dataset.stop]; if (await A.confirm({ title: "إيقاف الاشتراك", icon: "alert", danger: false, text: `هل تريد تحويل «<b>${esc(c.name)}</b>» إلى <b>موقوف</b>؟ يخرج من قوائم المتأخرين والمتراجعين، ويمكنك إعادته فعّالاً من ملفه.`, ok: "إيقاف" })) { A.saveCustomer(c.id, { ...c, status: "suspended" }); A.toast("تم إيقاف اشتراك " + c.name, { type: "ok" }); } return; }
        if (b.dataset.a === "queue") return H.waQueue(this.rows().filter(c => c.phone && !this.sent(c)), A.winbackText, "winback", "رسائل استعادة المتراجعين");
      };
    },
    sent(c) { const r = S.reminders[c.id]; return r && r.kind === "winback" ? r : null; },
    rows() {
      const q = this.q.trim().toLowerCase(), f = this.f;
      return S.customers.filter(c => { const a = S.agg[c.id]; if (!(c.status === "active" && a.paidUntil && a.late >= 2 && a.pay === "late")) return false; if (q && ![c.name, c.nameEn, c.phone].join(" ").toLowerCase().includes(q)) return false; return f === "all" || (f === "2" && a.late === 2) || (f === "3" && a.late === 3) || (f === "4" && a.late >= 4); })
        .sort((x, y) => S.agg[y.id].late - S.agg[x.id].late || x.name.localeCompare(y.name, "ar"));
    },
    update() {
      const el = this.el; if (!el || !S.ready.payments || !S.ready.customers) return; const T = S.totals.churn || {}, all = this.rows.call({ ...this, q: "", f: "all" }), lost = {}, arrears = {};
      all.forEach(c => { const a = S.agg[c.id]; if (a.count) { lost[a.lastCur] = (lost[a.lastCur] || 0) + a.lastAmt; arrears[a.lastCur] = (arrears[a.lastCur] || 0) + a.lastAmt * a.late; } });
      $("#chK", el).innerHTML = [["trend", "#fb7185", `<span class="num">${T.all || 0}</span>`, "زبون متراجع"], ["clock", "#fbbf24", `<span class="num">${T.m2 || 0}</span>`, "متأخر شهرين"], ["alert", "#f43f5e", `<span class="num">${(T.m3 || 0) + (T.m4 || 0)}</span>`, "3 أشهر فأكثر"], ["dollar", "#818cf8", A.mm(lost), "دخل شهري مفقود تقريباً"], ["box", "#22d3ee", A.mm(arrears), "متأخرات تقديرية"]].map(([i, c, v, l]) => `<div class="kpi" style="--k:${c}"><div class="k-ico">${ic(i)}</div><div class="k-val">${v}</div><div class="k-lbl">${l}</div></div>`).join("");
      const cnt = k => all.filter(c => { const l = S.agg[c.id].late; return k === "all" || (k === "2" && l === 2) || (k === "3" && l === 3) || (k === "4" && l >= 4); }).length;
      $("#chC", el).innerHTML = [["all", "الكل"], ["2", "شهران"], ["3", "3 أشهر"], ["4", "4 أشهر فأكثر"]].map(([k, l]) => `<button class="chip ${this.f === k ? "on" : ""}" data-chip="${k}">${l} <small>${cnt(k)}</small></button>`).join("");
      const rows = this.rows(), canW = A.can("write");
      $("#chL", el).innerHTML = !rows.length ? H.empty("check", "لا يوجد متراجعون 🎉", "كل الزبائن الفعّالين يدفعون بانتظام") : `<div class="table-wrap to-cards"><table class="tbl"><thead><tr><th>الزبون</th><th>آخر دفعة</th><th>التأخر</th><th>متأخرات تقديرية</th><th>الرسالة</th><th></th></tr></thead><tbody>${rows.slice(0, 300).map(c => { const a = S.agg[c.id], r = this.sent(c); return `<tr><td class="first"><div class="cell-user">${A.avatar(c.name, "sm")}<div><a class="link" href="#/customer/${c.id}">${esc(c.name)}</a><small>${esc(c.phone || "بلا هاتف")}</small></div></div></td><td data-l="آخر دفعة">${A.money(a.lastAmt, a.lastCur)}<br><small class="faint num">${A.fmtDate(a.last)}${a.speed ? " • " + esc(a.speed) : ""}</small></td><td data-l="التأخر"><span class="badge ${a.late >= 4 ? "bad" : a.late === 3 ? "warn" : "info"}">${a.late} أشهر</span><br><small class="faint">مدفوع حتى ${esc(A.fmtMonth(a.paidUntil))}</small></td><td data-l="المتأخرات"><b class="bad">${A.money(a.lastAmt * a.late, a.lastCur)}</b>${a.hasDebt ? `<br><small class="warn">+ ديون ${esc(A.mmT(a.openDebt, " + "))}</small>` : ""}</td><td data-l="الرسالة">${r ? `<span class="badge ok">✔ ${esc(r.byName || "")} • ${A.ago(r.atMs)}</span>` : '<span class="faint">لم يُراسَل</span>'}</td><td class="act">${c.phone ? `<button class="btn sm btn-ok" data-wa="${c.id}">${ic("chat", "sm")} ${r ? "أعد المراسلة" : "استعده"}</button>` : ""}${A.can("pay") ? `<button class="icon-btn sm ok" data-pay="${c.id}" title="تسجيل دفعة">${ic("dollar", "sm")}</button>` : ""}${A.can("cust") ? `<button class="icon-btn sm danger" data-stop="${c.id}" title="إيقاف الاشتراك">${ic("x", "sm")}</button>` : ""}</td></tr>`; }).join("")}</tbody></table></div>`;
    }
  };


  /* ═════════════════ مركز البيانات والتخزين (للمدير) ═════════════════ */
  const GIB = 1073741824, QUOTA = { reads: 50000, writes: 20000, deletes: 20000 };
  const mb = b => b >= 1048576 ? (b / 1048576).toFixed(1) + " م.ب" : Math.max(0.1, b / 1024).toFixed(1) + " ك.ب";
  const COLL = [["customers", "الزبائن", "users"], ["payments", "الدفعات", "dollar"], ["debts", "الديون", "box"], ["expenses", "المصاريف", "card"], ["logs", "سجل النشاط", "activity"], ["trash", "سلة المحذوفات", "trash"], ["closings", "إغلاق الصندوق", "receipt"], ["reminders", "التذكيرات", "chat"], ["logSummaries", "ملخصات السجل", "file"], ["usage", "عدّاد الاستخدام", "chart"], ["profiles", "المستخدمون", "shield"]];
  V.data = {
    title: "مركز البيانات", tab: "storage", cache: {},
    mount(el) {
      this.el = el;
      if (!A.can("admin")) { el.innerHTML = `<div class="page">${H.empty("lock", "هذه الصفحة للمدير فقط")}</div>`; return; }
      el.innerHTML = `<div class="page"><div class="page-head"><div><h1>مركز البيانات والتخزين</h1><p>مساحة قاعدة البيانات ومن يستهلكها، وحصتك اليومية، والنسخ الاحتياطي، وتنظيف السجلات، وفحص سلامة البيانات</p></div></div><div class="tabs" id="dcTabs"></div><div id="dcBody"></div></div>`;
      el.onclick = e => this.click(e); this.draw();
    },
    tabs: [["storage", "التخزين"], ["users", "حسب المستخدم"], ["quota", "الحصة اليومية"], ["backup", "النسخ الاحتياطي"], ["logs", "تفريغ السجلات"], ["issues", "كشف المشاكل"], ["months", "إقفال الأشهر", "featMonthLock"], ["test", "الاختبار والتجربة"]],
    draw() { $("#dcTabs", this.el).innerHTML = this.tabs.filter(t => !t[2] || A.feat(t[2])).map(([k, l]) => `<button class="tab ${this.tab === k ? "on" : ""}" data-t="${k}">${l}</button>`).join(""); const f = this["t_" + this.tab]; $("#dcBody", this.el).innerHTML = '<div class="card">' + H.skeleton(3) + "</div>"; f.call(this); },
    body(html) { const b = $("#dcBody", this.el); if (b) b.innerHTML = html; },
    update() { if (this.tab === "months") this.t_months(); },
    async click(e) {
      const b = e.target.closest("[data-t],[data-a]"); if (!b) return; if (b.dataset.t) { this.tab = b.dataset.t; return this.draw(); }
      const a = b.dataset.a, id = b.dataset.id;
      if (a === "recount") { this.cache.storage = null; return this.t_storage(); } if (a === "usersCalc") return this.t_users(true);
      if (a === "flush") { await A.flushUsage(); return this.t_quota(); } if (a === "exp") return this.exportColl(b.dataset.c, b.dataset.f); if (a === "expall") return this.exportAll();
      if (a === "demoGen") return this.demoGen(); if (a === "demoDel") return this.demoDel(); if (a === "selftest") return this.selfTest(); if (a === "copyrep") return this.copyReport(); if (a === "clearerr") { localStorage.removeItem("hn_errlog"); return this.t_test(); } if (a === "preview") return this.logPreview(); if (a === "purge") return this.logPurge();
      if (a === "scan") return this.scan(false); if (a === "deep") return this.scan(true); if (a === "fixyear") { await A.fixYears(); A.toast("تم تثبيت السنة", { type: "ok" }); return this.scan(this.deep); }
      if (a === "merge") return this.mergeDialog(id); if (a === "link") return this.linkDialog(id); if (a === "orphanTrash") return this.orphanTrash(id); if (a === "stampDeep") return this.stampDeep();
      if (a === "lock") { const m = b.dataset.m, on = b.dataset.on === "1"; if (await A.confirm({ title: on ? "إقفال الشهر" : "فتح الشهر", icon: "lock", danger: false, text: on ? `بعد إقفال <b>${esc(A.fmtMonth(m))}</b> لن يستطيع أي موظف إضافة أو تعديل أو حذف دفعاته وديونه. أنت وحدك تستطيع.` : `سيستطيع الموظفون تعديل سجلات <b>${esc(A.fmtMonth(m))}</b> من جديد.`, ok: on ? "أقفل الشهر" : "افتح الشهر" })) { A.setLock(m, on); A.toast(on ? "تم إقفال الشهر" : "تم فتح الشهر", { type: "ok" }); } }
    },

    /* ---- 1) التخزين ---- */
    async t_storage() {
      if (this.cache.storage) return this.renderStorage(this.cache.storage);
      try {
        const rows = await Promise.all(COLL.map(async ([k, l, i]) => { let n = 0, avg = 0; try { n = await A.countDocs(k); } catch (e) { n = -1; } if (n > 0) { try { const sm = await A.col(k).limit(20).get(); A.usage.read(sm.size); const bs = sm.docs.map(d => A.estimateDocBytes(k, d.id, d.data())); avg = bs.length ? bs.reduce((x, y) => x + y, 0) / bs.length : 0; } catch (e) { } } return { k, l, i, n, avg, bytes: Math.max(0, n) * avg }; }));
        this.cache.storage = rows; this.renderStorage(rows);
      } catch (e) { this.body(`<div class="card">${H.empty("alert", "تعذّر حساب التخزين", esc(e.message || ""))}</div>`); }
    },
    renderStorage(rows) {
      const total = A.sum(rows, r => r.bytes), pct = Math.min(100, total / GIB * 100), first = S.allCustomers.map(c => +(A.toDate(c.createdAt) || Date.now())).reduce((a, b) => Math.min(a, b), Date.now()), months = Math.max(3, (Date.now() - first) / 2592000000), perYear = total / months * 12, years = perYear > 0 ? (GIB - total) / perYear : 99;
      this.body(`<div class="kpis"><div class="kpi" style="--k:#818cf8"><div class="k-ico">${ic("db")}</div><div class="k-val num" style="font-size:26px">${mb(total)}</div><div class="k-lbl">المساحة المستخدمة (تقدير)</div><div class="k-sub">من 1 جيجا مجانية</div></div><div class="kpi" style="--k:#34d399"><div class="k-ico">${ic("chart")}</div><div class="k-val num" style="font-size:26px">${pct.toFixed(1)}%</div><div class="k-lbl">من الحصة المجانية</div></div><div class="kpi" style="--k:#fbbf24"><div class="k-ico">${ic("trend")}</div><div class="k-val num" style="font-size:26px">${mb(perYear)}</div><div class="k-lbl">نمو سنوي متوقّع</div></div><div class="kpi" style="--k:#22d3ee"><div class="k-ico">${ic("calendar")}</div><div class="k-val num" style="font-size:26px">${years > 50 ? "50+" : years.toFixed(1)}</div><div class="k-lbl">سنوات حتى الامتلاء</div></div></div>
        <div class="card" style="margin-bottom:16px"><div class="progress"><i style="width:${Math.max(1, pct)}%"></i></div><p class="faint" style="font-size:12.5px;margin-top:10px">التقدير يشمل الفهارس التلقائية (وهي الجزء الأكبر من المساحة). الرقم الرسمي في <b>Firebase Console ← Firestore ← Usage</b>.</p></div>
        <div class="card flush"><div style="padding:20px 20px 0"><div class="card-head"><h3>المساحة حسب المجال</h3><button class="btn sm btn-soft" data-a="recount">${ic("refresh", "sm")} إعادة الحساب</button></div></div><div class="table-wrap to-cards"><table class="tbl"><thead><tr><th>المجال</th><th>عدد السجلات</th><th>متوسط السجل</th><th>المساحة</th><th style="width:30%">النسبة</th></tr></thead><tbody>${rows.slice().sort((a, b) => b.bytes - a.bytes).map(r => `<tr><td class="first"><div class="row" style="gap:10px"><span class="icon-btn sm" style="background:var(--surface-2)">${ic(r.i, "sm")}</span><b>${esc(r.l)}</b></div></td><td data-l="العدد"><span class="num">${r.n < 0 ? "—" : A.num(r.n)}</span></td><td data-l="المتوسط"><span class="num">${r.avg ? mb(r.avg) : "—"}</span></td><td data-l="المساحة"><b class="num">${mb(r.bytes)}</b></td><td data-l="النسبة"><div class="progress"><i style="width:${total ? Math.max(1, r.bytes / total * 100) : 0}%"></i></div></td></tr>`).join("")}</tbody></table></div></div>`);
    },

    /* ---- 2) حسب المستخدم ---- */
    async t_users(run) {
      if (!run && !this.cache.users) return this.body(`<div class="card">${H.empty("users", "المساحة حسب المستخدم", "يحسب كم سجلاً أنشأ كل موظف وحجمه التقديري (يستخدم بضع قراءات تجميعية فقط)", `<button class="btn btn-primary" data-a="usersCalc">${ic("chart")} احسب الآن</button>`)}</div>`);
      if (run) { this.body(`<div class="card">${H.skeleton(3)}</div>`); try { const st = this.cache.storage || await (async () => { this.cache.storage = null; await this.t_storage(); return this.cache.storage; })(), avg = Object.fromEntries((st || []).map(r => [r.k, r.avg || 3500])); const rows = await Promise.all(S.profiles.map(async p => { const [c, pa, d, l] = await Promise.all([["customers", "by"], ["payments", "by"], ["debts", "by"], ["logs", "uid"]].map(([k, f]) => A.countDocs(k, [[f, "==", p.id]]).catch(() => 0))); return { p, c, pa, d, l, bytes: c * (avg.customers || 2800) + pa * (avg.payments || 3900) + d * (avg.debts || 3500) + l * (avg.logs || 3200) }; })); this.cache.users = rows; } catch (e) { return this.body(`<div class="card">${H.empty("alert", "تعذّر الحساب", esc(e.message || ""))}</div>`); } }
      const rows = this.cache.users, tot = A.sum(rows, r => r.bytes);
      this.body(`<div class="card flush"><div style="padding:20px 20px 0"><div class="card-head"><h3>ما أنشأه كل حساب</h3><button class="btn sm btn-soft" data-a="usersCalc">${ic("refresh", "sm")} إعادة الحساب</button></div></div><div class="table-wrap to-cards"><table class="tbl"><thead><tr><th>المستخدم</th><th>زبائن</th><th>دفعات</th><th>ديون</th><th>عمليات سجل</th><th>المساحة التقريبية</th></tr></thead><tbody>${rows.sort((a, b) => b.bytes - a.bytes).map(r => `<tr><td class="first"><div class="cell-user">${A.avatar(r.p.name, "sm")}<div><b>${esc(r.p.name)}</b><small>${A.roleLabel(r.p.role)}</small></div></div></td><td data-l="زبائن"><span class="num">${A.num(r.c)}</span></td><td data-l="دفعات"><span class="num">${A.num(r.pa)}</span></td><td data-l="ديون"><span class="num">${A.num(r.d)}</span></td><td data-l="السجل"><span class="num">${A.num(r.l)}</span></td><td data-l="المساحة"><b class="num">${mb(r.bytes)}</b> <small class="faint">(${tot ? Math.round(r.bytes / tot * 100) : 0}%)</small></td></tr>`).join("")}</tbody></table></div></div>`);
    },

    /* ---- 3) الحصة اليومية ---- */
    async t_quota() {
      const day = A.today(), d7 = (() => { const d = new Date(); d.setDate(d.getDate() - 6); return A.localDay(d); })();
      let docs = []; try { docs = (await A.col("usage").where("date", ">=", d7).get()).docs.map(d => d.data()); } catch (e) { console.error(e); }
      const today = docs.filter(x => x.date === day), sum = (arr, k) => A.sum(arr, x => x[k] || 0), r = sum(today, "reads"), w = sum(today, "writes"), dl = sum(today, "deletes"), snap = A.usage.snap();
      const meter = (l, v, max) => { const p = Math.min(100, v / max * 100); return `<div class="card"><div class="row between"><b>${l}</b><span class="num">${A.num(v)} / ${A.num(max)}</span></div><div class="progress" style="margin-top:10px"><i style="width:${Math.max(1, p)}%;${p > 90 ? "background:var(--bad)" : p > 70 ? "background:var(--warn)" : ""}"></i></div><small class="${p > 90 ? "bad" : p > 70 ? "warn" : "faint"}">${p.toFixed(1)}% من الحد اليومي المجاني${p > 90 ? " — اقتربت جداً!" : p > 70 ? " — انتبه" : ""}</small></div>`; };
      const days = [...new Set(docs.map(x => x.date))].sort(), mx = Math.max(1, ...days.map(d => sum(docs.filter(x => x.date === d), "reads")));
      this.body(`<div class="grid3" style="gap:14px;margin-bottom:16px">${meter("القراءات اليوم", r, QUOTA.reads)}${meter("الكتابات اليوم", w, QUOTA.writes)}${meter("عمليات الحذف اليوم", dl, QUOTA.deletes)}</div>
        <p class="faint" style="font-size:12.5px;margin-bottom:14px">الأرقام <b>تقديرية</b>: يحسبها كل جهاز ويرسلها كل 5 دقائق. قد تختلف قليلاً عن فاتورة Firebase (قراءات القواعد وإعادة الاتصال). الرسمي: <a class="link" href="https://console.firebase.google.com/project/${esc(window.FIREBASE_CONFIG.projectId)}/firestore/databases/-default-/usage" target="_blank" rel="noopener">Firebase ← Usage ↗</a></p>
        <div class="grid-dash two" style="align-items:start"><div class="card flush"><div style="padding:20px 20px 0"><div class="card-head"><h3>استهلاك اليوم حسب المستخدم</h3><button class="btn sm btn-soft" data-a="flush">${ic("refresh", "sm")} تحديث الآن</button></div></div>${today.length ? `<div class="table-wrap to-cards"><table class="tbl"><thead><tr><th>المستخدم</th><th>قراءات</th><th>كتابات</th><th>حذف</th></tr></thead><tbody>${today.sort((a, b) => (b.reads || 0) - (a.reads || 0)).map(x => `<tr><td class="first"><b>${esc(x.name || "")}</b></td><td data-l="قراءات"><span class="num">${A.num(x.reads || 0)}</span></td><td data-l="كتابات"><span class="num">${A.num(x.writes || 0)}</span></td><td data-l="حذف"><span class="num">${A.num(x.deletes || 0)}</span></td></tr>`).join("")}</tbody></table></div>` : H.empty("chart", "لا بيانات بعد", "تظهر بعد أن تُرسل الأجهزة أرقامها (كل 5 دقائق)")}</div>
        <div class="card"><div class="card-head"><h3>القراءات آخر 7 أيام</h3></div>${days.length ? `<div class="hchart" style="grid-template-columns:repeat(${days.length},1fr)">${days.map(d => { const v = sum(docs.filter(x => x.date === d), "reads"); return `<div class="hc"><i style="height:${Math.max(4, v / mx * 100)}%" title="${A.fmtDate(d)}: ${A.num(v)}"></i><span>${d.slice(8)}</span></div>`; }).join("")}</div>` : H.empty("chart", "لا بيانات")}<p class="faint" style="font-size:12.5px;margin-top:12px">جلستك الحالية: ${A.num(snap.r)} قراءة • ${A.num(snap.w)} كتابة • ${A.num(snap.d)} حذف</p></div></div>`);
    },

    /* ---- 4) النسخ الاحتياطي ---- */
    t_backup() {
      this.body(`<div class="card" style="margin-bottom:16px"><div class="card-head"><div><h3>نسخة احتياطية كاملة</h3><small>كل المجالات في ملف JSON واحد (يقرأ كل الوثائق ويُحتسب من حصتك)</small></div><button class="btn btn-primary" data-a="expall">${ic("download")} تنزيل النسخة الكاملة</button></div><div id="bkMsg" class="muted" style="font-size:13px"></div></div>
        <div class="card flush"><div style="padding:20px 20px 0"><div class="card-head"><h3>تصدير مجال واحد</h3></div></div><div class="table-wrap to-cards"><table class="tbl"><thead><tr><th>المجال</th><th></th></tr></thead><tbody>${COLL.filter(c => !["usage"].includes(c[0])).map(([k, l, i]) => `<tr><td class="first"><div class="row" style="gap:10px"><span class="icon-btn sm" style="background:var(--surface-2)">${ic(i, "sm")}</span><b>${esc(l)}</b></div></td><td class="act"><button class="btn sm btn-soft" data-a="exp" data-c="${k}" data-f="json">JSON</button> ${["customers", "payments", "debts", "expenses", "logs"].includes(k) ? `<button class="btn sm btn-soft" data-a="exp" data-c="${k}" data-f="csv">Excel (CSV)</button>` : ""}</td></tr>`).join("")}</tbody></table></div></div>`);
    },
    async exportColl(coll, fmt) {
      const msg = $("#bkMsg", this.el); A.toast("جارٍ قراءة البيانات...", { type: "info", ms: 2500 });
      try {
        const rows = A.jsonSafe(await A.fetchAll(coll)), name = `${coll}-${A.today()}`;
        if (fmt === "csv") { const keys = [...new Set(rows.flatMap(r => Object.keys(r).filter(k => typeof r[k] !== "object" || r[k] === null)))]; A.csv(name + ".csv", [keys, ...rows.map(r => keys.map(k => r[k]))]); } else A.download(name + ".json", JSON.stringify(rows, null, 1), "application/json");
        A.toast(`تم تصدير ${rows.length} سجل`, { type: "ok" });
      } catch (e) { A.toast("تعذّر التصدير: " + (e.message || e.code), { type: "bad" }); }
    },
    async exportAll() {
      const msg = $("#bkMsg", this.el), out = { version: window.APP_VERSION, exportedAt: new Date().toISOString(), collections: {} };
      try { for (const [k, l] of COLL.filter(c => c[0] !== "usage")) { if (msg) msg.textContent = `جارٍ قراءة ${l}...`; out.collections[k] = A.jsonSafe(await A.fetchAll(k)); } A.download(`backup-full-${A.today()}.json`, JSON.stringify(out), "application/json"); if (msg) msg.textContent = "تم تنزيل النسخة الكاملة ✔"; A.toast("تم تنزيل النسخة الكاملة", { type: "ok" }); }
      catch (e) { if (msg) msg.innerHTML = `<span class="bad">تعذّر: ${esc(e.message || e.code)}</span>`; }
    },

    /* ---- 5) تفريغ السجلات ---- */
    async t_logs() {
      let n = 0, oldest = "", newest = ""; try { n = await A.countDocs("logs"); const o = await A.col("logs").orderBy("tsClient").limit(1).get(), w = await A.col("logs").orderBy("tsClient", "desc").limit(1).get(); A.usage.read(o.size + w.size); oldest = o.docs[0] ? A.localDay(o.docs[0].data().tsClient) : ""; newest = w.docs[0] ? A.localDay(w.docs[0].data().tsClient) : ""; } catch (e) { console.error(e); }
      let sums = []; try { sums = (await A.col("logSummaries").get()).docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => b.id.localeCompare(a.id)); } catch (e) { }
      this.logsN = n;
      this.body(`<div class="kpis" style="grid-template-columns:repeat(auto-fit,minmax(180px,1fr))"><div class="kpi" style="--k:#818cf8"><div class="k-ico">${ic("activity")}</div><div class="k-val num">${A.num(n)}</div><div class="k-lbl">سجل نشاط</div></div><div class="kpi" style="--k:#22d3ee"><div class="k-ico">${ic("calendar")}</div><div class="k-val num" style="font-size:20px">${oldest ? A.fmtDate(oldest) : "—"}</div><div class="k-lbl">أقدم سجل</div></div><div class="kpi" style="--k:#fbbf24"><div class="k-ico">${ic("db")}</div><div class="k-val num" style="font-size:22px">${mb(n * 3200)}</div><div class="k-lbl">مساحته التقريبية</div></div></div>
        <div class="card" style="margin-bottom:16px"><div class="card-head"><div><h3>تفريغ السجلات القديمة</h3><small>للمدير وحده • لا يمكن لأي موظف حذف السجل</small></div></div>
          <div class="grid2"><div class="field"><label>احتفظ بآخر</label><select class="select" id="lgKeep"><option value="90">3 أشهر</option><option value="180">6 أشهر</option><option value="365" selected>12 شهراً (موصى به)</option><option value="730">24 شهراً</option><option value="0">لا شيء — تفريغ كل السجلات</option></select></div><div class="field"><label>الخيارات</label><div class="stack" style="gap:10px"><label class="check"><input type="checkbox" id="lgSum" checked> احتفظ بملخص شهري لكل موظف قبل الحذف</label><label class="check"><input type="checkbox" id="lgExp"> نزّل نسخة JSON من المحذوف (اختياري)</label></div></div></div>
          <button class="btn btn-soft" data-a="preview">${ic("search")} احسب ما سيُحذف</button><div id="lgPrev" class="muted" style="margin:14px 0;font-size:14px"></div>
          <div id="lgConfirmBox" class="hide"><div class="field"><label>للتأكيد اكتب <b id="lgWord">تفريغ</b></label><input class="input" id="lgConfirm" autocomplete="off" placeholder="تفريغ"></div><button class="btn btn-danger" data-a="purge" id="lgGo" disabled>${ic("trash")} تفريغ السجلات الآن</button><div id="lgProg" class="muted" style="margin-top:10px"></div></div></div>
        <div class="card flush"><div style="padding:20px 20px 0"><div class="card-head"><h3>الملخصات الشهرية المحفوظة</h3></div></div>${sums.length ? `<div class="table-wrap to-cards"><table class="tbl"><thead><tr><th>الشهر</th><th>الموظف</th><th>عمليات</th><th>دفعات</th><th>تعديل/حذف دفعات</th><th>المحصَّل (من السجل)</th></tr></thead><tbody>${sums.flatMap(m => Object.entries(m.users || {}).map(([uid, u]) => `<tr><td class="first"><b>${esc(m.id)}</b></td><td data-l="الموظف">${esc(u.name || uid)}</td><td data-l="عمليات"><span class="num">${u.total || 0}</span></td><td data-l="دفعات"><span class="num">${u.pay || 0}</span></td><td data-l="تعديل/حذف"><span class="num">${(u.payEdit || 0)} / ${(u.payDel || 0)}</span></td><td data-l="المحصَّل">${A.mm(u.collected || {})}</td></tr>`)).join("")}</tbody></table></div>` : H.empty("file", "لا ملخصات بعد", "تُحفظ تلقائياً عند تفريغ السجلات إن فعّلت الخيار")}</div>`);
      const keep = $("#lgKeep", this.el), conf = $("#lgConfirm", this.el), go = $("#lgGo", this.el); const word = () => (keep.value === "0" ? "حذف كل السجلات" : "تفريغ");
      keep.onchange = () => { $("#lgPrev", this.el).textContent = ""; $("#lgConfirmBox", this.el).classList.add("hide"); }; conf.oninput = () => { go.disabled = conf.value.trim() !== word(); };
      this.word = word;
    },
    cutoff() { const k = Number($("#lgKeep", this.el).value); return k === 0 ? Date.now() + 1000 : Date.now() - k * 86400000; },
    async logPreview() {
      const box = $("#lgPrev", this.el); box.textContent = "جارٍ الحساب..."; try { const cut = this.cutoff(), n = await A.countDocs("logs", [["tsClient", "<", cut]]);
        $("#lgWord", this.el).textContent = this.word(); $("#lgConfirm", this.el).placeholder = this.word();
        box.innerHTML = n ? `سيُحذف <b class="bad num">${A.num(n)}</b> سجل (أقدم من <b>${A.fmtDate(A.localDay(cut))}</b>) وتتحرر مساحة تقارب <b>${mb(n * 3200)}</b>. ${n > 15000 ? '<br><span class="warn">⚠ العدد كبير: حد الحذف اليومي المجاني 20 ألف، فقد تُقسَّم العملية على يومين.</span>' : ""}` : "لا توجد سجلات أقدم من هذا التاريخ — لا شيء يُحذف.";
        $("#lgConfirmBox", this.el).classList.toggle("hide", !n); this.toPurge = n; } catch (e) { box.innerHTML = `<span class="bad">تعذّر الحساب: ${esc(e.message || e.code)}</span>`; }
    },
    async logPurge() {
      const prog = $("#lgProg", this.el), go = $("#lgGo", this.el), cut = this.cutoff(), sum = $("#lgSum", this.el).checked, exp = $("#lgExp", this.el).checked; go.disabled = true;
      try {
        if (exp) { prog.textContent = "جارٍ تجهيز النسخة..."; const s = await A.col("logs").where("tsClient", "<", cut).orderBy("tsClient").get(); A.usage.read(s.size); A.download(`logs-before-${A.localDay(cut)}.json`, JSON.stringify(A.jsonSafe(s.docs.map(d => ({ id: d.id, ...d.data() }))), null, 1), "application/json"); }
        const n = await A.purgeLogs({ cutoffMs: cut, summary: sum, onProgress: k => { prog.textContent = `جارٍ الحذف... ${A.num(k)} سجل`; } });
        prog.innerHTML = `<span class="ok">✔ تم حذف ${A.num(n)} سجل</span>`; A.toast(`تم تفريغ ${A.num(n)} سجل`, { type: "ok", title: "✔ تم" }); setTimeout(() => this.t_logs(), 800);
      } catch (e) { go.disabled = false; prog.innerHTML = `<span class="bad">فشل: ${esc(e.message || e.code)}</span>`; }
    },

    /* ---- 6) كشف المشاكل ---- */
    t_issues() {
      this.body(`<div class="card">${H.empty("shield", "فحص سلامة البيانات", "الفحص السريع يعمل على البيانات المحمّلة (مجاني). الفحص العميق يقرأ كل الدفعات والديون في كل السنوات ويستهلك قراءات بعددها.", `<div class="row wrap" style="justify-content:center"><button class="btn btn-primary" data-a="scan">${ic("search")} فحص سريع</button><button class="btn btn-soft" data-a="deep">${ic("db")} فحص عميق (كل السنوات)</button></div>`)}</div>`);
    },
    async scan(deep) {
      this.deep = deep; this.body(`<div class="card">${H.skeleton(4)}</div>`);
      let pays = S.allPayments, debts = S.allDebts, reads = 0;
      if (deep) { try { pays = await A.fetchAll("payments"); debts = await A.fetchAll("debts"); reads = pays.length + debts.length; } catch (e) { return this.body(`<div class="card">${H.empty("alert", "تعذّر الفحص العميق", esc(e.message || ""))}</div>`); } }
      const cs = S.allCustomers, cm = S.cMap, P = {}; const issues = { dups: [], noYearC: cs.filter(c => !c.year), orphanP: [], orphanD: [], noYearP: [], bad: [] };
      // مكررون داخل السنة: بالاسم العربي أو الإنكليزي أو الهاتف
      const groups = new Map(); const add = (k, c) => { if (!k) return; (groups.get(k) || groups.set(k, new Set()).get(k)).add(c); };
      cs.forEach(c => { add(c._y + "|n|" + A.normName(c.name), c); if (c.nameEn) add(c._y + "|e|" + A.normName(c.nameEn), c); const ph = String(c.phone || "").replace(/\D/g, ""); if (ph.length >= 8) add(c._y + "|p|" + ph.slice(-9), c); });
      const seen = new Set(); groups.forEach(set => { if (set.size < 2) return; const ids = [...set].map(c => c.id).sort(), key = ids.join(","); if (seen.has(key)) return; seen.add(key); issues.dups.push([...set]); });
      pays.forEach(p => { if (!cm[p.customerId]) issues.orphanP.push(p); else if (!p.year) issues.noYearP.push(p); if (!(Number(p.amount) > 0) || !p.date || !A.CUR[p.currency || A.defCur()]) issues.bad.push({ t: "دفعة", id: p.id, why: !(Number(p.amount) > 0) ? "مبلغ غير صالح" : !p.date ? "بلا تاريخ" : "عملة غير معروفة", name: p.customerName }); });
      debts.forEach(d => { if (!cm[d.customerId]) issues.orphanD.push(d); else if (!d.year) issues.noYearP.push(d); if ((Number(d.paid) || 0) > (Number(d.amount) || 0) + 0.0001) issues.bad.push({ t: "دين", id: d.id, why: "المسدّد أكبر من المبلغ", name: d.customerName }); });
      cs.forEach(c => { if (!String(c.name || "").trim()) issues.bad.push({ t: "زبون", id: c.id, why: "بلا اسم", name: "" }); });
      this.issues = issues; const total = issues.dups.length + issues.noYearC.length + issues.orphanP.length + issues.orphanD.length + issues.noYearP.length + issues.bad.length;
      const sec = (title, n, body, cls) => `<div class="card" style="margin-bottom:14px"><div class="card-head"><h3>${title} <span class="badge ${n ? cls || "warn" : "ok"}">${n || "سليم ✔"}</span></h3></div>${n ? body : ""}</div>`;
      this.body(`<div class="row between wrap" style="margin-bottom:14px"><b>${total ? `⚠ ${total} مشكلة` : "✔ لا توجد مشاكل"} <span class="faint" style="font-weight:400">— ${deep ? `فحص عميق (${A.num(reads)} قراءة)` : "فحص سريع"} • ${pays.length} دفعة • ${debts.length} دين • ${cs.length} زبون</span></b><div class="row"><button class="btn sm btn-soft" data-a="scan">فحص سريع</button><button class="btn sm btn-soft" data-a="deep">فحص عميق</button></div></div>
        ${sec("زبائن مكررون", issues.dups.length, issues.dups.slice(0, 40).map((g, i) => `<div class="flag med"><div class="row between wrap" style="gap:10px"><div><b>${g.map(c => esc(c.name)).join(" ≈ ")}</b><br><small class="faint">${g.map(c => `${c._y} • ${S.agg[c.id] ? S.agg[c.id].count : 0} دفعة${c.phone ? " • " + esc(c.phone) : ""}`).join("  |  ")}</small></div><button class="btn sm btn-soft" data-a="merge" data-id="${i}">${ic("users", "sm")} دمج</button></div></div>`).join(""))}
        ${sec("زبائن بلا حقل «السنة»", issues.noYearC.length, `<p class="muted" style="font-size:13.5px;margin-bottom:10px">${issues.noYearC.length} زبون — بدونها قد لا تظهر دفعاتهم. <button class="btn sm btn-ok" data-a="fixyear">${ic("check", "sm")} ثبّت السنة تلقائياً</button></p>`)}
        ${sec("دفعات أو ديون بلا حقل «السنة»", issues.noYearP.length, `<p class="muted" style="font-size:13.5px;margin-bottom:10px">${issues.noYearP.length} سجل لن تعرضه الصفحات الرئيسية. <button class="btn sm btn-ok" data-a="stampDeep">${ic("check", "sm")} ثبّت السنة لها</button></p>`)}
        ${sec("دفعات يتيمة (بلا زبون)", issues.orphanP.length, issues.orphanP.slice(0, 50).map(p => `<div class="flag high"><div class="row between wrap" style="gap:10px"><div><b>${esc(A.moneyT(p.amount, A.curOf(p)))} • ${A.fmtDate(p.date)}</b><br><small class="faint">كان للزبون «${esc(p.customerName || "؟")}» — سجّلها ${esc(p.byName || "—")}</small></div><div class="row"><button class="btn sm btn-soft" data-a="link" data-id="p:${p.id}">ربط بزبون</button><button class="btn sm btn-danger" data-a="orphanTrash" data-id="p:${p.id}">للسلة</button></div></div></div>`).join(""), "bad")}
        ${sec("ديون يتيمة (بلا زبون)", issues.orphanD.length, issues.orphanD.slice(0, 50).map(d => `<div class="flag high"><div class="row between wrap" style="gap:10px"><div><b>${esc(d.title)} • ${esc(A.moneyT(d.amount, A.curOf(d)))}</b><br><small class="faint">كان للزبون «${esc(d.customerName || "؟")}»</small></div><div class="row"><button class="btn sm btn-soft" data-a="link" data-id="d:${d.id}">ربط بزبون</button><button class="btn sm btn-danger" data-a="orphanTrash" data-id="d:${d.id}">للسلة</button></div></div></div>`).join(""), "bad")}
        ${sec("بيانات غير صالحة", issues.bad.length, `<div class="table-wrap"><table class="tbl"><tbody>${issues.bad.slice(0, 60).map(x => `<tr><td>${x.t}</td><td>${esc(x.name || "—")}</td><td class="bad">${x.why}</td></tr>`).join("")}</tbody></table></div>`)}`);
    },
    mergeDialog(i) {
      const g = this.issues.dups[Number(i)]; if (!g) return; let primary = g.slice().sort((a, b) => (S.agg[b.id] ? S.agg[b.id].count : 0) - (S.agg[a.id] ? S.agg[a.id].count : 0))[0].id;
      const m = A.modal({ title: "دمج زبائن مكررين", body: `<p class="muted" style="font-size:14px;margin-bottom:12px">اختر الزبون <b>الأساسي</b>. تُنقل دفعات وديون الباقين إليه، وتُنقل نسخهم لسلة المحذوفات (يمكنك استعادتهم).</p>${g.map(c => `<label class="row" style="gap:12px;padding:12px;border:1px solid var(--border);border-radius:12px;margin-bottom:8px;cursor:pointer"><input type="radio" name="pri" value="${c.id}" ${c.id === primary ? "checked" : ""} style="accent-color:var(--brand-1);width:18px;height:18px"><div><b>${esc(c.name)}</b><br><small class="faint">${c._y} • ${S.agg[c.id] ? S.agg[c.id].count : 0} دفعة${c.phone ? " • " + esc(c.phone) : ""}</small></div></label>`).join("")}`, footer: `<button class="btn btn-soft" data-x2>إلغاء</button><button class="btn btn-primary" id="mgGo">${ic("check")} دمج</button>` });
      $("[data-x2]", m.el).onclick = m.close;
      $("#mgGo", m.el).onclick = async ev => { ev.currentTarget.disabled = true; const pri = (m.el.querySelector("input[name=pri]:checked") || {}).value; try { const n = await A.mergeCustomers(pri, g.map(c => c.id)); m.close(); A.toast(`تم دمج ${n} زبون`, { type: "ok", title: "✔ تم" }); setTimeout(() => this.scan(this.deep), 900); } catch (e) { ev.currentTarget.disabled = false; A.toast(e.message || "تعذّر الدمج", { type: "bad" }); } };
    },
    findOrphan(key) { const [t, id] = key.split(":"); return { t, id, doc: (t === "p" ? this.issues.orphanP : this.issues.orphanD).find(x => x.id === id) }; },
    linkDialog(key) {
      const o = this.findOrphan(key); if (!o.doc) return;
      const m = A.modal({ title: "ربط السجل بزبون", body: `<form id="lkF">${H.pickerHtml("customerId", "")}</form>`, footer: `<button class="btn btn-soft" data-x2>إلغاء</button><button class="btn btn-primary" id="lkGo">${ic("check")} ربط</button>` }); H.bindPicker($("#lkF", m.el)); $("[data-x2]", m.el).onclick = m.close;
      $("#lkGo", m.el).onclick = () => { const cid = $("#lkF", m.el).customerId.value, c = S.cMap[cid]; if (!c) return A.toast("اختر الزبون من القائمة", { type: "warn" }); A.write(b => b.update(A.col(o.t === "p" ? "payments" : "debts").doc(o.id), { customerId: cid, customerName: c.name, year: c._y }), { action: "data.fix", entity: "system", entityId: o.id, summary: `ربط سجل يتيم بالزبون «${c.name}»`, customerId: cid, customerName: c.name, uid: S.user.uid, userName: S.me.name, userEmail: S.user.email, ts: A.FV().serverTimestamp(), tsClient: Date.now() }); m.close(); A.toast("تم الربط", { type: "ok" }); setTimeout(() => this.scan(this.deep), 900); };
    },
    async orphanTrash(key) {
      const o = this.findOrphan(key); if (!o.doc) return; if (!(await A.confirm({ title: "نقل للسلة", text: "سيُنقل هذا السجل اليتيم لسلة المحذوفات." }))) return;
      const d = { ...o.doc }; delete d.id; delete d._y; const tr = A.col("trash").doc();
      A.write(b => { b.delete(A.col(o.t === "p" ? "payments" : "debts").doc(o.id)); b.set(tr, { type: o.t === "p" ? "payment" : "debt", origId: o.id, label: `سجل يتيم ${A.moneyT(d.amount, A.curOf(d))}`, customerId: d.customerId || "", customerName: d.customerName || "", data: d, children: null, year: S.year, deletedBy: S.user.uid, deletedByName: S.me.name, deletedAt: A.FV().serverTimestamp(), tsClient: Date.now() }); }, { action: "data.fix", entity: "system", entityId: o.id, summary: "نقل سجل يتيم للسلة", customerId: "", customerName: "", uid: S.user.uid, userName: S.me.name, userEmail: S.user.email, ts: A.FV().serverTimestamp(), tsClient: Date.now() });
      A.toast("نُقل للسلة", { type: "ok" }); setTimeout(() => this.scan(this.deep), 900);
    },
    async stampDeep() {
      const list = this.issues.noYearP; if (!list.length) return; let n = 0;
      try { for (let i = 0; i < list.length; i += 400) { const b = A.batch(); list.slice(i, i + 400).forEach(x => { const c = S.cMap[x.customerId]; if (!c) return; b.update(A.col(x.paid !== undefined || x.title ? "debts" : "payments").doc(x.id), { year: c._y }); n++; }); await b.commit(); } A.toast(`تم تثبيت السنة لـ ${n} سجل`, { type: "ok" }); setTimeout(() => this.scan(true), 900); } catch (e) { A.toast("تعذّر: " + (e.message || e.code), { type: "bad" }); }
    },

    /* ---- 7) إقفال الأشهر ---- */
    /* ---- 8) الاختبار والبيانات التجريبية ---- */
    CHECKS: [
      ["الدخول والصلاحيات", ["سجّل الدخول بحساب موظف محدود: تأكد أنه لا يرى التقارير والمستخدمين ولا يستطيع حذف دفعة", "سجّل الدخول بحساب مراقب: يقرأ فقط ولا يرى أزرار الإضافة", "من «المستخدمون» غيّر صلاحيات موظف وتأكد أنها تُطبَّق فوراً بعد إعادة الدخول", "جرّب «إنهاء الجلسة» لموظف وهو داخل من جهاز آخر: يخرج خلال ثوانٍ"]],
      ["الزبائن", ["أضف زبوناً باسمين وهاتف ثم تأكد أن تكرار الاسم يُمنع", "ابحث بالاسم والهاتف، وجرّب الفلاتر (مدفوع/متأخر/مديون)", "عدّل زبوناً ثم احذفه وتأكد أنه في سلة المحذوفات واستعده"]],
      ["الدفعات والفواتير", ["سجّل دفعة بدولار، ودفعة بليرة تركية، ودفعة مشتركة بعملتين", "طريقة الدفع: نقداً ثم شام كاش", "افتح الإيصال واطبعه (A4 ثم 80mm) وأرسله واتساب", "عدّل مبلغ دفعة وتأكد من ظهور التعديل في «مراقبة الموظفين»"]],
      ["الديون", ["سجّل ديناً بكبل، ثم سدّد جزءاً ثم الباقي", "احذف ديناً واستعده من السلة"]],
      ["المنتهون والمتراجعون", ["اضبط «يوم التجديد» لزبون على الغد وتأكد من ظهوره في «المنتهون قريباً»", "أرسل تذكيراً واتساب وتأكد من تسجيله، ثم جرّب التذكير المتسلسل", "زبون بلا دفع شهرين: يظهر في «المتراجعون» مع رسالة الاستعادة"]],
      ["المصاريف والتقارير", ["سجّل مصروفاً وتأكد من صافي الربح في التقارير", "جرّب فترات التقارير وتصدير Excel والطباعة", "تقادم الديون وطباعة كشف حساب زبون"]],
      ["مراقبة الموظفين", ["نفّذ بحساب موظف: حذف دفعة وتعديل مبلغ، وراجع التنبيهات عندك", "جرّب «تمت المراجعة»"]],
      ["الهاتف وبدون إنترنت", ["افتح الموقع من الهاتف وثبّته كتطبيق", "شغّل وضع الطيران وسجّل دفعة ثم أعد الإنترنت وتأكد من وصولها لجهاز آخر", "جرّب الوضع الداكن والفاتح"]]
    ],
    async t_test() {
      const cnt = await A.demoCounts().catch(() => ({})), tot = (cnt.customers || 0) + (cnt.payments || 0) + (cnt.debts || 0) + (cnt.expenses || 0), done = (() => { try { return JSON.parse(localStorage.getItem("hn_checks") || "{}"); } catch (e) { return {}; } })(), L = A.errs();
      this.body(`<div class="card" style="margin-bottom:16px"><div class="card-head"><div><h3>1) بيانات تجريبية</h3><small>تُنشأ على قاعدتك الحقيقية بعلامة «تجريبي» وتُحذف كلها بزر واحد — لتجرّب كل الميزات قبل السنة الجديدة</small></div><span class="badge ${tot ? "warn" : "ok"}">${tot ? `موجود ${A.num(cnt.customers || 0)} زبون • ${A.num(cnt.payments || 0)} دفعة` : "لا بيانات تجريبية"}</span></div>
        <div class="grid3"><div class="field"><label>عدد الزبائن</label><select class="select" id="dgC"><option value="20">20 (سريع)</option><option value="50" selected>50</option><option value="150">150</option><option value="300">300</option><option value="900">900 (اختبار الحمل)</option></select></div><div class="field"><label>الأشهر</label><select class="select" id="dgM"><option value="3">3 أشهر</option><option value="6" selected>6 أشهر</option><option value="12">12 شهراً</option></select></div><div class="field"><label>إضافات</label><div class="stack" style="gap:8px"><label class="check"><input type="checkbox" id="dgD" checked> ديون وتسديد جزئي</label><label class="check"><input type="checkbox" id="dgE" checked> مصاريف</label></div></div></div>
        <div id="dgEst" class="muted" style="font-size:13px;margin-bottom:12px"></div>
        <div class="row wrap"><button class="btn btn-primary" data-a="demoGen">${ic("plus")} إنشاء بيانات تجريبية</button><button class="btn btn-danger" data-a="demoDel" ${tot ? "" : "disabled"}>${ic("trash")} حذف كل البيانات التجريبية</button></div><div id="dgMsg" class="muted" style="margin-top:12px;font-size:13.5px"></div></div>
        <div class="card" style="margin-bottom:16px"><div class="card-head"><div><h3>2) الفحص الذاتي الحيّ</h3><small>ينفّذ عمليات حقيقية (زبون، دفعة، مشتركة، دين، مصروف، سلة، سجل...) ويتأكد من القواعد والتزامن ثم ينظّف نفسه</small></div><button class="btn btn-primary" data-a="selftest">${ic("check")} شغّل الفحص</button></div><div id="stRes"><p class="faint" style="font-size:13px">لم يُشغَّل بعد. أفضل وقت: بعد نشر القواعد الجديدة.</p></div></div>
        <div class="card" style="margin-bottom:16px"><div class="card-head"><div><h3>3) تقرير الأخطاء</h3><small>أي خطأ يحدث في هذا الجهاز يُسجَّل هنا — انسخ التقرير وأرسله لي</small></div><div class="row wrap"><button class="btn btn-soft" data-a="copyrep">${ic("copy")} نسخ التقرير</button><button class="btn btn-ghost" data-a="clearerr">مسح</button></div></div>${L.length ? `<div class="table-wrap"><table class="tbl"><tbody>${L.slice(0, 15).map(e => `<tr><td class="num" style="white-space:nowrap">${new Date(e.at).toLocaleTimeString("ar")}</td><td><span class="badge bad">${esc(e.src)}</span></td><td>${esc(e.msg)} ${e.code ? `<small class="faint">(${esc(e.code)})</small>` : ""}</td></tr>`).join("")}</tbody></table></div>` : '<p class="ok" style="font-size:14px">✔ لا أخطاء مسجّلة في هذا الجهاز</p>'}</div>
        <div class="card"><div class="card-head"><div><h3>4) قائمة اختبار يدوية</h3><small>الأشياء التي لا يستطيع الفحص الذاتي تجربتها (حسابات الموظفين والهاتف ودون إنترنت)</small></div></div>${this.CHECKS.map(([g, items], gi) => `<div style="margin-bottom:14px"><b>${esc(g)}</b>${items.map((t, i) => `<label class="check" style="padding:8px 0;border-bottom:1px solid var(--border)"><input type="checkbox" data-ck="${gi}.${i}" ${done[gi + "." + i] ? "checked" : ""}> <span style="${done[gi + "." + i] ? "text-decoration:line-through;opacity:.6" : ""}">${esc(t)}</span></label>`).join("")}</div>`).join("")}</div>`);
      const est = () => { const n = Number($("#dgC", this.el).value), m = Number($("#dgM", this.el).value), w = Math.round(n * m * .85 + n + n * .15 + 8); $("#dgEst", this.el).innerHTML = `يتوقع نحو <b class="num">${A.num(w)}</b> عملية كتابة (${(w / 200).toFixed(0)}% من حد الكتابة اليومي المجاني 20 ألف)${w > 12000 ? ' <span class="warn">— كبير: نفّذه مرة واحدة فقط وأنت على خطة Blaze</span>' : ""}.`; };
      $("#dgC", this.el).onchange = est; $("#dgM", this.el).onchange = est; est();
      this.el.onchange = e => { const k = e.target.dataset && e.target.dataset.ck; if (!k) return; const d = (() => { try { return JSON.parse(localStorage.getItem("hn_checks") || "{}"); } catch (x) { return {}; } })(); d[k] = e.target.checked; localStorage.setItem("hn_checks", JSON.stringify(d)); const sp = e.target.nextElementSibling; if (sp) { sp.style.textDecoration = e.target.checked ? "line-through" : ""; sp.style.opacity = e.target.checked ? ".6" : ""; } };
    },
    async demoGen() {
      const msg = $("#dgMsg", this.el), n = Number($("#dgC", this.el).value), m = Number($("#dgM", this.el).value); if (n >= 900 && !(await A.confirm({ title: "اختبار الحمل (900 زبون)", icon: "alert", danger: false, text: "سيكتب نحو 9 آلاف سجل (نحو نصف حد الكتابة اليومي المجاني). مناسب لمرة واحدة. هل تتابع؟", ok: "تابع" }))) return;
      const btn = $('[data-a="demoGen"]', this.el); btn.disabled = true; try { const r = await A.seedDemoData({ customers: n, months: m, debts: $("#dgD", this.el).checked, expenses: $("#dgE", this.el).checked, onProgress: (k, t) => { msg.textContent = `جارٍ الكتابة... ${A.num(k)} / ${A.num(t)}`; } }); A.toast(`تم إنشاء ${A.num(r.customers)} زبون و${A.num(r.payments)} دفعة تجريبية`, { type: "ok", title: "✔ جاهز للتجربة", ms: 6000 }); this.cache = {}; setTimeout(() => this.t_test(), 600); }
      catch (e) { btn.disabled = false; msg.innerHTML = `<span class="bad">فشل: ${esc(e.message || e.code)}</span>`; A.logError("demoGen", e); }
    },
    async demoDel() {
      if (!(await A.confirm({ title: "حذف البيانات التجريبية", text: "سيُحذف كل ما أُنشئ بعلامة «تجريبي» (زبائن ودفعات وديون ومصاريف). بياناتك الحقيقية لا تُمَس.", ok: "احذف التجريبي" }))) return;
      const msg = $("#dgMsg", this.el); try { const n = await A.purgeDemoData(k => { msg.textContent = `جارٍ الحذف... ${A.num(k)}`; }); A.toast(`تم حذف ${A.num(n)} سجل تجريبي`, { type: "ok" }); this.cache = {}; setTimeout(() => this.t_test(), 600); } catch (e) { msg.innerHTML = `<span class="bad">فشل: ${esc(e.message || e.code)}</span>`; }
    },
    async selfTest() {
      const box = $("#stRes", this.el), btn = $('[data-a="selftest"]', this.el); btn.disabled = true; box.innerHTML = '<p class="muted">جارٍ التنفيذ...</p>';
      const draw = out => { box.innerHTML = `<div class="table-wrap"><table class="tbl"><tbody>${out.map(r => `<tr><td style="width:36px">${r.ok ? '<span class="ok">✔</span>' : '<span class="bad">✖</span>'}</td><td><b>${esc(r.name)}</b>${r.ok ? (r.note ? ` <small class="faint">${esc(r.note)}</small>` : "") : `<br><span class="bad" style="font-size:13px">${esc(r.err)}</span>`}</td><td class="num faint">${r.ms} ms</td></tr>`).join("")}</tbody></table></div>`; };
      try { const out = await A.selfTest(draw); const bad = out.filter(r => !r.ok).length; draw(out); box.insertAdjacentHTML("afterbegin", `<div class="card" style="margin-bottom:12px;background:${bad ? "var(--bad-bg)" : "var(--ok-bg)"}"><b>${bad ? `✖ فشلت ${bad} خطوة من ${out.length} — انسخ «تقرير الأخطاء» وأرسله لي` : `✔ نجحت كل الخطوات (${out.length}) — القواعد والتزامن تعمل`}</b></div>`); }
      catch (e) { box.innerHTML = `<span class="bad">تعذّر تشغيل الفحص: ${esc(e.message || e)}</span>`; } btn.disabled = false;
    },
    copyReport() { const t = A.errorReport(); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => A.toast("تم نسخ التقرير — الصقه في المحادثة", { type: "ok" })).catch(() => { A.modal({ title: "تقرير النظام", body: `<textarea class="textarea" rows="12" readonly style="font-family:monospace;font-size:12px">${esc(t)}</textarea>` }); }); },

    /* ---- (تابع) إقفال الأشهر ---- */
    t_months() {
      const Y = S.year, now = A.monthKey(), locks = S.locks || {};
      this.body(`<div class="card" style="margin-bottom:16px"><b>ما هو إقفال الشهر؟</b><p class="muted" style="font-size:14px;margin-top:6px">بعد مراجعة حسابات شهر وتسليم صندوقه، تُقفله فلا يستطيع أي موظف إضافة دفعاته وديونه أو تعديلها أو حذفها (تُفرض الحماية في قاعدة البيانات أيضاً). أنت وحدك تستطيع التعديل أو فتح الشهر.</p></div>
        <div class="card flush"><div class="table-wrap to-cards"><table class="tbl"><thead><tr><th>الشهر</th><th>دفعات</th><th>المحصَّل</th><th>الحالة</th><th></th></tr></thead><tbody>${Array.from({ length: 12 }, (_, i) => `${Y}-${String(i + 1).padStart(2, "0")}`).map(m => { const ps = S.payments.filter(p => String(p.date).slice(0, 7) === m), lk = locks[m]; return `<tr><td class="first"><b>${esc(A.fmtMonth(m))}</b>${m === now ? ' <span class="badge info">الحالي</span>' : ""}</td><td data-l="دفعات"><span class="num">${ps.length}</span></td><td data-l="المحصَّل">${A.mm(A.sumBy(ps, p => p.amount))}</td><td data-l="الحالة">${lk ? `<span class="badge bad">${ic("lock", "sm")} مُقفل</span>${lk.byName ? `<br><small class="faint">${esc(lk.byName)}</small>` : ""}` : '<span class="badge ok">مفتوح</span>'}</td><td class="act">${lk ? `<button class="btn sm btn-soft" data-a="lock" data-m="${m}" data-on="0">فتح</button>` : `<button class="btn sm btn-danger" data-a="lock" data-m="${m}" data-on="1">${ic("lock", "sm")} إقفال</button>`}</td></tr>`; }).join("")}</tbody></table></div></div>`);
    }
  };

  /* ═════════════════ الفواتير والطباعة ═════════════════ */
  const LOGO = '<svg viewBox="0 0 24 24"><path d="M5 12.55a11 11 0 0 1 14.08 0M1.42 9a16 16 0 0 1 21.16 0M8.53 16.11a6 6 0 0 1 6.95 0M12 20h.01"/></svg>';
  const paperHead = (title, no, dateTxt) => { const s = S.settings; return `<div class="p-top"></div><div class="p-head"><div class="p-logo"><i>${LOGO}</i><div><h2>${esc(s.companyName)}</h2><small>${esc([s.companyAddress, s.companyPhone].filter(Boolean).join(" • "))}</small></div></div><div class="p-title"><h1>${title}</h1><div>الرقم: <b class="num">${esc(no)}</b></div><div>التاريخ: <b class="num">${esc(dateTxt)}</b></div></div></div>`; };
  const custBox = (c, a) => `<div class="p-box"><h4>بيانات الزبون</h4><b>${esc(c.name)}</b>${c.nameEn ? `<div dir="ltr" style="text-align:start">${esc(c.nameEn)}</div>` : ""}${c.phone ? `<div class="num">${esc(c.phone)}</div>` : ""}${c.address ? `<div>${esc(c.address)}</div>` : ""}</div>`;
  const foot = () => `<div class="p-foot">${esc(S.settings.invoiceFooter || "")}<br><span style="opacity:.7">طُبعت بواسطة ${esc((S.me && S.me.name) || "")} — ${A.fmtDateTime(new Date())}</span></div>`;

  function buildReceipt(c, p, thermal) {
    const a = S.agg[c.id], members = A.groupMembers(p), tot = A.sumBy(members, m => m.amount), receiptNo = members.find(m => m.receipt) ? members.find(m => m.receipt).receipt : p.receipt;
    return `<div class="paper ${thermal ? "thermal" : ""}">${paperHead("إيصال دفع", receiptNo || "—", A.fmtDate(p.date))}
      <div class="p-info">${custBox(c, a)}<div class="p-box"><h4>تفاصيل الاشتراك</h4><b>السرعة: <span class="num">${esc(p.speed || "—")}</span></b><div>مدفوع حتى: <b>${a.paidUntil ? esc(A.fmtMonth(a.paidUntil)) : "—"}</b></div><div>طريقة الدفع: ${METHOD[p.method] || "—"}</div></div></div>
      <table><thead><tr><th>البيان</th><th>الفترة</th><th style="text-align:end">المبلغ</th></tr></thead><tbody>${members.map(m => `<tr><td>اشتراك خدمة الإنترنت${m.speed ? ` — <span class="num">${esc(m.speed)}</span>` : ""}${members.length > 1 ? ` <small style="color:#6b7280">(${esc(A.CUR[A.curOf(m)].name)})</small>` : ""}${m.note ? `<br><small style="color:#6b7280">${esc(m.note)}</small>` : ""}</td><td>${esc(A.fmtMonth(m.period))}${m.months > 1 ? ` + ${m.months - 1} أشهر` : ""}</td><td style="text-align:end"><b class="num">${A.moneyT(m.amount, A.curOf(m))}</b></td></tr>`).join("")}</tbody></table>
      <div class="p-totals"><div class="grand"><span>المبلغ المدفوع</span><span class="num">${esc(A.mmT(tot, " + "))}</span></div>${a.hasDebt ? `<div><span>ديون مفتوحة على الحساب</span><b class="num">${esc(A.mmT(a.openDebt))}</b></div>` : ""}</div>
      <div style="text-align:center"><span class="p-stamp">مدفوع ✔</span></div>
      <div class="p-sign"><div>توقيع المستلم${p.byName ? ` — ${esc(p.byName)}` : ""}</div><div>توقيع الزبون</div></div>${foot()}</div>`;
  }
  function buildStatement(c, o, thermal) {
    const a = S.agg[c.id], [f, t] = o.range, pays = S.allPayments.filter(p => p.customerId === c.id && p.date >= f && p.date <= t).sort((x, y) => x.date.localeCompare(y.date)), total = A.sumBy(pays, p => p.amount);
    const debts = o.debts ? S.allDebts.filter(d => d.customerId === c.id).sort((x, y) => x.date.localeCompare(y.date)) : [], openDebt = A.sumBy(debts, d => d.amount - (d.paid || 0));
    const no = `${S.settings.invoicePrefix || "INV"}-ST-${A.today().replace(/-/g, "").slice(2)}-${c.id.slice(0, 3).toUpperCase()}`;
    return `<div class="paper ${thermal ? "thermal" : ""}">${paperHead("كشف حساب", no, A.fmtDate(A.today()))}
      <div class="p-info">${custBox(c, a)}<div class="p-box"><h4>ملخص الحساب</h4><div>السرعة الحالية: <b class="num">${esc(a.speed || "—")}</b></div><div>الفترة: <b>${o.all ? "كل الفترات" : A.fmtDate(f) + " ← " + A.fmtDate(t)}</b></div><div>مدفوع حتى: <b>${a.paidUntil ? esc(A.fmtMonth(a.paidUntil)) : "—"}</b></div></div></div>
      <div class="p-sec">سجل الدفعات</div>${pays.length ? `<table><thead><tr><th>#</th><th>التاريخ</th><th>عن شهر</th><th>السرعة</th><th class="hide-thermal">الطريقة</th><th class="hide-thermal">الإيصال</th><th style="text-align:end">المبلغ</th></tr></thead><tbody>${pays.map((p, i) => `<tr><td>${i + 1}</td><td class="num">${A.fmtDate(p.date)}</td><td>${esc(A.fmtMonth(p.period))}${p.months > 1 ? ` (${p.months} أشهر)` : ""}</td><td class="num">${esc(p.speed || "—")}</td><td class="hide-thermal">${METHOD[p.method] || "—"}</td><td class="hide-thermal num">${esc(p.receipt || "—")}</td><td style="text-align:end"><b class="num">${A.moneyT(p.amount, A.curOf(p))}</b></td></tr>`).join("")}</tbody></table>` : '<p style="color:#6b7280;padding:10px 0">لا توجد دفعات في هذه الفترة.</p>'}
      ${debts.length ? `<div class="p-sec">الديون (كبل / قطع / أجهزة)</div><table><thead><tr><th>البيان</th><th class="hide-thermal">التاريخ</th><th style="text-align:end">المبلغ</th><th style="text-align:end">المسدّد</th><th style="text-align:end">المتبقي</th></tr></thead><tbody>${debts.map(d => `<tr><td>${esc(d.title)}</td><td class="hide-thermal num">${A.fmtDate(d.date)}</td><td style="text-align:end" class="num">${A.moneyT(d.amount, A.curOf(d))}</td><td style="text-align:end" class="num">${A.moneyT(d.paid || 0, A.curOf(d))}</td><td style="text-align:end"><b class="num">${A.moneyT(d.amount - (d.paid || 0), A.curOf(d))}</b></td></tr>`).join("")}</tbody></table>` : ""}
      <div class="p-totals"><div><span>عدد الدفعات</span><b>${pays.length}</b></div><div><span>إجمالي المدفوع</span><b class="num">${esc(A.mmT(total, " + "))}</b></div>${o.debts ? `<div><span>إجمالي الديون المتبقية</span><b class="num">${esc(A.mmT(openDebt, " + "))}</b></div>` : ""}<div class="grand"><span>${A.hasAmt(openDebt) ? "الرصيد المستحق" : "الرصيد"}</span><span class="num">${A.hasAmt(openDebt) ? esc(A.mmT(openDebt, " + ")) : "لا يوجد مستحقات"}</span></div></div>
      <div style="text-align:center">${A.hasAmt(openDebt) ? '<span class="p-stamp due">مستحقات قائمة</span>' : '<span class="p-stamp">حساب مسدّد ✔</span>'}</div>
      <div class="p-sign"><div>ختم وتوقيع الشركة</div><div>توقيع الزبون</div></div>${foot()}</div>`;
  }

  function doPrint(html, size) {
    const root = $("#printRoot"); root.innerHTML = html;
    let st = $("#pageStyle"); if (!st) { st = document.createElement("style"); st.id = "pageStyle"; document.head.appendChild(st); }
    st.textContent = size === "thermal" ? "@page{size:80mm auto;margin:3mm}" : "@page{size:A4;margin:12mm}";
    const done = () => { root.innerHTML = ""; window.removeEventListener("afterprint", done); }; window.addEventListener("afterprint", done);
    setTimeout(() => window.print(), 120);
  }
  H.printDialog = o => {
    const c = S.cMap[o.customerId]; if (!c) return; const isR = o.mode === "receipt", p = isR ? S.allPayments.find(x => x.id === o.paymentId) : null;
    if (isR && !p) return A.toast("لم يتم العثور على الدفعة", { type: "warn" });
    const y = new Date().getFullYear();
    const m = A.modal({
      title: isR ? "إيصال دفع" : "كشف حساب الزبون", size: "xl",
      body: `<div class="toolbar" style="margin-bottom:14px"><select class="select fit" id="pSize"><option value="a4">ورق A4</option><option value="thermal">إيصال حراري 80mm</option></select>${isR ? "" : `<select class="select fit" id="pRange"><option value="all">كل الفترات</option><option value="${y}">سنة ${y}</option><option value="${y - 1}">سنة ${y - 1}</option><option value="custom">مخصّص</option></select><input class="input fit hide" type="date" id="pFrom"><input class="input fit hide" type="date" id="pTo"><label class="check"><input type="checkbox" id="pDebts" checked> إظهار الديون</label>`}</div><div class="preview-bg"><div id="pPrev"></div></div>`,
      footer: `<button class="btn btn-soft" data-x2>إغلاق</button>${c.phone ? `<button class="btn btn-soft" data-wa>${ic("chat")} واتساب</button>` : ""}<button class="btn btn-primary" data-print>${ic("printer")} طباعة / حفظ PDF</button>`
    });
    const g = id => $("#" + id, m.el); let html = "", size = "a4";
    const render = () => {
      size = g("pSize").value; const th = size === "thermal";
      if (isR) html = buildReceipt(c, p, th);
      else { const r = g("pRange").value; g("pFrom").classList.toggle("hide", r !== "custom"); g("pTo").classList.toggle("hide", r !== "custom"); const range = r === "all" ? ["0000-01-01", "9999-12-31"] : r === "custom" ? [g("pFrom").value || "0000-01-01", g("pTo").value || "9999-12-31"] : [r + "-01-01", r + "-12-31"]; html = buildStatement(c, { range, all: r === "all", debts: g("pDebts").checked }, th); }
      g("pPrev").innerHTML = html;
    };
    $$("select,input", m.el).forEach(i => i.addEventListener("change", render)); render();
    $("[data-x2]", m.el).onclick = m.close; $("[data-print]", m.el).onclick = () => doPrint(html, size);
    const wa = $("[data-wa]", m.el); if (wa) wa.onclick = () => { const a = S.agg[c.id]; window.open(A.waLink(c.phone, isR ? `مرحباً ${c.name}، تم استلام دفعتك بقيمة ${A.mmT(A.sumBy(A.groupMembers(p), m => m.amount), " + ")} عن ${A.fmtMonth(p.period)}.\nرقم الإيصال: ${p.receipt}\nشكراً لك — ${S.settings.companyName}` : `مرحباً ${c.name}، كشف حسابك لدى ${S.settings.companyName}:\nإجمالي المدفوع: ${A.mmT(a.paid)}\nمدفوع حتى: ${a.paidUntil ? A.fmtMonth(a.paidUntil) : "—"}\nالديون المتبقية: ${A.mmT(a.openDebt)}`), "_blank", "noopener"); };
  };
  H.printReport = (title, head, rows, sub) => {
    const html = `<div class="paper">${paperHead(title, `${S.settings.invoicePrefix}-RP-${A.today().replace(/-/g, "").slice(2)}`, A.fmtDate(A.today()))}${sub ? `<p style="margin:16px 0 4px;color:#4b5563">${esc(sub)}</p>` : ""}<table><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(v => `<td>${esc(typeof v === "number" ? A.num(v) : v == null ? "" : v)}</td>`).join("")}</tr>`).join("")}</tbody></table>${foot()}</div>`;
    doPrint(html, "a4");
  };
})();
