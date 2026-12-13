/* =========================================================================
   pancake-mockup · el marco de la computadora (1366 × 768)
   Arma el menú lateral (con la marca, el sol y la luna y la persona), la
   cabecera (título, botones de la pantalla y el «…»), las pestañas como
   interruptor segmentado, las capas (diálogo, hoja lateral, menú flotante,
   tostada, ayuda «?»), el teclado (Esc cierra; sin atajos
   Alt + letra, fuera del MVP) y el panel «Estados».

   Una pantalla carga, en este orden:
     <head>  theme.js, kit.css (y su propio CSS)
     <body data-screen="orders" data-title="Pedidos" [data-section="sales"] [data-perm="Ver los pedidos"]>
       <template id="header-actions">…botones de la cabecera…</template>
       <main id="screen">…la pantalla…</main>
       <script> window.MOCK_APP = {…} </script>   (o app.js, compartido)
       icons.js, frame.js y después el JS de la pantalla, que arranca con Mock.ready(fn)
       (o con el evento «mock:ready»); #screen sigue siendo el id de la pantalla armada.
   window.MOCK_APP (todo opcional salvo menu):
     { name: "Nombre", mark: "N", user: { name, role, initials },
       menu: [ { id, name, icon, count, tabs: [ { id, name, count } ] } ],
       ready: ["orders", …],            // las pantallas hechas; las demás avisan «todavía no está»
       href: function (id) { return "../" + id + "/index.html"; } }
   data-frame="none" en <body>: sin menú ni cabecera (la muestra del kit); quedan
   las capas, la ayuda, el teclado y el panel «Estados».
   API: window.Mock (ver references/components.md, «El marco»).
   ========================================================================= */
(function () {
  "use strict";
  if (!window.MockTheme) console.error("pancake-mockup: falta cargar theme.js en el <head>, antes de kit.css");
  var APP = window.MOCK_APP || {};
  var MENU = APP.menu || [];
  var body = document.body;

  /* ---------------- Utilidades ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function h(html) { var t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; }
  function icon(name, cls) { return window.iconSvg ? window.iconSvg(name, cls) : ""; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function thousands(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "."); }
  function money(n, sign) { var neg = n < 0; n = Math.abs(Math.round(n)); return (neg ? "- " : "") + (sign === false ? "" : "$ ") + thousands(n); }
  function moneyHtml(n) { return '<span class="peso">$</span>' + thousands(Math.round(n)); }
  function param(name, def) { try { var v = new URLSearchParams(location.search).get(name); return v == null ? def : v; } catch (e) { return def; } }
  function paint(root) { if (window.paintIcons) window.paintIcons(root || document); }
  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } return null; }

  /* ---------------- El menú y la navegación ---------------- */
  function sectionOf(id) {
    var r = null;
    MENU.forEach(function (m) { if (m.id === id) r = m; (m.tabs || []).forEach(function (t) { if (t.id === id) r = m; }); });
    return r;
  }
  function titleOf(id) {
    var r = id;
    MENU.forEach(function (m) { if (m.id === id) r = m.name; (m.tabs || []).forEach(function (t) { if (t.id === id) r = t.name; }); });
    return r;
  }
  function firstOf(m) { return m.tabs && m.tabs.length ? m.tabs[0].id : m.id; }
  function go(id) {
    if (!id || id === body.dataset.screen) return;
    if (APP.ready && APP.ready.indexOf(id) < 0) { toast("«" + esc(titleOf(id)) + "» todavía no está en la maqueta", { icon: "info" }); return; }
    location.href = APP.href ? APP.href(id) : "../" + id + "/index.html";
  }
  document.addEventListener("click", function (e) {
    var g = e.target.closest && e.target.closest("[data-go]");
    if (g) { e.preventDefault(); go(g.dataset.go); }
  });

  /* ---------------- Capas ---------------- */
  var stack = [], layerRoot, toastStack;
  function top() { return stack.length ? stack[stack.length - 1] : null; }
  function restoreFocus(el) { if (el && el.focus && document.contains(el)) setTimeout(function () { el.focus({ preventScroll: true }); }, 20); }
  function put(content, el) { if (typeof content === "string") el.innerHTML = content; else if (content) el.appendChild(content); paint(el); }
  function closeLayer(api, ms) {
    if (api.closed) return false; api.closed = true;
    stack.splice(stack.indexOf(api), 1);
    api.el.classList.remove("is-in"); api.el.classList.add("is-out");
    setTimeout(function () { api.el.remove(); }, ms || 260);
    return true;
  }
  /* Mock.dialog({title, subtitle, icon, tone, body, foot, size: "sm"|"lg", dismissable, onClose}) */
  function dialog(o) {
    var bd = h('<div class="backdrop"></div>'); layerRoot.appendChild(bd);
    var el = h('<div class="dialog ' + (o.size || "") + '" role="dialog" aria-modal="true"><div class="dialog-head">' +
      (o.icon ? '<div class="head-icon ' + (o.tone || "") + '">' + icon(o.icon) + "</div>" : "") +
      '<div class="titles"><h2>' + o.title + "</h2>" + (o.subtitle ? "<p>" + o.subtitle + "</p>" : "") + "</div>" +
      (o.dismissable === false ? "" : '<button class="close-x" aria-label="Cerrar" data-close>' + icon("x") + "</button>") +
      '</div><div class="dialog-body"></div>' + (o.foot ? '<div class="dialog-foot"></div>' : "") + "</div>");
    put(o.body, $(".dialog-body", el)); if (o.foot) put(o.foot, $(".dialog-foot", el));
    layerRoot.appendChild(el);
    var api = { el: el, kind: "dialog", body: $(".dialog-body", el), prev: document.activeElement,
      close: function (why) { if (!closeLayer(api)) return; bd.classList.remove("is-in"); setTimeout(function () { bd.remove(); }, 260); if (o.onClose) o.onClose(why || "cancel"); restoreFocus(api.prev); } };
    if (o.dismissable !== false) bd.addEventListener("mousedown", function () { api.close("cancel"); });
    $$("[data-close]", el).forEach(function (b) { b.addEventListener("click", function () { api.close("cancel"); }); });
    stack.push(api); decorate(el);
    requestAnimationFrame(function () { bd.classList.add("is-in"); el.classList.add("is-in"); });
    setTimeout(function () { var f = $("[autofocus], input:not([type=checkbox]):not([type=radio]), textarea", el); if (f) f.focus(); }, 30);
    return api;
  }
  /* Mock.drawer({title, subtitle, body, foot, onClose}): el detalle al costado, sin tapar la lista */
  function drawer(o) {
    var el = h('<aside class="drawer" role="dialog"><div class="dialog-head"><div class="titles"><h2>' + o.title + "</h2>" + (o.subtitle ? "<p>" + o.subtitle + "</p>" : "") +
      '</div><button class="close-x" aria-label="Cerrar" data-close>' + icon("x") + '</button></div><div class="dialog-body"></div>' + (o.foot ? '<div class="dialog-foot"></div>' : "") + "</aside>");
    put(o.body, $(".dialog-body", el)); if (o.foot) put(o.foot, $(".dialog-foot", el));
    layerRoot.appendChild(el);
    var api = { el: el, kind: "drawer", body: $(".dialog-body", el), prev: document.activeElement,
      close: function () { if (!closeLayer(api)) return; if (o.onClose) o.onClose(); restoreFocus(api.prev); } };
    $$("[data-close]", el).forEach(function (b) { b.addEventListener("click", function () { api.close(); }); });
    stack.push(api); decorate(el);
    requestAnimationFrame(function () { el.classList.add("is-in"); });
    return api;
  }
  /* Mock.popover(ancla, html, {side: "bottom"|"right"|"top", width, alignRight, onClose}) */
  function popover(anchor, content, o) {
    o = o || {};
    var el = h('<div class="popover" role="menu"></div>');
    if (o.width) el.style.width = o.width + "px";
    put(content, el); layerRoot.appendChild(el);
    var r = anchor.getBoundingClientRect(), pw = el.offsetWidth, ph = el.offsetHeight, x, y, side = o.side || "bottom";
    if (side === "right") { x = r.right + 8; y = Math.min(r.top, innerHeight - ph - 12); }
    else if (side === "top") { x = r.left; y = r.top - ph - 8; el.classList.add("up"); }
    else { x = Math.min(r.left, innerWidth - pw - 12); y = r.bottom + 6; if (y + ph > innerHeight - 12) { y = r.top - ph - 6; el.classList.add("up"); } }
    if (o.alignRight) x = r.right - pw;
    el.style.left = Math.max(12, x) + "px"; el.style.top = Math.max(12, y) + "px";
    var api = { el: el, kind: "popover", anchor: anchor, close: function () { if (!closeLayer(api, 160)) return; if (o.onClose) o.onClose(); } };
    stack.push(api); decorate(el);
    requestAnimationFrame(function () { el.classList.add("is-in"); });
    return api;
  }
  /* Ferrebress: un «?» al final de las acciones secundarias explica qué hace cada una (data-desc) */
  function moreHelp(items) {
    var rows = items.filter(function (b) { return b.dataset.desc; });
    if (!rows.length) return null;
    var t = document.getElementById("help-more-acts") || document.body.appendChild(h('<template id="help-more-acts"></template>'));
    t.innerHTML = rows.map(function (b) { return "<p><b>" + esc(b.dataset.label || b.textContent.trim()) + ".</b> " + esc(b.dataset.desc) + "</p>"; }).join("");
    return h('<button class="help-q" data-help="#help-more-acts" data-help-title="Qué hace cada una" data-help-width="360" aria-label="Qué hace cada acción">?</button>');
  }
  function closePopovers(except) { stack.slice().forEach(function (l) { if (l.kind === "popover" && l.anchor !== except && !(except && l.el.contains(except))) l.close(); }); }
  document.addEventListener("mousedown", function (e) {
    var t = top();
    if (t && t.kind === "popover" && !t.el.contains(e.target) && !(t.anchor && t.anchor.contains(e.target))) t.close();
  });
  /* Mock.menu(ancla, [{icon, label, sub, danger, disabled, onClick} | "sep"]): el «…» de una pantalla o una tarjeta */
  function menu(anchor, items, o) {
    var list = h('<div class="menu-list"></div>');
    items.forEach(function (it) {
      if (!it) return;
      if (it === "sep") { list.appendChild(h('<div class="menu-sep"></div>')); return; }
      var b = h('<button class="menu-item' + (it.danger ? " danger" : "") + (it.disabled ? " is-disabled" : "") + '">' + (it.icon ? icon(it.icon, "icon") : "") +
        '<span class="grow">' + it.label + (it.sub ? "<small>" + it.sub + "</small>" : "") + "</span></button>");
      b.addEventListener("click", function () { p.close(); if (it.onClick) setTimeout(it.onClick, 40); });
      list.appendChild(b);
    });
    var p = popover(anchor, list, Object.assign({ alignRight: true, width: 260 }, o || {}));
    return p;
  }
  /* Mock.toast(texto, {ok, icon, undo: fn, action: {label, fn}, ms}) */
  function toast(text, o) {
    o = o || {};
    var el = h('<div class="toast" role="status">' + (o.ok ? '<span class="ok">' + icon("check", "icon-s") + "</span>" : (o.icon ? icon(o.icon, "icon") : "")) + "<span>" + text + "</span></div>");
    var timer;
    function close() { clearTimeout(timer); el.classList.remove("is-in"); el.classList.add("is-out"); setTimeout(function () { el.remove(); }, 260); }
    if (o.undo) { var u = h('<button class="btn sm">' + icon("undo-2", "icon-s") + "Deshacer</button>"); u.addEventListener("click", function () { o.undo(); close(); }); el.appendChild(u); }
    if (o.action) { var a = h('<button class="btn sm">' + o.action.label + "</button>"); a.addEventListener("click", function () { o.action.fn(); close(); }); el.appendChild(a); }
    toastStack.appendChild(el);
    requestAnimationFrame(function () { el.classList.add("is-in"); });
    timer = setTimeout(close, o.ms || (o.undo || o.action ? 5000 : 3200));
    return { el: el, close: close };
  }
  /* Mock.busy(botón, ms, hecho): nada antes de 300 ms; después, la ruedita en el botón */
  function busy(btn, ms, done) {
    var t = setTimeout(function () { btn.classList.add("is-busy"); btn.insertAdjacentHTML("beforeend", '<span class="spinner"></span>'); }, 300);
    setTimeout(function () { clearTimeout(t); btn.classList.remove("is-busy"); var s = $(".spinner", btn); if (s) s.remove(); if (done) done(); }, ms || 900);
  }

  /* ---------------- La ayuda «?» ----------------
     <button class="help-q" data-help="Texto." data-help-title="Título" aria-label="Ayuda">?</button>
     data-help="#id" toma el contenido de ese <template>. En la computadora abre un globo al lado. */
  function help(anchor, o) {
    var open = stack.filter(function (l) { return l.kind === "popover" && l.anchor === anchor; })[0];
    if (open) { open.close(); return null; }
    anchor.classList.add("is-open");
    return popover(anchor, '<div class="help-pop">' + (o.title ? '<div class="help-title">' + icon("circle-help", "icon-s") + esc(o.title) + "</div>" : "") + '<div class="help-body">' + o.body + "</div></div>",
      { width: o.width || 300, onClose: function () { anchor.classList.remove("is-open"); } });
  }
  function helpBody(v) { if (v && v.charAt(0) === "#") { var t = $(v); return t ? t.innerHTML : ""; } return esc(v || ""); }
  document.addEventListener("mousedown", function (e) { if (e.target.closest && e.target.closest("[data-help]")) e.stopPropagation(); }, true);
  document.addEventListener("click", function (e) {
    var q = e.target.closest && e.target.closest("[data-help]"); if (!q) return;
    e.preventDefault(); e.stopPropagation(); closePopovers(q);
    help(q, { title: q.dataset.helpTitle, body: helpBody(q.dataset.help), width: +q.dataset.helpWidth || 0 });
  });

  /* ---------------- El teclado: solo Esc (los atajos Alt + letra quedan fuera del MVP) ---------------- */
  function decorate(root) {
    paint(root);
  }
  function visible(el) { return !!(el && el.getClientRects().length) && getComputedStyle(el).visibility !== "hidden" && !el.closest("[hidden]"); }
  /* Ferrebress: los atajos de teclado (Alt + letra) quedan fuera del MVP; Esc sigue cerrando la capa de arriba */
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { var t = top(); if (t) { t.close("cancel"); e.preventDefault(); } }
  });

  /* ---------------- El sol y la luna ---------------- */
  function themeButton(cls) {
    return '<button class="theme-btn ' + (cls || "") + '" data-theme-toggle aria-pressed="false" aria-label="Modo oscuro">' +
      '<span class="theme-ico sun">' + icon("sun", "icon") + '</span><span class="theme-ico moon">' + icon("moon", "icon") + "</span></button>";
  }
  function paintThemeButtons() {
    var dark = window.MockTheme.get() === "dark", label = dark ? "Modo claro" : "Modo oscuro";
    $$("[data-theme-toggle]").forEach(function (b) { b.setAttribute("aria-pressed", String(dark)); b.setAttribute("aria-label", label); b.title = label; b.dataset.tip = label; });
  }
  document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("[data-theme-toggle]")) window.MockTheme.toggle(); });
  document.addEventListener("themechange", function () { paintThemeButtons(); syncPanel(); });
  document.addEventListener("palettechange", syncPanel);

  /* ---------------- Las pestañas: la píldora que se desliza ----------------
     Se mide al armar, otra vez cuando terminan de cargar las letras (document.fonts.ready), cuando una
     pestaña cambia su número (Mock.setCount) y cuando cambia el ancho (ResizeObserver). */
  function placeInk(remeasure) {
    var a = $(".tab.is-active"), ink = $(".tab-ink"); if (!a || !ink) return;
    var x = a.offsetLeft, w = a.offsetWidth, prev = null;
    try { prev = JSON.parse(ss("pm-ink") || "null"); } catch (e) { prev = null; }
    ss("pm-ink", JSON.stringify({ section: body.dataset.section, x: x }));
    ink.style.width = w + "px";
    if (!remeasure && prev && prev.section === body.dataset.section && prev.x !== x) {
      ink.style.transition = "none"; ink.style.transform = "translateX(" + prev.x + "px)";
      requestAnimationFrame(function () { requestAnimationFrame(function () { ink.style.transition = ""; ink.style.transform = "translateX(" + x + "px)"; }); });
    } else ink.style.transform = "translateX(" + x + "px)";
  }
  function setCount(id, n) {
    $$('[data-count-for="' + id + '"]').forEach(function (c) { c.textContent = n; c.hidden = !n; });
    placeInk(true);
  }

  /* ---------------- El panel «Estados» ---------------- */
  var extra = [];
  function addState(o) { extra.push(o); }
  function themeValue() { return window.MockTheme.source() === "device" ? "device" : window.MockTheme.get(); }
  function groups() {
    var g = [
      { id: "theme", label: "Modo", value: themeValue, options: [["device", "Como el dispositivo"], ["light", "Claro"], ["dark", "Oscuro"]], onChange: function (v) { window.MockTheme.set(v); } },
      { id: "palette", label: "Paleta", value: function () { return window.MockPalette.get(); }, options: window.MockPalette.list, onChange: function (v) { window.MockPalette.set(v); } }
    ];
    if (body.dataset.perm) g.push({ id: "perm", label: "Permiso «" + body.dataset.perm + "»", value: function () { return permState(); }, options: [["yes", "Lo tiene"], ["no", "No lo tiene"]], onChange: function (v) { ss("pm-perm", v); location.reload(); } });
    return g.concat(extra);
  }
  function permState() { return param("perm", ss("pm-perm") || "yes"); }
  function syncPanel() {
    var p = $(".mock-states"); if (!p) return;
    groups().forEach(function (g) { var s = $('[data-g="' + g.id + '"]', p); if (s) s.value = typeof g.value === "function" ? g.value() : (g.value != null ? g.value : param(g.id, g.options[0][0])); });
  }
  function statesPanel() {
    var tab = h('<button class="mock-states-tab" title="Estados de la maqueta">Estados</button>');
    (body.classList.contains("phone") && $(".ph-device") ? $(".ph-device") : body).appendChild(tab);
    tab.addEventListener("click", function () {
      var old = $(".mock-states"); if (old) { old.remove(); return; }
      var gs = groups();
      var p = h('<div class="mock-states"><h4>Estados de la maqueta <button aria-label="Cerrar">×</button></h4></div>');
      gs.forEach(function (g) {
        var cur = typeof g.value === "function" ? g.value() : (g.value != null ? g.value : param(g.id, g.options[0][0]));
        p.insertAdjacentHTML("beforeend", "<label>" + esc(g.label) + '</label><select data-g="' + g.id + '">' + g.options.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === cur ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join("") + "</select>");
      });
      p.insertAdjacentHTML("beforeend", "<p>No es parte del diseño: sirve para ver cada caso sin servidor.</p>");
      tab.parentNode.appendChild(p);
      $("h4 button", p).addEventListener("click", function () { p.remove(); });
      $$("select", p).forEach(function (s) {
        s.addEventListener("change", function () {
          var g = gs.filter(function (x) { return x.id === s.dataset.g; })[0];
          if (g.onChange) { g.onChange(s.value); return; }
          // sin onChange: el caso va a la dirección (?id=valor) y la pantalla se vuelve a abrir con él
          var u = new URL(location.href); u.searchParams.set(g.id, s.value); location.href = u.toString();
        });
      });
    });
  }

  /* ---------------- Sin permiso ----------------
     La pantalla no se arma y el marco NO copia sus botones de cabecera: solo queda el aviso. */
  function noPermission(container, what, perm) {
    container.innerHTML = '<div class="card no-permission"><div class="door">' + icon("lock", "icon-xl") + '</div><div class="np-body">' +
      '<h2 class="t-section">No tenés permiso para ' + esc(what) + '</h2><div class="quiet">Falta «' + esc(perm) + '».</div>' +
      '<details class="disclosure"><summary>Quién lo da</summary><div class="disclosure-body quiet">Un administrador, desde la pantalla de usuarios.</div></details>' +
      '<div class="np-acts"><button class="btn btn-soft" data-go="' + esc(MENU[0] ? firstOf(MENU[0]) : "") + '">Ir al inicio</button></div></div></div>';
    paint(container);
  }

  /* ---------------- El marco ---------------- */
  function buildFrame() {
    var screenId = body.dataset.screen || "";
    var section = (body.dataset.section && MENU.filter(function (m) { return m.id === body.dataset.section; })[0]) || sectionOf(screenId) || MENU[0] || { id: "", tabs: [] };
    body.dataset.section = section.id;
    var title = body.dataset.title || titleOf(screenId);
    var denied = !!body.dataset.perm && permState() === "no";
    var user = APP.user || { name: "Ana Gómez", role: "Administradora", initials: "AG" };
    var initials = user.initials || user.name.split(" ").map(function (w) { return w.charAt(0); }).join("").slice(0, 2);

    var app = h('<div class="app"></div>');
    var side = h('<nav class="sidebar" aria-label="Menú"></nav>');
    /* «Más» cerrado muestra la suma de los avisos de adentro (ej.: anomalías abiertas): siempre a la vista */
    var moreCount = MENU.reduce(function (t, m) { return t + (m.more && m.count ? m.count : 0); }, 0);
    side.innerHTML = '<div class="brand"><span class="brand-mark">' + esc(APP.mark || (APP.name || "M").charAt(0)) + '</span><span class="brand-name">' + esc(APP.name || "Maqueta") + "</span>" +
      themeButton() + '<button class="btn btn-plain btn-icon sm collapse" data-tip="Minimizar el menú" aria-label="Minimizar el menú">' + icon("panel-left-close", "icon") + "</button></div>" +
      '<div class="side-scroll">' + MENU.map(function (m, i) {
        /* Ferrebress: las secundarias (more: true) van agrupadas debajo de «Más» */
        var head = m.more && !(i && MENU[i - 1].more) ? '<button class="side-item side-more-btn" data-tip="Más" aria-expanded="false">' + icon("ellipsis", "icon") + '<span class="label">Más</span>' + (moreCount ? '<span class="count more-count" title="Avisos dentro de «Más»">' + moreCount + "</span>" : "") + icon("chevron-down", "icon-s chev") + "</button>" : "";
        return head + '<button class="side-item' + (m.more ? " is-more" : "") + (m.id === section.id ? " is-active" : "") + '" data-go="' + firstOf(m) + '" data-tip="' + esc(m.name) + '"' + (m.key ? ' data-key="' + m.key + '"' : "") + ">" +
          icon(m.icon || "circle", "icon") + '<span class="label">' + esc(m.name) + "</span>" + (m.count ? '<span class="count">' + m.count + "</span>" : "") + "</button>";
      }).join("") + "</div>" +
      '<div class="sidebar-foot"><button class="user" data-tip="' + esc(user.name) + '"><span class="avatar">' + esc(initials) + '</span><span class="txt"><span class="name">' + esc(user.name) + '</span><span class="role">' + esc(user.role || "") + "</span></span>" + icon("chevron-up", "icon-s") + "</button></div>";
    $(".theme-btn", side).dataset.key = "O";
    var moreBtn = $(".side-more-btn", side);
    if (moreBtn) {
      /* Abierto si la pantalla actual es una de las secundarias, o si quedó abierto */
      var open = !!section.more || ss("pm-more") === "1";
      function setMore(o) { side.classList.toggle("more-open", o); moreBtn.setAttribute("aria-expanded", o ? "true" : "false"); moreBtn.classList.toggle("has-active", !o && !!section.more); }
      setMore(open);
      requestAnimationFrame(showActive);
      moreBtn.addEventListener("click", function () { var o = !side.classList.contains("more-open"); setMore(o); ss("pm-more", o ? "1" : "0"); });
    }

    /* La pantalla activa siempre a la vista dentro de la lista del menú (si no entra, la lista se desplaza) */
    function showActive() {
      var sc = $(".side-scroll", side), act = $(".side-scroll .is-active", side); if (!sc || !act) return;
      var top = act.offsetTop - sc.offsetTop, bottom = top + act.offsetHeight;
      if (bottom > sc.scrollTop + sc.clientHeight) sc.scrollTop = bottom - sc.clientHeight + 8;
      else if (top < sc.scrollTop) sc.scrollTop = top - 8;
    }
    var main = h('<div class="main"></div>');
    var header = h('<header class="header"><div class="titles"></div><div class="actions"></div></header>');
    var crumb = body.dataset.crumb ? body.dataset.crumb.split("|") : null;
    $(".titles", header).innerHTML = (crumb ? '<div class="crumb"><a href="#" class="crumb-back" data-go="' + esc(crumb[1]) + '" title="Volver a ' + esc(crumb[0]) + '">' + icon("arrow-left", "icon-s") + esc(crumb[0]) + "</a></div>" : "") + '<h1 class="t-title">' + esc(title) + "</h1>";
    var tpl = $("#header-actions");
    if (tpl && !denied) $(".actions", header).appendChild(tpl.content.cloneNode(true));
    if (tpl) tpl.remove();
    /* Ferrebress: sin menú «…»; las acciones que iban ahí se ven en pantalla, en la cabecera, a la derecha del título */
    var hidden = $$("[data-dots-item]", header);
    var moreRow = null;
    if (hidden.length) {
      moreRow = h('<div class="more-acts"></div>');
      var shown = $$(".actions .btn:not([data-dots-item])", header).map(function (x) { return x.textContent.trim(); });
      hidden.forEach(function (b) {
        if (shown.indexOf((b.dataset.label || b.textContent).trim()) >= 0) return;  /* ya está en la cabecera */
        var ic = b.dataset.icon || (b.querySelector("[data-icon]") ? b.querySelector("[data-icon]").dataset.icon : null);
        var v = h('<button class="btn btn-plain sm' + (b.classList.contains("btn-danger") ? " is-danger" : "") + '">' + (ic ? icon(ic, "icon-s") : "") + esc(b.dataset.label || b.textContent.trim()) + "</button>");
        v.addEventListener("click", function () { b.click(); });
        moreRow.appendChild(v);
      });
    }
    main.appendChild(header);
    if (moreRow && moreRow.children.length) { var mh = moreHelp(hidden); if (mh) moreRow.appendChild(mh); header.insertBefore(moreRow, $(".actions", header)); }
    if (section.tabs && section.tabs.length > 1 && !denied) {
      var active = body.dataset.tab || screenId;
      var tabs = h('<nav class="tabs" role="tablist"></nav>');
      tabs.innerHTML = section.tabs.map(function (t) {
        return '<a class="tab' + (t.id === active ? " is-active" : "") + '" role="tab" href="#" data-go="' + t.id + '"' + (t.id === active ? ' aria-selected="true"' : "") + ">" + esc(t.name) +
          '<span class="count" data-count-for="' + t.id + '"' + (t.count ? "" : " hidden") + ">" + (t.count || "") + "</span></a>";
      }).join("") + '<span class="tab-ink"></span>';
      main.appendChild(tabs);
    }
    var src = $("#screen");
    var sec = h('<section class="screen screen-enter"></section>');
    if (src) { if (src.className) sec.className += " " + src.className; while (src.firstChild) sec.appendChild(src.firstChild); src.remove(); }
    sec.id = "screen";
    main.appendChild(sec);
    app.appendChild(side); app.appendChild(main);
    body.insertBefore(app, body.firstChild);

    if (ss("pm-collapsed") === "1") app.classList.add("is-collapsed");
    $(".collapse", side).addEventListener("click", function () {
      var c = app.classList.toggle("is-collapsed");
      this.innerHTML = icon(c ? "panel-left-open" : "panel-left-close", "icon");
      this.dataset.tip = c ? "Agrandar el menú" : "Minimizar el menú";
      ss("pm-collapsed", c ? "1" : "0");
      setTimeout(function () { placeInk(true); showActive(); }, 340);
    });
    $(".user", side).addEventListener("click", function () {
      menu(this, [{ icon: "settings", label: "Configuración" }, "sep", { icon: "log-out", label: "Salir", danger: true }], { side: "top", alignRight: false });
    });
    // El globo con el nombre, con el menú minimizado
    var tip = h('<div class="tip"></div>'); body.appendChild(tip);
    $$("[data-tip]", side).forEach(function (el) {
      el.addEventListener("mouseenter", function () {
        if (!app.classList.contains("is-collapsed")) return;
        var r = el.getBoundingClientRect(); tip.textContent = el.dataset.tip; tip.style.left = (r.right + 10) + "px"; tip.style.top = (r.top + r.height / 2 - 14) + "px"; tip.classList.add("is-in");
      });
      el.addEventListener("mouseleave", function () { tip.classList.remove("is-in"); });
    });
    if (denied) noPermission(sec, title.toLowerCase(), body.dataset.perm);
    return denied;
  }

  /* El interruptor segmentado dentro de una pantalla: tocar una opción la elige (sin lógica de la pantalla) */
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".segmented > button");
    if (!b || b.hasAttribute("data-go")) return;
    Array.prototype.forEach.call(b.parentNode.children, function (x) { x.classList.toggle("is-selected", x === b); if (x.hasAttribute("aria-pressed")) x.setAttribute("aria-pressed", String(x === b)); });
  });

  /* ---------------- Arranque ---------------- */
  var readyFns = [];
  var Mock = window.Mock = {
    $: $, $$: $$, h: h, esc: esc, icon: icon, money: money, moneyHtml: moneyHtml, thousands: thousands, param: param,
    go: go, titleOf: titleOf, dialog: dialog, drawer: drawer, popover: popover, menu: menu, closePopovers: closePopovers,
    toast: toast, busy: busy, help: help, addState: addState, setCount: setCount, decorate: decorate,
    placeInk: function () { placeInk(true); }, top: top, denied: false,
    ready: function (fn) { if (Mock.started) { if (!Mock.denied) fn(); } else readyFns.push(fn); }
  };
  function start() {
    layerRoot = h('<div class="layer-root"></div>');
    toastStack = h('<div class="toast-stack"></div>');
    if (body.dataset.frame !== "none") Mock.denied = buildFrame();
    body.appendChild(layerRoot); body.appendChild(toastStack);
    decorate(document); paintThemeButtons();
    if ($(".tabs")) {
      placeInk();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { placeInk(true); });
      if (window.ResizeObserver) { var ro = new ResizeObserver(function () { placeInk(true); }); ro.observe($(".tabs")); $$(".tab").forEach(function (t) { ro.observe(t); }); }
    }
    statesPanel();
    new MutationObserver(function (ms) { ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1 && !n.closest(".mock-states")) decorate(n.parentNode || n); }); }); }).observe(body, { childList: true, subtree: true });
    Mock.started = true;
    if (!Mock.denied) { readyFns.forEach(function (fn) { fn(); }); document.dispatchEvent(new CustomEvent("mock:ready")); }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
