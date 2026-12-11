/* Ferrebress: datos de mentira compartidos, animaciones activables y selector de versión.
   Se carga en el <head>, después de theme.js. */
(function () {
  var BASE = (document.currentScript && document.currentScript.src || "").replace(/fb\.js(\?.*)?$/, "");
  try { if (localStorage.getItem("fb-anim") === "off") document.documentElement.classList.add("fb-still"); } catch (e) {}
  /* ?demo=1: la pantalla se muestra sola adentro del celular del ingreso, sin selector ni panel */
  if (/[?&]demo=1/.test(location.search)) {
    document.documentElement.classList.add("fb-demo");
    window.addEventListener("message", function (e) {
      var d = e.data || {};
      if (d.fbTheme && window.MockTheme && document.documentElement.getAttribute("data-theme") !== d.fbTheme) MockTheme.set(d.fbTheme);
      if (d.fbPalette && window.MockPalette && (document.documentElement.getAttribute("data-palette") || "lavender") !== d.fbPalette) MockPalette.set(d.fbPalette);
    });
  }

  /* Datos verosímiles (tomados del rubro y de las listas de muestra, con precios inventados) */
  window.FB = {
    products: [
      { id: "p1", name: "Cemento de contacto Fixnova 250 cc", brand: "Fixnova", pres: "Lata 250 cc", sup: "IXNOVA", list: 2759.44, iva: false, rate: 21, stock: 7, counted: true, code: "0020250/1", lastPct: 100, icon: "package" },
      { id: "p2", name: "Cinta aisladora 3M Temflex 1550 azul 20 m", brand: "3M", pres: "Rollo 20 m", sup: "3GE", list: 2198.25, iva: false, rate: 21, stock: null, counted: false, code: "3MELAIUH0464", lastPct: 200, icon: "circle-dot" },
      { id: "p3", name: "Llave ajustable profesional 6\" serie 700 Cr-V", brand: "Bulit", pres: "Blister", sup: "ERPA", list: 9420.10, iva: false, rate: 21, stock: 3, counted: true, code: "PZA AJ P6", lastPct: 50, icon: "key-round", suggested: 15157 },
      { id: "p4", name: "Adhesivo de contacto Suprabond transparente 100 ml", brand: "Suprabond", pres: "Estuche 100 ml", sup: "ERPA", list: 7399.90, iva: false, rate: 21, stock: 0, counted: true, code: "SBD TR PR 100 E", lastPct: null, icon: "package", suggested: 11906 },
      { id: "p5", name: "Disco de corte Norton 115 x 1 mm metal", brand: "Norton", pres: "Unidad", sup: "IXNOVA", list: 1420.55, iva: false, rate: 21, stock: null, counted: false, code: "00NDC115", lastPct: 300, icon: "circle" },
      { id: "p6", name: "Silicona acética Fixnova A300 280 ml transparente", brand: "Fixnova", pres: "Cartucho 280 ml", sup: "IXNOVA", list: 3136.60, iva: false, rate: 21, stock: 12, counted: true, code: "0010280/1", lastPct: 100, icon: "package", offer: 3000 },
      { id: "p7", name: "Cable unipolar 2,5 mm² celeste", brand: "Genérico", pres: "Por metro", sup: "3GE", list: 890.00, iva: false, rate: 21, stock: 85.5, counted: true, code: "CBUN25CE", lastPct: 200, icon: "cable", step: "0,5 m", unit: "m" },
      { id: "p8", name: "Tornillo autoperforante 8 x 1/2\" punta mecha", brand: "TEL", pres: "Unidad (caja x 100)", sup: "IXNOVA", list: 41.30, iva: false, rate: 21, stock: null, counted: false, code: "00TA812", lastPct: 300, icon: "hash" }
    ],
    pcts: [300, 200, 100, 50, 25],
    /* La foto borrosa del fondo del ingreso: góndolas de ferretería con productos y luces */
    shelves: function (el) {
      if (!el) return;
      var cols = ["#E8553B", "#F2B53A", "#3C7DD9", "#2BA57A", "#F1EDE4", "#C4472E", "#8A5BD6", "#D9CFB8", "#1FC7D4", "#F28C28", "#4A4F5A", "#B8BEC8"], h = "", seed = 11;
      function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
      function pick() { return cols[Math.floor(rnd() * cols.length)]; }
      h += '<i style="left:0;right:0;top:0;bottom:0;border-radius:0;background:linear-gradient(180deg,#3B2F2A,#1E1A22)"></i>';
      for (var r = 0; r < 7; r++) {
        var base = r * 14.5 + 13, x = 0;
        while (x < 100) {
          var kind = rnd(), w, ht, rad = "3px";
          if (kind < .35) { w = 2.6 + rnd() * 3; ht = 5 + rnd() * 5; }            /* cajas */
          else if (kind < .65) { w = 1.4 + rnd() * 1.2; ht = 4 + rnd() * 3; rad = "40% 40% 6px 6px"; }   /* latas */
          else if (kind < .85) { w = .9 + rnd() * .8; ht = 8 + rnd() * 3; rad = "35% 35% 4px 4px"; }    /* pomos y cartuchos */
          else { w = 3 + rnd() * 2; ht = 3 + rnd() * 2; }                           /* blísters colgados */
          var c = pick(), n = 1 + Math.floor(rnd() * 3);
          for (var k = 0; k < n && x < 100; k++) { h += '<i style="left:' + x.toFixed(2) + "%;width:" + w.toFixed(2) + "%;top:" + (base - ht).toFixed(2) + "%;height:" + ht.toFixed(2) + "%;border-radius:" + rad + ";background:linear-gradient(90deg," + c + " 55%,rgba(0,0,0,.35))" + '"></i>'; x += w + .25; }
          x += .3 + rnd() * 1.4;
        }
        h += '<i style="left:0;right:0;top:' + base + '%;height:1.8%;border-radius:0;background:linear-gradient(180deg,#EDE7DC,#8C8478)"></i>';
      }
      for (var v = 0; v < 5; v++) h += '<i style="left:' + (v * 24 + 3) + '%;width:1.2%;top:0;bottom:0;border-radius:0;background:#5A524C"></i>';
      for (var l = 0; l < 6; l++) h += '<i style="left:' + (l * 19 + 2) + '%;top:-4%;width:14%;height:12%;border-radius:50%;background:radial-gradient(closest-side,rgba(255,240,200,.95),rgba(255,220,160,0))"></i>';
      el.innerHTML = h;
    },
    round: 1000,
    priceOf: function (p, pct, disc) {
      var base = p.list * (1 - (disc || 0) / 100);
      var withIva = p.iva ? base : base * (1 + p.rate / 100);
      var raw = withIva * (1 + pct / 100);
      return { base: base, withIva: withIva, raw: raw, price: Math.ceil(raw / this.round) * this.round };
    },
    stockHtml: function (p) {
      if (p.counted === false || p.stock === null) return '<span class="fb-stock-unknown">Sin contar</span>';
      if (p.stock <= 0) return '<span class="pill error">Sin stock</span>';
      return '<span class="num">' + String(p.stock).replace(".", ",") + " " + (p.unit || "un.") + "</span>";
    }
  };

  /* Números que cuentan hacia arriba: <span data-count="31400" data-money> */
  function countUp(root) {
    var still = document.documentElement.classList.contains("fb-still") || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
    (root || document).querySelectorAll("[data-count]").forEach(function (el) {
      var to = +el.dataset.count, money = el.hasAttribute("data-money"), pct = el.hasAttribute("data-pct");
      function fmt(n) { var s = Math.round(n).toLocaleString("es-AR"); return money ? '<span class="peso">$</span>' + s : (pct ? s + "%" : s); }
      if (still) { el.innerHTML = fmt(to); return; }
      var t0 = null, dur = 900;
      function step(t) { if (!t0) t0 = t; var k = Math.min(1, (t - t0) / dur); el.innerHTML = fmt(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); }
      requestAnimationFrame(step);
    });
  }
  window.FB.countUp = countUp;

  /* Selector de versión: misma pantalla en computadora o celular */
  function switcher() {
    var parts = location.pathname.split("/").filter(Boolean);
    var i = Math.max(parts.lastIndexOf("desktop"), parts.lastIndexOf("phone"));
    if (i < 0) return;
    var dev = parts[i], id = parts[i + 1] || "catalog", q = location.search;
    var el = document.createElement("nav");
    el.className = "fb-switch"; el.setAttribute("aria-label", "Versión de la maqueta");
    el.innerHTML = '<a class="fb-home" href="../../index.html" title="Todas las pantallas">☰</a>' +
      '<a href="../../desktop/' + id + "/index.html" + q + '" class="' + (dev === "desktop" ? "is-on" : "") + '">Computadora</a>' +
      '<a href="../../phone/' + id + "/index.html" + q + '" class="' + (dev === "phone" ? "is-on" : "") + '">Celular</a>';
    document.body.appendChild(el);
  }
  document.addEventListener("DOMContentLoaded", function () { switcher(); });
  /* Siempre visible en la computadora: el celular conectado como lector (RF-US-06) */
  function phoneLink() {
    var foot = document.querySelector(".sidebar-foot"); if (!foot || document.querySelector(".fb-linked")) return;
    var el = document.createElement("button");
    el.className = "fb-linked"; el.type = "button";
    el.innerHTML = '<span class="dot success"></span><span class="label">Celular conectado</span>';
    el.addEventListener("click", function () { if (window.Mock) Mock.toast("El celular de «Usuario de prueba» está listo para escanear", { icon: "smartphone" }); });
    foot.insertBefore(el, foot.firstChild);
  }
  document.addEventListener("mock:ready", function () {
    countUp(); phoneLink();
    var mk = document.querySelector(".brand-mark");
    if (mk) { mk.classList.add("fb-iso"); mk.innerHTML = '<img class="fb-on-light" alt="" src="' + BASE + 'marca/isotipo-chico.svg"><img class="fb-on-dark" alt="" src="' + BASE + 'marca/isotipo-chico-oscuro.svg">'; }
    var sw = document.querySelector(".fb-switch"), foot = document.querySelector(".sidebar-foot");
    if (sw && foot) foot.insertBefore(sw, foot.firstChild);
  });
})();
