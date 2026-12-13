/* وصل — working demo (client-side only)
   Everything lives in localStorage: accounts, session and each account's data.
   No server, no real email. Label it as a demo wherever it shows. */
(function () {
  "use strict";

  var LS_USERS = "wasal_demo_users_v1";
  var LS_SESSION = "wasal_demo_session_v1";
  var DEMO_EMAIL = "demo@wasal.site";
  var DEMO_PASS = "wasal1234";
  var MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fmt(n) { return Number(n || 0).toLocaleString("en-US"); }
  function money(n) { return fmt(Math.round(n)) + " ج.م"; }
  function pct(a, b) { return b ? Math.round((a / b) * 100) : 0; }
  function dstr(ts) { var d = new Date(ts); return d.getDate() + " " + MONTHS[d.getMonth()]; }
  function uid(p) { return p + Math.random().toString(36).slice(2, 8); }
  function readJSON(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function writeJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }

  function hash(pw, salt) {
    var s = salt + ":" + pw;
    if (window.crypto && crypto.subtle && crypto.subtle.digest && window.TextEncoder) {
      return crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)).then(function (buf) {
        return Array.prototype.map.call(new Uint8Array(buf), function (b) {
          return ("0" + b.toString(16)).slice(-2);
        }).join("");
      });
    }
    var h = 5381;
    for (var i = 0; i < s.length; i++) { h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; }
    return Promise.resolve("f" + h.toString(16));
  }

  var STATUS = {
    new: { label: "جديد", cls: "info" },
    confirmed: { label: "متأكد", cls: "ok" },
    shipped: { label: "في الشحن", cls: "clay" },
    delivered: { label: "تم التسليم", cls: "ok" },
    postponed: { label: "مؤجل", cls: "wait" },
    noanswer: { label: "لا يوجد رد", cls: "wait" },
    cancelled: { label: "ملغي", cls: "bad" },
    duplicate: { label: "مكرر", cls: "clay" }
  };
  var QUEUE_STATES = ["new", "noanswer", "postponed"];
  var GOVERNORATES = ["القاهرة", "الجيزة", "الإسكندرية", "الفيوم", "المنصورة", "أسيوط", "طنطا", "الزقازيق", "بورسعيد", "أسوان", "الأقصر", "الإسماعيلية"];
  var CARRIERS = ["أرامكس", "بوسطة", "ميرسك"];
  var PRODUCTS_SEED = [
    { id: "p1", name: "ساعة يد كلاسيك", sku: "WCH-01", price: 899, cost: 420, stock: { available: 64, reserved: 12, incoming: 30, returned: 4 } },
    { id: "p2", name: "حقيبة جلد طبيعي", sku: "BAG-04", price: 1250, cost: 610, stock: { available: 9, reserved: 5, incoming: 0, returned: 2 } },
    { id: "p3", name: "سيت عناية بالبشرة", sku: "SKN-02", price: 640, cost: 250, stock: { available: 120, reserved: 18, incoming: 60, returned: 6 } },
    { id: "p4", name: "سبراي عطر 100 مل", sku: "PRF-07", price: 480, cost: 190, stock: { available: 4, reserved: 3, incoming: 40, returned: 1 } }
  ];

  function makeSeed(profile) {
    var now = Date.now();
    var day = 86400000;
    var products = JSON.parse(JSON.stringify(PRODUCTS_SEED));
    var team = [
      { id: "u1", name: "سارة", role: "agent", active: true },
      { id: "u2", name: "أحمد", role: "agent", active: true },
      { id: "u3", name: "منى", role: "agent", active: true },
      { id: "u4", name: "كريم", role: "admin", active: true }
    ];
    var first = ["محمد", "فاطمة", "أحمد", "مريم", "يوسف", "نور", "كريم", "هبة", "مصطفى", "سلمى", "عمر", "رنا", "خالد", "دينا", "طارق", "إيمان", "حسن", "ياسمين", "سامي", "شيماء", "محمود", "آية"];
    var last = ["علي", "حسن", "إبراهيم", "سيد", "فؤاد", "كمال", "رمضان", "شعبان", "منصور", "عبد الله", "الشريف", "سالم"];
    var mix = ["delivered", "delivered", "delivered", "delivered", "shipped", "shipped", "confirmed", "confirmed", "new", "new", "new", "cancelled", "postponed", "duplicate", "noanswer"];
    var orders = [];
    var seq = 1042;
    for (var i = 0; i < 54; i++) {
      var created = now - Math.floor(Math.random() * 13) * day - Math.floor(Math.random() * 20) * 3600000;
      var st = mix[Math.floor(Math.random() * mix.length)];
      if (i < 9) st = "new";
      var p = products[Math.floor(Math.random() * products.length)];
      var qty = Math.random() < 0.82 ? 1 : 2;
      var tl = [{ at: created, label: "الأوردر اتسجل من الفورم" }];
      if (st !== "new") tl.push({ at: created + 3600000, label: "محاولة تأكيد على التليفون" });
      if (["confirmed", "shipped", "delivered"].indexOf(st) !== -1) tl.push({ at: created + 7200000, label: "اتأكد مع العميل" });
      if (["shipped", "delivered"].indexOf(st) !== -1) tl.push({ at: created + 2 * day, label: "اتسلّم للشركة" });
      if (st === "delivered") tl.push({ at: created + 4 * day, label: "اتحصّل المبلغ من العميل" });
      if (st === "cancelled") tl.push({ at: created + 5400000, label: "العميل لغى الأوردر" });
      orders.push({
        id: uid("o"),
        code: "WS-" + (seq++),
        customer: first[Math.floor(Math.random() * first.length)] + " " + last[Math.floor(Math.random() * last.length)],
        phone: "01" + (Math.floor(Math.random() * 3)) + Math.floor(10000000 + Math.random() * 89999999),
        gov: GOVERNORATES[Math.floor(Math.random() * GOVERNORATES.length)],
        address: "شارع " + (Math.floor(Math.random() * 40) + 1) + "، الدور " + (Math.floor(Math.random() * 8) + 1),
        productId: p.id,
        qty: qty,
        price: p.price,
        shipping: 65,
        status: st,
        agentId: team[Math.floor(Math.random() * 3)].id,
        carrier: CARRIERS[Math.floor(Math.random() * CARRIERS.length)],
        createdAt: created,
        timeline: tl,
        tracking: ["shipped", "delivered"].indexOf(st) !== -1 ? "ARX" + Math.floor(100000000 + Math.random() * 899999999) : "",
        note: ""
      });
    }
    orders.sort(function (a, b) { return b.createdAt - a.createdAt; });
    return {
      version: 1,
      profile: { name: profile.name || "صاحب المتجر", business: profile.business || "نُور ستور", phone: profile.phone || "" },
      products: products,
      team: team,
      orders: orders,
      movements: [
        { at: now - 2 * day, product: "سيت عناية بالبشرة", kind: "استلام", qty: 60, note: "شحنة من المورد" },
        { at: now - 4 * day, product: "ساعة يد كلاسيك", kind: "صرف", qty: 18, note: "شحن أوردرات" },
        { at: now - 6 * day, product: "سبراي عطر 100 مل", kind: "مرتجع", qty: 1, note: "مرتجع من عميل" }
      ],
      settings: {
        integrations: { whatsapp: true, bosta: true, aramex: false, shopify: false, sheets: true },
        autoConfirm: false,
        collectFee: 12
      },
      seq: seq
    };
  }

  var S = { user: null, email: "", data: null, route: "", modal: null, filter: "all", search: "", tab: "start", authError: "", busy: false };

  function save() {
    if (!S.email || !S.data) return;
    var users = readJSON(LS_USERS, {});
    if (users[S.email]) { users[S.email].data = S.data; writeJSON(LS_USERS, users); }
  }
  function toast(text) {
    var t = $("#toast");
    if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
    t.textContent = text;
    t.classList.add("show");
    clearTimeout(t._tm);
    t._tm = setTimeout(function () { t.classList.remove("show"); }, 2600);
  }
  function go(hash) {
    if (location.hash === hash) { render(); return; }
    location.hash = hash;
  }
  function route() {
    var h = (location.hash || "").replace(/^#\/?/, "");
    return h || "overview";
  }

  /* ---------------- auth ---------------- */

  function ensureDemoAccount() {
    var users = readJSON(LS_USERS, {});
    if (users[DEMO_EMAIL]) return Promise.resolve(users[DEMO_EMAIL]);
    return hash(DEMO_PASS, "wasal-demo").then(function (h) {
      var u = {
        email: DEMO_EMAIL,
        name: "محمد",
        salt: "wasal-demo",
        hash: h,
        createdAt: Date.now(),
        data: makeSeed({ name: "محمد", business: "نُور ستور", phone: "01000000000" })
      };
      users[DEMO_EMAIL] = u;
      writeJSON(LS_USERS, users);
      return u;
    });
  }

  function makeProfile(profile) {
    var users = readJSON(LS_USERS, {});
    var n = Object.keys(users).length + 1;
    var email = "demo-" + Math.random().toString(36).slice(2, 7) + "@example.test";
    users[email] = {
      email: email,
      name: profile.name || ("تجربة " + n),
      salt: "demo",
      createdAt: Date.now(),
      data: makeSeed({ name: profile.name || ("تجربة " + n), business: profile.business || ("متجر تجريبي " + n), phone: profile.phone || "01000000000" })
    };
    writeJSON(LS_USERS, users);
    return users[email];
  }

  function signIn(email) {
    var users = readJSON(LS_USERS, {});
    if (!users[email]) return Promise.reject("الملف ده مش موجود على الجهاز ده.");
    return Promise.resolve(users[email]);
  }

  function enter(u) {
    S.user = { email: u.email, name: u.name };
    S.email = u.email;
    S.data = u.data;
    S.route = route();
    render();
  }

  function signOut() {
    localStorage.removeItem(LS_SESSION);
    S.user = null; S.email = ""; S.data = null; S.modal = null;
    location.hash = "";
    render();
  }

  /* ---------------- shell ---------------- */

  var ICONS = {
    grid: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>',
    inbox: '<path d="M4 5h16v10l-4 4H8l-4-4z"/><path d="M4 15h5l1 2h4l1-2h5"/>',
    box: '<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8"/>',
    truck: '<path d="M3 7h11v8H3zM14 10h4l3 3v2h-7z"/><circle cx="7" cy="17" r="1.6"/><circle cx="17" cy="17" r="1.6"/>',
    chart: '<path d="M4 20V9M10 20V4M16 20v-7M22 20H2"/>',
    users: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 11a3 3 0 100-6"/><path d="M21 20c0-2.8-1.9-5-4.5-5.7"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    search: '<circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/>',
    out: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h9"/>'
  };
  function icon(name) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[name] || "") + "</svg>";
  }

  var NAV = [
    { slug: "overview", label: "نظرة عامة", ic: "grid" },
    { slug: "queue", label: "تأكيد الأوردرات", ic: "inbox" },
    { slug: "orders", label: "الأوردرات", ic: "box" },
    { slug: "shipping", label: "الشحن والتسليم", ic: "truck" },
    { slug: "warehouse", label: "المخزن", ic: "box" },
    { slug: "analytics", label: "التحليلات", ic: "chart" },
    { slug: "team", label: "الفريق", ic: "users" },
    { slug: "settings", label: "الإعدادات", ic: "gear" }
  ];

  function queueCount() {
    return S.data.orders.filter(function (o) { return QUEUE_STATES.indexOf(o.status) !== -1; }).length;
  }

  function shell(title, crumb, body) {
    var d = S.data;
    var initials = (d.profile.name || "و").trim().charAt(0);
    return (
      '<div class="demo-bar">' +
      "<b>نسخة تجريبية</b><span>— البيانات محفوظة في المتصفح ده بس، مفيش سيرفر ولا إيميلات حقيقية.</span>" +
      '<span class="spacer"></span><a href="../index.html">رجوع للموقع</a></div>' +
      '<div class="app">' +
      '<aside class="side">' +
      '<div class="side-brand"><span class="mark">' + icon("truck") + "</span><div>وصل<small>سيستم الدفع عند الاستلام</small></div></div>" +
      '<div class="brand-switch"><span>' + esc(d.profile.business) + "</span><span class=\"caret\">▾</span></div>" +
      '<div class="side-label">اللوحة</div>' +
      NAV.map(function (n) {
        var count = n.slug === "queue" ? queueCount() : 0;
        return (
          '<a class="side-link' + (n.slug === S.route ? " active" : "") + '" href="#/' + n.slug + '">' +
          icon(n.ic) + "<span>" + n.label + "</span>" +
          (count ? '<span class="count">' + count + "</span>" : "") + "</a>"
        );
      }).join("") +
      '<div class="side-foot">' +
      '<a href="../index.html">' + icon("out") + "<span>الموقع التعريفي</span></a>" +
      "</div></aside>" +
      '<div class="main">' +
      '<header class="topbar">' +
      '<button class="icon-btn menu-btn" data-act="menu" aria-label="القائمة">' + icon("menu") + "</button>" +
      "<div><h1>" + esc(title) + '</h1><div class="crumb">' + esc(crumb) + "</div></div>" +
      '<span class="spacer"></span>' +
      '<span class="demo-flag">تجريبي</span>' +
      '<div class="avatar-menu">' +
      '<button class="avatar" data-act="avatar" aria-label="الحساب">' + esc(initials) + "</button>" +
      (S.menuOpen
        ? '<div class="menu"><div class="who"><b>' + esc(d.profile.name) + "</b><span>" + esc(S.email) + "</span></div>" +
          '<button data-act="settings">الإعدادات</button><button data-act="signout">تسجيل الخروج</button></div>'
        : "") +
      "</div></header>" +
      '<main class="content">' + body + "</main></div></div>"
    );
  }

  /* ---------------- auth view ---------------- */

  function authView() {
    var tab = S.tab || "start";
    var users = readJSON(LS_USERS, {});
    var emails = Object.keys(users).sort(function (a, b) { return (users[b].createdAt || 0) - (users[a].createdAt || 0); });

    var note =
      '<div class="safety-note"><b>متكتبش بيانات حقيقية.</b> دي نسخة تجريبية شغالة في المتصفح: الأسماء والأرقام والبيانات كلها وهمية، ومتكتبش اسم عميل حقيقي ولا رقمه. مفيش سيرفر بيستقبل حاجة، وكل حاجة بتتخزن على الجهاز ده وبس.</div>';

    var head = "<h1>جرّب وصل من جوّه</h1>" +
      "<p>لوحة شغالة ببيانات جاهزة: تأكيد أوردرات، شحن، مخزن، تحليلات. دوس وادخل، من غير تسجيل ولا إيميل.</p>";

    var startBlock =
      '<button class="btn btn-primary btn-block btn-lg" data-act="demo-login">ابدأ التجربة فورًا — حساب جاهز</button>' +
      '<div class="or"><span>أو</span></div>' +
      '<div class="auth-alt">' +
      '<button class="btn btn-ghost btn-block" data-act="tab" data-tab="signup">أنشئ ملف تجريبي جديد</button>' +
      (emails.length ? '<button class="btn btn-ghost btn-block" data-act="tab" data-tab="login">الملفات المحفوظة هنا (' + emails.length + ")</button>" : "") +
      "</div>";

    var signupBlock =
      '<form data-form="signup" class="form-grid">' +
      '<div class="form-grid two">' +
      '<div class="field"><label>اسمك (وهمي)</label><input name="name" value="تجربة" placeholder="اسم وهمي"></div>' +
      '<div class="field"><label>اسم المتجر (وهمي)</label><input name="business" value="متجر تجريبي" placeholder="اسم وهمي"></div>' +
      "</div>" +
      '<div class="field"><label>موبايل وهمي</label><input name="phone" inputmode="tel" value="01000000000"><span class="hint">أي رقم وهمي، متكتبش رقمك.</span></div>' +
      '<button class="btn btn-primary btn-block" type="submit">اعمل الملف وابدأ</button>' +
      '<button class="btn btn-ghost btn-block" type="button" data-act="tab" data-tab="start">رجوع</button>' +
      "</form>";

    var loginBlock =
      '<div class="profile-list">' +
      emails.map(function (e) {
        var u = users[e];
        var d = new Date(u.createdAt || Date.now());
        return '<div class="list-row"><div class="meta"><b>' + esc((u.data && u.data.profile && u.data.profile.business) || u.name || "ملف تجريبي") + "</b>" +
          "<span>" + esc(e) + " · " + d.getDate() + " " + MONTHS[d.getMonth()] + "</span></div>" +
          '<span class="spacer"></span><button class="btn btn-xs btn-primary" data-act="enter-profile" data-email="' + esc(e) + '">دخول</button>' +
          '<button class="btn btn-xs btn-ghost" data-act="delete-profile" data-email="' + esc(e) + '">حذف</button></div>';
      }).join("") +
      "</div>" +
      '<button class="btn btn-ghost btn-block" style="margin-top:14px" data-act="tab" data-tab="start">رجوع</button>';

    return (
      '<div class="auth"><div class="auth-wrap">' +
      '<div class="auth-brand"><span class="mark">' + icon("truck") + "</span><div>وصل<small>سيستم إدارة أوردرات الدفع عند الاستلام</small></div></div>" +
      '<div class="auth-card">' +
      (tab === "start" ? head + note + startBlock : "") +
      (tab === "signup" ? "<h1>ملف تجريبي جديد</h1><p>ملف وهمي بالكامل، وله بياناته لوحده.</p>" + note + signupBlock : "") +
      (tab === "login" ? "<h1>الملفات على الجهاز ده</h1><p>كل ملف له بياناته لوحده، والتنقل بينهم فوري.</p>" + note + loginBlock : "") +
      '<p class="auth-note">النسخة دي تجريبية: مفيش تسجيل حقيقي ولا كلمة سر ولا إيميلات بتتبعت. تقدر تمسح أي ملف من هنا أو من الإعدادات في أي وقت.</p>' +
      "</div></div></div>"
    );
  }

  /* ---------------- helpers ---------------- */

  function productOf(id) {
    for (var i = 0; i < S.data.products.length; i++) { if (S.data.products[i].id === id) return S.data.products[i]; }
    return { name: "منتج", price: 0, cost: 0, sku: "" };
  }
  function agentOf(id) {
    for (var i = 0; i < S.data.team.length; i++) { if (S.data.team[i].id === id) return S.data.team[i]; }
    return { name: "غير محدد" };
  }
  function badge(st) {
    var m = STATUS[st] || STATUS.new;
    return '<span class="badge ' + m.cls + '"><span class="dot"></span>' + m.label + "</span>";
  }
  function byStatus() {
    var c = {};
    S.data.orders.forEach(function (o) { c[o.status] = (c[o.status] || 0) + 1; });
    return c;
  }
  function pushTimeline(o, label) {
    o.timeline = o.timeline || [];
    o.timeline.push({ at: Date.now(), label: label });
  }
  function stock(o, key, delta) {
    var p = productOf(o.productId);
    if (!p.stock) return;
    p.stock[key] = Math.max(0, (p.stock[key] || 0) + delta);
  }

  function setStatus(o, st, msg) {
    var prev = o.status;
    if (prev === st) return;
    if (prev === "confirmed" && st !== "confirmed") stock(o, "reserved", -o.qty);
    if (st === "confirmed") { stock(o, "reserved", o.qty); pushTimeline(o, "اتأكد مع العميل"); }
    if (st === "delivered") { stock(o, "reserved", -o.qty); stock(o, "available", -o.qty); pushTimeline(o, "اتسلّم واتحصّل"); }
    if (st === "shipped") pushTimeline(o, "خرج مع شركة الشحن");
    if (st === "cancelled") { if (prev === "confirmed") { /* already released above */ } pushTimeline(o, "اتلغى"); }
    if (st === "duplicate") pushTimeline(o, "مكرر");
    if (st === "noanswer") pushTimeline(o, "لا يوجد رد، هيتصل تاني");
    if (st === "postponed") pushTimeline(o, "العميل طلب تأجيل");
    o.status = st;
    save();
    render();
    if (msg) toast(msg);
  }

  /* ---------------- overview ---------------- */

  function viewOverview() {
    var d = S.data, orders = d.orders, today = new Date();
    today.setHours(0, 0, 0, 0);
    var todayOrders = orders.filter(function (o) { return o.createdAt >= today.getTime(); });
    var counts = byStatus();
    var delivered = orders.filter(function (o) { return o.status === "delivered"; });
    var active = orders.filter(function (o) { return ["confirmed", "shipped"].indexOf(o.status) !== -1; });
    var revenue = delivered.reduce(function (s, o) { return s + o.price * o.qty; }, 0);
    var profit = delivered.reduce(function (s, o) { return s + (o.price - productOf(o.productId).cost) * o.qty; }, 0);
    var deliveredRate = pct(delivered.length, delivered.length + (counts.cancelled || 0));

    var days = [];
    for (var i = 6; i >= 0; i--) {
      var t = new Date(today.getTime() - i * 86400000);
      var next = t.getTime() + 86400000;
      var n = orders.filter(function (o) { return o.createdAt >= t.getTime() && o.createdAt < next; }).length;
      days.push({ label: dstr(t.getTime()), n: n, today: i === 0 });
    }
    var maxDay = Math.max.apply(null, days.map(function (x) { return x.n; }).concat([1]));

    var queue = orders.filter(function (o) { return QUEUE_STATES.indexOf(o.status) !== -1; }).slice(0, 4);

    var prodCount = {};
    orders.forEach(function (o) {
      if (o.status === "delivered") prodCount[o.productId] = (prodCount[o.productId] || 0) + o.qty;
    });
    var prodRows = Object.keys(prodCount).map(function (k) { return { name: productOf(k).name, n: prodCount[k] }; })
      .sort(function (a, b) { return b.n - a.n; });
    var maxProd = Math.max.apply(null, prodRows.map(function (r) { return r.n; }).concat([1]));

    var body =
      '<div class="kpis">' +
      '<div class="kpi accent"><div class="k-label">أوردرات النهارده</div><div class="k-value">' + fmt(todayOrders.length) + '</div><div class="k-delta">' + fmt(counts.new || 0) + " مستني تأكيد</div></div>" +
      '<div class="kpi"><div class="k-label">شغالين دلوقتي</div><div class="k-value">' + fmt(active.length) + '</div><div class="k-delta">متأكد + في الشحن</div></div>' +
      '<div class="kpi"><div class="k-label">نسبة التسليم</div><div class="k-value">' + deliveredRate + '%</div><div class="k-delta' + (deliveredRate < 60 ? " down" : "") + '">' + fmt(delivered.length) + " أوردر اتسلّم</div></div>" +
      '<div class="kpi"><div class="k-label">صافي التحصيل</div><div class="k-value">' + fmt(revenue) + '</div><div class="k-delta">ربح تقديري ' + fmt(profit) + " ج.م</div></div>" +
      "</div>" +
      '<div class="cols">' +
      '<section class="card"><div class="card-head"><h2>أوردرات آخر ٧ أيام</h2><span class="spacer"></span><span class="hint">اضغط على أي رقم يوديك للأوردرات</span></div>' +
      '<div class="chart">' +
      days.map(function (x) {
        var h = Math.round((x.n / maxDay) * 130) + 4;
        return '<div class="chart-col' + (x.today ? " today" : "") + '"><span class="chart-val">' + x.n + '</span><span class="chart-bar" style="height:' + h + 'px"></span><span class="chart-cap">' + x.label + "</span></div>";
      }).join("") +
      "</div></section>" +
      '<section class="card"><div class="card-head"><h2>محتاجين شغل</h2><span class="spacer"></span><a class="btn btn-xs btn-ghost" href="#/queue">الطابور</a></div>' +
      (queue.length
        ? queue.map(function (o) {
            return '<div class="list-row"><div class="meta"><b>' + esc(o.customer) + "</b><span>" + esc(o.code) + " · " + esc(o.gov) + " · " + dstr(o.createdAt) + "</span></div>" +
              '<span class="spacer"></span><button class="btn btn-xs btn-soft" data-act="confirm" data-id="' + o.id + '">تأكيد</button></div>';
          }).join("")
        : '<div class="empty">مفيش حاجة مستنية. تمام.</div>') +
      "</section></div>" +
      '<div class="cols">' +
      '<section class="card"><div class="card-head"><h2>أكتر منتجات بتتسلّم</h2></div>' +
      (prodRows.length
        ? prodRows.map(function (r) {
            return '<div class="bar-row"><span class="bar-name">' + esc(r.name) + '</span><span class="bar-track"><span class="bar-fill" style="width:' + Math.round((r.n / maxProd) * 100) + '%"></span></span><span class="bar-val">' + r.n + "</span></div>";
          }).join("")
        : '<div class="empty">لسه مفيش تسليمات.</div>') +
      "</section>" +
      '<section class="card"><div class="card-head"><h2>آخر حركة</h2></div><div class="timeline">' +
      orders.slice(0, 4).map(function (o) {
        return '<div class="tl-item done"><span class="tl-dot">✓</span><div class="tl-body"><b>' + esc(o.code) + " · " + esc(o.customer) + "</b><span>" + (STATUS[o.status] || {}).label + " · " + dstr(o.createdAt) + "</span></div></div>";
      }).join("") +
      "</div></section></div>";
    return { title: "نظرة عامة", crumb: d.profile.business + " · تجريبي", body: body };
  }

  /* ---------------- queue ---------------- */

  function viewQueue() {
    var orders = S.data.orders.filter(function (o) { return QUEUE_STATES.indexOf(o.status) !== -1; });
    var counts = byStatus();
    var tabs = [
      { k: "all", label: "الكل" },
      { k: "new", label: "جديد" },
      { k: "noanswer", label: "لا يوجد رد" },
      { k: "postponed", label: "مؤجل" }
    ];
    var shown = orders.filter(function (o) { return S.filter === "all" || o.status === S.filter; });

    var body =
      '<div class="card"><div class="card-head"><div class="queue-tabs">' +
      tabs.map(function (t) {
        var n = t.k === "all" ? orders.length : counts[t.k] || 0;
        return '<button class="tab' + (S.filter === t.k ? " active" : "") + '" data-act="filter" data-filter="' + t.k + '">' + t.label + " (" + n + ")</button>";
      }).join("") +
      '</div><span class="spacer"></span><span class="hint">' + shown.length + " أوردر مستني</span></div>" +
      (shown.length
        ? shown.map(function (o) {
            var p = productOf(o.productId);
            return '<div class="order-card"><div class="order-main">' +
              '<div class="order-title">' + esc(o.customer) + badge(o.status) + '<span class="note">' + esc(o.code) + "</span></div>" +
              '<div class="order-meta"><span>' + esc(o.phone) + "</span><span>" + esc(o.gov) + "</span><span>" + esc(o.address) + "</span><span>" + dstr(o.createdAt) + "</span></div>" +
              '<div class="order-product"><span>' + esc(p.name) + " × " + o.qty + "</span><b>" + money(o.price * o.qty) + "</b><span>مسؤول: " + esc(agentOf(o.agentId).name) + "</span></div>" +
              "</div>" +
              '<div class="order-actions">' +
              '<button class="btn btn-xs btn-primary" data-act="set" data-id="' + o.id + '" data-status="confirmed">تأكيد</button>' +
              '<button class="btn btn-xs btn-ghost" data-act="set" data-id="' + o.id + '" data-status="noanswer">لا يوجد رد</button>' +
              '<button class="btn btn-xs btn-ghost" data-act="set" data-id="' + o.id + '" data-status="postponed">تأجيل ٢٤ ساعة</button>' +
              '<button class="btn btn-xs btn-ghost" data-act="set" data-id="' + o.id + '" data-status="duplicate">مكرر</button>' +
              '<button class="btn btn-xs btn-danger" data-act="set" data-id="' + o.id + '" data-status="cancelled">إلغاء</button>' +
              "</div></div>";
          }).join("")
        : '<div class="empty">مفيش أوردرات في الحالة دي.</div>') +
      "</div>";
    return { title: "تأكيد الأوردرات", crumb: "كل أوردر جديد بيتأكد من هنا", body: body };
  }

  /* ---------------- orders ---------------- */

  function viewOrders() {
    var orders = S.data.orders.slice().sort(function (a, b) { return b.createdAt - a.createdAt; });
    var q = (S.search || "").trim().toLowerCase();
    var shown = orders.filter(function (o) {
      var okS = S.filter === "all" || o.status === S.filter;
      var text = (o.code + " " + o.customer + " " + o.phone + " " + o.gov + " " + productOf(o.productId).name).toLowerCase();
      return okS && (!q || text.indexOf(q) !== -1);
    });
    var counts = byStatus();
    var filters = [
      { k: "all", label: "الكل" }, { k: "new", label: "جديد" }, { k: "confirmed", label: "متأكد" },
      { k: "shipped", label: "في الشحن" }, { k: "delivered", label: "تم التسليم" },
      { k: "cancelled", label: "ملغي" }, { k: "duplicate", label: "مكرر" }
    ];
    var body =
      '<div class="card"><div class="card-head">' +
      '<div class="toolbar" style="flex:1"><button class="btn btn-primary btn-xs" data-act="new-order">' + icon("plus") + " أوردر جديد</button>" +
      '<input class="search" id="orders-search" type="search" placeholder="دوّر بالكود أو الاسم أو التليفون" value="' + esc(S.search) + '">' + "</div></div>" +
      '<div class="queue-tabs" style="margin-bottom:12px">' +
      filters.map(function (f) {
        var n = f.k === "all" ? orders.length : counts[f.k] || 0;
        return '<button class="tab' + (S.filter === f.k ? " active" : "") + '" data-act="filter" data-filter="' + f.k + '">' + f.label + " (" + n + ")</button>";
      }).join("") +
      "</div>" +
      '<div class="table-wrap"><table><thead><tr><th>الكود</th><th>العميل</th><th>المحافظة</th><th>المنتج</th><th>الإجمالي</th><th>الحالة</th><th>المسؤول</th><th>التاريخ</th><th></th></tr></thead><tbody>' +
      (shown.length
        ? shown.map(function (o) {
            var p = productOf(o.productId);
            return "<tr><td><strong>" + esc(o.code) + "</strong></td><td>" + esc(o.customer) + '<div class="muted">' + esc(o.phone) + "</div></td><td>" + esc(o.gov) +
              "</td><td>" + esc(p.name) + ' <span class="muted">×' + o.qty + "</span></td><td class=\"num\">" + money(o.price * o.qty) +
              "</td><td>" + badge(o.status) + "</td><td>" + esc(agentOf(o.agentId).name) + "</td><td>" + dstr(o.createdAt) + "</td>" +
              '<td><button class="btn btn-xs btn-ghost" data-act="open" data-id="' + o.id + '">فتح</button></td></tr>';
          }).join("")
        : '<tr><td colspan="9"><div class="empty">مفيش نتايج.</div></td></tr>') +
      "</tbody></table></div></div>";
    return { title: "الأوردرات", crumb: shown.length + " من " + orders.length, body: body };
  }

  /* ---------------- shipping ---------------- */

  function viewShipping() {
    var ready = S.data.orders.filter(function (o) { return o.status === "confirmed"; });
    var moving = S.data.orders.filter(function (o) { return o.status === "shipped"; });
    var done = S.data.orders.filter(function (o) { return o.status === "delivered"; }).slice(0, 6);

    function card(o, actions) {
      var p = productOf(o.productId);
      return '<div class="order-card"><div class="order-main">' +
        '<div class="order-title">' + esc(o.customer) + badge(o.status) + '<span class="note">' + esc(o.code) + "</span></div>" +
        '<div class="order-meta"><span>' + esc(o.gov) + "</span><span>" + esc(o.address) + "</span><span>" + esc(o.carrier) + "</span>" +
        (o.tracking ? "<span>" + esc(o.tracking) + "</span>" : "") + "</div>" +
        '<div class="order-product"><span>' + esc(p.name) + " × " + o.qty + "</span><b>" + money(o.price * o.qty) + "</b></div>" +
        "</div><div class=\"order-actions\">" + actions + "</div></div>";
    }

    var body =
      '<section class="card"><div class="card-head"><h2>جاهزين للشحن</h2><span class="spacer"></span><span class="hint">' + ready.length + " أوردر</span></div>" +
      (ready.length
        ? ready.map(function (o) {
            return card(o, '<button class="btn btn-xs btn-primary" data-act="ship" data-id="' + o.id + '">إنشاء بوليصة</button>' +
              '<button class="btn btn-xs btn-ghost" data-act="set" data-id="' + o.id + '" data-status="cancelled">إلغاء</button>');
          }).join("")
        : '<div class="empty">مفيش أوردرات مستنية الشحن.</div>') +
      "</section>" +
      '<section class="card"><div class="card-head"><h2>في الطريق</h2><span class="spacer"></span><span class="hint">' + moving.length + " أوردر</span></div>" +
      (moving.length
        ? moving.map(function (o) {
            return card(o, '<button class="btn btn-xs btn-primary" data-act="set" data-id="' + o.id + '" data-status="delivered">تم التسليم</button>' +
              '<button class="btn btn-xs btn-ghost" data-act="set" data-id="' + o.id + '" data-status="postponed">مرتجع</button>');
          }).join("")
        : '<div class="empty">مفيش شحنات في الطريق.</div>') +
      "</section>" +
      '<section class="card"><div class="card-head"><h2>آخر تسليمات</h2></div><div class="table-wrap"><table><thead><tr><th>الكود</th><th>العميل</th><th>الشركة</th><th>البوليصة</th><th>الإجمالي</th></tr></thead><tbody>' +
      done.map(function (o) {
        return "<tr><td><strong>" + esc(o.code) + "</strong></td><td>" + esc(o.customer) + "</td><td>" + esc(o.carrier) + "</td><td>" + esc(o.tracking || "—") + '</td><td class="num">' + money(o.price * o.qty) + "</td></tr>";
      }).join("") +
      "</tbody></table></div></section>";
    return { title: "الشحن والتسليم", crumb: "من المتجر للعميل", body: body };
  }

  /* ---------------- warehouse ---------------- */

  function viewWarehouse() {
    var products = S.data.products;
    var body =
      '<section class="card"><div class="card-head"><h2>المخزون</h2><span class="spacer"></span>' +
      '<button class="btn btn-xs btn-primary" data-act="receive">' + icon("plus") + " استلام بضاعة</button></div>" +
      '<div class="stock-grid">' +
      products.map(function (p) {
        var low = p.stock.available <= 10;
        return '<div class="stock-item' + (low ? " low" : "") + '"><div class="stock-head"><b>' + esc(p.name) + "</b>" +
          '<span class="note">' + esc(p.sku) + (low ? " · قرب يخلص" : "") + "</span></div>" +
          '<div class="stock-levels">' +
          '<div class="level"><span>متاح</span><b>' + p.stock.available + "</b></div>" +
          '<div class="level reserved"><span>محجوز</span><b>' + p.stock.reserved + "</b></div>" +
          '<div class="level"><span>جاي</span><b>' + p.stock.incoming + "</b></div>" +
          '<div class="level returned"><span>مرتجع</span><b>' + p.stock.returned + "</b></div>" +
          "</div>" +
          '<div class="stock-head" style="margin-top:10px"><span class="note">سعر البيع ' + money(p.price) + " · التكلفة " + money(p.cost) + "</span>" +
          '<button class="btn btn-xs btn-ghost" data-act="receive" data-product="' + p.id + '">إضافة</button></div></div>';
      }).join("") +
      "</div></section>" +
      '<section class="card"><div class="card-head"><h2>حركة المخزن</h2></div><div class="table-wrap"><table><thead><tr><th>التاريخ</th><th>المنتج</th><th>النوع</th><th>الكمية</th><th>ملاحظة</th></tr></thead><tbody>' +
      (S.data.movements.length
        ? S.data.movements.slice().sort(function (a, b) { return b.at - a.at; }).map(function (m) {
            return "<tr><td>" + dstr(m.at) + "</td><td>" + esc(m.product) + "</td><td>" + esc(m.kind) + '</td><td class="num">' + m.qty + "</td><td>" + esc(m.note) + "</td></tr>";
          }).join("")
        : '<tr><td colspan="5"><div class="empty">مفيش حركة لسه.</div></td></tr>') +
      "</tbody></table></div></section>";
    return { title: "المخزن", crumb: products.length + " منتج", body: body };
  }

  /* ---------------- analytics ---------------- */

  function viewAnalytics() {
    var orders = S.data.orders;
    var delivered = orders.filter(function (o) { return o.status === "delivered"; });
    var revenue = delivered.reduce(function (s, o) { return s + o.price * o.qty; }, 0);

    var agents = S.data.team.map(function (t) {
      var mine = orders.filter(function (o) { return o.agentId === t.id; });
      var ok = mine.filter(function (o) { return ["confirmed", "shipped", "delivered"].indexOf(o.status) !== -1; }).length;
      var dl = mine.filter(function (o) { return o.status === "delivered"; }).length;
      return { name: t.name, total: mine.length, ok: ok, delivered: dl, rate: pct(dl, mine.length), confirm: pct(ok, mine.length) };
    }).filter(function (a) { return a.total > 0; });
    var maxA = Math.max.apply(null, agents.map(function (a) { return a.total; }).concat([1]));

    var carriers = CARRIERS.map(function (c) {
      var mine = orders.filter(function (o) { return o.carrier === c && ["shipped", "delivered", "cancelled"].indexOf(o.status) !== -1; });
      var dl = mine.filter(function (o) { return o.status === "delivered"; }).length;
      return { name: c, total: mine.length, delivered: dl, rate: pct(dl, mine.length) };
    });
    var maxC = Math.max.apply(null, carriers.map(function (c) { return c.total; }).concat([1]));

    var gov = {};
    delivered.forEach(function (o) { gov[o.gov] = (gov[o.gov] || 0) + o.price * o.qty; });
    var govRows = Object.keys(gov).map(function (k) { return { name: k, v: gov[k] }; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 6);
    var maxG = Math.max.apply(null, govRows.map(function (g) { return g.v; }).concat([1]));

    var body =
      '<div class="kpis">' +
      '<div class="kpi accent"><div class="k-label">إجمالي التحصيل</div><div class="k-value">' + fmt(revenue) + '</div><div class="k-delta">من ' + delivered.length + " أوردر</div></div>" +
      '<div class="kpi"><div class="k-label">متوسط الأوردر</div><div class="k-value">' + fmt(delivered.length ? revenue / delivered.length : 0) + '</div><div class="k-delta">ج.م للأوردر</div></div>' +
      '<div class="kpi"><div class="k-label">إجمالي الأوردرات</div><div class="k-value">' + fmt(orders.length) + "</div><div class=\"k-delta\">في آخر ١٤ يوم</div></div>" +
      '<div class="kpi"><div class="k-label">أعلى محافظة</div><div class="k-value" style="font-size:1.15rem">' + esc(govRows.length ? govRows[0].name : "—") + "</div><div class=\"k-delta\">" + (govRows.length ? money(govRows[0].v) : "") + "</div></div>" +
      "</div>" +
      '<div class="cols"><section class="card"><div class="card-head"><h2>أداء الفريق</h2></div><div class="table-wrap"><table><thead><tr><th>الموظف</th><th>أوردرات</th><th>نسبة التأكيد</th><th>نسبة التسليم</th></tr></thead><tbody>' +
      agents.map(function (a) {
        return "<tr><td><strong>" + esc(a.name) + "</strong></td><td class=\"num\">" + a.total + '</td><td class="num">' + a.confirm + '%</td><td class="num">' + a.rate + "%</td></tr>";
      }).join("") +
      "</tbody></table></div>" +
      agents.map(function (a) {
        return '<div class="bar-row"><span class="bar-name">' + esc(a.name) + '</span><span class="bar-track"><span class="bar-fill" style="width:' + Math.round((a.total / maxA) * 100) + '%"></span></span><span class="bar-val">' + a.total + "</span></div>";
      }).join("") +
      "</section>" +
      '<section class="card"><div class="card-head"><h2>شركات الشحن</h2></div>' +
      carriers.map(function (c) {
        return '<div class="list-row"><div class="meta"><b>' + esc(c.name) + "</b><span>" + c.delivered + " تسليم من " + c.total + "</span></div>" +
          '<span class="spacer"></span><span class="badge ' + (c.rate >= 70 ? "ok" : c.rate >= 50 ? "wait" : "bad") + '">' + c.rate + "%</span></div>";
      }).join("") +
      '<div style="margin-top:14px">' +
      carriers.map(function (c) {
        return '<div class="bar-row"><span class="bar-name">' + esc(c.name) + '</span><span class="bar-track"><span class="bar-fill" style="width:' + Math.round((c.total / maxC) * 100) + '%"></span></span><span class="bar-val">' + c.total + "</span></div>";
      }).join("") +
      "</div></section></div>" +
      '<section class="card"><div class="card-head"><h2>التحصيل بالمحافظة</h2></div>' +
      (govRows.length
        ? govRows.map(function (g) {
            return '<div class="bar-row"><span class="bar-name">' + esc(g.name) + '</span><span class="bar-track"><span class="bar-fill" style="width:' + Math.round((g.v / maxG) * 100) + '%"></span></span><span class="bar-val">' + fmt(g.v) + "</span></div>";
          }).join("")
        : '<div class="empty">لسه مفيش تحصيل.</div>') +
      "</section>";
    return { title: "التحليلات", crumb: "أرقام محسوبة من الأوردرات نفسها", body: body };
  }

  /* ---------------- team ---------------- */

  function viewTeam() {
    var orders = S.data.orders;
    var body =
      '<section class="card"><div class="card-head"><h2>الفريق</h2><span class="spacer"></span>' +
      '<button class="btn btn-xs btn-primary" data-act="add-member">' + icon("plus") + " إضافة عضو</button></div>" +
      '<div class="table-wrap"><table><thead><tr><th>الاسم</th><th>الدور</th><th>أوردرات</th><th>الحالة</th><th></th></tr></thead><tbody>' +
      S.data.team.map(function (t) {
        var n = orders.filter(function (o) { return o.agentId === t.id; }).length;
        return "<tr><td><strong>" + esc(t.name) + "</strong></td>" +
          '<td><select data-act="role" data-id="' + t.id + '"><option value="agent"' + (t.role === "agent" ? " selected" : "") + '>موظف تأكيد</option><option value="admin"' + (t.role === "admin" ? " selected" : "") + '>مدير</option><option value="viewer"' + (t.role === "viewer" ? " selected" : "") + ">مشاهدة</option></select></td>" +
          '<td class="num">' + n + "</td>" +
          '<td><button class="switch" role="switch" aria-checked="' + (t.active ? "true" : "false") + '" data-act="toggle-member" data-id="' + t.id + '"></button></td>' +
          '<td><button class="btn btn-xs btn-ghost" data-act="remove-member" data-id="' + t.id + '">حذف</button></td></tr>';
      }).join("") +
      "</tbody></table></div>" +
      '<p class="note" style="margin-top:12px">دي نسخة تجريبية، فالصلاحيات مش مفعّلة فعليًا — الأرقام بتتغير مع كل أوردر جديد.</p>' +
      "</section>";
    return { title: "الفريق", crumb: S.data.team.length + " عضو", body: body };
  }

  /* ---------------- settings ---------------- */

  function viewSettings() {
    var d = S.data;
    var integ = [
      { k: "whatsapp", name: "واتساب", note: "رسالة تأكيد تلقائية للعميل" },
      { k: "bosta", name: "بوسطة", note: "إنشاء بوليصات وتتبع الشحنات" },
      { k: "aramex", name: "أرامكس", note: "أسعار شحن وتغطية المحافظات" },
      { k: "shopify", name: "شوبيفاي", note: "سحب الأوردرات من المتجر" },
      { k: "sheets", name: "جوجل شيتس", note: "تصدير الأوردرات بضغطة" }
    ];
    var body =
      '<section class="card"><div class="card-head"><h2>بيانات المتجر</h2></div>' +
      '<form data-form="profile" class="form-grid two" style="max-width:640px">' +
      '<div class="field"><label>اسمك</label><input name="name" value="' + esc(d.profile.name) + '"></div>' +
      '<div class="field"><label>اسم المتجر</label><input name="business" value="' + esc(d.profile.business) + '"></div>' +
      '<div class="field"><label>رقم الموبايل</label><input name="phone" value="' + esc(d.profile.phone) + '"></div>' +
      '<div class="field"><label>الإيميل</label><input value="' + esc(S.email) + '" disabled></div>' +
      '<div style="grid-column:1/-1"><button class="btn btn-primary" type="submit">حفظ</button></div>' +
      "</form></section>" +
      '<section class="card"><div class="card-head"><h2>الربط والتكامل</h2><span class="spacer"></span><span class="note">بيتخزن في المتصفح بس</span></div>' +
      integ.map(function (x) {
        return '<div class="integration"><span class="logo">' + icon("gear") + '</span><div class="meta"><b>' + x.name + "</b><span>" + x.note + "</span></div>" +
          '<span class="spacer"></span><button class="switch" role="switch" aria-checked="' + (d.settings.integrations[x.k] ? "true" : "false") + '" data-act="integ" data-key="' + x.k + '"></button></div>';
      }).join("") +
      "</section>" +
      '<section class="card"><div class="card-head"><h2>النسخة التجريبية</h2></div>' +
      '<p class="note">كل البيانات دي محفوظة في المتصفح ده بس (localStorage). مفيش سيرفر ولا داتابيز ولا إيميلات بتتبعت. لو مسحت بيانات المتصفح، البيانات تروح.</p>' +
      '<div class="toolbar" style="margin-top:12px">' +
      '<button class="btn btn-ghost btn-xs" data-act="reset-data">إرجاع البيانات للوضع الابتدائي</button>' +
      '<button class="btn btn-ghost btn-xs" data-act="signout">تسجيل الخروج</button>' +
      '<button class="btn btn-danger btn-xs" data-act="delete-account">حذف الحساب من المتصفح</button>' +
      "</div></section>";
    return { title: "الإعدادات", crumb: "الحساب والربط", body: body };
  }

  /* ---------------- modals ---------------- */

  function modalWrap(title, inner, foot) {
    return '<div class="modal" data-act="modal-backdrop"><div class="modal-card" role="dialog" aria-modal="true"><h2>' + title + "</h2>" + inner + '<div class="modal-foot">' + foot + "</div></div></div>";
  }

  function modalNewOrder() {
    var opts = S.data.products.map(function (p) {
      return '<option value="' + p.id + '">' + esc(p.name) + " — " + money(p.price) + "</option>";
    }).join("");
    var govs = GOVERNORATES.map(function (g) { return '<option>' + esc(g) + "</option>"; }).join("");
    var agents = S.data.team.filter(function (t) { return t.active; }).map(function (t) {
      return '<option value="' + t.id + '">' + esc(t.name) + "</option>";
    }).join("");
    var carriers = CARRIERS.map(function (c) { return "<option>" + esc(c) + "</option>"; }).join("");
    var inner =
      '<form data-form="new-order" class="form-grid">' +
      '<div class="form-grid two">' +
      '<div class="field"><label>اسم العميل</label><input name="customer" required placeholder="مثال: سارة أحمد"></div>' +
      '<div class="field"><label>التليفون</label><input name="phone" required inputmode="tel" placeholder="01xxxxxxxxx"></div>' +
      "</div>" +
      '<div class="form-grid two">' +
      '<div class="field"><label>المحافظة</label><select name="gov">' + govs + "</select></div>" +
      '<div class="field"><label>العنوان</label><input name="address" placeholder="الشارع، الدور"></div>' +
      "</div>" +
      '<div class="form-grid two">' +
      '<div class="field"><label>المنتج</label><select name="productId">' + opts + "</select></div>" +
      '<div class="field"><label>الكمية</label><input name="qty" type="number" min="1" value="1"></div>' +
      "</div>" +
      '<div class="form-grid two">' +
      '<div class="field"><label>المسؤول</label><select name="agentId">' + agents + "</select></div>" +
      '<div class="field"><label>شركة الشحن</label><select name="carrier">' + carriers + "</select></div>" +
      "</div>" +
      '<div class="field"><label>ملاحظة</label><input name="note" placeholder="اختياري"></div>' +
      "</form>";
    return modalWrap("أوردر جديد", inner,
      '<button class="btn btn-ghost" data-act="close-modal">إلغاء</button><button class="btn btn-primary" data-act="submit" data-form="new-order">إضافة الأوردر</button>');
  }

  function modalReceive(productId) {
    var opts = S.data.products.map(function (p) {
      return '<option value="' + p.id + '"' + (p.id === productId ? " selected" : "") + ">" + esc(p.name) + "</option>";
    }).join("");
    var inner =
      '<form data-form="receive" class="form-grid">' +
      '<div class="field"><label>المنتج</label><select name="productId">' + opts + "</select></div>" +
      '<div class="form-grid two">' +
      '<div class="field"><label>الكمية</label><input name="qty" type="number" min="1" value="20"></div>' +
      '<div class="field"><label>ملاحظة</label><input name="note" placeholder="شحنة من المورد"></div>' +
      "</div></form>";
    return modalWrap("استلام بضاعة", inner,
      '<button class="btn btn-ghost" data-act="close-modal">إلغاء</button><button class="btn btn-primary" data-act="submit" data-form="receive">إضافة للمخزن</button>');
  }

  function modalMember() {
    var inner =
      '<form data-form="add-member" class="form-grid">' +
      '<div class="field"><label>الاسم</label><input name="name" required placeholder="اسم الموظف"></div>' +
      '<div class="field"><label>الدور</label><select name="role"><option value="agent">موظف تأكيد</option><option value="admin">مدير</option><option value="viewer">مشاهدة</option></select></div>' +
      "</form>";
    return modalWrap("إضافة عضو", inner,
      '<button class="btn btn-ghost" data-act="close-modal">إلغاء</button><button class="btn btn-primary" data-act="submit" data-form="add-member">إضافة</button>');
  }

  function modalOrder(id) {
    var o = S.data.orders.filter(function (x) { return x.id === id; })[0];
    if (!o) return "";
    var p = productOf(o.productId);
    var inner =
      '<div class="list-row"><div class="meta"><b>' + esc(o.customer) + "</b><span>" + esc(o.phone) + " · " + esc(o.gov) + "</span></div><span class=\"spacer\"></span>" + badge(o.status) + "</div>" +
      '<div class="list-row"><div class="meta"><b>' + esc(p.name) + " × " + o.qty + "</b><span>الإجمالي " + money(o.price * o.qty) + " · شحن " + money(o.shipping) + "</span></div></div>" +
      '<div class="list-row"><div class="meta"><b>' + esc(o.address) + "</b><span>المسؤول: " + esc(agentOf(o.agentId).name) + " · " + esc(o.carrier) + "</span></div></div>" +
      '<div class="field" style="margin-top:14px"><label>تغيير الحالة</label><select data-act="order-status" data-id="' + o.id + '">' +
      Object.keys(STATUS).map(function (k) { return '<option value="' + k + '"' + (k === o.status ? " selected" : "") + ">" + STATUS[k].label + "</option>"; }).join("") +
      "</select></div>" +
      '<div style="margin-top:16px"><h3 style="font-size:0.9rem">مسار الأوردر</h3><div class="timeline">' +
      (o.timeline || []).map(function (t) {
        return '<div class="tl-item done"><span class="tl-dot">✓</span><div class="tl-body"><b>' + esc(t.label) + "</b><span>" + dstr(t.at) + "</span></div></div>";
      }).join("") +
      "</div></div>";
    return modalWrap(o.code, inner,
      '<button class="btn btn-danger" data-act="delete-order" data-id="' + o.id + '">حذف</button><button class="btn btn-ghost" data-act="close-modal">إغلاق</button>');
  }

  /* ---------------- render ---------------- */

  function render() {
    var root = $("#root");
    if (!root) return;
    S.route = route();
    if (!S.user || !S.data) { root.innerHTML = authView(); return; }
    var views = {
      overview: viewOverview, queue: viewQueue, orders: viewOrders, shipping: viewShipping,
      warehouse: viewWarehouse, analytics: viewAnalytics, team: viewTeam, settings: viewSettings
    };
    var v = (views[S.route] || viewOverview)();
    root.innerHTML = shell(v.title, v.crumb, v.body) + (S.modal || "");
    document.body.classList.toggle("side-open", !!S.sideOpen);
  }

  /* ---------------- events ---------------- */

  document.addEventListener("submit", function (e) {
    var form = e.target.closest("form[data-form]");
    if (!form) return;
    e.preventDefault();
    var kind = form.getAttribute("data-form");
    var data = new FormData(form);

    if (kind === "signup") {
      var prof = makeProfile({
        name: (data.get("name") || "").trim(),
        business: (data.get("business") || "").trim(),
        phone: (data.get("phone") || "").trim()
      });
      writeJSON(LS_SESSION, { email: prof.email, at: Date.now() });
      S.tab = "start";
      enter(prof);
      return;
    }

    if (kind === "new-order") {
      var pid = data.get("productId");
      var p = productOf(pid);
      var qty = Math.max(1, parseInt(data.get("qty"), 10) || 1);
      var order = {
        id: uid("o"), code: "WS-" + (S.data.seq++),
        customer: (data.get("customer") || "").trim(), phone: (data.get("phone") || "").trim(),
        gov: data.get("gov") || GOVERNORATES[0], address: (data.get("address") || "").trim(),
        productId: pid, qty: qty, price: p.price, shipping: 65,
        status: "new", agentId: data.get("agentId") || (S.data.team[0] || {}).id,
        carrier: data.get("carrier") || CARRIERS[0], createdAt: Date.now(),
        timeline: [{ at: Date.now(), label: "الأوردر اتسجل من اللوحة" }],
        tracking: "", note: (data.get("note") || "").trim()
      };
      S.data.orders.unshift(order);
      S.modal = null;
      save(); render();
      toast("الأوردر " + order.code + " اتضاف للطابور.");
      return;
    }

    if (kind === "receive") {
      var rp = productOf(data.get("productId"));
      var q = Math.max(1, parseInt(data.get("qty"), 10) || 1);
      rp.stock.available += q;
      S.data.movements.push({ at: Date.now(), product: rp.name, kind: "استلام", qty: q, note: (data.get("note") || "استلام بضاعة").trim() });
      S.modal = null;
      save(); render();
      toast("تم استلام " + q + " من " + rp.name + ".");
      return;
    }

    if (kind === "add-member") {
      S.data.team.push({ id: uid("u"), name: (data.get("name") || "موظف").trim(), role: data.get("role") || "agent", active: true });
      S.modal = null;
      save(); render();
      toast("العضو اتضاف.");
      return;
    }

    if (kind === "profile") {
      S.data.profile.name = (data.get("name") || "").trim() || S.data.profile.name;
      S.data.profile.business = (data.get("business") || "").trim() || S.data.profile.business;
      S.data.profile.phone = (data.get("phone") || "").trim();
      save(); render();
      toast("البيانات اتحفظت.");
      return;
    }
  });

  document.addEventListener("change", function (e) {
    var el = e.target;
    var act = el.getAttribute("data-act");
    if (!act) return;
    if (act === "role") {
      var m = S.data.team.filter(function (t) { return t.id === el.getAttribute("data-id"); })[0];
      if (m) { m.role = el.value; save(); toast("الدور اتحدّث."); }
    }
    if (act === "order-status") {
      var o = S.data.orders.filter(function (x) { return x.id === el.getAttribute("data-id"); })[0];
      if (o) setStatus(o, el.value, "الحالة بقت: " + STATUS[el.value].label);
      S.modal = null;
    }
  });

  document.addEventListener("input", function (e) {
    if (e.target.id === "orders-search") {
      S.search = e.target.value;
      var pos = e.target.selectionStart;
      render();
      var again = $("#orders-search");
      if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch (err) {} }
    }
  });

  document.addEventListener("click", function (e) {
    var el = e.target.closest("[data-act]");
    if (!el) {
      if (S.menuOpen) { S.menuOpen = false; render(); }
      return;
    }
    var act = el.getAttribute("data-act");
    var id = el.getAttribute("data-id");

    if (act === "modal-backdrop" && e.target !== el) return;
    if (act === "modal-backdrop") { S.modal = null; render(); return; }

    switch (act) {
      case "menu": S.sideOpen = !S.sideOpen; render(); break;
      case "avatar": S.menuOpen = !S.menuOpen; render(); break;
      case "settings": S.menuOpen = false; go("#/settings"); break;
      case "signout": signOut(); break;
      case "tab": S.tab = el.getAttribute("data-tab"); S.authError = ""; render(); break;
      case "enter-profile": {
        var pe = el.getAttribute("data-email");
        signIn(pe).then(function (u) {
          writeJSON(LS_SESSION, { email: pe, at: Date.now() });
          S.tab = "start";
          enter(u);
        }).catch(function (m) { S.authError = m; render(); });
        break;
      }
      case "delete-profile": {
        var de = el.getAttribute("data-email");
        var us = readJSON(LS_USERS, {});
        delete us[de];
        writeJSON(LS_USERS, us);
        toast("الملف اتمسح.");
        render();
        break;
      }
      case "demo-login":
        S.busy = true;
        ensureDemoAccount().then(function (u) {
          writeJSON(LS_SESSION, { email: DEMO_EMAIL, at: Date.now() });
          S.busy = false; enter(u);
        });
        break;
      case "filter": S.filter = el.getAttribute("data-filter"); render(); break;
      case "set": {
        var o = S.data.orders.filter(function (x) { return x.id === id; })[0];
        if (o) setStatus(o, el.getAttribute("data-status"), "تم: " + STATUS[el.getAttribute("data-status")].label);
        break;
      }
      case "confirm": {
        var c = S.data.orders.filter(function (x) { return x.id === id; })[0];
        if (c) setStatus(c, "confirmed", "الأوردر اتأكد.");
        break;
      }
      case "ship": {
        var s = S.data.orders.filter(function (x) { return x.id === id; })[0];
        if (s) {
          s.tracking = "ARX" + Math.floor(100000000 + Math.random() * 899999999);
          setStatus(s, "shipped", "البوليصة اتعملت: " + s.tracking);
        }
        break;
      }
      case "new-order": S.modal = modalNewOrder(); render(); break;
      case "receive": S.modal = modalReceive(el.getAttribute("data-product")); render(); break;
      case "add-member": S.modal = modalMember(); render(); break;
      case "open": S.modal = modalOrder(id); render(); break;
      case "close-modal": S.modal = null; render(); break;
      case "delete-order": {
        S.data.orders = S.data.orders.filter(function (x) { return x.id !== id; });
        S.modal = null; save(); render(); toast("الأوردر اتحذف.");
        break;
      }
      case "toggle-member": {
        var t = S.data.team.filter(function (x) { return x.id === id; })[0];
        if (t) { t.active = !t.active; save(); render(); toast(t.active ? "العضو اتفعّل." : "العضو اتوقف."); }
        break;
      }
      case "remove-member": {
        S.data.team = S.data.team.filter(function (x) { return x.id !== id; });
        save(); render(); toast("العضو اتحذف.");
        break;
      }
      case "integ": {
        var k = el.getAttribute("data-key");
        S.data.settings.integrations[k] = !S.data.settings.integrations[k];
        save(); render();
        toast(S.data.settings.integrations[k] ? "الربط اتفعّل." : "الربط اتقفل.");
        break;
      }
      case "reset-data":
        S.data = makeSeed(S.data.profile);
        save(); render(); toast("البيانات رجعت للوضع الابتدائي.");
        break;
      case "delete-account": {
        var users = readJSON(LS_USERS, {});
        delete users[S.email];
        writeJSON(LS_USERS, users);
        signOut();
        toast("الحساب اتمسح من المتصفح.");
        break;
      }
      case "submit": {
        var f = document.querySelector('form[data-form="' + el.getAttribute("data-form") + '"]');
        if (f && f.reportValidity()) f.requestSubmit ? f.requestSubmit() : f.dispatchEvent(new Event("submit", { cancelable: true }));
        break;
      }
    }
  });

  window.addEventListener("hashchange", function () {
    S.modal = null; S.menuOpen = false; S.sideOpen = false; render();
  });

  function boot() {
    var users = readJSON(LS_USERS, {});
    var sess = readJSON(LS_SESSION, null);
    if (sess && sess.email && users[sess.email]) { enter(users[sess.email]); return; }
    if (/[?&]demo=1/.test(location.search)) {
      ensureDemoAccount().then(function (u) {
        writeJSON(LS_SESSION, { email: DEMO_EMAIL, at: Date.now() });
        enter(u);
      });
      return;
    }
    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
