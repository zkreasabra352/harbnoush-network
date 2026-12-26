/* =====================================================================
   app.js — التشغيل: الدخول، الهيكل، التنقل، لوحة الأوامر، الإشعارات العلوية
   ===================================================================== */
(function () {
  "use strict";
  const A = window.App, S = A.S, $ = A.$, $$ = A.$$, esc = A.esc, ic = A.ic;

  /* ───────────── المظهر ───────────── */
  A.setTheme = t => { document.documentElement.dataset.theme = t; localStorage.setItem("hn_theme", t); const m = $('meta[name="theme-color"]'); if (m) m.content = t === "dark" ? "#060913" : "#f1f4fb"; const b = $("#themeBtn"); if (b) b.innerHTML = ic(t === "dark" ? "sun" : "moon"); };
  A.setTheme(localStorage.getItem("hn_theme") || "dark");

  /* ───────────── شاشة التحميل ───────────── */
  const hideBoot = () => { const b = $("#boot"); if (b) { b.classList.add("gone"); setTimeout(() => b.remove(), 600); } };

  /* ───────────── خلفية الشبكة المتحركة (تسجيل الدخول) ───────────── */
  let netRaf = 0;
  function netStart() {
    const cv = $("#netCanvas"); if (!cv || netRaf) return; const ctx = cv.getContext("2d"); let W, H, nodes = [], pk = [];
    const size = () => { const r = devicePixelRatio > 1.5 ? 1.5 : 1; W = cv.width = innerWidth * r; H = cv.height = innerHeight * r; cv.style.width = innerWidth + "px"; cv.style.height = innerHeight + "px"; const n = Math.round(Math.min(70, innerWidth * innerHeight / 22000)); nodes = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .35 * r, vy: (Math.random() - .5) * .35 * r, r: (1 + Math.random() * 1.6) * r })); };
    size(); addEventListener("resize", size);
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const frame = () => {
      const dark = document.documentElement.dataset.theme === "dark", col = dark ? "129,140,248" : "79,70,229", max = Math.min(W, H) * .22;
      ctx.clearRect(0, 0, W, H);
      nodes.forEach(n => { if (!reduce) { n.x += n.vx; n.y += n.vy; } if (n.x < 0 || n.x > W) n.vx *= -1; if (n.y < 0 || n.y > H) n.vy *= -1; });
      for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < max) { ctx.strokeStyle = `rgba(${col},${(1 - d / max) * .35})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); if (!reduce && Math.random() < .0009 && pk.length < 14) pk.push({ a, b, t: 0 }); }
      }
      nodes.forEach(n => { ctx.fillStyle = `rgba(${dark ? "165,180,252" : "99,102,241"},.85)`; ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, 6.283); ctx.fill(); });
      pk = pk.filter(p => (p.t += .02) < 1); pk.forEach(p => { const x = p.a.x + (p.b.x - p.a.x) * p.t, y = p.a.y + (p.b.y - p.a.y) * p.t; const g = ctx.createRadialGradient(x, y, 0, x, y, 12); g.addColorStop(0, "rgba(34,211,238,.95)"); g.addColorStop(1, "rgba(34,211,238,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 12, 0, 6.283); ctx.fill(); });
      netRaf = requestAnimationFrame(frame);
    }; frame();
  }
  const netStop = () => { cancelAnimationFrame(netRaf); netRaf = 0; };

  /* ───────────── تسجيل الدخول ───────────── */
  const ERR = { "auth/invalid-credential": "البريد الإلكتروني أو كلمة المرور غير صحيحة", "auth/wrong-password": "كلمة المرور غير صحيحة", "auth/user-not-found": "لا يوجد حساب بهذا البريد", "auth/invalid-email": "صيغة البريد غير صحيحة", "auth/too-many-requests": "محاولات كثيرة. انتظر قليلاً ثم أعد المحاولة", "auth/network-request-failed": "لا يوجد اتصال بالإنترنت", "auth/user-disabled": "هذا الحساب معطّل" };
  function loginUI(mode, msg) {
    const box = $("#login"); box.classList.remove("hide"); $("#app").classList.remove("on"); netStart();
    const card = $(".login-card", box);
    if (mode === "blocked") {
      card.innerHTML = `<div class="brand-mark">${ic(msg.icon)}</div><h1>${msg.title}</h1><p class="sub" style="margin-bottom:22px">${msg.text}</p><button class="btn btn-primary block" id="lgBack">${ic("logout")} تسجيل الخروج</button>`;
      $("#lgBack").onclick = () => A.auth.signOut(); return;
    }
    const savedEmail = localStorage.getItem("hn_email") || "", remember = localStorage.getItem("hn_remember") !== "0";
    card.innerHTML = `<div class="brand-mark">${ic("wifi")}</div><h1 dir="ltr">Harbnoush Network</h1><p class="sub">نظام إدارة المشتركين والدفعات — 2027</p>
      <div class="login-err" id="lgErr"></div>
      <form id="lgForm" novalidate method="post" action="#"><div class="field"><label>البريد الإلكتروني</label><div class="input-wrap">${ic("mail")}<input class="input" id="lgEmail" name="email" type="email" dir="ltr" autocomplete="username" placeholder="name@example.com" value="${esc(savedEmail)}" required></div></div>
      <div class="field"><label>كلمة المرور</label><div class="input-wrap">${ic("lock")}<input class="input" id="lgPass" name="password" type="password" dir="ltr" autocomplete="current-password" placeholder="••••••••" required><button type="button" class="eye" id="lgEye" aria-label="إظهار">${ic("eye", "sm")}</button></div></div>
      <label class="check" style="margin-bottom:16px"><input type="checkbox" id="lgRemember" ${remember ? "checked" : ""}> تذكّرني وأبقني مسجّلاً على هذا الجهاز</label>
      <button class="btn btn-primary block" id="lgBtn" style="min-height:50px;font-size:16px">${ic("logout")} تسجيل الدخول</button></form>
      <div style="margin-top:14px;font-size:13px;text-align:center"><button class="link" id="lgTheme" type="button">${document.documentElement.dataset.theme === "dark" ? "الوضع الفاتح" : "الوضع الداكن"}</button></div>
      ${window.IS_DEMO ? `<div style="margin-top:20px;padding:14px;border-radius:14px;background:var(--grad-soft);font-size:13px"><b>🎮 وضع التجربة</b> — بيانات وهمية داخل متصفحك فقط.<div class="row wrap" style="margin-top:10px;gap:8px"><button class="btn sm btn-soft" data-demo="admin@demo.com">مدير</button><button class="btn sm btn-soft" data-demo="ahmad@demo.com">موظف</button><button class="btn sm btn-soft" data-demo="viewer@demo.com">مراقب</button></div></div>` : ""}
      <div class="foot" dir="ltr">© 2027 Harbnoush Network</div>`;
    try { if (sessionStorage.getItem("hn_kicked")) { sessionStorage.removeItem("hn_kicked"); setTimeout(() => { const e = $("#lgErr"); if (e) { e.textContent = "أنهى المدير جلستك. سجّل الدخول من جديد للمتابعة."; e.classList.add("show"); } }, 50); } } catch (e) { }
    const err = $("#lgErr"), show = m => { err.textContent = m; err.classList.remove("show"); void err.offsetWidth; err.classList.add("show"); };
    $("#lgEye").onclick = () => { const p = $("#lgPass"); const t = p.type === "password"; p.type = t ? "text" : "password"; $("#lgEye").innerHTML = ic(t ? "eyeoff" : "eye", "sm"); };
    $("#lgTheme").onclick = () => { A.setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"); loginUI("form"); };
    const submit = async (email, pass) => {
      email = (email || "").trim(); if (!email || !pass) return show("أدخل البريد وكلمة المرور");
      const btn = $("#lgBtn"); btn.disabled = true; btn.innerHTML = `<span class="spin"></span> جارٍ الدخول...`;
      const rem = $("#lgRemember") ? $("#lgRemember").checked : true; localStorage.setItem("hn_remember", rem ? "1" : "0"); if (rem) localStorage.setItem("hn_email", email); else localStorage.removeItem("hn_email");
      try { try { await A.auth.setPersistence(rem ? firebase.auth.Auth.Persistence.LOCAL : firebase.auth.Auth.Persistence.SESSION); } catch (pe) { } await A.auth.signInWithEmailAndPassword(email, pass); } catch (e) { btn.disabled = false; btn.innerHTML = `${ic("logout")} تسجيل الدخول`; show(ERR[e.code] || "تعذّر تسجيل الدخول: " + (e.code || e.message)); }
    };
    $("#lgForm").onsubmit = e => { e.preventDefault(); submit($("#lgEmail").value, $("#lgPass").value); };
    $$("[data-demo]", card).forEach(b => (b.onclick = () => submit(b.dataset.demo, "123456")));
  }

  /* ───────────── الهيكل ───────────── */
  const NAV = [["dashboard", "الرئيسية", "home"], ["customers", "الزبائن", "users"], ["expiring", "المنتهون قريباً", "bell"], ["churn", "المتراجعون", "trend"], ["debts", "الديون", "box"], ["closing", "إغلاق الصندوق", "receipt", false, null, "pay", "featClosing"], ["expenses", "المصاريف", "card", false, null, "expenses"], ["reports", "التقارير", "chart", false, null, "reports"], ["archive", window.ARCHIVE_LABEL || "جرد 2026", "calendar", false, window.ARCHIVE_URL], ["logs", "السجلات", "activity", false, null, "logs"], ["staff", "مراقبة الموظفين", "eye", true], ["trash", "سلة المحذوفات", "trash", true], ["data", "مركز البيانات", "db", true], ["users", "المستخدمون", "shield", "admin"], ["settings", "الإعدادات", "sliders"]];
  function buildShell() {
    const app = $("#app"); if (app.dataset.built) return; app.dataset.built = 1;
    app.innerHTML = `
      <aside class="sidebar"><div class="side-brand"><div class="brand-mark">${ic("wifi")}</div><div dir="ltr" style="text-align:start"><b style="font-size:15.5px">Harbnoush Network</b><small id="yearLbl">إدارة المشتركين</small></div></div>
        <nav class="nav" id="nav"></nav>
        <div class="side-foot"><div id="onlineRow" class="row" style="margin-bottom:12px;gap:6px;flex-wrap:wrap"></div><div class="me" id="meBox"></div></div></aside>
      <div class="side-scrim" id="scrim"></div>
      <div class="main"><header class="topbar"><button class="icon-btn menu-btn" id="menuBtn" aria-label="القائمة">${ic("menu")}</button><button class="icon-btn only-desktop" id="collapseBtn" aria-label="طي القائمة">${ic("menu")}</button><h2 id="pageTitle"></h2>
        <button class="search-trigger" id="searchBtn">${ic("search")}<span>ابحث عن زبون أو صفحة...</span><kbd>Ctrl K</kbd></button>
        <div class="sync" id="syncChip"><i></i><span>متصل</span></div>
        <div class="dd-wrap"><button class="icon-btn" id="bellBtn" aria-label="الإشعارات">${ic("bell")}<span class="badge-dot hide" id="bellDot">0</span></button></div>
        <button class="icon-btn only-desktop" id="themeBtn" aria-label="تبديل المظهر"></button>
        <div class="dd-wrap"><button id="avBtn" style="display:block" aria-label="حسابي"></button></div></header>
        <main id="view"></main></div>
      <nav class="bottom-nav" id="bnav"><a href="#/dashboard" data-n="dashboard">${ic("home")}<span>الرئيسية</span></a><a href="#/customers" data-n="customers">${ic("users")}<span>الزبائن</span></a><button class="mid" id="midAdd" aria-label="دفعة جديدة">${ic("plus")}</button><a href="#/reports" data-n="reports">${ic("chart")}<span>التقارير</span></a><button id="moreBtn">${ic("menu")}<span>المزيد</span></button></nav>`;
    $("#themeBtn").innerHTML = ic(document.documentElement.dataset.theme === "dark" ? "sun" : "moon");
    $("#themeBtn").onclick = () => A.setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
    $("#menuBtn").onclick = $("#moreBtn").onclick = () => app.classList.add("side-open"); $("#scrim").onclick = () => app.classList.remove("side-open");
    $("#collapseBtn").onclick = () => { app.classList.toggle("collapsed"); localStorage.setItem("hn_collapsed", app.classList.contains("collapsed") ? "1" : "0"); };
    if (localStorage.getItem("hn_collapsed") === "1") app.classList.add("collapsed");
    $("#searchBtn").onclick = openPalette;
    $("#midAdd").onclick = () => A.need("pay") && A.V.paymentForm();
    $("#bellBtn").onclick = e => { e.stopPropagation(); toggleDD("bell"); }; $("#avBtn").onclick = e => { e.stopPropagation(); toggleDD("av"); };
    document.addEventListener("click", e => { if (!e.target.closest(".dropdown")) closeDD(); });
    $("#nav").addEventListener("click", () => app.classList.remove("side-open"));
  }
  function renderNav() {
    const T = S.totals || {}, admin = A.can("admin");
    $("#nav").innerHTML = NAV.filter(n => (!n[3] || admin) && (!n[5] || A.can(n[5])) && (!n[6] || A.feat(n[6]))).map(([k, l, i, adm, url]) => url ? `<a href="${esc(url)}" target="_blank" rel="noopener" data-ext="1" title="يفتح موقع الجرد القديم في تبويب جديد">${ic(i)}<span>${l}</span><span style="margin-inline-start:auto;opacity:.6">${ic("ext", "sm")}</span></a>` : `<a href="#/${k}" data-n="${k}">${ic(i)}<span>${l}</span>${k === "customers" && T.late ? `<b class="tag">${T.late}</b>` : ""}${k === "debts" && T.overdueDebts ? `<b class="tag">${T.overdueDebts}</b>` : ""}${k === "churn" && T.churn && T.churn.all ? `<b class="tag">${T.churn.all}</b>` : ""}${k === "expiring" && T.exp && (T.exp.d0 + T.exp.d1) ? `<b class="tag" style="background:var(--warn-bg);color:var(--warn)">${T.exp.d0 + T.exp.d1}</b>` : ""}</a>`).join("") + `<div class="sep"></div><a href="#" id="navOut">${ic("logout")}<span>تسجيل الخروج</span></a>`;
    $("#navOut").onclick = e => { e.preventDefault(); logout(); }; markNav();
    const rb = $("#bnav [data-n=\"reports\"]"); if (rb) rb.style.display = A.can("reports") ? "" : "none";
  }
  const markNav = () => { const n = (location.hash.slice(2).split(/[/?]/)[0]) || "dashboard"; $$("[data-n]").forEach(a => a.classList.toggle("active", a.dataset.n === n || (n === "customer" && a.dataset.n === "customers"))); $$("#bnav [data-n]").forEach(a => a.classList.toggle("on", a.dataset.n === n || (n === "customer" && a.dataset.n === "customers"))); };
  const logout = async () => { const ok = await A.confirm({ title: "تسجيل الخروج", icon: "logout", danger: false, text: "هل تريد تسجيل الخروج من حسابك؟", ok: "خروج" }); if (!ok) return; try { await Promise.race([A.logSession("out"), new Promise(r => setTimeout(r, 900))]); } catch (e) { } try { sessionStorage.removeItem("hn_sess_" + S.user.uid); } catch (e) { } A.auth.signOut(); };

  /* ───────────── القوائم المنسدلة (إشعارات/حساب) ───────────── */
  let ddOpen = null;
  const closeDD = () => { $$(".dropdown.top").forEach(d => d.remove()); ddOpen = null; };
  function toggleDD(kind) {
    if (ddOpen === kind) return closeDD(); closeDD(); ddOpen = kind;
    const host = (kind === "bell" ? $("#bellBtn") : $("#avBtn")).parentElement, d = document.createElement("div"); d.className = "dropdown top"; d.style.cssText = "top:54px;inset-inline-end:0;width:min(380px,92vw)";
    if (kind === "bell") {
      const al = A.alerts(), ns = S.notifs.slice(0, 25);
      d.innerHTML = `<div class="dd-head"><b>الإشعارات</b>${ns.length ? '<button class="link" id="markRead" style="font-size:13px">تحديد الكل كمقروء</button>' : ""}</div><div class="dd-list">${al.length ? `<div style="padding:10px 16px 4px" class="faint"><small>تنبيهات ذكية</small></div>${al.map(a => `<a class="dd-item" href="${a.href}"><div class="t-ico" style="background:var(--${a.cls === "bad" ? "bad" : a.cls}-bg);color:var(--${a.cls})">${ic(a.icon)}</div><div>${esc(a.text)}</div></a>`).join("")}` : ""}${ns.length ? `<div style="padding:10px 16px 4px" class="faint"><small>نشاط الفريق</small></div>${ns.map(n => `<a class="dd-item ${n.read ? "" : "unread"}" href="${n.customerId ? "#/customer/" + n.customerId : "#/logs"}"><div class="t-ico">${ic(n.action.startsWith("payment") ? "dollar" : n.action.startsWith("debt") ? "box" : "users")}</div><div><div>${esc(n.text)}</div><small>${esc(n.by)} • ${A.ago(n.at)}</small></div></a>`).join("")}` : ""}${!al.length && !ns.length ? `<div class="empty" style="padding:34px">${ic("bell")}<b>لا إشعارات</b>ستظهر هنا أنشطة بقية المستخدمين لحظة حدوثها</div>` : ""}</div>`;
      host.appendChild(d); const mr = $("#markRead", d); if (mr) mr.onclick = e => { e.stopPropagation(); A.markNotifsRead(); closeDD(); }; setTimeout(() => A.markNotifsRead(), 1500);
    } else {
      d.style.width = "270px";
      d.innerHTML = `<div style="padding:16px;display:flex;gap:12px;align-items:center;border-bottom:1px solid var(--border)">${A.avatar((S.me && S.me.name) || "?", "", true)}<div style="min-width:0"><b style="display:block">${esc((S.me && S.me.name) || "")}</b><small class="faint" dir="ltr" style="display:block;text-align:start;overflow:hidden;text-overflow:ellipsis">${esc(S.user.email)}</small><span class="badge brand" style="margin-top:4px">${A.roleLabel(S.me && S.me.role)}</span></div></div>
        <a class="menu-item" href="#/settings">${ic("sliders")} الإعدادات</a><button class="menu-item" id="mTheme">${ic("moon")} تبديل المظهر</button>${A.deferredPrompt ? `<button class="menu-item" id="mInstall">${ic("download")} تثبيت التطبيق</button>` : ""}<button class="menu-item danger" id="mOut">${ic("logout")} تسجيل الخروج</button>`;
      host.appendChild(d); $("#mTheme", d).onclick = () => { A.setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"); closeDD(); }; $("#mOut", d).onclick = () => { closeDD(); logout(); };
      const mi = $("#mInstall", d); if (mi) mi.onclick = async () => { closeDD(); A.deferredPrompt.prompt(); await A.deferredPrompt.userChoice; A.deferredPrompt = null; };
    }
  }
  function renderTop() {
    const yl = $("#yearLbl"); if (yl) yl.textContent = "سنة العمل " + S.year; const me = S.me || {}; $("#avBtn").innerHTML = A.avatar(me.name || "?", "", false); $("#meBox").innerHTML = `${A.avatar(me.name || "?", "", true)}<div class="who"><b>${esc(me.name || "")}</b><small>${A.roleLabel(me.role)}</small></div>`;
    const n = A.unreadCount(), dot = $("#bellDot"), al = (A.alerts() || []).length; dot.textContent = n || ""; dot.classList.toggle("hide", !n);
    const on = S.profiles.filter(p => p.id !== S.user.uid && A.isOnline(p.id));
    $("#onlineRow").innerHTML = on.length ? `<small class="faint" style="width:100%">متصلون الآن (${on.length})</small>${on.slice(0, 5).map(p => `<span title="${esc(p.name)}">${A.avatar(p.name, "sm", true)}</span>`).join("")}` : "";
  }
  function renderSync() {
    const c = $("#syncChip"); if (!c) return; let cls = "sync", txt = "متصل ومتزامن";
    if (!S.online) { cls += " off"; txt = "غير متصل — يُحفظ محلياً"; } else if (S.pending) { cls += " busy"; txt = "جارٍ المزامنة..."; }
    c.className = cls; c.lastChild.textContent = txt;
  }

  /* ───────────── لوحة الأوامر (Ctrl+K) ───────────── */
  function openPalette() {
    if ($("#palette")) return; const root = $("#modalRoot"), ov = document.createElement("div"); ov.className = "overlay"; ov.id = "palette";
    ov.innerHTML = `<div class="modal"><div class="p-in">${ic("search")}<input id="pIn" placeholder="ابحث عن زبون، صفحة، أو إجراء..." autocomplete="off"><kbd class="faint" style="font-size:11px">Esc</kbd></div><div class="p-list" id="pList"></div></div>`; root.appendChild(ov);
    const inp = $("#pIn", ov), list = $("#pList", ov); let items = [], idx = 0;
    const acts = [["إضافة دفعة جديدة", "dollar", () => A.V.paymentForm(), "pay"], ["إضافة زبون جديد", "userplus", () => A.V.customerForm(), "cust"], ["تسجيل دين", "box", () => A.V.debtForm(), "debt"], ["تبديل المظهر", "moon", () => A.setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark")], ["تسجيل الخروج", "logout", logout]];
    const draw = () => {
      const q = inp.value.trim().toLowerCase(); items = [];
      const pages = NAV.filter(n => (!n[3] || A.can("admin")) && (!n[5] || A.can(n[5])) && (!n[6] || A.feat(n[6])) && (!q || n[1].includes(q))).map(n => ({ sec: "الصفحات", t: n[1], i: n[2], fn: () => (n[4] ? window.open(n[4], "_blank", "noopener") : A.go("#/" + n[0])) }));
      const ac = acts.filter(a => (!a[3] || A.can(a[3])) && (!q || a[0].includes(q))).map(a => ({ sec: "إجراءات", t: a[0], i: a[1], fn: a[2] }));
      const cs = q ? S.allCustomers.filter(c => [c.name, c.nameEn, c.phone, c.address].join(" ").toLowerCase().includes(q)).sort((x, y) => (y._y === S.year) - (x._y === S.year)).slice(0, 8).map(c => ({ sec: "الزبائن", t: c.name, i: "user", s: c._y !== S.year ? "جرد " + c._y : (c.phone || c.address || ""), fn: () => A.go("#/customer/" + c.id) })) : [];
      items = [...cs, ...ac, ...pages]; idx = Math.min(idx, Math.max(0, items.length - 1)); let last = "";
      list.innerHTML = items.length ? items.map((x, n) => { const h = x.sec !== last ? `<div class="p-sec">${x.sec}</div>` : ""; last = x.sec; return `${h}<div class="p-item ${n === idx ? "on" : ""}" data-i="${n}">${ic(x.i)}<span>${esc(x.t)}</span><small>${esc(x.s || "")}</small></div>`; }).join("") : `<div class="empty" style="padding:30px">لا نتائج</div>`;
      const on = $(".p-item.on", list); if (on) on.scrollIntoView({ block: "nearest" });
    };
    const close = () => ov.remove(), run = n => { const it = items[n]; if (it) { close(); it.fn(); } };
    inp.oninput = () => { idx = 0; draw(); };
    inp.onkeydown = e => { if (e.key === "ArrowDown") { e.preventDefault(); idx = (idx + 1) % items.length; draw(); } else if (e.key === "ArrowUp") { e.preventDefault(); idx = (idx - 1 + items.length) % items.length; draw(); } else if (e.key === "Enter") run(idx); else if (e.key === "Escape") close(); };
    list.onclick = e => { const it = e.target.closest(".p-item"); if (it) run(Number(it.dataset.i)); }; ov.addEventListener("mousedown", e => { if (e.target === ov) close(); });
    draw(); inp.focus();
  }
  document.addEventListener("keydown", e => {
    if (!S.user || !$("#app").classList.contains("on")) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openPalette(); }
    else if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && !$(".overlay")) { e.preventDefault(); openPalette(); }
  });

  /* ───────────── الراوتر ───────────── */
  A.cur = null;
  function route() {
    if (!S.user || !S.me) return; const raw = location.hash.slice(2), [path, qs] = raw.split("?"), parts = path.split("/"), name = parts[0] || "dashboard";
    const params = Object.fromEntries(new URLSearchParams(qs || "")); params.id = parts[1] ? decodeURIComponent(parts[1]) : undefined;
    const needP = { reports: "reports", logs: "logs", staff: "admin", users: "admin", trash: "admin", data: "admin", expenses: "expenses", closing: "pay" }[name]; if (needP && !A.can(needP)) { A.toast("ليست لديك صلاحية لفتح هذه الصفحة", { type: "warn" }); if (location.hash !== "#/dashboard") { location.hash = "#/dashboard"; return; } }
    if (name === "closing" && !A.feat("featClosing")) { location.hash = "#/dashboard"; return; }
    const view = A.views[name] || A.views.dashboard; if (A.cur && A.cur.unmount) A.cur.unmount(); A.cur = view;
    A.recompute(); const host = $("#view"); host.innerHTML = ""; view.mount(host, params); if (view.update) view.update();
    $("#pageTitle").textContent = view.title || ""; markNav(); window.scrollTo(0, 0); $("#app").classList.remove("side-open"); closeDD();
  }
  window.addEventListener("hashchange", route); A.on("route", route);

  // تحديث الصفحة الحالية بوتيرة تكيّفية: إن كان الرسم ثقيلاً على الجهاز (مع بيانات كثيرة وعدة مستخدمين يكتبون معاً) نؤجّل التحديث التالي بما يتناسب مع تكلفته
  let vLast = 0, vCost = 0, vTimer = null;
  const runView = () => { vTimer = null; const t = performance.now(); if (A.cur && A.cur.update) A.cur.update(); vCost = performance.now() - t; vLast = performance.now(); };
  A.on("data", () => { if (!S.user || !S.me) return; renderTop(); renderNav(); renderSync(); if (vTimer) return; vTimer = setTimeout(runView, Math.max(0, vLast + vCost * 3 - performance.now())); });
  A.on("sync", renderSync); A.on("notifs", () => S.me && renderTop());
  A.on("role", () => { renderNav(); route(); A.toast("تم تغيير صلاحياتك: " + A.roleLabel(S.me.role), { type: "info" }); });
  A.on("deactivated", () => { A.auth.signOut(); });
  A.on("kicked", () => { if (S._kicked) return; S._kicked = true; try { sessionStorage.setItem("hn_kicked", "1"); } catch (e) { } A.toast("أنهى المدير جلستك — سيتم تسجيل خروجك الآن", { type: "warn", title: "انتهت الجلسة", ms: 6000 }); setTimeout(() => A.auth.signOut(), 1500); });
  setInterval(() => { if (S.user && S.me) { renderTop(); } }, 60000);

  /* ───────────── الدخول/الخروج ───────────── */
  let started = false;
  function showApp() {
    $("#login").classList.add("hide"); netStop(); buildShell(); const app = $("#app"); app.classList.add("on"); renderNav(); renderTop(); renderSync(); started = true;
    try { const sk = "hn_sess_" + S.user.uid; if (!sessionStorage.getItem(sk)) { sessionStorage.setItem(sk, "1"); A.logSession("in"); } } catch (e) { }
    if (!location.hash || location.hash === "#") location.hash = "#/dashboard"; route(); hideBoot();
  }
  function boot() {
    if (typeof firebase === "undefined") { $("#boot").innerHTML = `<div style="text-align:center;padding:20px"><div class="boot-orb" style="margin:auto;animation:none;background:var(--bad)">${ic("alert")}</div><p style="color:var(--text);font-size:16px;margin-top:20px"><b>تعذّر تحميل Firebase</b></p><p>تحقق من اتصال الإنترنت ثم أعد المحاولة.</p><button class="btn btn-primary" style="margin-top:14px" onclick="location.reload()">إعادة المحاولة</button></div>`; return; }
    A.initFirebase();
    A.auth.onAuthStateChanged(async user => {
      if (!user) { if (started) { A.stop(); location.hash = ""; started = false; const a = $("#app"); a.classList.remove("on"); } S.user = null; loginUI("form"); hideBoot(); return; }
      S.user = user;
      try {
        const st = await A.loadProfile(user);
        if (st === "ok") { A.start(); showApp(); }
        else if (st === "pending") { loginUI("blocked", { icon: "lock", title: "بانتظار التفعيل", text: "تم تسجيل دخولك لكن حسابك غير مضاف للنظام بعد.<br>اطلب من المدير إضافتك من صفحة «المستخدمون»." }); hideBoot(); }
        else { loginUI("blocked", { icon: "shield", title: "الحساب معطّل", text: "تم تعطيل حسابك من قبل المدير." }); hideBoot(); }
      } catch (e) {
        console.error(e); const rules = e && e.code === "permission-denied";
        loginUI("blocked", { icon: "alert", title: rules ? "قواعد الأمان تمنع الدخول" : "حدث خطأ", text: rules ? "انشر ملف <b>firestore.rules</b> المرفق في Firebase Console ← Firestore ← Rules ثم أعد المحاولة." : esc(e.message || "خطأ غير معروف") }); hideBoot();
      }
    });
  }

  /* ───────────── PWA ───────────── */
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); A.deferredPrompt = e; });
  window.addEventListener("appinstalled", () => { A.deferredPrompt = null; A.toast("تم تثبيت التطبيق 🎉", { type: "ok" }); });
  if ("serviceWorker" in navigator && /^https?:/.test(location.protocol) && !window.IS_DEMO) navigator.serviceWorker.register("./sw.js").catch(() => { });

  boot();
})();
