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
      { id: "p2", name: "Cinta aisladora 3M Temflex 1550 azul 20 m", brand: "3M", pres: "Rollo 20 m", sup: "ERPA", list: 2198.25, offer: { price: 1990, until: "15/12" }, iva: false, rate: 21, stock: null, counted: false, code: "3MELAIUH0464", lastPct: 200, icon: "circle-dot" },
      { id: "p3", name: "Llave ajustable profesional 6\" serie 700 Cr-V", brand: "Bulit", pres: "Blister", sup: "ERPA", list: 9420.10, iva: false, rate: 21, stock: 3, counted: true, code: "PZA AJ P6", lastPct: 50, disc: 10, qtyNote: "x 6 un. 5 % desc.", icon: "key-round", suggested: 15157, lastManual: { price: 17000, date: "28/11", who: "Usuario de prueba" } },
      { id: "p4", name: "Adhesivo de contacto Suprabond transparente 100 ml", brand: "Suprabond", pres: "Estuche 100 ml", sup: "ERPA", list: 7399.90, iva: false, rate: 21, stock: 0, counted: true, code: "SBD TR PR 100 E", lastPct: null, icon: "package", suggested: 11906 },
      { id: "p5", name: "Disco de corte Norton 115 x 1 mm metal", brand: "Norton", pres: "Unidad", sup: "IXNOVA", list: 1420.55, iva: false, rate: 21, stock: null, counted: false, code: "00NDC115", lastPct: 300, icon: "circle" },
      { id: "p6", name: "Silicona acética Fixnova A300 280 ml transparente", brand: "Fixnova", pres: "Cartucho 280 ml", sup: "IXNOVA", list: 3136.60, iva: false, rate: 21, stock: 12, counted: true, code: "0010280/1", lastPct: 100, icon: "package" },
      { id: "p7", name: "Cable unipolar 2,5 mm² celeste", brand: "Genérico", pres: "Por metro", sup: "3GE", list: 890.00, iva: false, rate: 21, stock: 85.5, counted: true, code: "CBUN25CE", lastPct: 200, icon: "cable", step: "0,5 m", unit: "m" },
      { id: "p8", name: "Tornillo autoperforante 8 x 1/2\" punta mecha", brand: "TEL", pres: "Unidad (caja x 100)", sup: "IXNOVA", list: 41.30, iva: false, rate: 21, stock: null, counted: false, code: "00TA812", discontinued: true, lastPct: 300, icon: "hash" }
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
    /* RF-PR-08: con pedido, la base es la lista con el descuento del último pedido (p.disc).
       RF-PR-03: sin % elegido (nunca se vendió), no hay precio todavía: price es null. */
    priceOf: function (p, pct, disc) {
      var d = disc == null ? (p.disc || 0) : disc;
      var base = p.list * (1 - d / 100);
      var withIva = p.iva ? base : base * (1 + p.rate / 100);
      var raw = pct == null ? null : withIva * (1 + pct / 100);
      return { base: base, withIva: withIva, withPct: pct == null ? null : base * (1 + pct / 100), raw: raw, price: raw == null ? null : Math.round(raw), disc: d };
    },
    /* RF-PR-04: la fórmula completa con el origen de la base; la misma en Vender, Catálogo y Producto */
    /* RF-PR-08: descuento del último pedido a cada proveedor, para ofrecerlo de un toque en productos sin pedido */
    supDisc: { ERPA: 10, IXNOVA: 8, "3GE": 5 },
    formula: function (p, pct, o) {
      o = o || {};
      var sd = !p.disc && o.suggest ? this.supDisc[p.sup] : 0;
      var f = this.priceOf(p, pct, p.disc ? null : (o.lineDisc || 0)), M = Mock.money, step = function (a, b, cls) {
        return '<div class="step' + (cls ? " " + cls : "") + '"><span>' + a + '</span><b class="num' + (cls ? " fb-keep" : "") + '">' + b + "</b></div>"; };
      var h = step("Lista " + Mock.esc(p.sup) + (f.disc ? "" : " vigente"), M(Math.round(p.list)));
      if (p.disc) h += step("− " + f.disc + " % del último pedido", M(Math.round(f.base)));
      else if (o.lineDisc) h += step("− " + f.disc + ' % sugerido <button class="link" data-sugdisc="off">Quitar</button>', M(Math.round(f.base)));
      /* El IVA va al final: lista − descuento + ganancia + IVA */
      h += pct == null ? step("+ % de ganancia", '<span class="quiet">Elegilo</span>') : step("+ " + pct + " %", M(Math.round(p.iva ? f.raw : f.withPct)));
      if (!p.iva) h += step("+ IVA " + p.rate + " %", pct == null ? "—" : M(Math.round(f.raw)));
      var unit = o.unit != null ? o.unit : f.price;
      h += step("Por unidad", unit == null ? "—" : M(unit), "total");
      var tip = sd && !o.lineDisc ? '<button class="btn btn-soft sm fb-sugd" data-sugdisc="on"><i class="icon-s" data-icon="badge-percent"></i>Aplicar − ' + sd + " % del último pedido a " + Mock.esc(p.sup) + "</button>" : "";
      var man = p.lastManual && o.manual !== false ? '<div class="fb-sug quiet"><i class="icon-s" data-icon="pen-line"></i><span>Último a mano: <b class="num">' + M(p.lastManual.price) + "</b> · " + p.lastManual.date + " · " + Mock.esc(p.lastManual.who) + "</span></div>" : "";
      var sug = p.suggested ? '<div class="fb-sug quiet"><i class="icon-s" data-icon="tag"></i><span>Sugerido por ' + Mock.esc(p.sup) + ': <b class="num">' + M(p.suggested) + "</b></span></div>" : "";
      return tip + '<div class="fb-formula">' + h + "</div>" + (o.sug === false ? "" : sug) + man;
    },
    /* RF-PR-06: el redondeo es siempre al final, sobre el total de la venta */
    roundUp: function (t) { return Math.ceil(t / this.round) * this.round; },
    /* RF-VE-01: cada resultado dice si el producto está discontinuado (ya no viene en la lista) */
    discHtml: function (p) { return p.discontinued ? ' <span class="pill urgent">Discontinuado</span>' : ""; },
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

  /* Cambiar un valor sin volver a armar la pantalla: compara el HTML nuevo con lo que ya está,
     cambia solo los textos y estados distintos y hace titilar los números que cambiaron.
     Un renglón nuevo entra con su animación; los demás se quedan quietos. */
  function flash(el) {
    if (!el || el.nodeType !== 1) return;
    el.classList.remove("fb-changed"); void el.offsetWidth; el.classList.add("fb-changed");
  }
  function same(a, b) { return a.nodeType === b.nodeType && (a.nodeType !== 1 || a.tagName === b.tagName); }
  function real(n) {
    if (n.nodeType === 3) return orig.has(n) ? orig.get(n) : n.data;
    var t = ""; n.childNodes.forEach(function (c) { t += c.nodeType === 1 || c.nodeType === 3 ? real(c) : ""; }); return t;
  }
  function key(n) { return n.nodeType === 1 ? n.tagName + "|" + real(n) : "#" + n.nodeType + "|" + real(n); }
  var DROP = ["disabled", "hidden", "readonly", "checked", "aria-checked", "aria-selected", "aria-pressed", "aria-expanded"];
  function attrs(a, b) {
    var on = a.classList.contains("fb-changed");
    Array.prototype.forEach.call(b.attributes, function (x) {
      var k = x.name, v = x.value, w = a.getAttribute(k);
      if (k === "open" || (k === "title" && a.hasAttribute("data-fb-title"))) return;
      if (k === "class") { w = (w || "").replace(/(^|\s)fb-changed(?=\s|$)/, " ").trim(); if (v.trim() !== w) a.setAttribute("class", (v.trim() + (on ? " fb-changed" : "")).trim()); return; }
      if (v === w) return;
      a.setAttribute(k, v);
      if (k === "disabled") a.disabled = true;
      if (k === "value") { a.value = v; flash(a); }
    });
    if (!b.hasAttribute("class") && a.getAttribute("class") && !on) a.removeAttribute("class");
    DROP.forEach(function (k) { if (a.hasAttribute(k) && !b.hasAttribute(k)) { a.removeAttribute(k); if (k === "disabled") a.disabled = false; } });
  }
  function sync(a, b) {
    if (a.nodeType === 1) attrs(a, b);
    var ac = Array.prototype.slice.call(a.childNodes), bc = Array.prototype.slice.call(b.childNodes), i;
    if (ac.length !== bc.length) {
      /* Renglones que se sumaron o se sacaron: se alinean por el principio y por el final */
      var p = 0, s = 0, n = Math.min(ac.length, bc.length);
      while (p < n && same(ac[p], bc[p]) && key(ac[p]) === key(bc[p])) p++;
      while (s < n - p && same(ac[ac.length - 1 - s], bc[bc.length - 1 - s]) && key(ac[ac.length - 1 - s]) === key(bc[bc.length - 1 - s])) s++;
      if (p + s === n) {
        var ref = ac[ac.length - s] || null;
        ac.slice(p, ac.length - s).forEach(function (x) { a.removeChild(x); });
        bc.slice(p, bc.length - s).forEach(function (x) { a.insertBefore(x.cloneNode(true), ref); });
        for (i = 0; i < p; i++) if (ac[i].nodeType === 1) sync(ac[i], bc[i]);
        for (i = 1; i <= s; i++) if (ac[ac.length - i].nodeType === 1) sync(ac[ac.length - i], bc[bc.length - i]);
        return;
      }
      a.innerHTML = b.innerHTML; return;
    }
    for (i = 0; i < ac.length; i++) if (!same(ac[i], bc[i])) { a.innerHTML = b.innerHTML; return; }
    for (i = 0; i < ac.length; i++) {
      if (ac[i].nodeType === 3) { if (real(ac[i]) !== bc[i].data) { orig.delete(ac[i]); ac[i].data = bc[i].data; flash(a); } }
      else if (ac[i].nodeType === 1) sync(ac[i], bc[i]);
    }
  }
  function patch(el, html) {
    if (!el) return;
    var t = el.cloneNode(false); t.innerHTML = html;
    if (window.paintIcons) window.paintIcons(t);
    sync(el, t);
  }
  window.FB.patch = patch;
  /* El ojito: tapa con asteriscos el cálculo (costos, listas, porcentajes y totales internos), como en las
     aplicaciones de los bancos. Lo que se le cobra al cliente sigue a la vista: va dentro de un .fb-keep. Se recuerda. */
  var MONEY = /\$\s?\d[\d.]*(,\d+)?/g, PCT = /\d+(,\d+)?\s?%/g, BARE = /^(\s*)\d[\d.]*(,\d+)?(\s*)$/;
  var orig = new WeakMap(), hiding = false, busyMask = false, mo = null;
  function isPrivate() { return document.documentElement.classList.contains("fb-private"); }
  function maskText(n) {
    if (n.parentElement && n.parentElement.closest(".fb-keep")) return;
    var t = n.data, out = t.replace(MONEY, "$ ****").replace(PCT, "** %");
    var prev = n.previousSibling;
    if (out === t && prev && prev.nodeType === 1 && prev.classList && prev.classList.contains("peso")) out = t.replace(BARE, "$1****$3");
    if (out !== t) { orig.set(n, t); n.data = out; }
  }
  function maskTree(root) {
    if (!root) return;
    if (root.nodeType === 3) return maskText(root);
    if (root.nodeType !== 1 || root.closest && root.closest(".mock-states, .fb-tip, script, style, template")) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: function (n) {
      var p = n.parentElement; return p && !p.closest(".mock-states, script, style, template") ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT; } });
    var list = []; while (w.nextNode()) list.push(w.currentNode);
    list.forEach(maskText);
  }
  function unmaskAll() {
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), list = [];
    while (w.nextNode()) list.push(w.currentNode);
    list.forEach(function (n) { if (orig.has(n)) { n.data = orig.get(n); orig.delete(n); } });
  }
  /* Los inputs con importes (por ejemplo, un precio a mano) se tapan con CSS */
  function setPrivate(on, quiet) {
    document.documentElement.classList.toggle("fb-private", on);
    try { localStorage.setItem("fb-private", on ? "1" : "0"); } catch (e) {}
    if (mo) { mo.disconnect(); mo = null; }
    if (on) {
      maskTree(document.body);
      mo = new MutationObserver(function (ms) {
        if (busyMask) return; busyMask = true;
        ms.forEach(function (m) {
          if (m.type === "characterData") { orig.delete(m.target); maskText(m.target); }
          else m.addedNodes.forEach(maskTree);
        });
        mo.takeRecords(); busyMask = false;
      });
      mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    } else unmaskAll();
    document.querySelectorAll(".fb-eye-btn").forEach(function (b) {
      b.innerHTML = '<i class="icon" data-icon="' + (on ? "eye-off" : "eye") + '"></i>'; window.paintIcons(b);
      b.title = on ? "Mostrar los importes" : "Ocultar los importes"; b.setAttribute("aria-label", b.title); b.setAttribute("aria-pressed", on);
      b.classList.toggle("is-on", on);
    });
  }
  function eyeButton() {
    var b = document.body; if (!b || b.dataset.screen === "login" || document.querySelector(".fb-eye-btn")) return;
    var btn = document.createElement("button");
    btn.type = "button"; btn.className = "theme-btn fb-eye-btn";
    btn.addEventListener("click", function () { setPrivate(!isPrivate()); });
    var rep = document.querySelector(".fb-report-btn");
    var place = rep || (Mock.phone ? document.querySelector(".ph-title-row [data-theme-toggle]") : null);
    if (place) place.parentNode.insertBefore(btn, place);
    else { var a = document.querySelector(".header .actions"); if (!a) return; a.appendChild(btn); }
    var on = false; try { on = localStorage.getItem("fb-private") === "1"; } catch (e) {}
    setPrivate(on, true);
  }
  window.FB.setPrivate = setPrivate;

  /* Fotos de los productos: dibujos que hacen de foto (en la maqueta no hay fotos reales).
     La miniatura se toca y abre la cámara para sacarle una foto al producto. */
  var BG = '<rect width="48" height="48" fill="#EFEBE5"/><ellipse cx="24" cy="41" rx="15" ry="3" fill="#000" opacity=".12"/>';
  var ART = {
    p1: '<rect x="14" y="12" width="20" height="28" rx="3" fill="#E2A900"/><ellipse cx="24" cy="12" rx="10" ry="3" fill="#B9BEC5"/><rect x="14" y="20" width="20" height="11" fill="#C62828"/><rect x="17" y="23" width="14" height="2" rx="1" fill="#fff"/><rect x="17" y="27" width="9" height="1.6" rx=".8" fill="#fff" opacity=".8"/><rect x="15.5" y="14" width="2.5" height="24" rx="1.2" fill="#fff" opacity=".25"/>',
    p2: '<circle cx="24" cy="25" r="14" fill="#1E4FA8"/><circle cx="24" cy="25" r="11.5" fill="#2A63C9"/><circle cx="24" cy="25" r="6.5" fill="#EFEBE5"/><circle cx="24" cy="25" r="6.5" fill="none" stroke="#C9C2B6" stroke-width="1.5"/><path d="M15 18a12 12 0 0 1 8-5" stroke="#fff" stroke-width="1.6" stroke-linecap="round" fill="none" opacity=".45"/>',
    p3: '<g transform="rotate(-38 24 25)"><rect x="21" y="16" width="6" height="25" rx="3" fill="#8E979F"/><rect x="22" y="18" width="1.6" height="21" rx=".8" fill="#fff" opacity=".45"/><path d="M15 8h18v6a4 4 0 0 1-4 4h-10a4 4 0 0 1-4-4z" fill="#A9B1B8"/><rect x="21" y="6" width="6" height="7" fill="#EFEBE5"/><rect x="18" y="14" width="12" height="2" fill="#6F777E"/><circle cx="24" cy="36" r="1.6" fill="#EFEBE5"/></g>',
    p4: '<g transform="rotate(-20 24 25)"><path d="M17 12h14l-2 24h-10z" fill="#F4C21B"/><path d="M17 12h14v4h-14z" fill="#E28C00"/><rect x="21" y="36" width="6" height="5" rx="1" fill="#333"/><rect x="19" y="20" width="10" height="8" rx="1.5" fill="#1F5FAD"/><rect x="20.5" y="22.5" width="7" height="1.6" rx=".8" fill="#fff"/><rect x="18.5" y="13" width="2" height="22" rx="1" fill="#fff" opacity=".3"/></g>',
    p5: '<circle cx="24" cy="25" r="15" fill="#2B2B2B"/><circle cx="24" cy="25" r="15" fill="none" stroke="#555" stroke-width="1"/><circle cx="24" cy="25" r="9" fill="#1565C0"/><path d="M17 23a7 7 0 0 1 14 0" stroke="#FDD835" stroke-width="2" fill="none"/><circle cx="24" cy="25" r="2.6" fill="#EFEBE5"/>',
    p6: '<rect x="18" y="13" width="12" height="27" rx="2" fill="#F7F7F5"/><rect x="18" y="13" width="12" height="27" rx="2" fill="none" stroke="#CFCAC2"/><path d="M22 13l2-8 2 8z" fill="#E9E6E0" stroke="#CFCAC2"/><rect x="18" y="20" width="12" height="9" fill="#2E7D32"/><rect x="20" y="23" width="8" height="1.6" rx=".8" fill="#fff"/><rect x="19.5" y="31" width="1.6" height="8" rx=".8" fill="#fff"/>',
    p7: '<ellipse cx="24" cy="29" rx="13" ry="8" fill="none" stroke="#4FB6E8" stroke-width="3"/><ellipse cx="24" cy="26" rx="13" ry="8" fill="none" stroke="#5CC4F2" stroke-width="3"/><ellipse cx="24" cy="23" rx="13" ry="8" fill="none" stroke="#6FD0F7" stroke-width="3"/><path d="M36 22c4 2 5 6 6 10" stroke="#5CC4F2" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="42" cy="32.5" r="1.4" fill="#C98A3A"/>',
    p8: '<g fill="#9AA1A8"><path d="M13 14h8l-1 3h-6z"/><rect x="15.6" y="17" width="2.8" height="18"/><path d="M15.6 35h2.8l-1.4 4z"/><path d="M27 10h8l-1 3h-6z"/><rect x="29.6" y="13" width="2.8" height="20"/><path d="M29.6 33h2.8l-1.4 4z"/></g><g stroke="#6F767D" stroke-width="1"><path d="M15 20l4 1.5M15 24l4 1.5M15 28l4 1.5M15 32l4 1.5"/><path d="M29 16l4 1.5M29 20l4 1.5M29 24l4 1.5M29 28l4 1.5"/></g>'
  };
  var NOPHOTO = { p2: 1, p8: 1 };
  function taken() { try { return JSON.parse(sessionStorage.getItem("fb-photos") || "{}"); } catch (e) { return {}; } }
  function hasPhoto(id) { return !!ART[id] && (!NOPHOTO[id] || !!taken()[id]); }
  function art(id, bare) { return '<svg viewBox="0 0 48 48" aria-hidden="true">' + (bare ? '<ellipse cx="24" cy="41" rx="15" ry="3" fill="#000" opacity=".25"/>' : BG) + (ART[id] || "") + "</svg>"; }
  function thumb(p, size, still) {
    var cls = "thumb" + (size ? " " + size : ""), id = p && p.id, name = p ? Mock.esc(p.name) : "";
    if (!id || !ART[id]) return '<span class="' + cls + '"><i class="icon' + (size === "lg" ? "-l" : "") + '" data-icon="' + ((p && p.icon) || "package") + '"></i></span>';
    if (still) return hasPhoto(id) ? '<span class="' + cls + ' ph-img">' + art(id) + "</span>" : '<span class="' + cls + ' ph-none"><i class="icon-s" data-icon="camera"></i></span>';
    if (hasPhoto(id)) return '<span class="' + cls + ' ph-img" role="button" tabindex="0" data-photo="' + id + '" title="Sacarle otra foto" aria-label="Foto de ' + name + ': tocá para sacarle otra">' + art(id) + "</span>";
    return '<span class="' + cls + ' ph-none" role="button" tabindex="0" data-photo="' + id + '" title="Sacarle una foto" aria-label="Sacarle una foto a ' + name + '"><i class="icon' + (size === "lg" ? "" : "-s") + '" data-icon="camera"></i></span>';
  }
  function refresh(id) {
    var p = window.FB.products.filter(function (x) { return x.id === id; })[0];
    document.querySelectorAll('[data-photo="' + id + '"]').forEach(function (el) {
      var size = el.classList.contains("sm") ? "sm" : el.classList.contains("lg") ? "lg" : "";
      el.outerHTML = thumb(p, size);
    });
  }
  function takePhoto(id) {
    var p = window.FB.products.filter(function (x) { return x.id === id; })[0]; if (!p) return;
    var had = hasPhoto(id);
    var body = '<div class="stack"><div class="fb-cam" id="fbCam"><div class="obj">' + art(id, true) + '</div><span class="frame"></span><span class="fb-cam-hint">Centrá el producto en el recuadro</span></div>' +
      '<div class="fb-cam-row"><span class="quieter fb-cam-name">' + Mock.esc(p.name) + '</span><button class="fb-shutter" id="fbShot" aria-label="Sacar la foto"></button>' +
      (Mock.phone ? '<span></span>' : '<label class="btn btn-plain sm"><i class="icon-s" data-icon="upload"></i>Elegir un archivo<input type="file" accept="image/*" hidden id="fbFile"></label>') + "</div></div>";
    var foot = '<button class="btn btn-plain" data-close>Cancelar</button><span class="spacer"></span><button class="btn btn-primary" id="fbUse" disabled>Usar esta foto</button>';
    var d = Mock.phone ? Mock.sheet({ title: had ? "Otra foto" : "Sacarle una foto", body: body, foot: foot })
                       : Mock.dialog({ title: had ? "Sacarle otra foto" : "Sacarle una foto", icon: "camera", body: body, foot: foot });
    var cam = d.el.querySelector("#fbCam"), use = d.el.querySelector("#fbUse"), shot = d.el.querySelector("#fbShot");
    function snap() {
      cam.classList.remove("flash"); void cam.offsetWidth; cam.classList.add("flash", "is-taken");
      cam.querySelector(".fb-cam-hint").textContent = "¿Se ve bien? Si no, sacala de nuevo";
      shot.classList.add("again"); shot.setAttribute("aria-label", "Sacarla de nuevo");
      use.disabled = false;
    }
    shot.addEventListener("click", snap);
    var f = d.el.querySelector("#fbFile"); if (f) f.addEventListener("change", function () { if (this.files.length) snap(); });
    use.addEventListener("click", function () {
      var t = taken(); t[id] = 1; try { sessionStorage.setItem("fb-photos", JSON.stringify(t)); } catch (e) {}
      d.close(); refresh(id);
      Mock.toast("Se guardó la foto de «" + Mock.esc(p.name) + "»", { ok: true, undo: function () { var u = taken(); delete u[id]; try { sessionStorage.setItem("fb-photos", JSON.stringify(u)); } catch (e) {} refresh(id); } });
    });
  }
  function onPhoto(e) {
    var t = e.target.closest && e.target.closest("[data-photo]"); if (!t) return;
    if (e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault(); e.stopPropagation();
    takePhoto(t.getAttribute("data-photo"));
  }
  document.addEventListener("click", onPhoto, true);
  document.addEventListener("keydown", onPhoto, true);
  window.FB.thumb = thumb;
  window.FB.photoArt = art;
  window.FB.takePhoto = takePhoto;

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
  /* Sugerencias (RF-EM-01, 02): una captura falsa de la pantalla y el formulario de reporte */
  function shotHtml(name, n) {
    return '<figure class="fb-shot' + (n ? " v" + (n % 3) : "") + '"><span class="s-side"></span><span class="s-head"></span><span class="s-a"></span><span class="s-b"></span><span class="s-c"></span>' +
      '<figcaption>' + esc(name) + "</figcaption></figure>";
  }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function report(o) {
    o = o || {};
    var from = o.from, shots = from ? [from] : [], kind = "error", extra = 0;
    var body = document.createElement("div");
    body.className = "stack fb-report";
    body.innerHTML = '<div class="segmented block" role="radiogroup" aria-label="Qué es"><button class="is-selected" data-k="error"><i class="icon-s" data-icon="bug"></i>Un error</button><button data-k="idea"><i class="icon-s" data-icon="lightbulb"></i>Una mejora</button></div>' +
      '<div class="field"><label for="fbMsg">Qué pasó</label><textarea class="textarea" id="fbMsg" rows="4" placeholder="Contalo como se lo contarías a alguien del negocio"></textarea></div>' +
      '<div class="field"><label>Capturas</label><div class="fb-shots" id="fbShots"></div></div>' +
      (from ? '<p class="quieter fb-from"><i class="icon-s" data-icon="map-pin"></i>Desde «' + esc(from) + "». Se guarda quién lo manda y cuándo.</p>" : '<p class="quieter fb-from">Se guarda quién lo manda y cuándo.</p>');
    function paint() {
      var box = body.querySelector("#fbShots");
      box.innerHTML = shots.map(function (n, i) { return '<div class="fb-shot-wrap">' + shotHtml(n, i) + '<button class="fb-shot-x" data-i="' + i + '" aria-label="Quitar la captura" title="Quitar">' + '<i class="icon-s" data-icon="x"></i></button></div>'; }).join("") +
        '<button class="fb-shot-add" type="button"><i class="icon" data-icon="image-plus"></i><span>Sumar</span></button>';
      window.paintIcons(box);
    }
    var foot = '<button class="btn btn-plain" data-close>Cancelar</button><button class="btn btn-primary" id="fbSend" disabled><i class="icon-s" data-icon="send"></i>Mandar</button>';
    var d = (Mock.phone ? Mock.sheet : Mock.dialog)({ title: Mock.phone ? "Reportar" : "Reportar un error o una mejora", icon: "message-square-text", body: body, foot: foot });
    var root = d.el, send = root.querySelector("#fbSend"), msg = root.querySelector("#fbMsg");
    paint();
    msg.addEventListener("input", function () { send.disabled = !msg.value.trim(); });
    root.querySelector(".segmented").addEventListener("click", function (e) {
      var b = e.target.closest("[data-k]"); if (!b) return; kind = b.dataset.k;
      root.querySelectorAll(".segmented [data-k]").forEach(function (x) { x.classList.toggle("is-selected", x === b); });
      root.querySelector('label[for="fbMsg"]').textContent = kind === "error" ? "Qué pasó" : "Qué te gustaría";
    });
    root.querySelector("#fbShots").addEventListener("click", function (e) {
      var x = e.target.closest(".fb-shot-x"); if (x) { shots.splice(+x.dataset.i, 1); paint(); return; }
      if (e.target.closest(".fb-shot-add")) { extra++; shots.push(Mock.phone ? "Foto " + extra : "Imagen " + extra); paint(); }
    });
    send.addEventListener("click", function () {
      if (!msg.value.trim()) return;
      var item = { kind: kind, msg: msg.value.trim(), shots: shots.slice(), from: from || "—" };
      Mock.busy(send, 600, function () {
        d.close("ok");
        Mock.toast(kind === "error" ? "Se mandó el error. Gracias por avisar" : "Se mandó la mejora. Gracias por la idea", { ok: true });
        if (o.onSent) o.onSent(item);
      });
    });
    return d;
  }
  window.FB.shotHtml = shotHtml;
  window.FB.report = report;
  /* El botón chico de reportar, en la cabecera de todas las pantallas (menos el ingreso; en Sugerencias, lo que se manda entra a la lista) */
  function reportButton() {
    var b = document.body; if (!b || b.dataset.screen === "login" || document.querySelector(".fb-report-btn")) return;
    var title = b.dataset.title || document.title;
    var btn = document.createElement("button");
    btn.type = "button"; btn.className = "theme-btn fb-report-btn";
    btn.title = "Reportar un error o una mejora"; btn.setAttribute("aria-label", btn.title);
    btn.innerHTML = '<i class="icon" data-icon="message-square-text"></i>';
    btn.addEventListener("click", function () { if (window.fbNewReport) window.fbNewReport(); else report({ from: title }); });
    var place = Mock.phone ? document.querySelector(".ph-title-row [data-theme-toggle]") : document.querySelector(".header .actions");
    if (!place) return;
    if (Mock.phone) place.parentNode.insertBefore(btn, place); else place.appendChild(btn);
    window.paintIcons(btn);
  }
  /* Globo de ayuda con el estilo de la maqueta (Kanit, redondeado) en lugar del tooltip del navegador */
  function tips() {
    var tip = document.createElement("div"); tip.className = "fb-tip"; tip.setAttribute("role", "tooltip");
    document.body.appendChild(tip);
    var cur = null, timer = 0;
    function hide() { clearTimeout(timer); tip.classList.remove("is-in"); if (cur && cur.dataset.fbTitle) { cur.setAttribute("title", cur.dataset.fbTitle); delete cur.dataset.fbTitle; } cur = null; }
    document.addEventListener("mouseover", function (e) {
      var el = e.target.closest && e.target.closest("[title]"); if (!el || el === cur) return;
      if (el.closest(".sidebar") && document.querySelector(".app.is-collapsed")) { el.dataset.fbTitle = el.getAttribute("title"); el.removeAttribute("title"); cur = el; return; }
      hide(); var t = el.getAttribute("title"); if (!t) return;
      cur = el; el.dataset.fbTitle = t; el.removeAttribute("title");
      timer = setTimeout(function () {
        tip.textContent = t; tip.classList.remove("up");
        var r = el.getBoundingClientRect(), w = tip.offsetWidth, hgt = tip.offsetHeight;
        var x = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)), y = r.bottom + 10;
        if (y + hgt > innerHeight - 8) { y = r.top - hgt - 10; tip.classList.add("up"); }
        tip.style.left = x + "px"; tip.style.top = y + "px";
        tip.style.setProperty("--ax", (r.left + r.width / 2 - x) + "px");
        tip.classList.add("is-in");
      }, 250);
    });
    document.addEventListener("mouseout", function (e) { if (cur && !cur.contains(e.relatedTarget)) hide(); });
    document.addEventListener("mousedown", hide, true);
    addEventListener("scroll", hide, true);
  }
  document.addEventListener("mock:ready", function () {
    if (!document.body.classList.contains("phone")) tips();
    countUp(); phoneLink(); reportButton(); eyeButton();
    /* El sol y la luna: en la cabecera, a la derecha del botón de reportar (computadora) */
    var th = document.querySelector(".sidebar [data-theme-toggle]"), acts = document.querySelector(".header .actions");
    if (th && acts) { acts.appendChild(th); th.classList.add("fb-head-theme"); }
    var mk = document.querySelector(".brand-mark");
    if (mk) { mk.classList.add("fb-iso"); mk.innerHTML = '<img class="fb-on-light" alt="" src="' + BASE + 'marca/isotipo-chico.svg"><img class="fb-on-dark" alt="" src="' + BASE + 'marca/isotipo-chico-oscuro.svg">'; }
    /* El logo completo: la F del ícono es la F de la palabra (minimizado, solo el ícono) */
    var bn = document.querySelector(".brand-name");
    if (bn) { bn.classList.add("fb-logo"); bn.innerHTML = '<img class="fb-on-light" alt="Ferrebress" src="' + BASE + 'marca/logo.svg"><img class="fb-on-dark" alt="Ferrebress" src="' + BASE + 'marca/logo-oscuro.svg">'; }
    var sw = document.querySelector(".fb-switch"), foot = document.querySelector(".sidebar-foot");
    if (sw && foot) foot.insertBefore(sw, foot.firstChild);
  });
})();

/* Buscador de productos con sugerencias, el mismo en Vender e Inventario.
   FB.finder(input, pop, { onPick(id), meta(p) → html a la derecha de cada sugerencia }) */
(function () {
  function fold(t) { return String(t).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  function mark(name, words) {
    var out = Mock.esc(name);
    words.forEach(function (w) { var i = fold(name).indexOf(w); if (i >= 0) out = out.replace(Mock.esc(name.substr(i, w.length)), "<mark>" + Mock.esc(name.substr(i, w.length)) + "</mark>"); });
    return out;
  }
  function finder(q, sug, opts) {
    if (!q || !sug) return;
    var hits = [], act = 0, wrap = q.closest(".find") || q.parentNode;
    function hide() { sug.hidden = true; q.setAttribute("aria-expanded", "false"); }
    function show() {
      var words = fold(q.value).split(/\s+/).filter(Boolean);
      if (!words.length) { hide(); return; }
      hits = FB.products.filter(function (p) { if (opts.filter && !opts.filter(p)) return false; var t = fold(p.name + " " + p.brand + " " + p.code); return words.every(function (w) { return t.indexOf(w) >= 0; }); });
      if (opts.sort) hits.sort(opts.sort);
      hits = hits.slice(0, 5);
      act = 0;
      sug.innerHTML = hits.length ? hits.map(function (p, i) {
        return '<button class="sug' + (i === act ? " is-active" : "") + '" role="option" data-add="' + p.id + '">' + FB.thumb(p, "sm", true) + '<span class="nm"><span class="t-row">' + mark(p.name, words) + '</span><span class="quieter">' + Mock.esc(p.brand) + " · " + Mock.esc(p.pres) + " · " + p.sup + " · " + FB.stockHtml(p) + FB.discHtml(p) + "</span></span>" + (opts.meta ? opts.meta(p) : "") + "</button>";
      }).join("") : '<div class="sug-none">No hay productos con «' + Mock.esc(q.value.trim()) + "»</div>";
      sug.hidden = false; q.setAttribute("aria-expanded", "true");
    }
    function pick(id) { q.value = ""; hide(); opts.onPick(id); }
    q.addEventListener("input", show);
    q.addEventListener("focus", show);
    q.addEventListener("keydown", function (e) {
      if (sug.hidden || !hits.length) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); act = (act + (e.key === "ArrowDown" ? 1 : hits.length - 1)) % hits.length; Mock.$$(".sug", sug).forEach(function (b, i) { b.classList.toggle("is-active", i === act); }); }
      else if (e.key === "Enter") { e.preventDefault(); pick(hits[act].id); }
      else if (e.key === "Escape") hide();
    });
    sug.addEventListener("mousedown", function (e) { e.preventDefault(); });
    sug.addEventListener("click", function (e) { var b = e.target.closest("[data-add]"); if (b) pick(b.dataset.add); });
    document.addEventListener("click", function (e) { if (!wrap.contains(e.target)) hide(); });
  }
  window.FB.finder = finder;
})();

/* Dar de baja unidades (RF-IN-08, CU-11): producto, cuántas y motivo; «Otro» pide escribirlo. */
(function () {
  var MOT = ["Rota", "Vencida", "Uso interno", "Otro"];
  function baja(p) {
    var n = 1, mot = "Rota", u = (p && p.unit) || "un.";
    var body = '<div class="stack fb-baja">' +
      (p ? '<div class="row" style="gap:var(--s3)">' + FB.thumb(p, "sm", true) + '<span class="grow"><span class="t-row">' + Mock.esc(p.name) + '</span><br><span class="quieter">' + (p.counted ? "Hay " : "") + FB.stockHtml(p) + "</span></span></div>" : "") +
      '<div class="field"><label>Cuántas</label><span class="qty"><button data-d="-1" aria-label="Una menos"><i class="icon-s" data-icon="minus"></i></button><input id="bajaN" value="1" inputmode="decimal" aria-label="Cantidad"><span class="unit">' + Mock.esc(u) + '</span><button data-d="1" aria-label="Una más"><i class="icon-s" data-icon="plus"></i></button></span></div>' +
      '<div class="field"><label>Motivo</label><div class="chips" role="radiogroup">' + MOT.map(function (m) { return '<button class="chip' + (m === mot ? " is-selected" : "") + '" role="radio" aria-checked="' + (m === mot) + '" data-mot="' + m + '">' + m + "</button>"; }).join("") + "</div></div>" +
      '<div class="field" id="bajaOtro" hidden><label>¿Por qué?</label><input class="input" id="bajaTxt" maxlength="80" placeholder="Por ejemplo: muestra para un cliente"></div></div>';
    var foot = '<button class="btn btn-plain" data-close>Cancelar</button><span class="spacer"></span><button class="btn btn-danger" id="bajaOk">Dar de baja</button>';
    var layer = Mock.phone ? Mock.sheet({ title: "Dar de baja", body: body, foot: foot }) : Mock.dialog({ title: "Dar de baja", icon: "package-minus", body: body, foot: foot });
    var root = layer.el || document, nIn = root.querySelector("#bajaN"), otro = root.querySelector("#bajaOtro"), txt = root.querySelector("#bajaTxt"), ok = root.querySelector("#bajaOk");
    function why() { return mot === "Otro" ? txt.value.trim() : mot; }
    function sync() { ok.disabled = !why() || !(parseFloat(nIn.value.replace(",", ".")) > 0); }
    root.querySelector(".fb-baja").addEventListener("click", function (e) {
      var d = e.target.closest("[data-d]");
      if (d) { n = Math.max(1, (parseFloat(nIn.value.replace(",", ".")) || 0) + +d.dataset.d); nIn.value = String(n).replace(".", ","); sync(); return; }
      var c = e.target.closest("[data-mot]"); if (!c) return;
      mot = c.dataset.mot;
      Mock.$$("[data-mot]", root).forEach(function (b) { var on = b === c; b.classList.toggle("is-selected", on); b.setAttribute("aria-checked", on); });
      otro.hidden = mot !== "Otro"; if (mot === "Otro") setTimeout(function () { txt.focus(); }, 30);
      sync();
    });
    nIn.addEventListener("input", sync); txt.addEventListener("input", sync);
    ok.addEventListener("click", function () {
      if (ok.disabled) return;
      var q = nIn.value.trim() || "1";
      layer.close();
      Mock.toast("Se dio de baja " + q + " " + u + " · " + Mock.esc(why()), { ok: true, undo: function () { Mock.toast("Volvieron " + q + " " + u + " al stock", { icon: "undo-2" }); } });
    });
    sync();
  }
  window.FB.baja = baja;
})();

/* Escanear un código de barras con la cámara del aparato: la de la laptop en la computadora, la del
   celular en el celular (RF-VE-01). En la computadora, el celular conectado también puede escanear.
   FB.scan(onFound(id), { id: producto que "se lee" }) */
(function () {
  /* En la computadora primero se pregunta con qué escanear: la cámara de la computadora o el celular conectado */
  function scan(onFound, o) {
    o = o || {};
    /* En la computadora se abre directo la cámara de la computadora; ahí mismo se puede pasar al celular conectado */
    var id = o.id || "p6", via = Mock.phone ? "own" : (o.via || "pc"), token = 0, done = false;
    function camHtml() {
      return via === "phone"
        ? '<div class="fb-wait" id="fbScanCam"><span class="tile action fb-pulse"><i class="icon-l" data-icon="smartphone"></i></span><div class="t-section">Escaneá con el celular</div><span class="quiet fb-cam-hint">En el celular se abrió la cámara. Lo que lea aparece acá.</span></div>'
        : '<div class="fb-cam fb-scan" id="fbScanCam"><div class="obj">' + FB.photoArt(id, true) + '</div><span class="frame bar"></span><span class="fb-scan-line"></span>' +
          '<span class="fb-cam-hint">Acercá el código de barras a la cámara</span></div>';
    }
    function switchHtml() {
      if (Mock.phone) return "";
      return via === "phone"
        ? '<button class="btn btn-plain" id="fbVia"><i class="icon-s" data-icon="laptop"></i>Usar la cámara de la computadora</button>'
        : '<button class="btn btn-primary fb-via-phone" id="fbVia" title="Celular de Usuario de prueba · conectado"><i class="icon-s" data-icon="smartphone"></i>Escanear con el celular<span class="fb-via-ok"><span class="dot"></span>Conectado</span></button>';
    }
    var body = '<div class="stack" id="fbScanBox">' + camHtml() + "</div>";
    var foot = '<span id="fbViaBox">' + switchHtml() + '</span><span class="spacer"></span><button class="btn btn-plain" data-close>Cancelar</button>';
    var d = Mock.phone ? Mock.sheet({ title: "Escanear", body: body, foot: foot })
                       : Mock.dialog({ title: "Escanear", icon: "scan-barcode", body: body, foot: foot });
    function read() {
      var my = ++token;
      setTimeout(function () {
        if (my !== token || done || !document.body.contains(d.el)) return; done = true;
        var cam = d.el.querySelector("#fbScanCam"); if (cam) { cam.classList.add("is-read"); cam.querySelector(".fb-cam-hint").textContent = via === "phone" ? "El celular leyó el código" : "Leído"; }
        var vb = d.el.querySelector("#fbViaBox"); if (vb) vb.innerHTML = "";
        if (o.unknown) { setTimeout(function () { unknown(d, onFound); }, 450); return; }
        setTimeout(function () { d.close(); onFound(id); }, 450);
      }, o.delay || (via === "phone" ? 2400 : Mock.phone ? 1500 : 2600));
    }
    d.el.addEventListener("click", function (e) {
      if (!e.target.closest("#fbVia") || done) return;
      via = via === "phone" ? "pc" : "phone";
      d.el.querySelector("#fbScanBox").innerHTML = camHtml();
      d.el.querySelector("#fbViaBox").innerHTML = switchHtml();
      if (window.paintIcons) { paintIcons(d.el.querySelector("#fbScanBox")); paintIcons(d.el.querySelector("#fbViaBox")); }
      read();
    });
    read();
  }
  /* RF-VE-10: un código que no se conoce se asocia, una sola vez, al producto que se busca por texto */
  var CODE = "7 791 2345 0099 8";
  function unknown(d, onFound) {
    var st = d.el.querySelector("#fbScanCam").parentNode;
    st.innerHTML = '<div class="notice info inline"><i class="icon-s" data-icon="barcode"></i><span class="grow">No conocemos el código <b class="num">' + CODE + '</b>. Buscá el producto: el código le queda asociado para siempre.</span></div>' +
      '<div class="find fb-assoc"><label class="search"><i class="icon" data-icon="search"></i><input id="fbAssocQ" placeholder="Buscá el producto" autocomplete="off" role="combobox" aria-controls="fbAssocSug" aria-expanded="false"></label><div class="sug-pop" id="fbAssocSug" role="listbox" hidden></div></div>';
    if (window.paintIcons) paintIcons(st);
    var q = st.querySelector("#fbAssocQ");
    FB.finder(q, st.querySelector("#fbAssocSug"), { onPick: function (pid) {
      var p = FB.products.filter(function (x) { return x.id === pid; })[0];
      d.close(); onFound(pid);
      Mock.toast("El código quedó asociado a «" + Mock.esc(p.name) + "»", { ok: true, undo: function () {} });
    } });
    setTimeout(function () { q.focus(); }, 30);
  }
  /* Asociar un código a un producto que no tiene (desde el Catálogo): se escanea y queda asociado */
  /* El código de barras actual de cada producto (el p2 todavía no tiene) */
  var BC = {};
  window.FB.barcode = function (p) {
    if (p.id in BC) return BC[p.id];
    if (p.id === "p2") return "";
    var n = parseInt(String(p.id).replace(/\D/g, ""), 10) || 1;
    return "7 798 " + String(1234 + n * 1111).slice(-4) + " " + String(5678 + n * 707).slice(-4) + " " + (n * 7) % 10;
  };
  /* El código como etiqueta impresa: grupos separados; el primer y el último dígito, más suaves */
  function codeTxt(p) {
    var c = FB.barcode(p); if (!c) return '<span class="quieter">Sin código de barras</span>';
    var g = c.split(" ");
    return '<span class="fb-ean num" aria-label="Código de barras ' + c + '">' + g.map(function (x, i) { return '<span' + (g.length > 2 && (i === 0 || i === g.length - 1) ? ' class="e"' : "") + ">" + x + "</span>"; }).join("") + "</span>";
  }
  window.FB.codeTxt = codeTxt;
  /* Proveedores: el negocio trabaja con unos 20. Los tres primeros tienen datos en la maqueta; el resto es de relleno */
  window.FB.SUPS = ["ERPA", "3GE", "IXNOVA", "Abrasivos Cuyo", "Adhesivos del Plata", "Bulonera Sur", "Cerrajería Austral", "Distribuidora Oeste",
    "Eléctrica Norte", "Ferromax", "Grifería Río", "Herrajes Pampa", "Iluminación Litoral", "Maderas del Delta", "Mangueras Sierra",
    "Pinturas Centro", "Plásticos Andinos", "Químicos Mesopotamia", "Sanitarios Centro", "Tornillería Patagonia"];
  /* Selector de proveedor que aguanta 20 o más sin cambiar la pantalla: un solo botón abre una lista con buscador
     y alto fijo (popover en la computadora, hoja en el celular).
     o: { title, sel, all: "Todos los proveedores", sub: fn(sup) -> texto, order: fn(a, b), onPick: fn(sup) } */
  window.FB.supPick = function (anchor, o) {
    o = o || {};
    var list = (o.order ? FB.SUPS.slice().sort(o.order) : FB.SUPS.slice());
    if (o.all) list.unshift("all");
    var row = function (x) {
      var on = x === o.sel, sub = x === "all" ? "" : o.sub ? o.sub(x) : "";
      return '<button class="menu-item fb-sp-i' + (on ? " is-on" : "") + '" data-spv="' + Mock.esc(x) + '">' + Mock.icon(on ? "check" : x === "all" ? "layers" : "truck", "icon") +
        '<span class="grow">' + (x === "all" ? o.all : Mock.esc(x)) + (sub ? "<small>" + sub + "</small>" : "") + "</span></button>";
    };
    var html = '<div class="fb-sp"><div class="find fb-sp-q"><i class="icon-s" data-icon="search"></i><input class="input" placeholder="Buscar entre ' + FB.SUPS.length + ' proveedores" aria-label="Buscar proveedor"></div>' +
      '<div class="fb-sp-list" role="listbox">' + list.map(row).join("") + '</div><div class="fb-sp-none quiet" hidden>Ningún proveedor con ese nombre</div></div>';
    var layer = Mock.phone ? Mock.sheet({ title: o.title || "Proveedor", body: html })
                           : Mock.popover(anchor, html, { width: 300, alignRight: !!o.alignRight });
    var el = layer.el, inp = el.querySelector(".fb-sp-q input");
    if (window.paintIcons) paintIcons(el);
    inp.addEventListener("input", function () {
      var q = inp.value.trim().toLowerCase(), any = false;
      Mock.$$(".fb-sp-i", el).forEach(function (b) { var v = b.dataset.spv, ok = !q || v !== "all" && v.toLowerCase().indexOf(q) >= 0; b.hidden = !ok; any = any || ok; });
      el.querySelector(".fb-sp-none").hidden = any;
    });
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { var f = Mock.$$(".fb-sp-i", el).filter(function (b) { return !b.hidden; })[0]; if (f) f.click(); } });
    el.addEventListener("click", function (e) {
      var b = e.target.closest(".fb-sp-i"); if (!b) return;
      layer.close(); if (o.onPick) setTimeout(function () { o.onPick(b.dataset.spv); }, 40);
    });
    if (!Mock.phone) setTimeout(function () { inp.focus(); }, 60);
    var cur = el.querySelector(".fb-sp-i.is-on"); if (cur) cur.scrollIntoView({ block: "nearest" });
    return layer;
  };
  /* El botón que lo abre: siempre del mismo ancho de contenido, diga lo que diga */
  window.FB.supBtn = function (id, sel, all, cls) {
    return '<button class="chip fb-sup-btn' + (sel !== "all" ? " is-selected" : "") + (cls ? " " + cls : "") + '" id="' + id + '" aria-haspopup="listbox">' + Mock.icon("truck", "icon-s") +
      '<span class="fb-sup-v">' + (sel === "all" ? all : Mock.esc(sel)) + "</span>" + Mock.icon("chevron-down", "icon-s") + "</button>";
  };
  function paintCode(p) { Mock.$$('[data-code-for="' + p.id + '"]').forEach(function (el) { el.innerHTML = codeTxt(p); }); }
  /* Cabecera de un producto: foto con el botón del código debajo y, al lado del botón, el código actual */
  window.FB.codeHead = function (p, attr, sub, still) {
    return '<div class="fb-code-head">' + FB.thumb(p, "", still) + '<div class="fb-ch-txt"><div class="t-row">' + Mock.esc(p.name) + '</div>' + (sub ? '<div class="quiet">' + sub + "</div>" : "") + "</div>" +
      '<button class="btn btn-soft btn-icon sm fb-ch-btn" ' + attr + ' aria-label="Actualizar el código de barras" title="Actualizar el código de barras"><i class="icon-s" data-icon="barcode"></i></button>' +
      '<span class="fb-ch-code" data-code-for="' + p.id + '">' + codeTxt(p) + "</span></div>";
  };
  function assoc(p, after) {
    scan(function () {
      var before = FB.barcode(p); BC[p.id] = String(CODE).replace(/^(\d)(\d{3})(\d{4})(\d{4})(\d)$/, "$1 $2 $3 $4 $5"); paintCode(p);
      Mock.toast("Se asoció el código " + CODE + " a «" + Mock.esc(p.name) + "»", { ok: true, undo: function () { BC[p.id] = before; paintCode(p); } });
      if (after) after();
    }, { id: p.id });
  }
  window.FB.scan = scan;
  /* RF-CC-01: datos del cliente (nombre para buscarlo, descripción libre, factura y CUIT, si puede llevar a cuenta).
     FB.clientForm({ title, name, desc, doc, cuit, cc, ok }) */
  window.FB.clientForm = function (o) {
    o = o || {};
    var A = o.doc === "A";
    /* El logo es opcional y solo descriptivo: ayuda a reconocer al cliente en las listas */
    var logo = '<div class="field"><label>Logo <span class="quieter">· opcional</span></label><div class="cf-logo-row"><span class="cf-logo-w"><button type="button" class="cf-logo' + (o.logo ? " has-img" : "") + '" aria-label="Subir el logo">' +
      (o.logo ? '<img src="' + o.logo + '" alt="">' : Mock.icon("image-plus", "icon")) + '</button><input type="file" accept="image/*" hidden id="cfLogo">' +
      '<button type="button" class="cf-logo-x" id="cfLogoX" aria-label="Sacar el logo" title="Sacar el logo"' + (o.logo ? "" : " hidden") + '>' + Mock.icon("x", "icon-s") + "</button></span>" +
      '<span class="grow"><button type="button" class="btn btn-plain sm cf-logo-up">' + Mock.icon("upload", "icon-s") + '<span id="cfLogoT">' + (o.logo ? "Cambiar la imagen" : "Subir una imagen") + '</span></button><br><span class="quieter">Solo para reconocerlo en las listas</span></span></div></div>';
    var body = '<div class="stack"><div class="field"><label>Nombre</label><input class="input" id="cfName" placeholder="Ej.: Plomería Ruiz" value="' + Mock.esc(o.name || "") + '"></div>' +
      '<div class="field"><label>Descripción <span class="quieter">· opcional</span></label><textarea class="textarea" id="cfDesc" rows="2" placeholder="Ej.: hace obras en el barrio; viene los sábados">' + Mock.esc(o.desc || "") + "</textarea></div>" +
      logo +
      '<div class="field"><label>Factura</label><div class="segmented block" id="cfDoc"><button class="' + (A ? "" : "is-selected") + '" data-d="B">B · Consumidor final</button><button class="' + (A ? "is-selected" : "") + '" data-d="A">A · Empresa con CUIT</button></div></div>' +
      '<div class="field" id="cfCuit"' + (A ? "" : " hidden") + '><label>CUIT</label><input class="input num" placeholder="30-12345678-9" inputmode="numeric" value="' + Mock.esc(o.cuit || "") + '"></div>' +
      '<div class="row" style="gap:12px"><span class="grow"><b class="t-row">Puede llevar a cuenta</b><br><span class="quieter">Solo quien demostró que paga</span></span><button class="switch' + (o.cc === false ? "" : " is-on") + '" role="switch" aria-checked="' + (o.cc !== false) + '" id="cfCc" aria-label="Puede llevar a cuenta"></button></div>' +
      '<span class="quieter">Sus ventas toman esta factura sola; se puede cambiar en cada venta.</span></div>';
    var foot = '<button class="btn btn-plain" data-close>Cancelar</button><span class="spacer"></span><button class="btn btn-soft" id="cfOk">Guardar</button>';
    var d = (Mock.phone ? Mock.sheet : Mock.dialog)({ title: o.title || "Nuevo cliente", icon: "user-plus", subtitle: o.subtitle, body: body, foot: foot });
    Mock.$("#cfDoc", d.el).addEventListener("click", function (e) { var b = e.target.closest("[data-d]"); if (!b) return; Mock.$$("[data-d]", d.el).forEach(function (x) { x.classList.toggle("is-selected", x === b); }); Mock.$("#cfCuit", d.el).hidden = b.dataset.d !== "A"; if (Mock.placeInk) Mock.placeInk(true); });
    Mock.$("#cfCc", d.el).addEventListener("click", function () { var on = this.getAttribute("aria-checked") !== "true"; this.setAttribute("aria-checked", on); this.classList.toggle("is-on", on); });
    var lg = Mock.$(".cf-logo", d.el), lx = Mock.$("#cfLogoX", d.el);
    var lf = Mock.$("#cfLogo", d.el);
    function setLogo(src) { lg.classList.toggle("has-img", !!src); lg.innerHTML = src ? '<img src="' + src + '" alt="Logo del cliente">' : Mock.icon("image-plus", "icon"); lx.hidden = !src; lf.value = ""; Mock.$("#cfLogoT", d.el).textContent = src ? "Cambiar la imagen" : "Subir una imagen"; if (window.paintIcons) paintIcons(lg); }
    lg.addEventListener("click", function () { lf.click(); });
    Mock.$(".cf-logo-up", d.el).addEventListener("click", function () { lf.click(); });
    lf.addEventListener("change", function () { var f = lf.files && lf.files[0]; if (!f) return; var r = new FileReader(); r.onload = function () { setLogo(r.result); }; r.readAsDataURL(f); });
    lx.addEventListener("click", function () { setLogo(null); });
    var ok = Mock.$("#cfOk", d.el), nm = Mock.$("#cfName", d.el);
    function sync() { ok.disabled = !nm.value.trim(); }
    nm.addEventListener("input", sync); sync();
    ok.addEventListener("click", function () { if (ok.disabled) return; d.close(); Mock.toast(o.ok || "Se cargó el cliente", { ok: true, undo: function () { if (o.onUndo) o.onUndo(); Mock.toast(o.ok ? "Volvieron los datos de antes" : "Se sacó el cliente nuevo", { icon: "undo-2" }); } }); });
    return d;
  };
  /* RF-IN-06 y RF-IN-07: ubicación en el local (texto libre) y stock mínimo, los dos opcionales.
     FB.locMin(p, { loc, min }, onSave({ loc, min })) */
  window.FB.locMin = function (p, cur, onSave) {
    cur = cur || {};
    var body = '<div class="stack"><div class="field"><label for="lmLoc">Dónde está en el local</label><input class="input" id="lmLoc" placeholder="Ej.: Pasillo 4 · Estante A" value="' + Mock.esc(cur.loc || "") + '"></div>' +
      '<div class="field"><label for="lmMin">Stock mínimo, en ' + Mock.esc(p.unit || "unidades") + '</label><input class="input num" id="lmMin" inputmode="decimal" placeholder="Sin mínimo" value="' + (cur.min == null ? "" : cur.min) + '"></div>' +
      '<p class="quiet" style="margin:0">Los dos son opcionales. Debajo del mínimo, el producto aparece sugerido al armar el pedido.</p></div>';
    var foot = '<button class="btn btn-plain" data-close>Cancelar</button><span class="spacer"></span><button class="btn btn-soft" id="lmOk">Guardar</button>';
    var d = Mock.phone ? Mock.sheet({ title: "Ubicación y mínimo", body: body, foot: foot }) : Mock.dialog({ title: "Ubicación y mínimo", icon: "map-pin", subtitle: p.name, body: body, foot: foot });
    var root = d.el;
    function ok() {
      var l = root.querySelector("#lmLoc").value.trim(), m = root.querySelector("#lmMin").value.trim();
      d.close(); if (onSave) onSave({ loc: l || null, min: m === "" ? null : m });
      Mock.toast("Se guardó la ubicación y el mínimo", { ok: true, undo: function () { if (onSave) onSave({ loc: cur.loc || null, min: cur.min == null ? null : cur.min }); Mock.toast("Volvieron la ubicación y el mínimo de antes", { icon: "undo-2" }); } });
    }
    root.querySelector("#lmOk").addEventListener("click", ok);
    Mock.$$("input", root).forEach(function (i) { i.addEventListener("keydown", function (e) { if (e.key === "Enter") ok(); }); });
    setTimeout(function () { root.querySelector("#lmLoc").focus(); }, 60);
  };
  /* RF-LP-15: desde el catálogo, el producto va al pedido en borrador de su proveedor */
  window.FB.toOrder = function (p) {
    Mock.toast("Se sumó «" + Mock.esc(p.name) + "» al pedido en borrador de " + Mock.esc(p.sup), { ok: true, undo: function () {} });
  };
  window.FB.assocCode = assoc;
})();

/* Los desplegables (.select) abren un menú con el estilo de la maqueta en lugar de la lista del navegador.
   El <select> sigue siendo el que guarda el valor y avisa con «change». */
(function () {
  var open = null;
  function show(sel) {
    if (open && open.anchor === sel) { open.close(); return; }
    var list = document.createElement("div");
    list.className = "menu-list fb-opts";
    Array.prototype.forEach.call(sel.options, function (op, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "menu-item" + (op.selected ? " is-on" : "") + (op.disabled ? " is-disabled" : "");
      b.setAttribute("role", "menuitemradio");
      b.setAttribute("aria-checked", op.selected ? "true" : "false");
      b.innerHTML = '<span class="grow">' + Mock.esc(op.textContent) + '</span><i class="icon-s fb-opt-ok" data-icon="check"></i>';
      b.addEventListener("click", function () {
        open && open.close();
        if (sel.selectedIndex !== i) { sel.selectedIndex = i; sel.dispatchEvent(new Event("change", { bubbles: true })); }
        sel.focus({ preventScroll: true });
      });
      list.appendChild(b);
    });
    open = Mock.popover(sel, list, { width: Math.max(sel.offsetWidth, 200), onClose: function () { open = null; sel.classList.remove("is-open"); } });
    sel.classList.add("is-open");
    var on = list.querySelector(".is-on") || list.querySelector(".menu-item");
    if (on) setTimeout(function () { on.focus({ preventScroll: true }); }, 30);
    list.addEventListener("keydown", function (e) {
      var items = Array.prototype.slice.call(list.querySelectorAll(".menu-item:not(.is-disabled)")), k = items.indexOf(document.activeElement);
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); var n = items[(k + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]; n && n.focus(); }
    });
  }
  document.addEventListener("mousedown", function (e) {
    var sel = e.target.closest && e.target.closest("select.select");
    if (!sel || sel.disabled) return;
    e.preventDefault(); sel.focus({ preventScroll: true }); show(sel);
  }, true);
  document.addEventListener("keydown", function (e) {
    var sel = e.target;
    if (!sel.matches || !sel.matches("select.select") || sel.disabled) return;
    if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown" || e.key === "ArrowUp" || (e.altKey && e.key === "ArrowDown")) { e.preventDefault(); show(sel); }
  }, true);
})();

/* Al abrir un desplegable (details) tocándolo, se desplaza para que se vea lo que se abrió */
(function () {
  document.addEventListener("click", function (e) {
    var sm = e.target.closest && e.target.closest("details > summary");
    if (!sm) return;
    var d = sm.parentElement;
    setTimeout(function () {
      if (!d.open) return;
      var still = document.documentElement.classList.contains("fb-still");
      d.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
    }, 60);
  });
})();

/* Calendario propio (estilo de la maqueta) para elegir una fecha.
   FB.calendar(anchor, { value: "2026-12-10", min, max, title, onPick: function (iso) {} })
   Los <input type="date"> se cambian solos por un campo que abre este calendario. */
(function () {
  var MES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
  var DIA = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
  var TODAY = "2026-12-11";
  function iso(y, m, d) { return y + "-" + String(m + 1).padStart(2, "0") + "-" + String(d).padStart(2, "0"); }
  function parse(s) { var p = s.split("-"); return { y: +p[0], m: +p[1] - 1, d: +p[2] }; }
  function show(s) { if (!s) return ""; var x = parse(s), dt = new Date(x.y, x.m, x.d); return DIA[dt.getDay()] + " " + String(x.d).padStart(2, "0") + "/" + String(x.m + 1).padStart(2, "0") + "/" + x.y; }
  function calendar(anchor, o) {
    o = o || {};
    var sel = o.value || TODAY, cur = parse(sel), box = document.createElement("div");
    box.className = "fb-cal";
    function ok(s) { return (!o.min || s >= o.min) && (!o.max || s <= o.max); }
    function render() {
      var first = new Date(cur.y, cur.m, 1).getDay(), lead = (first + 6) % 7, n = new Date(cur.y, cur.m + 1, 0).getDate();
      var prevOk = !o.min || iso(cur.y, cur.m, 1) > o.min, nextOk = !o.max || iso(cur.y, cur.m, n) < o.max;
      var h = '<div class="fb-cal-head"><button type="button" class="btn-icon fb-cal-nav" data-nav="-1" aria-label="Mes anterior"' + (prevOk ? "" : " disabled") + ">" + Mock.icon("chevron-left", "icon") + "</button>" +
        '<span class="fb-cal-month">' + MES[cur.m] + " " + cur.y + "</span>" +
        '<button type="button" class="btn-icon fb-cal-nav" data-nav="1" aria-label="Mes siguiente"' + (nextOk ? "" : " disabled") + ">" + Mock.icon("chevron-right", "icon") + "</button></div>" +
        '<div class="fb-cal-grid">' + ["L", "M", "M", "J", "V", "S", "D"].map(function (w) { return '<span class="fb-cal-w">' + w + "</span>"; }).join("");
      for (var i = 0; i < lead; i++) h += "<span></span>";
      for (var d = 1; d <= n; d++) {
        var s = iso(cur.y, cur.m, d);
        h += '<button type="button" class="fb-cal-d' + (s === sel ? " is-on" : "") + (s === TODAY ? " is-today" : "") + '" data-day="' + s + '"' + (ok(s) ? "" : " disabled") + ' aria-label="' + show(s) + '">' + d + "</button>";
      }
      h += "</div>";
      var quick = (o.quick || [["Hoy", TODAY], ["Ayer", "2026-12-10"]]).filter(function (q) { return ok(q[1]); });
      if (quick.length) h += '<div class="fb-cal-foot">' + quick.map(function (q) { return '<button type="button" class="chip' + (q[1] === sel ? " is-selected" : "") + '" data-day="' + q[1] + '">' + q[0] + "</button>"; }).join("") + "</div>";
      box.innerHTML = (o.title ? '<div class="fb-cal-title">' + Mock.esc(o.title) + "</div>" : "") + h;
    }
    render();
    box.addEventListener("click", function (e) {
      var nv = e.target.closest("[data-nav]"), dy = e.target.closest("[data-day]");
      if (nv && !nv.disabled) { cur.m += +nv.dataset.nav; if (cur.m < 0) { cur.m = 11; cur.y--; } if (cur.m > 11) { cur.m = 0; cur.y++; } render(); }
      else if (dy && !dy.disabled) { sel = dy.dataset.day; render(); setTimeout(function () { p.close(); if (o.onPick) o.onPick(sel); }, 140); }
    });
    var p = Mock.popover(anchor, box, { width: 304, onClose: o.onClose });
    setTimeout(function () { var b = box.querySelector(".fb-cal-d.is-on") || box.querySelector(".fb-cal-d:not(:disabled)"); if (b) b.focus({ preventScroll: true }); }, 40);
    return p;
  }
  window.FB = window.FB || {};
  FB.calendar = calendar;
  FB.dateText = show;
  /* <input type="date"> → campo que muestra «Jue 10/12/2026» y abre el calendario; el valor ISO queda en data-iso */
  function upgrade(root) {
    Array.prototype.forEach.call((root || document).querySelectorAll('input[type="date"]'), function (inp) {
      var v = inp.getAttribute("value") || "";
      inp.type = "text"; inp.readOnly = true; inp.classList.add("fb-date");
      inp.dataset.iso = v; inp.value = show(v);
      if (inp.min) inp.dataset.min = inp.getAttribute("min");
      if (inp.max) inp.dataset.max = inp.getAttribute("max");
      inp.removeAttribute("min"); inp.removeAttribute("max");
      var w = document.createElement("span"); w.className = "fb-date-wrap";
      inp.parentNode.insertBefore(w, inp); w.appendChild(inp);
      w.insertAdjacentHTML("beforeend", window.Mock && Mock.icon ? Mock.icon("calendar", "icon-s fb-date-ic") : "");
    });
  }
  new MutationObserver(function (ms) { ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1) upgrade(n.matches && n.matches('input[type="date"]') ? n.parentNode : n); }); }); })
    .observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener("DOMContentLoaded", function () { upgrade(); });
  function openFor(inp) {
    if (inp.classList.contains("is-open")) return;
    inp.classList.add("is-open");
    calendar(inp, { value: inp.dataset.iso, min: inp.dataset.min, max: inp.dataset.max, title: Mock.phone ? (inp.getAttribute("aria-label") || (inp.closest(".field") && inp.closest(".field").querySelector("label") ? inp.closest(".field").querySelector("label").textContent : "Elegí la fecha")) : "",
      onPick: function (s) { inp.dataset.iso = s; inp.value = show(s); inp.dispatchEvent(new Event("change", { bubbles: true })); },
      onClose: function () { inp.classList.remove("is-open"); } });
  }
  document.addEventListener("mousedown", function (e) { var i = e.target.closest && e.target.closest("input.fb-date"); if (i) { e.preventDefault(); i.focus({ preventScroll: true }); openFor(i); } }, true);
  document.addEventListener("keydown", function (e) { var i = e.target; if (i.classList && i.classList.contains("fb-date") && (e.key === "Enter" || e.key === " " || e.key === "ArrowDown")) { e.preventDefault(); openFor(i); } }, true);
})();

/* Los datos del producto, igual que en Buscar en lista, en una ventana: se abre tocando el nombre en Vender.
   FB.productDetail(p, { pct, lineDisc, onPct: function (pct) {} }) */
(function () {
  var LISTD = { ERPA: "importada hoy, 09:12", "3GE": "del 02/12", IXNOVA: "del 25/11" };
  function moreHtml(p) {
    return '<details class="disclosure in-card"><summary>Más datos<span class="sum-val">Código · lista · código de barras</span></summary><div class="disclosure-body"><dl class="facts"><dt>Código</dt><dd>' + Mock.esc(p.code) + "</dd><dt>Lista</dt><dd>" + p.sup + " · " + LISTD[p.sup] + "</dd>" +
      (p.qtyNote ? "<dt>Por cantidad</dt><dd>«" + Mock.esc(p.qtyNote) + '» <span class="quieter">(así dice la lista)</span></dd>' : "") +
      "<dt>Código de barras</dt><dd><span data-code-for=\"" + p.id + "\">" + FB.codeTxt(p) + "</span></dd></dl></div></details>";
  }
  FB.productDetail = function (p, o) {
    o = o || {}; var pct = o.pct;
    function price() { var v = FB.priceOf(p, pct, p.disc ? null : (o.lineDisc || 0)).price; return v == null ? '<span class="quiet">Elegí el %</span>' : Mock.moneyHtml(v); }
    function pcts() { return '<div class="fb-pct" role="radiogroup" aria-label="Porcentaje">' + FB.pcts.map(function (x) { return '<button data-dpct="' + x + '" class="' + (pct === x ? "is-on" : "") + '" role="radio" aria-checked="' + (pct === x) + '">' + x + "%</button>"; }).join("") + "</div>"; }
    function sumv() { return (p.disc ? "Lista − desc. + " : "Lista + ") + (pct == null ? "%" : pct + " %") + " + IVA"; }
    var body = '<div class="fb-pd">' +
      '<div class="fb-pd-head">' + FB.codeHead(p, "data-pdbc", Mock.esc(p.brand) + " · " + Mock.esc(p.pres) + " · " + p.sup, true) + "</div>" +
      (o.manual ? '<div class="notice info inline" id="pdMan"><i class="icon-s" data-icon="pen-line"></i><span class="grow">En esta venta va a mano: <b class="num">' + Mock.money(o.manual) + '</b>. <button class="link" data-pdauto>Volver al calculado</button></span></div>' : "") +
      '<div class="fb-pd-price"><div class="hero"><span class="hero-label">Precio de venta</span><span class="hero-n num fb-keep" id="pdP">' + price() + "</span></div>" +
      '<div class="hero" style="text-align:right"><span class="hero-label">Stock</span><span class="t-number">' + FB.stockHtml(p) + "</span></div></div>" +
      '<div class="stack" style="gap:8px"><div class="row"><span class="group-head" style="margin:0">Ganancia</span><button class="help-q" data-help="Elegí cuánto querés ganar sobre el costo. Queda recordado para la próxima vez que vendas este producto." data-help-title="El porcentaje" aria-label="Ayuda">?</button></div>' + pcts() + "</div>" +
      '<details class="disclosure in-card" open><summary>Cómo sale el precio<span class="sum-val" id="pdS">' + sumv() + '</span></summary><div class="disclosure-body" id="pdF">' + FB.formula(p, pct, { suggest: o.suggest, lineDisc: o.lineDisc }) + "</div></details>" +
      moreHtml(p) + "</div>";
    var foot = '<button class="btn btn-plain" data-go="product"><i class="icon-s" data-icon="external-link"></i>Ver la ficha completa</button><span class="spacer"></span><button class="btn btn-soft" data-close>Cerrar</button>';
    var d = Mock.phone ? Mock.sheet({ title: "Producto", body: body, foot: foot }) : Mock.dialog({ title: "Producto", icon: "package", size: "fb-pdd", body: body, foot: foot });
    function refresh() { FB.patch(Mock.$("#pdP", d.el), price()); Mock.$("#pdF", d.el).innerHTML = FB.formula(p, pct, { suggest: o.suggest, lineDisc: o.lineDisc }); if (window.paintIcons) paintIcons(d.el); }
    d.el.addEventListener("click", function (e) {
      var sd = e.target.closest("[data-sugdisc]");
      if (sd) { o.lineDisc = sd.dataset.sugdisc === "on" ? FB.supDisc[p.sup] : null; refresh(); if (o.onSd) o.onSd(o.lineDisc); return; }
      if (e.target.closest("[data-pdbc]")) { FB.assocCode(p); return; }
      if (e.target.closest("[data-pdauto]")) { var m = Mock.$("#pdMan", d.el); if (m) m.remove(); if (o.onAuto) o.onAuto(); return; }
      var b = e.target.closest("[data-dpct]"); if (!b) return;
      pct = +b.dataset.dpct;
      Mock.$$("[data-dpct]", d.el).forEach(function (x) { x.classList.toggle("is-on", x === b); x.setAttribute("aria-checked", x === b); });
      refresh();
      Mock.$("#pdS", d.el).textContent = sumv();
      if (o.onPct) o.onPct(pct);
    });
    return d;
  };
})();
/* Ferrebress: el tablero (kanban) de Pedidos, Facturas y Costos fijos.
   Columns are the lifecycle states; a card moves by dragging it (computer) or with its «Pasar a…» button.
   The screen owns the data and the rules: o.targets(x) says which columns a card may go to and o.move(x, to, done)
   applies the change and calls done(true[, newId]) or done(false). Every re-render animates what changed (FLIP). */
(function () {
  function still() { return document.documentElement.classList.contains("fb-still") || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); }
  var EASE = "cubic-bezier(.2, .8, .2, 1)";
  FB.board = function (root, o) {
    var cols = o.cols, phone = Mock.phone, first = true, active = 0, start = null, drag = null, swipe = null, noClick = false;
    var pend = null, collapsed = {};
    cols.forEach(function (c, i) { if (c.collapsed && !Mock.phone) collapsed[c.id] = true; if (c.id === o.start) active = i; });
    function idOf(x) { return String(o.id(x)); }
    function byId(id) { return o.items().filter(function (x) { return idOf(x) === id; })[0]; }
    function colIx(id) { for (var i = 0; i < cols.length; i++) if (cols[i].id === id) return i; return -1; }
    function inCol(c) { return o.items().filter(function (x) { return o.colOf(x) === c.id; }); }

    /* ---- Structure: built once; render() only changes the cards, counts and sums ---- */
    var colsHtml = cols.map(function (c, i) {
      return '<section class="kb-col' + (collapsed[c.id] ? " is-collapsed" : "") + '" data-col="' + c.id + '" data-tone="' + (c.tone || "") + '" style="--i:' + i + '" aria-label="' + Mock.esc(c.name) + '">' +
        '<header class="kb-head">' + (c.collapsible && !phone ? '<button class="kb-fold" data-fold="' + c.id + '" aria-expanded="' + !collapsed[c.id] + '" title="' + (collapsed[c.id] ? "Mostrar" : "Achicar") + '">' : "<div class=\"kb-fold\">") +
        '<span class="kb-ic"><i class="icon-s" data-icon="' + c.icon + '"></i></span><span class="kb-tt"><span class="kb-name">' + Mock.esc(c.name) + '</span><span class="kb-sum num"></span></span><span class="count kb-n">0</span>' + (c.collapsible && !phone ? "</button>" : "</div>") +
        (c.help && !phone ? '<button class="help-q" data-help="' + Mock.esc(c.help) + '" data-help-title="' + Mock.esc(c.name) + '" aria-label="Ayuda">?</button>' : "") + "</header>" +
        '<div class="kb-list" data-col="' + c.id + '"></div></section>';
    }).join("");
    if (phone) {
      root.innerHTML = '<div class="kb-tabs"><div class="segmented kb-strip" role="tablist"><span class="kb-ink"></span>' +
        cols.map(function (c, i) { return '<button role="tab" data-tab="' + i + '">' + Mock.esc(c.short || c.name) + ' <b class="n kb-n">0</b></button>'; }).join("") +
        '</div></div><div class="kb-view"><div class="kb kb-track kb-enter">' + colsHtml + "</div></div>";
    } else root.innerHTML = '<div class="kb kb-enter">' + colsHtml + "</div>";
    var board = Mock.$(".kb", root), view = Mock.$(".kb-view", root), strip = Mock.$(".kb-strip", root);
    function colEl(id) { return Mock.$('.kb-col[data-col="' + id + '"]', root); }
    function gridCols() { if (!phone) board.style.gridTemplateColumns = cols.map(function (c) { return collapsed[c.id] ? "64px" : "minmax(0, 1fr)"; }).join(" "); }
    gridCols();

    function cardHtml(x, ci, j) {
      var tg = o.targets(x), mv = "";
      if (tg.length === 1) mv = '<button class="btn btn-soft sm kb-move" data-to="' + tg[0] + '" title="' + Mock.esc(o.moveTip ? o.moveTip(x, tg[0]) : "") + '"><i class="icon-s" data-icon="arrow-right"></i>Pasar a ' + Mock.esc(cols[colIx(tg[0])].short || cols[colIx(tg[0])].name) + "</button>";
      else if (tg.length > 1) mv = '<button class="btn btn-soft sm kb-move" data-menu="1" aria-haspopup="menu"><i class="icon-s" data-icon="arrow-right"></i>Pasar a…</button>';
      var foot = (o.foot ? o.foot(x) : "") + mv;
      return '<article class="card kb-card' + (o.cls ? " " + o.cls(x) : "") + '" data-id="' + idOf(x) + '" tabindex="0" style="--j:' + Math.min(j, 6) + '"' + ">" + o.card(x) +
        (foot ? '<div class="kb-foot">' + foot + "</div>" : "") + "</article>";
    }
    function snapshot() {
      var s = {};
      Mock.$$(".kb-card", root).forEach(function (el) { s[el.dataset.id] = { el: el, r: el.getBoundingClientRect(), col: el.closest(".kb-col").dataset.col }; });
      return s;
    }
    function counts() { var n = {}; cols.forEach(function (c) { n[c.id] = inCol(c).length; }); return n; }
    var lastN = null;
    function bump(el) { if (!el || still()) return; el.classList.remove("kb-bump"); void el.offsetWidth; el.classList.add("kb-bump"); }
    function visible(colId) { return !phone || colIx(colId) === active; }
    function tabBtn(colId) { return strip && Mock.$('[data-tab="' + colIx(colId) + '"]', strip); }

    /* A card that changes column flies on top of everything, from where it was to where it lands */
    function fly(node, from, toEl, o2) {
      o2 = o2 || {};
      var to = toEl ? toEl.getBoundingClientRect() : null, gone = !toEl || o2.into, bumpEl = null;
      if (toEl && !visible(toEl.closest(".kb-col").dataset.col)) { var tb = tabBtn(toEl.closest(".kb-col").dataset.col); to = tb.getBoundingClientRect(); gone = true; }
      /* Landing in a folded column: the card goes into its count */
      else if (toEl && !to.width) { bumpEl = Mock.$(".kb-n", toEl.closest(".kb-col")); to = bumpEl.getBoundingClientRect(); gone = true; }
      if (!to || !to.width) { if (toEl) toEl.style.visibility = ""; node.remove(); return; }
      park(node); node.classList.add("kb-fly"); node.classList.remove("is-lifted", "kb-ghost", "is-source", "kb-new");
      node.removeAttribute("style");
      Object.assign(node.style, { left: from.left + "px", top: from.top + "px", width: from.width + "px", height: from.height + "px" });
      document.body.appendChild(node);
      if (toEl && !gone) toEl.style.visibility = "hidden";
      var end = gone ? { left: to.left + to.width / 2 - from.width * .15 + "px", top: to.top + to.height / 2 - from.height * .15 + "px", width: from.width * .3 + "px", height: from.height * .3 + "px", opacity: 0 }
        : { left: to.left + "px", top: to.top + "px", width: to.width + "px", height: to.height + "px", opacity: 1 };
      if (o2.into) end = { left: to.left + "px", top: to.top + "px", width: to.width + "px", height: to.height + "px", opacity: 0 };
      var a = node.animate([
        { left: from.left + "px", top: from.top + "px", width: from.width + "px", height: from.height + "px", opacity: 1, transform: o2.lifted ? "scale(1.04) rotate(-2deg)" : "none" },
        { offset: .45, transform: "scale(1.05) rotate(" + (to.left > from.left ? 2.5 : -2.5) + "deg)" },
        Object.assign({ transform: gone ? "scale(.6)" : "none" }, end)
      ], { duration: gone ? 460 : 560, easing: EASE, fill: "forwards" });
      a.onfinish = a.oncancel = function () {
        node.remove(); if (toEl) { toEl.style.visibility = ""; if (gone || o2.into) bump(o2.into ? toEl : bumpEl || tabBtn(toEl.closest(".kb-col").dataset.col)); else toEl.classList.add("kb-landed"); setTimeout(function () { toEl.classList.remove("kb-landed"); }, 600); }
      };
    }
    /* Stop whatever a floating card was doing, so a new animation starts from where it is seen */
    function park(node) { if (node.getAnimations) node.getAnimations().forEach(function (a) { a.cancel(); }); }
    function render() {
      var snap = first ? {} : snapshot(), anim = !first && !still();
      if (pend) { snap[pend.id] = { el: pend.el, r: pend.r, col: pend.col, lifted: true }; if (pend.map) { snap[pend.map] = snap[pend.id]; snap[pend.map].mapped = true; delete snap[pend.id]; } }
      var n = counts();
      cols.forEach(function (c, ci) {
        var list = Mock.$('.kb-list[data-col="' + c.id + '"]', root), xs = inCol(c);
        list.innerHTML = xs.length ? xs.map(function (x, j) { return cardHtml(x, ci, j); }).join("") : '<div class="kb-empty">' + (o.empty ? o.empty(c) : "") + "</div>";
        var col = colEl(c.id);
        Mock.$(".kb-n", col).textContent = n[c.id];
        var sm = Mock.$(".kb-sum", col), sv = o.sum ? o.sum(c, xs) : ""; sm.innerHTML = sv && phone ? "Total " + sv : sv;
        var tb = tabBtn(c.id); if (tb) Mock.$(".kb-n", tb).textContent = n[c.id];
        if (lastN && lastN[c.id] !== n[c.id]) { bump(Mock.$(".kb-n", col)); if (tb) bump(Mock.$(".kb-n", tb)); }
      });
      lastN = n;
      if (window.paintIcons) paintIcons(root);
      if (o.after) o.after();
      if (anim) {
        Mock.$$(".kb-card", root).forEach(function (el) {
          var id = el.dataset.id, s = snap[id], col = el.closest(".kb-col").dataset.col;
          if (!s) { el.classList.add("kb-new"); return; }
          delete snap[id];
          if (s.col !== col || s.lifted) { if (!visible(s.col) && !visible(col)) return; fly(s.el, visible(s.col) ? s.r : tabBtn(s.col).getBoundingClientRect(), el, { lifted: s.lifted }); return; }
          var r = el.getBoundingClientRect(), dx = s.r.left - r.left, dy = s.r.top - r.top;
          if (Math.abs(dx) + Math.abs(dy) > .5) el.animate([{ transform: "translate(" + dx + "px," + dy + "px)" }, { transform: "none" }], { duration: 340, easing: EASE });
        });
        /* Cards that left the board: merged into another one (fly into it) or gone (shrink in place) */
        Object.keys(snap).forEach(function (id) {
          var s = snap[id]; if (!s || s.mapped) return;
          var into = pend && pend.into && id === pend.id ? Mock.$('.kb-card[data-id="' + pend.into + '"]', root) : null;
          if (into) { fly(s.el, s.r, into, { into: true, lifted: s.lifted }); return; }
          if (s.lifted) { s.el.remove(); return; }
          if (!visible(s.col)) return;
          var ghost = s.el; park(ghost); ghost.classList.add("kb-fly"); ghost.removeAttribute("style");
          Object.assign(ghost.style, { left: s.r.left + "px", top: s.r.top + "px", width: s.r.width + "px", height: s.r.height + "px" });
          document.body.appendChild(ghost);
          var a = ghost.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(.85)" }], { duration: 260, easing: EASE, fill: "forwards" });
          a.onfinish = function () { ghost.remove(); };
        });
      } else if (pend && pend.el) pend.el.remove();
      pend = null;
      if (first) { first = false; setTimeout(function () { board.classList.remove("kb-enter"); }, 1400); }
      if (phone) fit();
    }

    /* ---- Moving: the same path for the button, the menu and the drop ---- */
    function doMove(x, to, ghost, anchor) {
      var id = idOf(x);
      anchor = ghost ? ghost.el : anchor || Mock.$('.kb-card[data-id="' + id + '"]', root);
      o.move(x, to, function (ok, extra) {
        extra = extra || {};
        if (ghost) clearDrag();
        if (ok) { pend = ghost ? { id: id, el: ghost.el, r: ghost.el.getBoundingClientRect(), col: ghost.col } : (extra.into || extra.map ? { id: id, el: null, r: null, col: null } : null);
          if (pend && !pend.el) { var s = Mock.$('.kb-card[data-id="' + id + '"]', root); if (s) { pend.el = s; pend.r = s.getBoundingClientRect(); pend.col = o.colOf(x); pend.lifted = false; } }
          if (pend) { pend.map = extra.map; pend.into = extra.into; }
          render();
        } else if (ghost) flyBack(ghost);
      }, anchor);
    }
    function moveMenu(btn, x) {
      Mock.menu(btn, o.targets(x).map(function (t) {
        var c = cols[colIx(t)];
        return { icon: c.icon, label: c.name, sub: o.moveSub ? o.moveSub(x, t) : "", danger: !!c.danger, onClick: function () { doMove(x, t, null, btn); } };
      }), { title: "Pasar a" });
    }
    root.addEventListener("click", function (e) {
      if (noClick) { noClick = false; e.stopPropagation(); e.preventDefault(); return; }
      var f = e.target.closest("[data-fold]"); if (f) { toggleFold(f.dataset.fold); return; }
      var t = e.target.closest("[data-tab]"); if (t) { go(+t.dataset.tab); return; }
      var card = e.target.closest(".kb-card"); if (!card) return;
      var x = byId(card.dataset.id); if (!x) return;
      var mv = e.target.closest(".kb-move");
      if (mv) { if (mv.dataset.to) doMove(x, mv.dataset.to, null, mv); else moveMenu(mv, x); return; }
      if (e.target.closest("button, a, label, input")) return;
      if (o.open) o.open(x, card);
    }, true);
    root.addEventListener("keydown", function (e) {
      var card = e.target.classList && e.target.classList.contains("kb-card") ? e.target : null;
      if (card && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); var x = byId(card.dataset.id); if (x && o.open) o.open(x, card); }
    });
    function toggleFold(id, force) {
      collapsed[id] = force != null ? !force : !collapsed[id];
      var c = colEl(id); c.classList.toggle("is-collapsed", !!collapsed[id]);
      var b = Mock.$("[data-fold]", c); b.setAttribute("aria-expanded", !collapsed[id]); b.title = collapsed[id] ? "Mostrar" : "Achicar";
      gridCols();
    }

    /* ---- Drag and drop (computer): the card lifts, the target column opens a gap, the card lands there ---- */
    function clearDrag() {
      if (!drag) return;
      board.classList.remove("is-dragging"); document.body.classList.remove("kb-grabbing");
      Mock.$$(".kb-col", root).forEach(function (c) { c.classList.remove("kb-ok", "kb-no", "kb-over"); });
      Mock.$$(".kb-gap", root).forEach(function (g) { g.remove(); });
      if (drag.card) drag.card.classList.remove("is-source");
      drag = null;
    }
    function flyBack(ghost) {
      var card = Mock.$('.kb-card[data-id="' + ghost.id + '"]', root);
      if (!card || still()) { ghost.el.remove(); return; }
      var r = card.getBoundingClientRect(), g = ghost.el.getBoundingClientRect(), el = ghost.el;
      card.style.visibility = "hidden"; el.classList.remove("is-lifted"); park(el);
      Object.assign(el.style, { left: g.left + "px", top: g.top + "px", width: r.width + "px", height: r.height + "px", translate: "none" });
      var a = el.animate([{ translate: "0 0" }, { translate: (r.left - g.left) + "px " + (r.top - g.top) + "px" }], { duration: 320, easing: EASE, fill: "forwards" });
      a.onfinish = function () { ghost.el.remove(); card.style.visibility = ""; };
    }
    function openGap(list) {
      if (Mock.$(".kb-gap", list)) return;
      var g = Mock.h('<div class="kb-gap" aria-hidden="true"></div>');
      var emp = Mock.$(".kb-empty", list); if (emp) emp.classList.add("is-hidden");
      list.insertBefore(g, list.firstChild); list.scrollTo({ top: 0, behavior: still() ? "auto" : "smooth" });
      if (still()) { g.style.height = drag.h + "px"; g.classList.add("is-open"); return; }
      void g.offsetWidth; g.style.height = drag.h + "px"; g.classList.add("is-open");
    }
    function closeGap(list) {
      var g = Mock.$(".kb-gap", list); if (!g) return;
      var emp = Mock.$(".kb-empty", list); if (emp) emp.classList.remove("is-hidden");
      if (still()) { g.remove(); return; }
      g.classList.add("is-closing"); g.style.height = "0px"; g.classList.remove("is-open");
      setTimeout(function () { g.remove(); }, 260);
    }
    root.addEventListener("pointerdown", function (e) {
      if (phone || e.button !== 0) return;
      var card = e.target.closest(".kb-card"); if (!card || e.target.closest("button, a, input, label")) return;
      start = { x: e.clientX, y: e.clientY, card: card };
    });
    document.addEventListener("pointermove", function (e) {
      if (!start) return;
      if (!drag) {
        if (Math.abs(e.clientX - start.x) + Math.abs(e.clientY - start.y) < 6) return;
        var card = start.card, x = byId(card.dataset.id), r = card.getBoundingClientRect(), src = card.closest(".kb-col").dataset.col, tg = o.targets(x);
        var gh = card.cloneNode(true); gh.classList.add("kb-ghost"); gh.removeAttribute("tabindex");
        Object.assign(gh.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" });
        document.body.appendChild(gh); void gh.offsetWidth; gh.classList.add("is-lifted");
        card.classList.add("is-source"); board.classList.add("is-dragging"); document.body.classList.add("kb-grabbing");
        cols.forEach(function (c) { if (c.id !== src) colEl(c.id).classList.add(tg.indexOf(c.id) >= 0 ? "kb-ok" : "kb-no"); });
        drag = { card: card, x: x, id: card.dataset.id, src: src, tg: tg, el: gh, h: r.height, over: null };
        noClick = true;
        if (window.getSelection) getSelection().removeAllRanges();
      }
      drag.el.style.translate = (e.clientX - start.x) + "px " + (e.clientY - start.y) + "px";
      var over = null;
      cols.forEach(function (c) { var r = colEl(c.id).getBoundingClientRect(); if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top - 40 && e.clientY <= r.bottom + 40) over = c.id; });
      if (over && drag.tg.indexOf(over) < 0) over = null;
      if (over !== drag.over) {
        if (drag.over) { colEl(drag.over).classList.remove("kb-over"); closeGap(Mock.$(".kb-list", colEl(drag.over))); }
        if (over) { colEl(over).classList.add("kb-over"); if (!collapsed[over]) openGap(Mock.$(".kb-list", colEl(over))); }
        drag.over = over;
      }
    });
    document.addEventListener("pointerup", function () {
      var was = start; start = null;
      if (!drag) { if (was) noClick = false; return; }
      setTimeout(function () { noClick = false; }, 0);
      var d = drag, ghost = { id: d.id, el: d.el, col: d.src };
      if (!d.over) { clearDrag(); flyBack(ghost); return; }
      var g = Mock.$(".kb-gap", colEl(d.over));
      d.el.classList.remove("is-lifted");
      if (g && !still()) {
        var gr = g.getBoundingClientRect(), er = d.el.getBoundingClientRect(), cur = (d.el.style.translate || "0px 0px").split(" ").map(parseFloat);
        d.el.animate([{ translate: cur[0] + "px " + cur[1] + "px" }, { translate: (cur[0] + gr.left - er.left) + "px " + (cur[1] + gr.top - er.top) + "px" }], { duration: 200, easing: EASE, fill: "forwards" })
          .onfinish = function () { doMove(d.x, d.over, ghost); };
      } else doMove(d.x, d.over, ghost);
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && drag) { var gh = { id: drag.id, el: drag.el, col: drag.src }; start = null; clearDrag(); flyBack(gh); } });

    /* ---- Phone: one column at a time; the pill and a sideways swipe switch it ---- */
    function placeInk(p, instant) {
      if (!strip) return;
      var bs = Mock.$$("[data-tab]", strip), a = Math.max(0, Math.min(bs.length - 1, Math.floor(p))), b = Math.min(bs.length - 1, a + 1), k = p - a;
      var l = bs[a].offsetLeft + (bs[b].offsetLeft - bs[a].offsetLeft) * k, w = bs[a].offsetWidth + (bs[b].offsetWidth - bs[a].offsetWidth) * k;
      var ink = Mock.$(".kb-ink", strip); ink.style.transition = instant || still() ? "none" : "";
      ink.style.width = w + "px"; ink.style.transform = "translateX(" + l + "px)";
      var W = strip.parentNode.clientWidth, S = strip.scrollWidth, off = Math.max(0, Math.min(S - W, l + w / 2 - W / 2));
      strip.style.transition = ink.style.transition; strip.style.transform = "translateX(" + (-off) + "px)";
      strip.parentNode.classList.toggle("fade-l", off > 2); strip.parentNode.classList.toggle("fade-r", off < S - W - 2);
    }
    function fit() {
      if (!view) return;
      var c = Mock.$$(".kb-col", root)[active]; view.style.height = c.offsetHeight + "px";
    }
    function go(i, instant) {
      i = Math.max(0, Math.min(cols.length - 1, i));
      var changed = i !== active; active = i;
      board.style.transition = instant || still() ? "none" : "transform var(--time-nav) var(--ease)";
      board.style.transform = "translateX(" + (-100 * i) + "%)";
      Mock.$$("[data-tab]", strip).forEach(function (b, j) { b.classList.toggle("is-selected", j === i); b.setAttribute("aria-selected", j === i); });
      placeInk(i, instant); fit();
      if (changed && o.onCol) o.onCol(cols[i].id);
    }
    if (phone) {
      view.addEventListener("pointerdown", function (e) {
        if (e.button !== 0 && e.pointerType === "mouse") return;
        swipe = { x: e.clientX, y: e.clientY, t: Date.now(), axis: null, w: view.clientWidth, pid: e.pointerId };
      });
      view.addEventListener("pointermove", function (e) {
        if (!swipe) return;
        var dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
        if (!swipe.axis) { if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) { swipe.axis = "x"; try { view.setPointerCapture(swipe.pid); } catch (er) {} board.classList.add("is-swiping"); } else if (Math.abs(dy) > 10) { swipe = null; return; } else return; }
        var edge = (active === 0 && dx > 0) || (active === cols.length - 1 && dx < 0); if (edge) dx /= 3;
        board.style.transition = "none"; board.style.transform = "translateX(calc(" + (-100 * active) + "% + " + dx + "px))";
        placeInk(Math.max(0, Math.min(cols.length - 1, active - dx / swipe.w)), true);
        swipe.dx = dx;
      });
      function endSwipe() {
        if (!swipe) return; var s = swipe; swipe = null;
        if (s.axis !== "x") return;
        board.classList.remove("is-swiping"); noClick = true; setTimeout(function () { noClick = false; }, 0);
        var v = (s.dx || 0) / Math.max(1, Date.now() - s.t);
        go(active + ((s.dx < -s.w * .22 || v < -.5) ? 1 : (s.dx > s.w * .22 || v > .5) ? -1 : 0));
      }
      view.addEventListener("pointerup", endSwipe); view.addEventListener("pointercancel", endSwipe);
      window.addEventListener("resize", function () { placeInk(active, true); fit(); });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { placeInk(active, true); fit(); });
      if (window.ResizeObserver) new ResizeObserver(function () { fit(); }).observe(board);
    }
    render();
    if (phone) go(active, true);
    function enter() { board.classList.add("kb-enter"); setTimeout(function () { board.classList.remove("kb-enter"); }, 1400); if (phone) setTimeout(function () { go(active, true); }, 0); }
    return { render: render, enter: enter, go: function (id) { go(colIx(id)); }, active: function () { return cols[active].id; }, fold: toggleFold };
  };
})();
/* Ferrebress: «Lista | Tablero». The list stays as it was; the board is a second view of the same data.
   FB.views({ hide: [selectors of the list view], board: el, show: fn (builds or refreshes the board, returns its api),
              rows: selector of the list rows, item: fn(cardId) -> item, keys: fn(item) -> [texts a row must contain] })
   The choice is remembered per screen; ?view=board|list (the «Vista» case of «Estados») opens one directly. */
(function () {
  function still() { return document.documentElement.classList.contains("fb-still") || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); }
  var EASE = "cubic-bezier(.2, .8, .2, 1)";
  FB.views = function (o) {
    var KEY = "fb-view:" + (document.body.dataset.screen || ""), stored = null;
    try { stored = localStorage.getItem(KEY); } catch (e) {}
    var q = Mock.param("view", ""), view = q === "board" || q === "list" ? q : stored === "board" ? "board" : "list", kb = null;
    Mock.addState({ id: "view", label: "Vista", options: [["list", "Lista"], ["board", "Tablero"]], value: view });
    function visibleRect(el, clipSel) {
      var r = el.getBoundingClientRect(); if (!r.width || !r.height) return null;
      var c = clipSel && el.closest(clipSel); if (c) { var cr = c.getBoundingClientRect(); if (r.bottom < cr.top || r.top > cr.bottom || r.right < cr.left + 2 || r.left > cr.right - 2) return null; }
      if (r.bottom < 0 || r.top > innerHeight) return null;
      return r;
    }
    function rows() { return Mock.$$(o.rows).filter(function (r) { return r.offsetParent; }); }
    function cards() { return Mock.$$(".kb-card", o.board).filter(function (c) { return o.item(c.dataset.id); }); }
    function rowOf(card, rs) {
      var ks = o.keys(o.item(card.dataset.id));
      return rs.filter(function (r) { var t = r.textContent; return ks.every(function (k) { return t.indexOf(k) >= 0; }); })[0];
    }
    function paint() {
      Mock.$$(".fb-view [data-view]").forEach(function (b) { var on = b.dataset.view === view; b.classList.toggle("is-selected", on); b.setAttribute("aria-pressed", on); });
    }
    function apply(v, animate) {
      var anim = animate && !still(), before = [];
      if (anim) {
        if (v === "board") rows().forEach(function (r) { var rr = visibleRect(r, ".table-wrap, .ph-scroll"); if (rr) before.push({ el: r, r: rr }); });
        else cards().forEach(function (c) { var cr = visibleRect(c, ".kb-list"); if (cr && visibleRect(c, ".kb-view")) before.push({ el: c, r: cr }); });
      }
      view = v; paint();
      document.body.classList.toggle("fbv-board", v === "board");
      o.hide.forEach(function (s) { Mock.$$(s).forEach(function (el) { el.style.display = v === "board" ? "none" : ""; }); });
      o.board.style.display = v === "board" ? "" : "none";
      if (v === "board") { kb = o.show(); if (anim && kb && kb.enter) kb.enter(); }
      if (!anim) return;
      /* A short crossfade of what comes in (no View Transitions: plain Web Animations) */
      (v === "board" ? [o.board] : o.hide.reduce(function (a, sel) { return a.concat(Mock.$$(sel)); }, [])).forEach(function (el) {
        el.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: EASE });
      });
      if (v === "board") {
        /* Each row that is also a card flies from its place in the list to its column */
        var rs = before.map(function (b) { return b.el; });
        cards().forEach(function (c, i) {
          var row = rowOf(c, rs), to = visibleRect(c, ".kb-list"); if (!row || !to || !visibleRect(c, ".kb-view")) return;
          var from = before[rs.indexOf(row)].r, cl = c.cloneNode(true);
          cl.classList.add("kb-fly"); cl.classList.remove("kb-new");
          Object.assign(cl.style, { left: from.left + "px", top: from.top + "px", width: from.width + "px", height: from.height + "px", animation: "none" });
          document.body.appendChild(cl); c.style.visibility = "hidden"; c.style.animation = "none";
          var a = cl.animate([{ left: from.left + "px", top: from.top + "px", width: from.width + "px", height: from.height + "px", opacity: .4, borderRadius: "6px" },
            { left: to.left + "px", top: to.top + "px", width: to.width + "px", height: to.height + "px", opacity: 1, borderRadius: getComputedStyle(c).borderRadius }],
            { duration: 520, delay: Math.min(i, 8) * 30, easing: EASE, fill: "backwards" });
          a.onfinish = a.oncancel = function () { cl.remove(); c.style.visibility = ""; c.style.animation = ""; };
        });
      } else {
        /* Back to the list: each row grows from the card it was */
        var cs = before.map(function (b) { return b.el; });
        rows().forEach(function (r) {
          var hit = null; cs.forEach(function (c, j) { if (!hit && rowOf(c, [r])) hit = before[j].r; });
          var to = r.getBoundingClientRect(); if (!hit || !to.width) return;
          r.animate([{ transform: "translate(" + (hit.left - to.left) + "px," + (hit.top - to.top) + "px) scale(" + (hit.width / to.width) + "," + (hit.height / to.height) + ")", transformOrigin: "0 0", opacity: .5 },
            { transform: "none", transformOrigin: "0 0", opacity: 1 }], { duration: 460, easing: EASE });
        });
      }
    }
    Mock.ready(function () {
      /* The switch goes first among the header buttons, so the ones that were already there do not move */
      function place() {
        Mock.$$(".fb-view").forEach(function (sw) {
          /* Phone: next to the title, unless the screen already has a row of actions under it (a long title would wrap) */
          var more = Mock.phone && Mock.$(".ph-more-acts");
          if (more) { if (sw.parentNode !== more) { more.appendChild(sw); sw.classList.add("in-more"); } return; }
          var row = Mock.$(".ph-title-row"), at = Mock.phone && row ? row.querySelector(".theme-btn") : sw.parentNode.firstElementChild;
          if (at && at !== sw && sw.nextElementSibling !== at) at.parentNode.insertBefore(sw, at);
        });
      }
      place();
      var tr = Mock.$(".ph-head");
      if (tr && window.MutationObserver) { var mo = new MutationObserver(place); mo.observe(tr, { childList: true, subtree: true }); setTimeout(function () { mo.disconnect(); }, 2000); }
      paint(); apply(view, false);
      document.addEventListener("click", function (e) {
        var b = e.target.closest(".fb-view [data-view]"); if (!b) return;
        var v = b.dataset.view; try { localStorage.setItem(KEY, v); } catch (er) {}
        if (v !== view) apply(v, true); else paint();
      });
    });
    return { view: function () { return view; } };
  };
})();
