/* Tasleem — small, dependency-free interactions */
(function () {
  "use strict";

  var header = document.querySelector(".site-header");
  if (header) {
    var onScroll = function () {
      header.classList.toggle("is-stuck", window.scrollY > 8);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    var toggle = header.querySelector(".nav-toggle");
    if (toggle) {
      toggle.addEventListener("click", function () {
        var open = header.classList.toggle("nav-open");
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
      });
      header.querySelectorAll(".nav a").forEach(function (a) {
        a.addEventListener("click", function () {
          header.classList.remove("nav-open");
          toggle.setAttribute("aria-expanded", "false");
        });
      });
    }
  }

  var items = document.querySelectorAll(".reveal");
  if (items.length) {
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      items.forEach(function (el) { el.classList.add("is-in"); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        });
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
      items.forEach(function (el) { io.observe(el); });
    }
  }

  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });

  var calc = document.getElementById("calc");
  if (calc) {
    var ids = ["price", "ship", "cost", "shipcost", "cod", "pack", "confirm", "deliver", "damage", "adcost"];
    var el = {};
    ids.forEach(function (id) { el[id] = document.getElementById("c-" + id); });

    var fmt = function (n) {
      if (!isFinite(n)) return "—";
      var rounded = Math.round(n * 10) / 10;
      return rounded.toLocaleString("en-US", { maximumFractionDigits: 1 });
    };
    var pct = function (n) {
      if (!isFinite(n)) return "—";
      return (Math.round(n * 10) / 10).toLocaleString("en-US", { maximumFractionDigits: 1 }) + "%";
    };
    var num = function (input, fallback) {
      var v = parseFloat(input.value);
      return isFinite(v) ? v : fallback;
    };

    var out = function (key, text, negative) {
      var node = calc.querySelector('[data-out="' + key + '"]');
      if (!node) return;
      node.textContent = text;
      var row = node.closest(".result-row");
      if (row) row.classList.toggle("is-neg", !!negative);
    };

    function run() {
      var price = num(el.price, 0);
      var ship = num(el.ship, 0);
      var cost = num(el.cost, 0);
      var shipcost = num(el.shipcost, 0);
      var cod = num(el.cod, 0);
      var pack = num(el.pack, 0);
      var confirmRate = Math.min(Math.max(num(el.confirm, 0), 0), 100) / 100;
      var deliveryRate = Math.min(Math.max(num(el.deliver, 0), 0), 100) / 100;
      var damageRate = Math.min(Math.max(num(el.damage, 0), 0), 100) / 100;
      var adCost = num(el.adcost, 0);

      var profitDelivered = price + ship - cost - shipcost - cod - pack;
      var lossReturned = shipcost + cost * damageRate + pack;

      var leads = 1000;
      var confirmed = leads * confirmRate;
      var delivered = confirmed * deliveryRate;
      var returned = confirmed * (1 - deliveryRate);
      var gross = delivered * profitDelivered - returned * lossReturned;
      var net = gross - leads * adCost;
      var maxPerLead = leads > 0 ? gross / leads : 0;
      var maxPerConfirmed = confirmed > 0 ? gross / confirmed : NaN;
      var breakEven = profitDelivered + lossReturned > 0 ? lossReturned / (profitDelivered + lossReturned) : NaN;

      var cur = document.documentElement.getAttribute("data-currency") || "ج.م";

      out("max", fmt(maxPerLead) + " " + cur, maxPerLead < 0);
      out("profit", fmt(profitDelivered) + " " + cur, profitDelivered < 0);
      out("loss", fmt(lossReturned) + " " + cur, false);
      out("maxconf", isFinite(maxPerConfirmed) ? fmt(maxPerConfirmed) + " " + cur : "—", maxPerConfirmed < 0);
      out("breakeven", isFinite(breakEven) ? pct(breakEven * 100) : "—", false);
      out("net1000", fmt(net) + " " + cur, net < 0);
      out("gross1000", fmt(gross) + " " + cur, gross < 0);
      out("delivered1000", fmt(Math.round(delivered)) + " / " + fmt(Math.round(returned)), false);

      var verdict = document.getElementById("calc-verdict");
      if (verdict) {
        var good = adCost > 0 && adCost <= maxPerLead;
        var same = adCost <= 0;
        verdict.classList.toggle("good", !same && good);
        verdict.classList.toggle("bad", !same && !good);
        if (same) {
          verdict.textContent = verdict.getAttribute("data-idle") || "";
        } else {
          verdict.textContent = good
            ? (verdict.getAttribute("data-good") || "")
            : (verdict.getAttribute("data-bad") || "");
        }
      }
    }

    ids.forEach(function (id) {
      if (el[id]) {
        el[id].addEventListener("input", run);
        el[id].addEventListener("change", run);
      }
    });
    run();
  }
})();
