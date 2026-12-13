/* =========================================================================
   pancake-mockup · el marco del celular (390 × 844, táctil)
   Arma el aparato: la cabecera (título grande, el sol y la luna, los botones de
   la pantalla y el «…»), la cabecera chica que aparece al desplazarse, las
   pestañas como interruptor segmentado, la barra de la acción principal, el
   menú de abajo y las capas (hoja que sube, página que entra desde la derecha,
   tostada, la ayuda «?» como hoja con «Entendido») y el panel «Estados».

   Una pantalla carga, en este orden:
     <head>  theme.js, kit.css (y su propio CSS)
     <body class="phone" data-screen="orders" data-title="Pedidos" [data-section] [data-back="Pedidos|orders"] [data-perm]>
       <template id="header-actions">…botones chicos de la cabecera…</template>
       <main id="screen">…la pantalla…</main>
       <template id="action-bar">…la acción principal, abajo…</template>
       <script> window.MOCK_APP = {…} </script>   (el mismo de la computadora)
       icons.js, phone-frame.js y después el JS de la pantalla (Mock.ready(fn) o «mock:ready»)
   El menú de abajo muestra hasta cinco partes de MOCK_APP.menu; si hay más, la
   quinta es «Más» y abre una hoja con las que faltan.
   La API (window.Mock) es la misma que la de frame.js; dialog, drawer y popover
   se abren como hoja o página, que es como se ven en el celular.
   ========================================================================= */
(function () {
  "use strict";
  if (!window.MockTheme) console.error("pancake-mockup: falta cargar theme.js en el <head>, antes de kit.css");
  var APP = window.MOCK_APP || {};
  var MENU = APP.menu || [];
  var body = document.body;
  body.classList.add("phone");

  /* ---------------- Utilidades (las mismas que frame.js) ---------------- */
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
  function vibrate(p) { try { if (navigator.vibrate) navigator.vibrate(p || 10); } catch (e) { /* nada */ } }

  /* ---------------- El menú y la navegación ---------------- */
  function sectionOf(id) { var r = null; MENU.forEach(function (m) { if (m.id === id) r = m; (m.tabs || []).forEach(function (t) { if (t.id === id) r = m; }); }); return r; }
  function titleOf(id) { var r = id; MENU.forEach(function (m) { if (m.id === id) r = m.name; (m.tabs || []).forEach(function (t) { if (t.id === id) r = t.name; }); }); return r; }
  function firstOf(m) { return m.tabs && m.tabs.length ? m.tabs[0].id : m.id; }
  function go(id, how) {
    if (!id || id === body.dataset.screen) return;
    if (APP.ready && APP.ready.indexOf(id) < 0) { toast("«" + esc(titleOf(id)) + "» todavía no está en la maqueta", { icon: "info" }); return; }
    ss("pm-ph-nav", how || "fade");
    location.href = APP.href ? APP.href(id) : "../" + id + "/index.html";
  }
  document.addEventListener("click", function (e) {
    var g = e.target.closest && e.target.closest("[data-go]");
    if (g) { e.preventDefault(); go(g.dataset.go, g.dataset.how); }
  });

  /* ---------------- Capas ---------------- */
  var stack = [], device, app, layerRoot, toastStack;
  function top() { return stack.length ? stack[stack.length - 1] : null; }
  function put(content, el) { if (typeof content === "string") el.innerHTML = content; else if (content) el.appendChild(content); paint(el); }
  function backdrop(onTap) {
    var bd = h('<div class="backdrop"></div>'); layerRoot.appendChild(bd);
    requestAnimationFrame(function () { bd.classList.add("is-in"); });
    if (onTap) bd.addEventListener("click", onTap);
    return bd;
  }
  /* Mock.sheet({title, subtitle, icon, tone, body, foot, dismissable, onClose}): la hoja que sube.
     Se cierra tocando afuera, con la cruz o arrastrando la manija hacia abajo. */
  function sheet(o) {
    o = o || {};
    var dismissable = o.dismissable !== false;
    var bd = backdrop(dismissable ? function () { api.close("cancel"); } : null);
    var el = h('<section class="sheet" role="dialog" aria-modal="true"><div class="grabber" aria-hidden="true"></div>' +
      (o.title ? '<div class="sheet-head">' + (o.icon ? '<div class="head-icon ' + (o.tone || "") + '">' + icon(o.icon, "icon") + "</div>" : "") +
        '<div class="titles"><h2>' + o.title + "</h2>" + (o.subtitle ? "<p>" + o.subtitle + "</p>" : "") + "</div>" +
        (dismissable ? '<button class="close-x" aria-label="Cerrar" data-close>' + icon("x", "icon-s") + "</button>" : "") + "</div>" : "") +
      '<div class="sheet-body"></div>' + (o.foot ? '<div class="sheet-foot"></div>' : "") + "</section>");
    put(o.body, $(".sheet-body", el)); if (o.foot) put(o.foot, $(".sheet-foot", el));
    layerRoot.appendChild(el);
    var api = { el: el, kind: "sheet", body: $(".sheet-body", el), closed: false,
      close: function (why) {
        if (api.closed) return; api.closed = true; stack.splice(stack.indexOf(api), 1);
        el.style.transform = ""; el.classList.remove("is-in"); el.classList.add("is-out"); bd.classList.remove("is-in");
        setTimeout(function () { el.remove(); bd.remove(); }, 280);
        if (o.onClose) o.onClose(why || "cancel");
      } };
    $$("[data-close]", el).forEach(function (b) { b.addEventListener("click", function () { api.close("cancel"); }); });
    if (dismissable) dragToClose(el, api);
    stack.push(api); paintThemeButtons();
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add("is-in"); }); });
    return api;
  }
  function dragToClose(el, api) {
    var y0 = 0, dy = 0, t0 = 0, on = false, g = $(".grabber", el);
    g.addEventListener("pointerdown", function (e) { on = true; y0 = e.clientY; dy = 0; t0 = Date.now(); el.classList.add("is-dragging"); try { g.setPointerCapture(e.pointerId); } catch (x) { /* nada */ } });
    g.addEventListener("pointermove", function (e) { if (!on) return; dy = Math.max(0, e.clientY - y0); el.style.transform = "translateY(" + dy + "px)"; });
    function up() { if (!on) return; on = false; el.classList.remove("is-dragging"); if (dy > 110 || dy / Math.max(1, Date.now() - t0) > .6) api.close("cancel"); else el.style.transform = ""; }
    g.addEventListener("pointerup", up); g.addEventListener("pointercancel", up);
  }
  /* Mock.page({title, back, right, body, foot, onClose}): la ficha que entra desde la derecha */
  function page(o) {
    o = o || {};
    var el = h('<section class="page" role="dialog" aria-modal="true"><div class="page-head"><div class="side"><button class="ph-back" data-close>' + icon("chevron-left", "icon-l") + "<span>" + esc(o.back || "Atrás") +
      '</span></button></div><div class="ttl">' + esc(o.title || "") + '</div><div class="side r">' + themeButton("sm") + (o.right || "") + '</div></div><div class="page-body"></div><div class="page-foot"></div></section>');
    put(o.body, $(".page-body", el)); if (o.foot) put(o.foot, $(".page-foot", el));
    layerRoot.appendChild(el);
    var api = { el: el, kind: "page", body: $(".page-body", el), closed: false,
      close: function (why) {
        if (api.closed) return; api.closed = true; stack.splice(stack.indexOf(api), 1);
        el.classList.remove("is-in"); el.classList.add("is-out");
        if (!stack.some(function (l) { return l.kind === "page"; })) { app.classList.remove("is-behind"); app.classList.add("is-back"); setTimeout(function () { app.classList.remove("is-back"); }, 340); }
        setTimeout(function () { el.remove(); }, 280);
        if (o.onClose) o.onClose(why || "back");
      } };
    $$("[data-close]", el).forEach(function (b) { b.addEventListener("click", function () { api.close("back"); }); });
    stack.push(api); paintThemeButtons();
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add("is-in"); app.classList.add("is-behind"); }); });
    return api;
  }
  /* Mock.menu(ancla, [{icon, label, sub, danger, disabled, onClick} | "sep"], {title}): una hoja con renglones grandes */
  function menu(anchor, items, o) {
    o = o || {};
    var list = h('<div class="menu-list"></div>');
    items.forEach(function (it) {
      if (!it) return;
      if (it === "sep") { list.appendChild(h('<div class="menu-sep"></div>')); return; }
      var b = h('<button class="menu-item' + (it.danger ? " danger" : "") + (it.disabled ? " is-disabled" : "") + '">' + (it.icon ? icon(it.icon, "icon") : "") +
        '<span class="grow">' + it.label + (it.sub ? "<small>" + it.sub + "</small>" : "") + "</span>" + (it.end || "") + "</button>");
      b.addEventListener("click", function () { s.close("pick"); if (it.onClick) setTimeout(it.onClick, 60); });
      list.appendChild(b);
    });
    var s = sheet({ title: o.title, subtitle: o.subtitle, body: list });
    return s;
  }
  function dialog(o) { return sheet(o); }
  function drawer(o) { return page({ title: o.title, body: o.body, foot: o.foot, onClose: o.onClose }); }
  /* Ferrebress: un «?» al final de las acciones secundarias explica qué hace cada una (data-desc) */
  function moreHelp(items) {
    var rows = items.filter(function (b) { return b.dataset.desc; });
    if (!rows.length) return null;
    var t = document.getElementById("help-more-acts") || document.body.appendChild(h('<template id="help-more-acts"></template>'));
    t.innerHTML = rows.map(function (b) { return "<p><b>" + esc(b.dataset.label || b.textContent.trim()) + ".</b> " + esc(b.dataset.desc) + "</p>"; }).join("");
    return h('<button class="help-q" data-help="#help-more-acts" data-help-title="Qué hace cada una" data-help-width="360" aria-label="Qué hace cada acción">?</button>');
  }
  function popover(anchor, content, o) { return sheet({ body: content, onClose: o && o.onClose }); }
  /* Mock.toast(texto, {ok, icon, undo: fn, action: {label, fn}, ms}): arriba del menú y de la barra de acción */
  function toast(text, o) {
    o = o || {};
    var el = h('<div class="toast" role="status">' + (o.ok ? '<span class="ok">' + icon("check", "icon-s") + "</span>" : (o.icon ? icon(o.icon, "icon") : "")) + '<span class="grow">' + text + "</span></div>");
    var timer;
    function close() { clearTimeout(timer); el.classList.remove("is-in"); el.classList.add("is-out"); setTimeout(function () { el.remove(); }, 260); }
    if (o.undo) { var u = h('<button class="btn sm">' + icon("undo-2", "icon-s") + "Deshacer</button>"); u.addEventListener("click", function () { o.undo(); close(); }); el.appendChild(u); }
    if (o.action) { var a = h('<button class="btn sm">' + o.action.label + "</button>"); a.addEventListener("click", function () { o.action.fn(); close(); }); el.appendChild(a); }
    var bar = $(".ph-actionbar");
    toastStack.style.bottom = "calc(var(--nav-h) + var(--home-bar) + " + (bar && bar.offsetHeight && !stack.length ? bar.offsetHeight : 0) + "px + 12px)";
    toastStack.appendChild(el);
    requestAnimationFrame(function () { el.classList.add("is-in"); });
    timer = setTimeout(close, o.ms || (o.undo || o.action ? 5000 : 3000));
    if (o.ok) vibrate([10, 40, 10]);
    return { el: el, close: close };
  }
  function busy(btn, ms, done) {
    var t = setTimeout(function () { btn.classList.add("is-busy"); btn.insertAdjacentHTML("beforeend", '<span class="spinner"></span>'); }, 300);
    setTimeout(function () { clearTimeout(t); btn.classList.remove("is-busy"); var s = $(".spinner", btn); if (s) s.remove(); if (done) done(); }, ms || 900);
  }

  /* ---------------- La ayuda «?»: en el celular, una hoja corta con «Entendido» ---------------- */
  function help(anchor, o) {
    return sheet({ title: o.title || "Ayuda", icon: "circle-help", body: '<div class="help-body">' + o.body + "</div>", foot: '<button class="btn btn-soft block" data-close>Entendido</button>' });
  }
  function helpBody(v) { if (v && v.charAt(0) === "#") { var t = $(v); return t ? t.innerHTML : ""; } return esc(v || ""); }
  document.addEventListener("click", function (e) {
    var q = e.target.closest && e.target.closest("[data-help]"); if (!q) return;
    e.preventDefault(); e.stopPropagation();
    help(q, { title: q.dataset.helpTitle, body: helpBody(q.dataset.help) });
  }, true);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { var t = top(); if (t) t.close("cancel"); } });

  /* ---------------- El sol y la luna: en la cabecera de todas las pantallas ---------------- */
  function themeButton(cls) {
    return '<button class="theme-btn ' + (cls || "") + '" data-theme-toggle aria-pressed="false" aria-label="Modo oscuro">' +
      '<span class="theme-ico sun">' + icon("sun", "icon") + '</span><span class="theme-ico moon">' + icon("moon", "icon") + "</span></button>";
  }
  function paintThemeButtons() {
    var dark = window.MockTheme.get() === "dark", label = dark ? "Modo claro" : "Modo oscuro";
    $$("[data-theme-toggle]").forEach(function (b) { b.setAttribute("aria-pressed", String(dark)); b.setAttribute("aria-label", label); b.title = label; });
  }
  document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("[data-theme-toggle]")) window.MockTheme.toggle(); });
  document.addEventListener("themechange", function () { paintThemeButtons(); syncPanel(); });
  document.addEventListener("palettechange", syncPanel);

  /* ---------------- Las pestañas: la píldora que se desliza ---------------- */
  function placeInk(remeasure) {
    var a = $(".ph-tab.is-active"), ink = $(".ph-tabs .ink"), strip = $(".ph-tabs .strip"); if (!a || !ink) return;
    var x = a.offsetLeft, w = a.offsetWidth, prev = null;
    try { prev = JSON.parse(ss("pm-ph-ink") || "null"); } catch (e) { prev = null; }
    ss("pm-ph-ink", JSON.stringify({ section: body.dataset.section, x: x }));
    if (!remeasure) strip.scrollLeft = Math.max(0, x - 40);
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

  /* ---------------- El panel «Estados» (el mismo de la computadora) ---------------- */
  var extra = [];
  function addState(o) { extra.push(o); }
  function themeValue() { return window.MockTheme.source() === "device" ? "device" : window.MockTheme.get(); }
  function permState() { return param("perm", ss("pm-perm") || "yes"); }
  function groups() {
    var g = [
      { id: "theme", label: "Modo", value: themeValue, options: [["device", "Como el dispositivo"], ["light", "Claro"], ["dark", "Oscuro"]], onChange: function (v) { window.MockTheme.set(v); } },
      { id: "palette", label: "Paleta", value: function () { return window.MockPalette.get(); }, options: window.MockPalette.list, onChange: function (v) { window.MockPalette.set(v); } }
    ];
    if (body.dataset.perm) g.push({ id: "perm", label: "Permiso «" + body.dataset.perm + "»", value: permState, options: [["yes", "Lo tiene"], ["no", "No lo tiene"]], onChange: function (v) { ss("pm-perm", v); location.reload(); } });
    return g.concat(extra);
  }
  function syncPanel() {
    var p = $(".mock-states"); if (!p) return;
    groups().forEach(function (g) { var s = $('[data-g="' + g.id + '"]', p); if (s) s.value = typeof g.value === "function" ? g.value() : (g.value != null ? g.value : param(g.id, g.options[0][0])); });
  }
  function statesPanel() {
    var tab = h('<button class="mock-states-tab" title="Estados de la maqueta">Estados</button>');
    device.appendChild(tab);
    tab.addEventListener("click", function () {
      var old = $(".mock-states"); if (old) { old.remove(); return; }
      var gs = groups();
      var p = h('<div class="mock-states"><h4>Estados de la maqueta <button aria-label="Cerrar">×</button></h4></div>');
      gs.forEach(function (g) {
        var cur = typeof g.value === "function" ? g.value() : (g.value != null ? g.value : param(g.id, g.options[0][0]));
        p.insertAdjacentHTML("beforeend", "<label>" + esc(g.label) + '</label><select data-g="' + g.id + '">' + g.options.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === cur ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join("") + "</select>");
      });
      p.insertAdjacentHTML("beforeend", "<p>No es parte del diseño: sirve para ver cada caso sin servidor.</p>");
      device.appendChild(p);
      $("h4 button", p).addEventListener("click", function () { p.remove(); });
      $$("select", p).forEach(function (s) {
        s.addEventListener("change", function () {
          var g = gs.filter(function (x) { return x.id === s.dataset.g; })[0];
          if (g.onChange) { g.onChange(s.value); return; }
          var u = new URL(location.href); u.searchParams.set(g.id, s.value); location.href = u.toString();
        });
      });
    });
  }

  /* ---------------- Sin permiso: no se copian los botones de la pantalla ---------------- */
  function noPermission(container, what, perm) {
    container.innerHTML = '<div class="empty"><div class="badge">' + icon("lock", "icon-l") + '</div><div class="t-section">No tenés permiso para ' + esc(what) + '</div>' +
      '<div class="quiet">Falta «' + esc(perm) + '».</div><details class="disclosure"><summary>Quién lo da</summary><div class="disclosure-body quiet">Un administrador, desde la pantalla de usuarios.</div></details>' +
      '<button class="btn btn-soft" data-go="' + esc(MENU[0] ? firstOf(MENU[0]) : "") + '">Ir al inicio</button></div>';
    paint(container);
  }

  /* ---------------- Más: las partes que no entran en el menú de abajo ---------------- */
  function openMore(rest, btn) {
    var user = APP.user || { name: "Ana Gómez", role: "Administradora" };
    menu(btn, rest.map(function (m) {
      return { icon: m.icon || "circle", label: esc(m.name), end: (m.count ? '<span class="count">' + m.count + "</span>" : "") + icon("chevron-right", "icon-s"), onClick: function () { go(firstOf(m), "fade"); } };
    }).concat(["sep", { icon: "log-out", label: "Salir", sub: esc(user.name), danger: true }]), { title: "Más" });
  }

  /* ---------------- El marco ---------------- */
  function buildFrame() {
    var screenId = body.dataset.screen || "";
    var section = (body.dataset.section && MENU.filter(function (m) { return m.id === body.dataset.section; })[0]) || sectionOf(screenId) || MENU[0] || { id: "", tabs: [] };
    body.dataset.section = section.id;
    var title = body.dataset.title || titleOf(screenId);
    var back = body.dataset.back ? body.dataset.back.split("|") : null;
    var denied = !!body.dataset.perm && permState() === "no";

    device = h('<div class="ph-device"></div>');
    app = h('<div class="ph-app"></div>');
    var scroll = h('<div class="ph-scroll"></div>');
    var head = h('<header class="ph-head">' + (back ? '<a href="#" class="ph-back" data-go="' + esc(back[1]) + '">' + icon("chevron-left", "icon-l") + "<span>" + esc(back[0]) + "</span></a>" : "") +
      '<div class="ph-title-row"><h1 class="t-title">' + esc(title) + "</h1>" + themeButton() + '<div class="ph-actions"></div></div></header>');
    var tpl = $("#header-actions");
    if (tpl && !denied) $(".ph-actions", head).appendChild(tpl.content.cloneNode(true));
    /* Ferrebress: sin menú «…»; las acciones que iban ahí se ven en pantalla, debajo del título */
    var hidden = $$("[data-dots-item]", head);
    if (hidden.length) {
      var row = h('<div class="ph-more-acts"></div>');
      hidden.forEach(function (b) {
        var ic = b.dataset.icon || (b.querySelector("[data-icon]") ? b.querySelector("[data-icon]").dataset.icon : null);
        var v = h('<button class="btn btn-soft sm' + (b.classList.contains("btn-danger") ? " is-danger" : "") + '">' + (ic ? icon(ic, "icon-s") : "") + esc(b.dataset.label || b.textContent.trim()) + "</button>");
        v.addEventListener("click", function () { b.click(); });
        row.appendChild(v);
      });
      var mh = moreHelp(hidden); if (mh) row.appendChild(mh);
      head.appendChild(row);
    }
    scroll.appendChild(head);
    if (!back && !denied && section.tabs && section.tabs.length > 1) {
      var active = body.dataset.tab || screenId;
      var tabs = h('<nav class="ph-tabs" role="tablist"><div class="strip"></div></nav>');
      $(".strip", tabs).innerHTML = section.tabs.map(function (t) {
        return '<a class="ph-tab' + (t.id === active ? " is-active" : "") + '" role="tab" href="#" data-go="' + t.id + '">' + esc(t.name) +
          '<span class="count" data-count-for="' + t.id + '"' + (t.count ? "" : " hidden") + ">" + (t.count || "") + "</span></a>";
      }).join("") + '<span class="ink"></span>';
      scroll.appendChild(tabs);
    }
    var src = $("#screen");
    var sec = h('<section class="screen"></section>');
    if (src) { if (src.className) sec.className += " " + src.className; while (src.firstChild) sec.appendChild(src.firstChild); src.remove(); }
    sec.id = "screen";
    scroll.appendChild(sec);
    var compact = h('<div class="ph-compact" aria-hidden="true"><span class="ttl">' + esc(title) + "</span>" + themeButton("sm") + "</div>");
    app.appendChild(compact);
    app.appendChild(scroll);
    var bar = h('<div class="ph-actionbar"></div>');
    var bt = $("#action-bar");
    if (bt && !denied) bar.appendChild(bt.content.cloneNode(true));
    app.appendChild(bar);
    ["#header-actions", "#action-bar"].forEach(function (s) { var t = $(s); if (t) t.remove(); });
    /* Ferrebress: en la barra van las partes principales (sin «more») y las demás en «Más»; sin marcas, como el kit */
    var main = MENU.filter(function (m) { return !m.more; });
    var shown = main.length < MENU.length && main.length <= 4 ? main : MENU.length > 4 ? MENU.slice(0, 3) : MENU;
    var rest = MENU.filter(function (m) { return shown.indexOf(m) < 0; });
    var nav = h('<nav class="ph-nav" aria-label="Menú"></nav>');
    nav.innerHTML = shown.map(function (m) {
      return '<button class="ph-nav-item' + (m.id === section.id ? " is-active" : "") + '" data-go="' + firstOf(m) + '"><span class="pip">' + icon(m.icon || "circle", "icon-l") +
        (m.count ? '<span class="count">' + m.count + "</span>" : "") + "</span>" + esc(m.short || m.name) + "</button>";
    }).join("") + (rest.length ? '<button class="ph-nav-item' + (rest.indexOf(section) >= 0 ? " is-active" : "") + '" data-more><span class="pip">' + icon("menu", "icon-l") + "</span>Más</button>" : "");
    app.appendChild(nav);
    device.appendChild(app);
    layerRoot = h('<div class="layer-root"></div>'); device.appendChild(layerRoot);
    toastStack = h('<div class="toast-stack"></div>'); device.appendChild(toastStack);
    device.appendChild(h('<div class="home-indicator" aria-hidden="true"></div>'));
    body.insertBefore(device, body.firstChild);
    if (rest.length) $("[data-more]", nav).addEventListener("click", function () { openMore(rest, this); });

    var how = ss("pm-ph-nav"); try { sessionStorage.removeItem("pm-ph-nav"); } catch (e) { /* nada */ }
    if (how) scroll.classList.add(how === "push" ? "nav-push" : "nav-fade");
    scroll.addEventListener("scroll", function () { var on = scroll.scrollTop > 44; compact.classList.toggle("is-in", on); scroll.classList.toggle("has-compact", on); }, { passive: true });
    if (denied) noPermission(sec, title.toLowerCase(), body.dataset.perm);
    paint(device);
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
    go: go, titleOf: titleOf, sheet: sheet, page: page, menu: menu, dialog: dialog, drawer: drawer, popover: popover,
    toast: toast, busy: busy, help: help, addState: addState, setCount: setCount, decorate: paint, vibrate: vibrate,
    placeInk: function () { placeInk(true); }, top: top, denied: false, phone: true,
    ready: function (fn) { if (Mock.started) { if (!Mock.denied) fn(); } else readyFns.push(fn); }
  };
  function start() {
    Mock.denied = buildFrame();
    paintThemeButtons();
    if ($(".ph-tabs")) {
      placeInk();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { placeInk(true); });
      if (window.ResizeObserver) { var ro = new ResizeObserver(function () { placeInk(true); }); ro.observe($(".ph-tabs .strip")); $$(".ph-tab").forEach(function (t) { ro.observe(t); }); }
    }
    statesPanel();
    new MutationObserver(function (ms) { ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1) paint(n.parentNode || n); }); }); }).observe(body, { childList: true, subtree: true });
    Mock.started = true;
    if (!Mock.denied) { readyFns.forEach(function (fn) { fn(); }); document.dispatchEvent(new CustomEvent("mock:ready")); }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
