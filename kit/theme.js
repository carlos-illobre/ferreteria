/* =========================================================================
   pancake-mockup · el modo (claro u oscuro) y la paleta
   Cargalo en el <head>, ANTES de las hojas de estilo, para que la página se
   pinte ya en su modo y no titile:
     <script src="…/kit/theme.js"></script>
   El modo:
     - de entrada, como el dispositivo (prefers-color-scheme); si el dispositivo
       cambia y nadie eligió, la página cambia con él;
     - lo elegido con el sol y la luna se recuerda en localStorage «pm-theme»;
     - ?theme=dark o ?theme=light lo fuerzan para esa vista, sin guardarlo
       (lo usan las capturas).
   La paleta:
     - la de arranque es Lavanda (lavender: tokens.css y theme-dark.css, sin archivo propio);
     - ?palette=<id> la elige y la recuerda en localStorage «pm-palette»;
       ?palette=lavender vuelve a Lavanda; «pancake» y «current», sus nombres
       viejos, valen igual (en la dirección, guardados y en data-palette-*);
     - <html data-palette-default="clay"> fija la del proyecto, si no se eligió otra;
     - <html data-palette-list="lavender:Lavanda,clay:Arcilla,mia:La mía"> cambia la
       lista que ofrecen el panel «Estados» y la muestra de colores (una paleta
       propia: palettes/mia.css).
     Pone html[data-palette="<id>"] y agrega <link id="pm-palette"> a palettes/<id>.css.
   Los dos cambian con un fundido (View Transitions, solo opacidad); la paleta,
   después de que cargó su archivo. Sin animación con prefers-reduced-motion,
   body.motion-off o sin View Transitions. Si el modo y la paleta cambian a la
   vez, el segundo cambio espera a que termine el primer fundido: ninguno se
   corta ni deja un error en la consola.
   La muestra de colores: MockPalette.mount(el) arma en el elemento las
   tarjetitas para elegir paleta (.palette-pick > .pal-sw; components.md).
   API: window.MockTheme { get, source, toggle, set } y el evento «themechange»;
        window.MockPalette { list, get, name, set, mount } y el evento «palettechange».
   Todo acceso a localStorage va en try/catch: sin almacenamiento, vale para esa vista.
   ========================================================================= */
(function () {
  "use strict";
  if (window.MockTheme) return;
  var root = document.documentElement;
  var reduced = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  var query = null; try { query = new URLSearchParams(location.search); } catch (e) { query = null; }

  /* ---------------- El fundido, uno a la vez ----------------
     Un startViewTransition nuevo corta al que está corriendo (y su promesa queda
     rechazada en la consola). Por eso los cambios pasan por una fila: si hay un
     fundido en curso, el cambio siguiente espera a que termine; si se juntan
     varios en la espera, van todos en el mismo fundido. */
  var running = false, queue = [];
  function still() { return reduced.matches || !document.startViewTransition || (document.body && document.body.classList.contains("motion-off")); }
  function quiet(p) { if (p && p.catch) p.catch(function () { /* un fundido saltado no es un error */ }); }
  function fade(update) {
    if (running) { queue.push(update); return; }
    if (still()) { update(); return; }
    running = true;
    var t;
    try { t = document.startViewTransition(function () { return update(); }); }
    catch (e) { running = false; update(); return; }
    quiet(t.ready); quiet(t.updateCallbackDone);
    t.finished.then(next, next);
  }
  function next() {
    running = false;
    if (!queue.length) return;
    var all = queue.splice(0);
    fade(function () { return Promise.all(all.map(function (fn) { return fn(); })); });
  }

  /* ---------------- El modo ---------------- */
  var KEY = "pm-theme";
  var media = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  var forced = query ? query.get("theme") : null;
  if (forced !== "dark" && forced !== "light") forced = null;
  function stored() { try { var v = localStorage.getItem(KEY); return v === "dark" || v === "light" ? v : null; } catch (e) { return null; } }
  function store(v) { try { if (v) localStorage.setItem(KEY, v); else localStorage.removeItem(KEY); } catch (e) { /* sin almacenamiento */ } }
  function device() { return media && media.matches ? "dark" : "light"; }
  function current() { return forced || stored() || device(); }
  function paint(v) { root.dataset.theme = v; document.dispatchEvent(new CustomEvent("themechange", { detail: v })); }
  var target = null; // el modo al que se va, aunque el fundido todavía no lo pintó
  function swap(v) {
    if ((target || root.dataset.theme) === v) return;
    target = v;
    fade(function () { target = null; paint(v); });
  }
  window.MockTheme = {
    get: current,
    source: function () { return forced ? "forced" : stored() ? "chosen" : "device"; },
    toggle: function () { forced = null; var v = current() === "dark" ? "light" : "dark"; store(v); swap(v); },
    set: function (v) { forced = null; store(v === "device" ? null : v); swap(current()); }
  };
  paint(current());
  if (media && media.addEventListener) media.addEventListener("change", function () { if (!forced && !stored()) swap(device()); });

  /* ---------------- La paleta ---------------- */
  var PKEY = "pm-palette", BASE = "lavender", ALIAS = { pancake: BASE, current: BASE };
  function canon(v) { v = (v || "").trim(); return ALIAS[v] || v; }
  var LIST = [["lavender", "Lavanda"], ["clay", "Arcilla"], ["steel", "Acero"], ["forest", "Bosque"], ["ferrebress", "Ferrebress"]];
  if (root.dataset.paletteList) {
    LIST = root.dataset.paletteList.split(",").map(function (s) {
      var p = s.split(":"), id = canon(p[0]);
      return [id, (p[1] || (id === BASE ? "Lavanda" : id)).trim()];
    });
  }
  var src = document.currentScript && document.currentScript.src, base = src ? src.replace(/[^\/]*$/, "") : "";
  function valid(v) { v = canon(v); return LIST.some(function (p) { return p[0] === v; }) ? v : null; }
  function pstored() { try { return valid(localStorage.getItem(PKEY)); } catch (e) { return null; } }
  function pstore(v) { try { if (v) localStorage.setItem(PKEY, v); else localStorage.removeItem(PKEY); } catch (e) { /* sin almacenamiento */ } }
  var asked = query ? query.get("palette") : null;
  if (valid(asked)) pstore(valid(asked));
  var chosen = valid(asked) || pstored() || valid(root.dataset.paletteDefault) || BASE;
  // Devuelve una promesa que se cumple cuando cargó el archivo de la paleta (para que el fundido lo espere)
  function ppaint(v) {
    var link = document.getElementById("pm-palette"), ready = null;
    if (v === BASE) { root.removeAttribute("data-palette"); if (link) link.remove(); }
    else {
      var href = base + "palettes/" + v + ".css";
      if (!link) { link = document.createElement("link"); link.id = "pm-palette"; link.rel = "stylesheet"; }
      if (link.getAttribute("href") !== href) {
        var l = link;
        ready = new Promise(function (ok) { l.onload = l.onerror = function () { ok(); }; setTimeout(ok, 800); });
        link.href = href;
      }
      root.dataset.palette = v;
      // al final del <head>: así le gana a las hojas del kit, que tienen la misma especificidad
      (document.head || root).appendChild(link);
    }
    document.dispatchEvent(new CustomEvent("palettechange", { detail: v }));
    return ready;
  }
  function pname(id) { var n = LIST.filter(function (p) { return p[0] === (id || chosen); })[0]; return n ? n[1] : id || chosen; }

  /* ---------------- La muestra de colores ----------------
     Una tarjetita por paleta, con sus colores (fondo, tarjeta, texto, secundario,
     lo elegido y la acción) escritos en kit.css (.pal-sw[data-v]). La elegida lleva
     el anillo y el tilde; al tocar otra, la aplicación cambia en el acto con el fundido.
     Es un grupo de opciones: las flechas pasan de una a otra. */
  var CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function mount(el, opts) {
    if (!el) return null;
    opts = opts || {};
    el.classList.add("palette-pick");
    el.setAttribute("role", "radiogroup");
    if (!el.hasAttribute("aria-label")) el.setAttribute("aria-label", opts.label || "Colores");
    el.innerHTML = LIST.map(function (p) {
      return '<button type="button" role="radio" class="pal-sw" data-v="' + esc(p[0]) + '">' +
        '<span class="pal-mini" aria-hidden="true"><span class="pal-card"><i class="l1"></i><i class="l2"></i><span class="pal-row"><i class="pal-sel"></i><i class="pal-act"></i></span></span><span class="pal-check">' + CHECK + "</span></span>" +
        '<span class="pal-nm">' + esc(p[1]) + "</span></button>";
    }).join("");
    function sync() {
      Array.prototype.forEach.call(el.querySelectorAll(".pal-sw"), function (b) {
        var on = b.dataset.v === chosen;
        b.classList.toggle("is-selected", on); b.setAttribute("aria-checked", on ? "true" : "false"); b.tabIndex = on ? 0 : -1;
      });
    }
    el.addEventListener("click", function (e) { var b = e.target.closest(".pal-sw"); if (b) { window.MockPalette.set(b.dataset.v); b.focus(); } });
    el.addEventListener("keydown", function (e) {
      var b = e.target.closest(".pal-sw"); if (!b) return;
      var d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0; if (!d) return;
      e.preventDefault();
      var all = Array.prototype.slice.call(el.querySelectorAll(".pal-sw")), n = all[(all.indexOf(b) + d + all.length) % all.length];
      window.MockPalette.set(n.dataset.v); n.focus();
    });
    document.addEventListener("palettechange", sync);
    sync();
    return el;
  }

  window.MockPalette = {
    list: LIST,
    get: function () { return chosen; },
    name: pname,
    set: function (v) {
      var next = valid(v) || BASE;
      if (next === chosen) return;
      chosen = next; pstore(chosen);
      fade(function () { return ppaint(next); });
    },
    mount: mount
  };
  ppaint(chosen);
  // Si theme.js se cargó antes que las hojas, el <link> de la paleta se vuelve a poner último
  document.addEventListener("DOMContentLoaded", function () { if (chosen !== BASE) ppaint(chosen); });
})();
