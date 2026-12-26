/* =====================================================================
   views-main.js — لوحة التحكم، الزبائن، ملف الزبون، نماذج الدفعات والديون
   ===================================================================== */
(function () {
  "use strict";
  const A = window.App, S = A.S, { $, $$, esc, ic } = { $: A.$, $$: A.$$, esc: A.esc, ic: A.ic };
  const V = A.views; const AR = new Intl.Collator("ar");

  /* ───────────── عناصر مشتركة ───────────── */
  const payBadge = (c, a) => {
    if (a.pay === "archived") return `<span class="badge">جرد ${esc(c._y || "")}</span>`;
    if (c.status === "suspended") return '<span class="badge warn">موقوف</span>';
    if (c.status === "cancelled") return '<span class="badge">ملغى</span>';
    if (a.pay === "paid") return '<span class="badge ok">مدفوع</span>';
    if (a.pay === "due") return '<span class="badge warn">مستحق</span>';
    if (a.pay === "late") return `<span class="badge bad">${a.paidUntil ? "متأخر " + a.late + " شهر" : "لم يدفع بعد"}</span>`;
    return '<span class="badge">—</span>';
  };
  A.V.payBadge = payBadge;
  const empty = (icon, title, sub, btn) => `<div class="empty">${ic(icon)}<b>${title}</b>${sub || ""}${btn ? `<div style="margin-top:16px">${btn}</div>` : ""}</div>`;
  A.V.empty = empty;
  const skeleton = n => Array.from({ length: n }, () => '<div class="sk" style="height:58px;margin-bottom:10px"></div>').join("");
  A.V.skeleton = skeleton;
  const countUp = (el, to) => {
    const from = Number(el.dataset.v || 0); el.dataset.v = to; if (from === to) { el.textContent = A.moneyT(to); return; }
    const t0 = performance.now(), dur = 700;
    const step = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = A.moneyT(from + (to - from) * e); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  const countUpInt = (el, to) => {
    const from = Number(el.dataset.v || 0); el.dataset.v = to; if (from === to) { el.textContent = A.num(to); return; }
    const t0 = performance.now(), dur = 700;
    const step = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = A.num(Math.round(from + (to - from) * e)); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  A.V.countUp = countUp;

  /* مخططات SVG خفيفة بدون مكتبات */
  A.V.barChart = (data, o) => {
    o = o || {}; const CUR = o.cur; const W = 640, H = 240, pl = 8, pb = 30, pt = 14, n = data.length, max = Math.max(1, ...data.map(d => d.v)) * 1.12;
    const bw = (W - pl * 2) / n, g = []; for (let i = 0; i <= 3; i++) { const y = pt + (H - pt - pb) * (i / 3); g.push(`<line class="grid" x1="0" x2="${W}" y1="${y}" y2="${y}"/>`); }
    const bars = data.map((d, i) => { const h = Math.max(d.v > 0 ? 3 : 0, (H - pt - pb) * (d.v / max)), x = pl + i * bw + bw * .18, w = bw * .64, y = H - pb - h; return `<g><rect class="bar" x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="url(#bg1)" style="animation-delay:${i * 40}ms"><title>${esc(d.label)}: ${esc(A.moneyT(d.v, CUR))}</title></rect><text x="${x + w / 2}" y="${H - 10}" text-anchor="middle">${esc(d.short || d.label)}</text>${d.v > 0 && n <= 13 ? `<text x="${x + w / 2}" y="${y - 6}" text-anchor="middle" style="fill:var(--text-2);font-weight:700">${A.num(Math.round(d.v))}</text>` : ""}</g>`; }).join("");
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img"><defs><linearGradient id="bg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22d3ee"/><stop offset="1" stop-color="#6366f1"/></linearGradient></defs>${g.join("")}${bars}</svg>`;
  };
  A.V.donut = (parts, cur) => {
    const tot = parts.reduce((s, p) => s + p.v, 0) || 1, R = 62, C = 2 * Math.PI * R; let off = 0;
    const arcs = parts.filter(p => p.v > 0).map(p => { const len = C * (p.v / tot), el = `<circle r="${R}" cx="80" cy="80" fill="none" stroke="${p.c}" stroke-width="22" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-off}" transform="rotate(-90 80 80)" stroke-linecap="butt"><title>${esc(p.l)}: ${esc(A.moneyT(p.v, cur))}</title></circle>`; off += len; return el; }).join("");
    return `<div class="donut-wrap"><svg viewBox="0 0 160 160"><circle r="${R}" cx="80" cy="80" fill="none" stroke="var(--border)" stroke-width="22"/>${arcs}<text x="80" y="76" text-anchor="middle" style="fill:var(--text-3);font-size:11px">الإجمالي</text><text x="80" y="96" text-anchor="middle" style="fill:var(--text);font-size:15px;font-weight:800">${esc(A.num(tot === 1 && !parts.some(p => p.v) ? 0 : tot))}</text></svg><div class="legend" style="flex-direction:column;gap:10px">${parts.map(p => `<div><i style="background:${p.c}"></i>${esc(p.l)} — <b class="num">${esc(A.moneyT(p.v, cur))}</b> <span class="faint">(${Math.round(p.v / tot * 100)}%)</span></div>`).join("")}</div></div>`;
  };
  A.V.hbars = (rows, cur) => { const max = Math.max(1, ...rows.map(r => r.v)); return rows.map(r => `<div class="hbar"><span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(r.l)}</span><div class="track"><i style="width:${r.v / max * 100}%"></i></div><b class="num">${esc(r.t != null ? r.t : A.moneyT(r.v, cur))}</b></div>`).join(""); };

  /* ───────────── اختيار زبون (بحث سريع داخل النماذج) ───────────── */
  A.V.pickerHtml = (name, selId) => {
    const c = selId && S.cMap[selId];
    return `<div class="field"><label>الزبون *</label><div class="dd-wrap"><input type="hidden" name="${name}" value="${esc(selId || "")}"><div class="input-wrap">${ic("search")}<input class="input" data-pick placeholder="ابحث بالاسم أو الهاتف..." autocomplete="off" value="${esc(c ? c.name : "")}"></div><div class="dropdown hide" data-pickdd style="inset-inline:0;top:52px;min-width:0"><div class="dd-list" style="max-height:240px"></div></div></div></div>`;
  };
  A.V.bindPicker = (root, onPick) => {
    const inp = $("[data-pick]", root), hid = inp.closest(".dd-wrap").querySelector("input[type=hidden]"), dd = $("[data-pickdd]", root), list = $(".dd-list", dd);
    const draw = () => {
      const q = inp.value.trim().toLowerCase();
      const r = S.customers.filter(c => !q || [c.name, c.nameEn, c.phone].join(" ").toLowerCase().includes(q)).slice(0, 30);
      list.innerHTML = r.length ? r.map(c => `<div class="dd-item" data-id="${c.id}">${A.avatar(c.name, "sm")}<div style="min-width:0"><b>${esc(c.name)}</b><small>${esc(c.phone || c.address || "")}</small></div><span style="margin-inline-start:auto" class="faint" dir="ltr">${esc(S.agg[c.id] && S.agg[c.id].speed || "")}</span></div>`).join("") : '<div class="empty" style="padding:24px">لا نتائج</div>';
      dd.classList.remove("hide");
    };
    inp.addEventListener("focus", draw); inp.addEventListener("input", () => { hid.value = ""; draw(); });
    list.addEventListener("mousedown", e => { const it = e.target.closest(".dd-item"); if (!it) return; e.preventDefault(); hid.value = it.dataset.id; inp.value = S.cMap[it.dataset.id].name; dd.classList.add("hide"); if (onPick) onPick(it.dataset.id); });
    inp.addEventListener("blur", () => setTimeout(() => dd.classList.add("hide"), 150));
  };

  /* ───────────── نموذج دفعة ───────────── */
  const planOf = val => { val = String(val || "").trim().toLowerCase(); return val ? (S.settings.plans || []).find(p => String(p.speed || "").toLowerCase() === val || String(p.name || "").toLowerCase() === val) : null; };
  A.V.paymentForm = (opt) => {
    opt = opt || {}; const ed = opt.id ? S.allPayments.find(p => p.id === opt.id) : null, cid = ed ? ed.customerId : opt.customerId;
    const cur = A.monthKey(), plans = S.settings.plans || [];
    const defaults = id => { const ag = id && S.agg[id]; const next = ag && ag.paidUntil ? A.addMonths(ag.paidUntil, 1) : cur; return { amount: ag && ag.lastAmt ? ag.lastAmt : "", currency: ag && ag.count ? ag.lastCur : A.defCur(), speed: ag ? ag.speed : "", period: next > cur ? cur : next }; };
    const d0 = defaults(cid), v = ed ? { ...ed, currency: A.curOf(ed) } : { ...d0, date: A.today(), months: 1, method: "cash", note: "" };
    const m = A.modal({
      title: ed ? "تعديل دفعة" : "تسجيل دفعة جديدة", size: "",
      body: `<form id="payF" autocomplete="off">
        ${A.V.pickerHtml("customerId", cid)}
        <div class="grid2 keep"><div class="field"><label>المبلغ المدفوع *</label><input class="input" name="amount" type="number" inputmode="decimal" step="any" min="0" required value="${esc(v.amount)}" dir="ltr"></div>
        <div class="field"><label>العملة *</label>${A.curSelect("currency", v.currency)}</div></div>
        ${!ed ? `<div id="extraLines"></div><button type="button" class="btn sm btn-soft" id="addLine" style="margin:-4px 0 14px">${ic("plus", "sm")} إضافة عملة أخرى لنفس الدفعة</button>` : ""}
        <div class="field"><label>السرعة / الباقة <span class="faint">(تتغير من شهر لآخر)</span></label><input class="input" name="speed" list="planList" dir="ltr" placeholder="مثال: 10 Mbps" value="${esc(v.speed || "")}"><datalist id="planList">${plans.map(p => `<option value="${esc(p.speed || p.name)}">${esc(p.name)} — ${esc(A.moneyT(p.price || 0, p.currency || A.defCur()))}</option>`).join("")}</datalist></div>
        <div class="grid2"><div class="field"><label>تاريخ الدفع *</label><input class="input" name="date" type="date" required value="${esc(v.date)}"></div>
        <div class="grid2 keep" style="gap:0 10px"><div class="field"><label>عن شهر *</label><input class="input" name="period" type="month" required value="${esc(v.period)}"></div>
        <div class="field"><label>عدد الأشهر</label><input class="input" name="months" type="number" min="1" max="24" value="${esc(v.months || 1)}" dir="ltr"></div></div></div>
        <div class="field"><label>طريقة الدفع</label><select class="select" name="method"><option value="cash" ${v.method === "cash" ? "selected" : ""}>نقداً</option><option value="shamcash" ${v.method === "shamcash" ? "selected" : ""}>شام كاش</option>${v.method && !A.METHODS[v.method] ? `<option value="${esc(v.method)}" selected>${esc(A.methodLabel(v.method))} (قديم)</option>` : ""}</select></div>
        <div class="field"><label>ملاحظة</label><textarea class="textarea" name="note" rows="2" placeholder="اختياري">${esc(v.note || "")}</textarea></div>
        <div id="payHint" class="muted" style="font-size:13px"></div>
      </form>`,
      footer: `<button class="btn btn-soft" data-x2>إلغاء</button><button class="btn btn-primary" data-save>${ic("check")} ${ed ? "حفظ التعديل" : "حفظ الدفعة"}</button>${!ed ? `<button class="btn btn-ok" data-saveprint>${ic("printer")} حفظ وطباعة</button>` : ""}`
    });
    const f = $("#payF", m.el), hint = $("#payHint", m.el);
    const upd = () => { const id = f.customerId.value, ag = S.agg[id]; if (!ag) { hint.textContent = ""; return; } hint.innerHTML = ag.paidUntil ? `مدفوع حتى <b>${A.fmtMonth(ag.paidUntil)}</b>${ag.count ? ` • آخر دفعة <b>${A.moneyT(ag.lastAmt, ag.lastCur)}</b>${ag.speed ? " بسرعة <b>" + esc(ag.speed) + "</b>" : ""}` : ""}` : "لا توجد دفعات سابقة لهذا الزبون"; };
    A.V.bindPicker(f, id => { if (!ed) { const d = defaults(id); f.amount.value = d.amount; f.currency.value = d.currency; f.speed.value = d.speed || ""; f.period.value = d.period; } upd(); });
    const applyPlan = () => { const pl = planOf(f.speed.value); if (pl && !ed) { f.amount.value = (Number(pl.price) || 0) * (Number(f.months.value) || 1) || f.amount.value; if (pl.currency) f.currency.value = pl.currency; } };
    f.speed.addEventListener("change", applyPlan); f.months.addEventListener("input", applyPlan); upd();
    $("[data-x2]", m.el).onclick = m.close;
    const extra = $("#extraLines", m.el);
    if (extra) $("#addLine", m.el).onclick = () => {
      if (extra.children.length >= 2) return A.toast("الحد الأقصى 3 عملات في الدفعة الواحدة", { type: "warn" });
      const used = [f.currency.value, ...[...extra.querySelectorAll("[data-xc]")].map(x => x.value)], nextCur = A.CURS.find(c => !used.includes(c)) || A.CURS[0];
      const row = document.createElement("div"); row.className = "grid2 keep"; row.style.cssText = "align-items:end;gap:0 10px";
      row.innerHTML = `<div class="field"><label>مبلغ إضافي</label><input class="input" data-xa type="number" inputmode="decimal" step="any" min="0" dir="ltr"></div><div class="field"><label>العملة</label><div class="row" style="gap:6px"><select class="select" data-xc>${A.CURS.map(c => `<option value="${c}" ${c === nextCur ? "selected" : ""}>${A.CUR[c].name} (${A.CUR[c].sym})</option>`).join("")}</select><button type="button" class="icon-btn danger" data-xr title="حذف">${ic("x")}</button></div></div>`;
      row.querySelector("[data-xr]").onclick = () => row.remove(); extra.appendChild(row); row.querySelector("[data-xa]").focus();
    };
    const save = print => {
      if (!f.reportValidity()) return; const d = A.formVals(f);
      if (!d.customerId) return A.toast("اختر الزبون من القائمة", { type: "warn" });
      if (!(Number(d.amount) > 0)) return A.toast("أدخل مبلغاً صحيحاً", { type: "warn" });
      const xs = extra ? [...extra.children].map(r => ({ amount: r.querySelector("[data-xa]").value, currency: r.querySelector("[data-xc]").value })).filter(l => Number(l.amount) > 0) : [];
      if (xs.length) { try { const ids = A.savePaymentSplit(d, [{ amount: d.amount, currency: d.currency }, ...xs]); m.close(); A.toast(`تم تسجيل دفعة مشتركة: ${[{ amount: d.amount, currency: d.currency }, ...xs].map(l => A.moneyT(Number(l.amount), l.currency)).join(" + ")}`, { type: "ok", title: "✔ تم الحفظ" }); if (print) setTimeout(() => A.V.printDialog({ customerId: d.customerId, paymentId: ids[0], mode: "receipt" }), 300); } catch (e) { A.toast(e.message, { type: "bad" }); } return; }
      try { const id = A.savePayment(ed ? ed.id : null, d); m.close(); A.toast(ed ? "تم تعديل الدفعة" : `تم تسجيل الدفعة ${A.moneyT(d.amount, d.currency)}`, { type: "ok", title: "✔ تم الحفظ" }); if (print) setTimeout(() => A.V.printDialog({ customerId: d.customerId, paymentId: id, mode: "receipt" }), 250); } catch (e) { A.toast(e.message, { type: "bad" }); }
    };
    $("[data-save]", m.el).onclick = () => save(false); const sp = $("[data-saveprint]", m.el); if (sp) sp.onclick = () => save(true);
    f.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.tagName !== "TEXTAREA") { e.preventDefault(); save(false); } });
  };

  /* ───────────── نموذج دين + تسديد ───────────── */
  A.V.debtForm = (opt) => {
    opt = opt || {}; const ed = opt.id ? S.allDebts.find(d => d.id === opt.id) : null, cid = ed ? ed.customerId : opt.customerId;
    const v = ed ? { ...ed, currency: A.curOf(ed) } : { category: "cable", title: "", amount: "", currency: A.defCur(), date: A.today(), dueDate: "", note: "" };
    const m = A.modal({
      title: ed ? "تعديل دين" : "تسجيل دين جديد",
      body: `<form id="debtF" autocomplete="off">${A.V.pickerHtml("customerId", cid)}
        <div class="grid2"><div class="field"><label>نوع الدين *</label><select class="select" name="category">${Object.entries(A.CATS).map(([k, l]) => `<option value="${k}" ${v.category === k ? "selected" : ""}>${l}</option>`).join("")}</select></div>
        <div class="field"><label>المبلغ *</label><input class="input" name="amount" type="number" inputmode="decimal" step="any" min="0" required value="${esc(v.amount)}" dir="ltr"></div></div>
        <div class="field"><label>العملة *</label>${A.curSelect("currency", v.currency)}</div>
        <div class="field"><label>الوصف *</label><input class="input" name="title" required placeholder="مثال: كبل شبكة 30 متر / قطعة وصل / راوتر" value="${esc(v.title)}"></div>
        <div class="grid2 keep"><div class="field"><label>تاريخ الدين</label><input class="input" name="date" type="date" required value="${esc(v.date)}"></div><div class="field"><label>موعد السداد (اختياري)</label><input class="input" name="dueDate" type="date" value="${esc(v.dueDate || "")}"></div></div>
        <div class="field"><label>ملاحظة</label><textarea class="textarea" name="note" rows="2">${esc(v.note || "")}</textarea></div></form>`,
      footer: `<button class="btn btn-soft" data-x2>إلغاء</button><button class="btn btn-primary" data-save>${ic("check")} حفظ</button>`
    });
    const f = $("#debtF", m.el); A.V.bindPicker(f); $("[data-x2]", m.el).onclick = m.close;
    $("[data-save]", m.el).onclick = () => {
      if (!f.reportValidity()) return; const d = A.formVals(f); if (!d.customerId) return A.toast("اختر الزبون من القائمة", { type: "warn" });
      if (ed && Number(d.amount) < (Number(ed.paid) || 0)) return A.toast("المبلغ أقل مما تم تسديده سابقاً", { type: "warn" });
      try { A.saveDebt(ed ? ed.id : null, d); m.close(); A.toast(ed ? "تم تعديل الدين" : "تم تسجيل الدين", { type: "ok", title: "✔ تم الحفظ" }); } catch (e) { A.toast(e.message, { type: "bad" }); }
    };
  };
  A.V.settleForm = id => {
    const d = S.allDebts.find(x => x.id === id); if (!d) return; const rem = (Number(d.amount) || 0) - (Number(d.paid) || 0), dc = A.curOf(d);
    const m = A.modal({
      title: "تسديد من الدين",
      body: `<div class="card" style="margin-bottom:16px;background:var(--grad-soft)"><b>${esc(d.title)}</b><div class="muted" style="font-size:13px;margin-top:4px">${esc(d.customerName)} • المبلغ ${A.moneyT(d.amount, dc)} • المسدّد ${A.moneyT(d.paid || 0, dc)} • <b class="bad">المتبقي ${A.moneyT(rem, dc)}</b></div></div>
        <form id="stF"><div class="grid2"><div class="field"><label>مبلغ التسديد *</label><input class="input" name="amount" type="number" step="any" min="0" max="${rem}" value="${rem}" dir="ltr" required></div><div class="field"><label>التاريخ</label><input class="input" name="date" type="date" value="${A.today()}"></div></div><div class="field"><label>ملاحظة</label><input class="input" name="note" placeholder="اختياري"></div></form>`,
      footer: `<button class="btn btn-soft" data-x2>إلغاء</button><button class="btn btn-ok" data-save>${ic("check")} تأكيد التسديد</button>`
    });
    $("[data-x2]", m.el).onclick = m.close;
    $("[data-save]", m.el).onclick = () => { const f = $("#stF", m.el), d2 = A.formVals(f), a = Number(d2.amount); if (!(a > 0) || a > rem + 0.0001) return A.toast("مبلغ غير صالح (الحد الأقصى " + A.moneyT(rem, dc) + ")", { type: "warn" }); A.settleDebt(id, a, d2.note, d2.date); m.close(); A.toast("تم تسجيل التسديد " + A.moneyT(a, dc), { type: "ok" }); };
  };

  /* ───────────── نموذج زبون ───────────── */
  A.V.customerForm = id => {
    const ed = id ? S.cMap[id] : null, v = ed || { name: "", nameEn: "", phone: "", address: "", renewDay: "", status: "active", startDate: A.today(), notes: "" };
    const m = A.modal({
      title: ed ? "تعديل بيانات الزبون" : "إضافة زبون جديد",
      body: `<form id="cF" autocomplete="off"><div class="grid2"><div class="field"><label>الاسم بالعربي *</label><input class="input" name="name" required value="${esc(v.name)}" placeholder="الاسم الكامل"></div><div class="field"><label>الاسم بالإنكليزي <span class="faint">(اختياري)</span></label><input class="input" name="nameEn" dir="ltr" value="${esc(v.nameEn || "")}" placeholder="Full name"></div></div><div class="hint" id="dupHint" style="color:var(--bad);display:none;margin:-6px 0 12px">⚠ يوجد زبون بنفس هذا الاسم مسبقاً</div>
        <div class="field"><label>رقم الهاتف / واتساب <span class="faint">(اختياري)</span></label><input class="input" name="phone" type="tel" dir="ltr" placeholder="+90 5xx xxx xx xx" value="${esc(v.phone)}"></div>
        <div class="field"><label>العنوان <span class="faint">(اختياري)</span></label><input class="input" name="address" value="${esc(v.address)}"></div>
        <div class="field"><label>يوم التجديد من الشهر <span class="faint">(اختياري — يُحسب تلقائياً من يوم آخر دفعة)</span></label><input class="input" name="renewDay" type="number" min="1" max="28" dir="ltr" placeholder="مثال: 5" value="${esc(v.renewDay || "")}"></div>
        <div class="grid2"><div class="field"><label>الحالة</label><select class="select" name="status"><option value="active" ${v.status === "active" ? "selected" : ""}>فعّال</option><option value="suspended" ${v.status === "suspended" ? "selected" : ""}>موقوف</option><option value="cancelled" ${v.status === "cancelled" ? "selected" : ""}>ملغى</option></select></div><div class="field"><label>تاريخ بدء الاشتراك</label><input class="input" name="startDate" type="date" value="${esc(v.startDate)}"></div></div>
        <div class="field"><label>ملاحظات <span class="faint">(اختياري)</span></label><textarea class="textarea" name="notes" rows="2">${esc(v.notes)}</textarea></div></form>`,
      footer: `<button class="btn btn-soft" data-x2>إلغاء</button><button class="btn btn-primary" data-save>${ic("check")} ${ed ? "حفظ التعديلات" : "إضافة الزبون"}</button>`
    });
    const f = $("#cF", m.el), dup = $("#dupHint", m.el); $("[data-x2]", m.el).onclick = m.close;
    const isDup = () => !!A.dupCustomer(id, f.name.value, f.nameEn.value);
    const chk = () => { dup.style.display = isDup() ? "block" : "none"; }; f.name.addEventListener("input", chk); f.nameEn.addEventListener("input", chk);
    const save = () => {
      if (!f.reportValidity()) return; if (isDup()) { dup.style.display = "block"; return A.toast("لا يمكن تكرار اسم الزبون — يوجد زبون بنفس الاسم (عربي أو إنكليزي)", { type: "bad" }); }
      const d = A.formVals(f);
      try { const nid = A.saveCustomer(id, d); m.close(); A.toast(ed ? "تم تحديث بيانات الزبون" : "تمت إضافة الزبون «" + d.name.trim() + "»", { type: "ok", title: "✔ تم الحفظ", action: !ed && A.can("cust") ? { label: "فتح الملف", fn: () => A.go("#/customer/" + nid) } : null }); } catch (e) { A.toast(e.message, { type: "bad" }); }
    };
    $("[data-save]", m.el).onclick = save; f.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.tagName !== "TEXTAREA") { e.preventDefault(); save(); } });
  };
  A.V.deleteCustomerFlow = async id => {
    const c = S.cMap[id]; if (!c) return; const a = S.agg[id];
    const ok = await A.confirm({ title: "حذف الزبون نهائياً", text: `سيتم حذف «<b>${esc(c.name)}</b>» مع <b>${a.count}</b> دفعة و<b>${S.allDebts.filter(d => d.customerId === id).length}</b> دين. لا يمكن التراجع عن هذا الإجراء.`, ok: "نعم، احذف" });
    if (!ok) return; await A.deleteCustomer(id); A.toast("تم حذف الزبون «" + c.name + "»", { type: "warn" }); if (location.hash.startsWith("#/customer/")) A.go("#/customers");
  };

  /* ═════════════════ لوحة التحكم ═════════════════ */
  V.dashboard = {
    title: "لوحة التحكم", cur: "",
    mount(el) {
      this.el = el; el.innerHTML = `<div class="page"><div class="page-head"><div><h1 id="dHello"></h1><p>ملخص مباشر لحركة النظام — يتحدّث لحظياً مع كل المستخدمين</p></div><div class="row wrap"><button class="btn btn-primary" data-act="pay">${ic("plus")} دفعة جديدة</button><button class="btn btn-soft" data-act="cust">${ic("userplus")} زبون جديد</button></div></div><div id="dBody">${skeleton(3)}</div></div>`;
      el.onclick = e => {
        const c = e.target.closest("[data-cur]"); if (c) { this.cur = c.dataset.cur; return this.update(); }
        const b = e.target.closest("[data-act]"); if (!b) return; if (!A.need(b.dataset.act === "pay" ? "pay" : "cust")) return; b.dataset.act === "pay" ? A.V.paymentForm() : A.V.customerForm();
      };
    },
    update() {
      const el = this.el; if (!el || !S.ready.customers || !S.ready.payments) return;
      const h = new Date().getHours(), hello = h < 12 ? "صباح الخير" : h < 18 ? "مساء الخير" : "مساء النور";
      $("#dHello", el).textContent = `${hello}، ${(S.me && S.me.name) || ""} 👋`;
      const today = A.today(), cur = A.monthKey(), prev = A.addMonths(cur, -1), T = S.totals;
      const monthIdx = {}; S.payments.forEach(p => { const k = String(p.date).slice(0, 7); (monthIdx[k] = monthIdx[k] || []).push(p); }); const inMonth = k => monthIdx[k] || [], mP = inMonth(cur);
      // العملة المعروضة في الرسم: الأكثر استعمالاً
      const used = A.CURS.filter(c => S.payments.some(p => A.curOf(p) === c)); const cnt = c => S.payments.filter(p => A.curOf(p) === c).length;
      if (!this.cur || !used.includes(this.cur)) this.cur = used.slice().sort((a, b) => cnt(b) - cnt(a))[0] || A.defCur();
      const C = this.cur, amtC = list => A.sum(list.filter(p => A.curOf(p) === C), p => p.amount);
      const tod = S.payments.filter(p => p.date === today), mSum = amtC(mP), pSum = amtC(inMonth(prev));
      const yearSum = A.sumBy(S.payments.filter(p => String(p.date).slice(0, 4) === cur.slice(0, 4)), p => p.amount);
      const diff = pSum ? Math.round((mSum - pSum) / pSum * 100) : null;
      const act = S.customers.filter(c => c.status === "active"), paidNow = act.filter(c => S.agg[c.id].pay === "paid");
      const pct = act.length ? Math.round(paidNow.length / act.length * 100) : 0;
      const exp = {}, got = {}; act.forEach(c => { const a = S.agg[c.id]; if (!a.count) return; exp[a.lastCur] = (exp[a.lastCur] || 0) + a.lastAmt; if (a.pay === "paid") got[a.lastCur] = (got[a.lastCur] || 0) + a.lastAmt; });
      const months = []; for (let i = 11; i >= 0; i--) { const k = A.addMonths(cur, -i); months.push({ label: A.fmtMonth(k), short: A.fmtMonthShort(k).slice(0, 5), v: amtC(inMonth(k)) }); }
      const late = S.customers.filter(c => S.agg[c.id].pay === "late").sort((a, b) => S.agg[b.id].late - S.agg[a.id].late).slice(0, 6);
      const recentK = []; S.payments.forEach(p => { const k = +(A.toDate(p.createdAt) || 0); if (recentK.length < 7 || k > recentK[recentK.length - 1].k) { recentK.push({ p, k }); recentK.sort((a, b) => b.k - a.k); if (recentK.length > 7) recentK.pop(); } }); const recent = recentK.map(x => x.p);
      const methods = { cash: amtC(mP.filter(p => p.method === "cash")), shamcash: amtC(mP.filter(p => p.method === "shamcash")), other: amtC(mP.filter(p => p.method !== "cash" && p.method !== "shamcash")) };
      const kpi = (icon, color, val, lbl, sub) => `<div class="kpi" style="--k:${color}"><div class="k-ico">${ic(icon)}</div><div class="k-val">${val}</div><div class="k-lbl">${lbl}</div><div class="k-sub">${sub}</div></div>`;
      const curChips = used.length > 1 ? `<div class="chips" style="margin-bottom:12px">${used.map(c => `<button class="chip ${c === C ? "on" : ""}" data-cur="${c}">${A.CUR[c].name}</button>`).join("")}</div>` : "";
      $("#dBody", el).innerHTML = `
        <div class="kpis five">
          ${kpi("dollar", "#22d3ee", A.mm(A.sumBy(tod, p => p.amount)), "تحصيل اليوم", `${tod.length} دفعة اليوم`)}
          ${kpi("trend", "#818cf8", A.mm(A.sumBy(mP, p => p.amount)), "تحصيل " + A.fmtMonthShort(cur), diff === null ? "لا بيانات للشهر السابق" : `<span class="${diff >= 0 ? "ok" : "bad"}">${diff >= 0 ? "▲" : "▼"} ${Math.abs(diff)}%</span> عن الشهر الماضي (${A.CUR[C].name})`)}
          ${kpi("users", "#34d399", `<span class="num">${A.num(T.active)}</span>`, "الزبائن الفعّالون", `من أصل ${T.customers} زبون`)}
          ${kpi("clock", "#fb7185", `<span class="num">${A.num(T.late)}</span>`, "متأخرون عن الدفع", `${T.due} مستحق هذا الشهر`)}
          ${kpi("card", "#fbbf24", A.mm(T.openDebt), "الديون المفتوحة", `على ${T.debtors} زبون`)}
        </div>
        <a class="card hover" href="#/expiring?f=1" style="display:block;margin-bottom:16px;background:var(--grad-soft)"><div class="row between wrap" style="gap:14px"><div><b style="font-size:16px">🔔 اشتراكات تقترب من الانتهاء</b><div class="muted" style="font-size:13px;margin-top:2px">ذكّر الزبائن قبل موعد التجديد بيوم</div></div><div class="row" style="gap:22px"><div style="text-align:center"><b class="num" style="font-size:24px;color:var(--bad)">${(T.exp || {}).late || 0}</b><div class="faint" style="font-size:12px">انتهى</div></div><div style="text-align:center"><b class="num" style="font-size:24px;color:var(--warn)">${(T.exp || {}).d0 || 0}</b><div class="faint" style="font-size:12px">اليوم</div></div><div style="text-align:center"><b class="num" style="font-size:24px">${(T.exp || {}).d1 || 0}</b><div class="faint" style="font-size:12px">غداً</div></div><div style="text-align:center"><b class="num" style="font-size:24px">${(T.exp || {}).d7 || 0}</b><div class="faint" style="font-size:12px">خلال 7 أيام</div></div></div></div></a>
        <div class="grid-dash"><div class="card"><div class="card-head"><div><h3>التحصيل خلال 12 شهراً</h3><small>إجمالي ${cur.slice(0, 4)}: ${esc(A.mmT(yearSum, " • "))}</small></div></div>${curChips}${A.V.barChart(months, { cur: C })}</div>
          <div class="card"><div class="card-head"><h3>نسبة التحصيل هذا الشهر</h3></div><div style="text-align:center;padding:6px 0 14px"><div class="num" style="font-size:46px;font-weight:800;background:var(--grad);-webkit-background-clip:text;background-clip:text;color:transparent">${pct}%</div><div class="muted" style="font-size:13px">${paidNow.length} من ${act.length} زبون دفعوا</div></div><div class="progress"><i style="width:${pct}%"></i></div><div class="row between muted" style="font-size:12.5px;margin-top:10px;align-items:flex-start"><span>المتوقع (حسب آخر دفعة)<br><b class="num">${esc(A.mmT(exp, " • "))}</b></span><span style="text-align:end">المحصّل<br><b class="num">${esc(A.mmT(got, " • "))}</b></span></div>
          <div style="margin-top:20px"><div class="muted" style="font-size:13px;margin-bottom:8px">طرق الدفع (${A.fmtMonthShort(cur)} — ${A.CUR[C].name})</div>${A.V.donut([{ l: "نقداً", v: methods.cash, c: "#34d399" }, { l: "شام كاش", v: methods.shamcash, c: "#818cf8" }, ...(methods.other ? [{ l: "أخرى", v: methods.other, c: "#fbbf24" }] : [])], C)}</div></div></div>
        <div class="grid-dash two">
          <div class="card flush"><div style="padding:20px 20px 0"><div class="card-head"><h3>آخر الدفعات</h3><a class="link" href="#/reports?tab=payments">عرض الكل</a></div></div>${recent.length ? `<div class="table-wrap to-cards"><table class="tbl"><tbody>${recent.map(p => `<tr><td class="first"><div class="cell-user">${A.avatar(p.customerName, "sm")}<div><a class="link" href="#/customer/${p.customerId}">${esc(p.customerName)}</a><small>${A.fmtDate(p.date)} • ${esc(p.byName || "")}</small></div></div></td><td data-l="المبلغ" style="text-align:end"><b class="ok">${A.money(p.amount, A.curOf(p))}</b></td></tr>`).join("")}</tbody></table></div>` : empty("receipt", "لا دفعات بعد", "ابدأ بتسجيل أول دفعة")}</div>
          <div class="card flush"><div style="padding:20px 20px 0"><div class="card-head"><h3>أكثر المتأخرين</h3><a class="link" href="#/customers?f=late">عرض الكل</a></div></div>${late.length ? `<div class="table-wrap to-cards"><table class="tbl"><tbody>${late.map(c => { const a = S.agg[c.id]; return `<tr><td class="first"><div class="cell-user">${A.avatar(c.name, "sm")}<div><a class="link" href="#/customer/${c.id}">${esc(c.name)}</a><small>${a.paidUntil ? "مدفوع حتى " + A.fmtMonth(a.paidUntil) : "لم يدفع بعد"}</small></div></div></td><td style="text-align:end">${payBadge(c, a)}</td></tr>`; }).join("")}</tbody></table></div>` : empty("check", "ممتاز! لا متأخرين", "كل الزبائن الفعّالين مسدّدون")}</div>
        </div>`;
    }
  };

  /* ───────────── نسخ زبائن السنوات السابقة إلى سنة العمل ───────────── */
  A.V.copyYearDialog = (only) => {
    if (!A.need("cust")) return;
    const cands = A.copyCandidates().filter(c => !only || only.includes(c.id)).sort((a, b) => a.name.localeCompare(b.name, "ar"));
    if (!cands.length) return A.toast("لا يوجد زبائن جدد لنسخهم — كل زبائن السنوات السابقة موجودون في " + S.year, { type: "info" });
    const sel = new Set(cands.map(c => c.id));
    const m = A.modal({
      title: `نسخ الزبائن إلى سنة ${S.year}`, size: "wide",
      body: `<p class="muted" style="font-size:14px;margin-bottom:14px">يُنسخ الزبون <b>بدون دفعاته وديونه</b> (تبقى في جردها)، فتبدأ سنة ${esc(S.year)} نظيفة. أزل التحديد عمّن توقف اشتراكه.</p>
        <div class="toolbar"><div class="input-wrap">${ic("search")}<input class="input" id="cpQ" placeholder="بحث..."></div><button class="btn sm btn-soft" data-all="1">تحديد الكل</button><button class="btn sm btn-soft" data-all="0">إلغاء الكل</button></div>
        <div class="table-wrap" style="max-height:48vh;overflow:auto"><table class="tbl"><thead><tr><th></th><th>الزبون</th><th>من جرد</th><th>آخر دفعة</th></tr></thead><tbody id="cpBody"></tbody></table></div>`,
      footer: `<button class="btn btn-soft" data-x2>إلغاء</button><button class="btn btn-primary" id="cpGo"></button>`
    });
    const draw = () => {
      const q = $("#cpQ", m.el).value.trim().toLowerCase();
      $("#cpBody", m.el).innerHTML = cands.filter(c => !q || (c.name + " " + (c.nameEn || "")).toLowerCase().includes(q)).map(c => `<tr><td><input type="checkbox" data-id="${c.id}" ${sel.has(c.id) ? "checked" : ""} style="accent-color:var(--brand-1);width:17px;height:17px"></td><td><b>${esc(c.name)}</b>${c.nameEn ? `<br><small class="faint" dir="ltr">${esc(c.nameEn)}</small>` : ""}</td><td><span class="badge">${esc(c._y)}</span></td><td><span class="num">${S.agg[c.id].last ? A.fmtDate(S.agg[c.id].last) : "—"}</span></td></tr>`).join("");
      $("#cpGo", m.el).innerHTML = `${ic("check")} نسخ المحدد (${sel.size})`; $("#cpGo", m.el).disabled = !sel.size;
    };
    m.el.addEventListener("change", e => { const id = e.target.dataset && e.target.dataset.id; if (id) { e.target.checked ? sel.add(id) : sel.delete(id); draw(); } });
    m.el.addEventListener("click", e => { const b = e.target.closest("[data-all]"); if (b) { sel.clear(); if (b.dataset.all === "1") cands.forEach(c => sel.add(c.id)); draw(); } });
    $("#cpQ", m.el).oninput = A.debounce(draw, 100); $("[data-x2]", m.el).onclick = m.close; draw();
    $("#cpGo", m.el).onclick = async ev => { ev.currentTarget.disabled = true; const n = await A.copyCustomersToActive([...sel]); m.close(); A.toast(`تم نسخ ${n} زبون إلى ${S.year}`, { type: "ok", title: "✔ تم" }); A.go("#/customers"); };
  };

  /* ═════════════════ قائمة الزبائن ═════════════════ */
  V.customers = {
    title: "الزبائن", limit: 40, f: "all", q: "", sort: "name", sel: new Set(),
    mount(el, params) {
      this.el = el; this.f = params.f || "all"; this.limit = 40; this.sel.clear();
      el.innerHTML = `<div class="page"><div class="page-head"><div><h1>الزبائن</h1><p id="cSub"></p></div><div class="row wrap"><button class="btn btn-soft hide" id="cCopy" data-act="copy">${ic("copy")} نسخ من الجرد</button>${A.can("export") ? `<button class="btn btn-soft" data-act="csv">${ic("download")} تصدير</button>` : ""}<button class="btn btn-primary" data-act="add">${ic("userplus")} زبون جديد</button></div></div>
        <div class="toolbar"><div class="input-wrap">${ic("search")}<input class="input" id="cQ" placeholder="ابحث بالاسم، الهاتف، العنوان..." value="${esc(this.q)}"></div>
        <select class="select fit" id="cSort"><option value="name">ترتيب: الاسم</option><option value="new">الأحدث</option><option value="debt">الأكثر ديناً</option><option value="late">الأكثر تأخراً</option><option value="paid">الأكثر دفعاً</option><option value="last">آخر دفعة</option></select></div>
        <div class="chips" id="cChips" style="margin-bottom:16px"></div><div class="card flush" id="cList">${skeleton(5)}</div></div>`;
      const q = $("#cQ", el); q.oninput = A.debounce(() => { this.q = q.value; this.limit = 40; this.update(); }, 120);
      $("#cSort", el).value = this.sort; $("#cSort", el).onchange = e => { this.sort = e.target.value; this.update(); };
      el.onclick = e => {
        const t = e.target; let b;
        if ((b = t.closest("[data-act]"))) { const a = b.dataset.act; if (a === "add") return A.need("cust") && A.V.customerForm(); if (a === "csv") return this.exportCsv(); if (a === "copy") return A.V.copyYearDialog(); if (a === "more") { this.limit += 60; return this.update(); } }
        if ((b = t.closest("[data-chip]"))) { this.f = b.dataset.chip; this.limit = 40; return this.update(); }
        if ((b = t.closest("[data-sel]"))) { e.stopPropagation(); const id = b.dataset.sel; b.checked ? this.sel.add(id) : this.sel.delete(id); return this.updSel(); }
        if ((b = t.closest("[data-pay]"))) { e.preventDefault(); e.stopPropagation(); return A.need("pay") && A.V.paymentForm({ customerId: b.dataset.pay }); }
        if ((b = t.closest("[data-edit]"))) { e.preventDefault(); e.stopPropagation(); return A.need("cust") && A.V.customerForm(b.dataset.edit); }
        if ((b = t.closest("[data-del]"))) { e.preventDefault(); e.stopPropagation(); return A.need("delCust") && A.V.deleteCustomerFlow(b.dataset.del); }
        if ((b = t.closest("[data-go]"))) { if (!t.closest("a,button,input,label")) A.go("#/customer/" + b.dataset.go); }
      };
      this.bar = document.createElement("div"); this.bar.className = "selbar"; document.body.appendChild(this.bar);
      this.bar.onclick = async e => { const b = e.target.closest("[data-b]"); if (!b) return; const ids = [...this.sel]; if (b.dataset.b === "clear") { this.sel.clear(); return this.update(); } if (b.dataset.b === "del") { if (!A.need("delCust")) return; const ok = await A.confirm({ title: "حذف المحدد", text: `سيتم حذف <b>${ids.length}</b> زبون مع كل دفعاتهم وديونهم نهائياً.`, ok: "احذف الكل" }); if (ok) { for (const id of ids) await A.deleteCustomer(id); this.sel.clear(); this.update(); A.toast("تم حذف الزبائن المحددين", { type: "warn" }); } } if (b.dataset.b === "csv") this.exportCsv(ids); };
    },
    unmount() { if (this.bar) { this.bar.remove(); this.bar = null; } },
    filtered() {
      const q = this.q.trim().toLowerCase(), f = this.f;
      let r = S.customers.filter(c => {
        const a = S.agg[c.id]; if (!a) return false;
        if (f === "paid" && a.pay !== "paid") return false; if (f === "late" && a.pay !== "late") return false; if (f === "due" && a.pay !== "due") return false;
        if (f === "debt" && !a.hasDebt) return false; if (f === "inactive" && c.status === "active") return false; if (f === "active" && c.status !== "active") return false;
        return !q || [c.name, c.nameEn, c.phone, c.address].join(" ").toLowerCase().includes(q);
      });
      const s = this.sort, ag = c => S.agg[c.id];
      r.sort((x, y) => s === "name" ? AR.compare(x.name, y.name) : s === "new" ? (A.toDate(y.createdAt) || 0) - (A.toDate(x.createdAt) || 0) : s === "debt" ? ag(y).debtCount - ag(x).debtCount : s === "late" ? (ag(y).pay === "late" ? ag(y).late + 100 : 0) - (ag(x).pay === "late" ? ag(x).late + 100 : 0) : s === "paid" ? ag(y).count - ag(x).count : (ag(y).last || "").localeCompare(ag(x).last || ""));
      return r;
    },
    updSel() { const n = this.sel.size; this.bar.classList.toggle("on", n > 0); this.bar.innerHTML = `<b>${n} محدد</b><div class="row"><button class="btn sm btn-soft" data-b="csv">${ic("download")} تصدير</button>${A.can("delCust") ? `<button class="btn sm btn-danger" data-b="del">${ic("trash")} حذف</button>` : ""}<button class="btn sm btn-ghost" data-b="clear">إلغاء</button></div>`; $$("tr[data-go]", this.el).forEach(tr => tr.classList.toggle("sel", this.sel.has(tr.dataset.go))); },
    exportCsv(ids) { const list = ids ? S.customers.filter(c => ids.includes(c.id)) : this.filtered(); A.csv(`customers-${A.today()}.csv`, [["الاسم", "الاسم بالإنكليزي", "الهاتف", "العنوان", "السرعة الحالية", "الحالة", "مدفوع حتى", "إجمالي المدفوع", "ديون مفتوحة"], ...list.map(c => { const a = S.agg[c.id]; return [c.name, c.nameEn, c.phone, c.address, a.speed, { active: "فعّال", suspended: "موقوف", cancelled: "ملغى" }[c.status], a.paidUntil, A.mmT(a.paid, " | "), A.mmT(a.openDebt, " | ")]; })]); A.toast("تم تصدير " + list.length + " زبون", { type: "ok" }); },
    update() {
      const el = this.el; if (!el) return; if (!S.ready.customers || !S.ready.payments || !S.ready.debts) return;
      const all = S.customers, T = S.totals, cnt = k => all.filter(c => { const a = S.agg[c.id]; return k === "all" || (k === "paid" && a.pay === "paid") || (k === "late" && a.pay === "late") || (k === "due" && a.pay === "due") || (k === "debt" && a.hasDebt) || (k === "inactive" && c.status !== "active"); }).length;
      $("#cChips", el).innerHTML = [["all", "الكل"], ["paid", "مدفوع هذا الشهر"], ["due", "مستحق"], ["late", "متأخر"], ["debt", "عليه دين"], ["inactive", "موقوف / ملغى"]].map(([k, l]) => `<button class="chip ${this.f === k ? "on" : ""}" data-chip="${k}">${l} <small>${cnt(k)}</small></button>`).join("");
      const list = this.filtered(), shown = list.slice(0, this.limit), canPay = A.can("pay"), can = A.can("cust"), del = A.can("delCust");
      $("#cSub", el).textContent = `${list.length} من أصل ${all.length} زبون • ${T.active} فعّال`;
      const cands = A.copyCandidates().length; $("#cCopy", el).classList.toggle("hide", !(cands && can)); $("#cCopy", el).innerHTML = `${ic("copy")} نسخ من الجرد (${cands})`;
      if (!all.length) { $("#cList", el).innerHTML = empty("users", `لا يوجد زبائن في سنة ${S.year} بعد`, cands ? `عندك <b>${cands}</b> زبون في جرد السنوات السابقة — انسخهم دفعة واحدة بدل إعادة كتابتهم، أو أضف زبوناً جديداً` : "ابدأ بإضافة أول زبون لسنة " + S.year, can ? `<div class="row wrap" style="justify-content:center">${cands ? `<button class="btn btn-primary" data-act="copy">${ic("copy")} نسخ زبائن الجرد (${cands})</button>` : ""}<button class="btn ${cands ? "btn-soft" : "btn-primary"}" data-act="add">${ic("userplus")} زبون جديد</button></div>` : ""); return; }
      if (!list.length) { $("#cList", el).innerHTML = empty("search", "لا نتائج مطابقة", "جرّب تغيير البحث أو الفلتر"); return; }
      const act = c => `<div class="row" style="justify-content:flex-end;gap:2px">${canPay ? `<button class="icon-btn sm ok" data-pay="${c.id}" title="دفعة">${ic("dollar", "sm")}</button>` : ""}${can ? `<button class="icon-btn sm" data-edit="${c.id}" title="تعديل">${ic("edit", "sm")}</button>` : ""}${del ? `<button class="icon-btn sm danger" data-del="${c.id}" title="حذف">${ic("trash", "sm")}</button>` : ""}</div>`;
      $("#cList", el).innerHTML = `<div class="table-wrap to-cards"><table class="tbl"><thead><tr><th style="width:44px"></th><th>الزبون</th><th>السرعة الحالية</th><th>آخر دفعة</th><th>مدفوع حتى</th><th>الحالة</th><th>الدين</th><th></th></tr></thead><tbody>
        ${shown.map(c => { const a = S.agg[c.id]; return `<tr data-go="${c.id}" class="${this.sel.has(c.id) ? "sel" : ""}" style="cursor:pointer"><td class="only-desktop"><input type="checkbox" data-sel="${c.id}" ${this.sel.has(c.id) ? "checked" : ""} style="accent-color:var(--brand-1);width:17px;height:17px"></td>
          <td class="first"><div class="cell-user">${A.avatar(c.name, "")}<div><b>${esc(c.name)}</b><small>${esc([c.nameEn, c.phone || c.address].filter(Boolean).join(" • ") || "—")}</small></div></div></td>
          <td data-l="السرعة" dir="ltr" style="text-align:start">${a.speed ? `<span class="badge brand">${esc(a.speed)}</span>` : '<span class="faint">—</span>'}</td><td data-l="آخر دفعة">${a.count ? `${A.money(a.lastAmt, a.lastCur)}<br><small class="faint num">${A.fmtDate(a.last)}</small>` : '<span class="faint">—</span>'}</td>
          <td data-l="مدفوع حتى">${a.paidUntil ? esc(A.fmtMonth(a.paidUntil)) : '<span class="faint">—</span>'}</td><td data-l="الحالة">${payBadge(c, a)}</td>
          <td data-l="الدين">${a.hasDebt ? `<b class="bad">${A.mm(a.openDebt)}</b>` : '<span class="faint">—</span>'}</td><td class="act">${act(c)}</td></tr>`; }).join("")}</tbody></table></div>${list.length > shown.length ? `<div class="pager"><button class="btn btn-soft" data-act="more">عرض المزيد (${list.length - shown.length})</button></div>` : ""}`;
      this.updSel();
    }
  };

  /* ═════════════════ ملف الزبون ═════════════════ */
  V.customer = {
    title: "ملف الزبون", tab: "payments",
    mount(el, params) { this.el = el; this.id = params.id; this.tab = params.tab || "payments"; { const c0 = S.cMap[this.id]; if (c0 && c0._y !== S.year) A.loadHistory(this.id); } this.logs = null; this.logLoaded = false; el.innerHTML = '<div class="page" id="cvRoot"></div>'; el.onclick = e => this.click(e); },
    click(e) {
      const t = e.target, id = this.id; let b;
      if ((b = t.closest("[data-tab]"))) { this.tab = b.dataset.tab; return this.update(); }
      if ((b = t.closest("[data-a]"))) {
        const a = b.dataset.a, x = b.dataset.id;
        if (a === "pay") return A.need("pay") && A.V.paymentForm({ customerId: id }); if (a === "debt") return A.need("debt") && A.V.debtForm({ customerId: id });
        if (a === "edit") return A.need("cust") && A.V.customerForm(id); if (a === "delc") return A.need("delCust") && A.V.deleteCustomerFlow(id);
        if (a === "editp") return A.need("editPay") && A.V.paymentForm({ id: x }); if (a === "editd") return A.need("debt") && A.V.debtForm({ id: x }); if (a === "settle") return A.need("debt") && A.V.settleForm(x);
        if (a === "delp") return A.can("delPay") ? A.confirm({ title: "حذف الدفعة", text: (() => { const p = S.allPayments.find(z => z.id === x), n = p ? A.groupMembers(p).length : 1; return n > 1 ? `هذه الدفعة جزء من دفعة مشتركة (${n} عملات). سيُحذف <b>هذا الجزء فقط</b>. يمكنك التراجع لثوانٍ بعد الحذف.` : "هل تريد حذف هذه الدفعة؟ يمكنك التراجع لثوانٍ بعد الحذف."; })() }).then(ok => ok && A.deletePayment(x)) : A.need("delPay");
        if (a === "deld") return A.can("delDebt") ? A.confirm({ title: "حذف الدين", text: "هل تريد حذف هذا الدين؟" }).then(ok => ok && A.deleteDebt(x)) : A.need("delDebt");
        if (a === "stmt") return A.V.printDialog({ customerId: id, mode: "statement" }); if (a === "rcpt") return A.V.printDialog({ customerId: id, paymentId: x, mode: "receipt" });
        if (a === "remind") return this.remind(); if (a === "copy1") return A.need("cust") && A.V.copyYearDialog([id]);
      }
    },
    remind() {
      const c = S.cMap[this.id], a = S.agg[this.id]; if (!c.phone) return A.toast("لا يوجد رقم هاتف لهذا الزبون", { type: "warn" });
      const txt = `مرحباً ${c.name}،\nتذكير ودّي من ${S.settings.companyName}: ${a.pay === "paid" ? "نشكرك على التزامك بالدفع." : `اشتراك الإنترنت ${a.paidUntil ? "مدفوع حتى " + A.fmtMonth(a.paidUntil) : "لم يُسدَّد بعد"}${a.count ? `، المبلغ المعتاد ${A.moneyT(a.lastAmt, a.lastCur)}` : ""}.`}${a.hasDebt ? `\nيوجد دين مفتوح بقيمة ${A.mmT(a.openDebt)}.` : ""}\nشكراً لك 🌟`;
      window.open(A.waLink(c.phone, txt), "_blank", "noopener");
    },
    loadLogs() { if (this.logLoaded) return; this.logLoaded = true; A.col("logs").where("customerId", "==", this.id).get().then(s => { this.logs = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.tsClient || 0) - (a.tsClient || 0)); if (this.tab === "activity") this.update(); }).catch(() => { this.logs = []; }); },
    update() {
      const el = this.el; if (!el) return; const root = $("#cvRoot", el), c = S.cMap[this.id];
      if (!S.ready.customers || !S.ready.payments || !S.ready.debts) { root.innerHTML = skeleton(4); return; }
      if (!c) { root.innerHTML = empty("user", "الزبون غير موجود", "ربما تم حذفه من مستخدم آخر", '<a class="btn btn-primary" href="#/customers">العودة للزبائن</a>'); return; }
      if (c._y !== S.year) A.loadHistory(c.id);
      const a = S.agg[c.id], Pm = { pay: A.can("pay"), editPay: A.can("editPay"), delPay: A.can("delPay"), debt: A.can("debt"), delDebt: A.can("delDebt"), cust: A.can("cust"), delCust: A.can("delCust") }, ps = S.allPayments.filter(p => p.customerId === c.id).sort((x, y) => y.date.localeCompare(x.date) || (A.toDate(y.createdAt) || 0) - (A.toDate(x.createdAt) || 0)), ds = S.allDebts.filter(d => d.customerId === c.id).sort((x, y) => y.date.localeCompare(x.date));
      const keepTab = this.tab; const scroll = window.scrollY;
      if (this.tab === "activity") this.loadLogs();
      root.innerHTML = `
        <div style="margin-bottom:14px"><a class="link row" href="#/customers" style="display:inline-flex;gap:6px">${ic("right", "sm")} كل الزبائن</a></div>
        <div class="card profile-head">${A.avatar(c.name, "lg")}<div class="grow" style="min-width:200px"><div class="row wrap" style="gap:10px"><h1>${esc(c.name)}</h1>${payBadge(c, a)}</div>${c.nameEn ? `<div class="faint" dir="ltr" style="text-align:start">${esc(c.nameEn)}</div>` : ""}
          <div class="profile-meta">${c.phone ? `<span>${ic("phone", "sm")}<span class="num">${esc(c.phone)}</span></span>` : ""}${c.address ? `<span>${ic("pin", "sm")}${esc(c.address)}</span>` : ""}${a.speed ? `<span>${ic("zap", "sm")}<span class="num">${esc(a.speed)}</span></span>` : ""}<span>${ic("calendar", "sm")}منذ ${A.fmtDate(c.startDate)}</span></div></div>
          <div class="row wrap" style="gap:8px">${Pm.pay ? `<button class="btn btn-primary" data-a="pay">${ic("plus")} دفعة</button>` : ""}${Pm.debt ? `<button class="btn btn-soft" data-a="debt">${ic("box")} دين</button>` : ""}<button class="btn btn-soft" data-a="stmt">${ic("printer")} كشف حساب</button>${c.phone ? `<button class="btn btn-soft" data-a="remind" title="تذكير واتساب">${ic("chat")}</button><a class="btn btn-soft" href="tel:${esc(c.phone)}">${ic("phone")}</a>` : ""}${Pm.cust && c._y !== S.year && A.copyCandidates().some(x => x.id === c.id) ? `<button class="btn btn-soft" data-a="copy1" title="نسخ إلى سنة ${esc(S.year)}">${ic("copy")} نسخ إلى ${esc(S.year)}</button>` : ""}${Pm.cust ? `<button class="icon-btn" data-a="edit" title="تعديل">${ic("edit")}</button>` : ""}${Pm.delCust ? `<button class="icon-btn danger" data-a="delc" title="حذف">${ic("trash")}</button>` : ""}</div></div>
        <div class="mini-stats"><div class="mini"><small>إجمالي ما دفعه</small><b class="ok">${A.mm(a.paid)}</b></div><div class="mini"><small>مدفوع حتى</small><b style="font-size:17px">${a.paidUntil ? esc(A.fmtMonth(a.paidUntil)) : "—"}</b></div><div class="mini"><small>آخر دفعة${a.speed ? " • " + esc(a.speed) : ""}</small><b>${a.count ? A.money(a.lastAmt, a.lastCur) : "—"}</b></div><div class="mini"><small>ديون مفتوحة</small><b class="${a.hasDebt ? "bad" : ""}">${A.mm(a.openDebt)}</b></div></div>
        ${c.notes ? `<div class="card" style="margin-bottom:16px;padding:14px 18px"><span class="muted" style="font-size:13px">📝 ${esc(c.notes)}</span></div>` : ""}
        <div class="tabs"><button class="tab ${keepTab === "payments" ? "on" : ""}" data-tab="payments">الدفعات (${ps.length})</button><button class="tab ${keepTab === "debts" ? "on" : ""}" data-tab="debts">الديون (${ds.length})</button><button class="tab ${keepTab === "activity" ? "on" : ""}" data-tab="activity">النشاط</button></div>
        <div class="card flush">${this.tabHtml(c, ps, ds, Pm)}</div>`;
      window.scrollTo(0, scroll);
    },
    tabHtml(c, ps, ds, Pm) {
      if (this.tab === "payments") {
        if (!ps.length) return empty("receipt", "لا توجد دفعات", "سجّل أول دفعة لهذا الزبون", Pm.pay ? '<button class="btn btn-primary" data-a="pay">' + ic("plus") + " دفعة جديدة</button>" : "");
        return `<div class="table-wrap to-cards"><table class="tbl"><thead><tr><th>التاريخ</th><th>عن شهر</th><th>السرعة</th><th>المبلغ</th><th>الطريقة</th><th>رقم الإيصال</th><th>سجّلها</th><th></th></tr></thead><tbody>${ps.map(p => `<tr><td class="first"><b class="num">${A.fmtDate(p.date)}</b></td><td data-l="عن شهر">${esc(A.fmtMonth(p.period))}${p.months > 1 ? ` <span class="badge brand">${p.months} أشهر</span>` : ""}</td><td data-l="السرعة" dir="ltr" style="text-align:start">${p.speed ? `<span class="badge brand">${esc(p.speed)}</span>` : "—"}</td><td data-l="المبلغ"><b class="ok">${A.money(p.amount, A.curOf(p))}</b>${A.groupMembers(p).length > 1 ? ` <span class="badge brand" title="جزء من دفعة مشتركة بعدة عملات (إيصال واحد)">مشتركة</span>` : ""}</td><td data-l="الطريقة">${A.methodLabel(p.method)}</td><td data-l="الإيصال"><span class="num faint">${esc(p.receipt || "—")}</span></td><td data-l="سجّلها">${esc(p.byName || "—")}</td><td class="act"><button class="icon-btn sm" data-a="rcpt" data-id="${p.id}" title="طباعة إيصال">${ic("printer", "sm")}</button>${A.isLocked(p.date) ? `<span class="badge bad" title="${esc(A.lockMsg)}">${ic("lock", "sm")}</span>` : ""}${Pm.editPay && !A.isLocked(p.date) ? `<button class="icon-btn sm" data-a="editp" data-id="${p.id}" title="تعديل">${ic("edit", "sm")}</button>` : ""}${Pm.delPay && !A.isLocked(p.date) ? `<button class="icon-btn sm danger" data-a="delp" data-id="${p.id}" title="حذف">${ic("trash", "sm")}</button>` : ""}</td></tr>`).join("")}</tbody></table></div>`;
      }
      if (this.tab === "debts") {
        if (!ds.length) return empty("box", "لا توجد ديون", "عند أخذ الزبون كبل أو قطع أو أي شيء دون دفع، سجّله هنا", Pm.debt ? '<button class="btn btn-primary" data-a="debt">' + ic("plus") + " تسجيل دين</button>" : "");
        return `<div class="table-wrap to-cards"><table class="tbl"><thead><tr><th>الوصف</th><th>التاريخ</th><th>المبلغ</th><th>المسدّد</th><th>المتبقي</th><th>الحالة</th><th></th></tr></thead><tbody>${ds.map(d => { const rem = d.amount - (d.paid || 0), od = d.dueDate && d.dueDate < A.today() && rem > 0; return `<tr><td class="first"><b>${esc(d.title)}</b><br><small class="faint">${esc(A.CATS[d.category] || "")}${d.dueDate ? " • موعد السداد " + A.fmtDate(d.dueDate) : ""}</small></td><td data-l="التاريخ"><span class="num">${A.fmtDate(d.date)}</span></td><td data-l="المبلغ">${A.money(d.amount, A.curOf(d))}</td><td data-l="المسدّد" class="ok">${A.money(d.paid || 0, A.curOf(d))}</td><td data-l="المتبقي"><b class="${rem > 0 ? "bad" : "ok"}">${A.money(rem, A.curOf(d))}</b></td><td data-l="الحالة">${rem <= 0.0001 ? '<span class="badge ok">مسدّد</span>' : od ? '<span class="badge bad">متأخر</span>' : d.paid > 0 ? '<span class="badge warn">جزئي</span>' : '<span class="badge info">مفتوح</span>'}</td><td class="act">${Pm.debt && rem > 0.0001 ? `<button class="btn sm btn-ok" data-a="settle" data-id="${d.id}">تسديد</button>` : ""}${Pm.debt ? `<button class="icon-btn sm" data-a="editd" data-id="${d.id}">${ic("edit", "sm")}</button>` : ""}${Pm.delDebt ? `<button class="icon-btn sm danger" data-a="deld" data-id="${d.id}">${ic("trash", "sm")}</button>` : ""}</td></tr>`; }).join("")}</tbody></table></div>`;
      }
      const L = this.logs; if (!L) return `<div style="padding:20px">${skeleton(4)}</div>`; if (!L.length) return empty("activity", "لا يوجد نشاط مسجّل");
      return `<div style="padding:20px" class="timeline">${L.map(l => A.V.logItem(l, true)).join("")}</div>`;
    }
  };

  const LOGMAP = { "customer.add": ["userplus", "ok"], "customer.edit": ["edit", ""], "customer.delete": ["trash", "bad"], "payment.add": ["dollar", "ok"], "payment.edit": ["edit", "warn"], "payment.delete": ["trash", "bad"], "debt.add": ["box", "warn"], "debt.edit": ["edit", "warn"], "debt.settle": ["check", "ok"], "debt.delete": ["trash", "bad"], "user.add": ["userplus", "ok"], "user.edit": ["shield", ""], "settings.edit": ["sliders", ""], "import": ["upload", "ok"], "auth.login": ["user", ""], "auth.logout": ["logout", ""], "customer.remind": ["chat", ""], "trash.restore": ["undo", "ok"], "trash.purge": ["trash", "bad"], "expense.add": ["card", "warn"], "expense.edit": ["edit", "warn"], "expense.delete": ["trash", "bad"], "closing.submit": ["receipt", "ok"], "closing.confirm": ["check", "ok"], "logs.purge": ["trash", "bad"], "customer.merge": ["users", "warn"], "month.lock": ["lock", "warn"], "month.unlock": ["lock", ""], "data.fix": ["shield", "ok"], "user.kick": ["logout", "warn"], "data.demo": ["db", ""] };
  A.V.LOGMAP = LOGMAP;
  A.V.logItem = (l, hideCust) => { const [i, cls] = LOGMAP[l.action] || ["activity", ""]; return `<div class="tl-item"><div class="tl-ico ${cls}">${ic(i)}</div><div class="tl-body"><p>${esc(l.summary)}</p><small><span>${ic("user", "sm")} ${esc(l.userName || "")}</span><span>${ic("clock", "sm")} ${A.fmtDateTime(l.ts || l.tsClient)}</span>${!hideCust && l.customerId ? `<a class="link" href="#/customer/${l.customerId}">فتح الزبون</a>` : ""}</small>${l.before ? `<div class="kv"><span>قبل</span><span>${esc(l.before)}</span><span>بعد</span><span>${esc(l.after)}</span></div>` : ""}${l.changes ? `<div class="kv"><span>الحقول</span><span>${esc(l.changes)}</span></div>` : ""}</div></div>`; };
})();
