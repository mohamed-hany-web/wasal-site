/* Tasleem dashboard demo — interactions only, no backend */
(function () {
  "use strict";

  var body = document.body;

  // Sidebar on small screens
  var menuBtn = document.querySelector(".menu-btn");
  if (menuBtn) {
    menuBtn.addEventListener("click", function () {
      body.classList.toggle("side-open");
    });
    document.addEventListener("click", function (e) {
      if (window.innerWidth > 860) return;
      if (!body.classList.contains("side-open")) return;
      if (e.target.closest(".side") || e.target.closest(".menu-btn")) return;
      body.classList.remove("side-open");
    });
  }

  // Toast
  var toast = document.createElement("div");
  toast.className = "toast";
  toast.setAttribute("role", "status");
  body.appendChild(toast);
  var toastTimer = null;
  function say(text) {
    toast.textContent = text;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.remove("show");
    }, 2600);
  }

  // Confirmation queue actions
  var queue = document.querySelector("[data-queue]");
  if (queue) {
    queue.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-action]");
      if (!btn) return;
      var card = btn.closest(".order-card");
      if (!card) return;
      var action = btn.getAttribute("data-action");
      var labels = {
        confirm: { text: "تم التأكيد", cls: "ok", msg: "الأوردر اتأكد، والمخزون والشحنة اتحدّثوا." },
        noanswer: { text: "لا يوجد رد", cls: "wait", msg: "اتسجّل «لا يوجد رد» وفضل في الطابور للمحاولة الجاية." },
        postpone: { text: "مؤجل", cls: "info", msg: "الأوردر اتأجل ٢٤ ساعة وظهر تاني بكرة." },
        duplicate: { text: "مكرر", cls: "clay", msg: "اتعلّم كمكرر واتشال من قائمة الشحن." },
        cancel: { text: "ملغي", cls: "bad", msg: "الأوردر اتلغى ورجع المخزون المحجوز." }
      };
      var cfg = labels[action];
      if (!cfg) return;

      var badge = card.querySelector("[data-status-badge]");
      if (badge) {
        badge.textContent = cfg.text;
        badge.className = "badge " + cfg.cls;
      }
      card.classList.add("done");
      card.querySelectorAll("[data-action]").forEach(function (b) { b.disabled = true; });
      say(cfg.msg);

      var counter = document.querySelector("[data-queue-count]");
      if (counter) {
        var n = parseInt(counter.textContent, 10) || 0;
        counter.textContent = String(Math.max(0, n - 1));
      }
    });
  }

  // Orders: status tabs + search
  var orders = document.querySelector("[data-orders]");
  if (orders) {
    var rows = Array.prototype.slice.call(orders.querySelectorAll("tbody tr"));
    var search = document.getElementById("orders-search");
    var activeTab = "all";

    function apply() {
      var q = (search && search.value ? search.value : "").trim().toLowerCase();
      var shown = 0;
      rows.forEach(function (row) {
        var okStatus = activeTab === "all" || row.getAttribute("data-status") === activeTab;
        var okText = !q || row.textContent.toLowerCase().indexOf(q) !== -1;
        var show = okStatus && okText;
        row.classList.toggle("hidden", !show);
        if (show) shown++;
      });
      var empty = orders.querySelector("[data-empty]");
      if (empty) empty.classList.toggle("hidden", shown > 0);
      var count = document.querySelector("[data-orders-count]");
      if (count) count.textContent = String(shown);
    }

    orders.querySelectorAll("[data-filter]").forEach(function (tab) {
      tab.addEventListener("click", function () {
        orders.querySelectorAll("[data-filter]").forEach(function (t) { t.classList.remove("active"); });
        tab.classList.add("active");
        activeTab = tab.getAttribute("data-filter");
        apply();
      });
    });
    if (search) search.addEventListener("input", apply);
    apply();
  }

  // Switches
  document.querySelectorAll(".switch").forEach(function (sw) {
    sw.addEventListener("click", function () {
      var on = sw.getAttribute("aria-checked") === "true";
      sw.setAttribute("aria-checked", on ? "false" : "true");
      say(on ? "اتقفل الربط." : "تم تفعيل الربط.");
    });
  });

  // Demo buttons
  document.querySelectorAll("[data-demo-action]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      say(btn.getAttribute("data-demo-action"));
    });
  });
})();
