(function () {
  var THEMES = ["green", "amber", "nord", "gruvbox", "rosepine"];
  var SWATCH = { green: "#8ec07c", amber: "#e0a458", nord: "#a3be8c", gruvbox: "#a9b665", rosepine: "#9ccfd8" };
  var isHome = !!document.querySelector(".term:not(.static)");
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var bar = document.querySelector(".tmux");
  var msg = bar && bar.querySelector(".t-msg");

  function currentTheme() { return document.documentElement.getAttribute("data-theme") || "green"; }

  function setTheme(name, keep) {
    if (THEMES.indexOf(name) < 0) return false;
    if (name === "green") document.documentElement.removeAttribute("data-theme");
    else document.documentElement.setAttribute("data-theme", name);
    if (keep !== false) { try { localStorage.setItem("theme", name); } catch (e) {} }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", getComputedStyle(document.documentElement).getPropertyValue("--background-color").trim());
    return true;
  }

  window.eredot = { themes: THEMES, theme: currentTheme, setTheme: setTheme };

  var themeBtn = bar && bar.querySelector(".t-theme");
  var menu = document.createElement("div");
  menu.className = "theme-menu";
  menu.setAttribute("role", "listbox");
  menu.setAttribute("aria-label", "Theme");
  var title = document.createElement("div");
  title.className = "tm-title";
  title.textContent = "theme";
  menu.appendChild(title);
  var opts = THEMES.map(function (name) {
    var b = document.createElement("button");
    b.type = "button";
    b.setAttribute("role", "option");
    var mark = document.createElement("span");
    mark.className = "tm-mark";
    mark.textContent = ">";
    var label = document.createElement("span");
    label.textContent = name;
    var sw = document.createElement("span");
    sw.className = "tm-sw";
    sw.textContent = "\u25a0";
    sw.style.color = SWATCH[name];
    b.appendChild(mark); b.appendChild(label); b.appendChild(sw);
    menu.appendChild(b);
    return b;
  });
  document.body.appendChild(menu);

  var picking = false, idx = 0, original = "green";

  function mark(i) {
    idx = (i + THEMES.length) % THEMES.length;
    opts.forEach(function (b, n) { b.classList.toggle("sel", n === idx); b.setAttribute("aria-selected", n === idx ? "true" : "false"); });
    setTheme(THEMES[idx], false);
  }
  function openMenu() {
    if (picking) return;
    picking = true;
    original = currentTheme();
    menu.classList.add("open");
    themeBtn.setAttribute("aria-expanded", "true");
    mark(THEMES.indexOf(original));
  }
  function closeMenu(commit) {
    if (!picking) return;
    picking = false;
    menu.classList.remove("open");
    themeBtn.setAttribute("aria-expanded", "false");
    setTheme(commit ? THEMES[idx] : original, !!commit);
    if (commit) paintBtn();
  }
  function paintBtn() { if (themeBtn) themeBtn.textContent = "[" + currentTheme() + "]"; }

  if (themeBtn) {
    paintBtn();
    themeBtn.addEventListener("click", function (e) { e.stopPropagation(); picking ? closeMenu(false) : openMenu(); });
    opts.forEach(function (b, n) {
      b.addEventListener("mouseenter", function () { if (picking) mark(n); });
      b.addEventListener("click", function (e) { e.stopPropagation(); mark(n); closeMenu(true); });
    });
    document.addEventListener("click", function (e) { if (picking && !menu.contains(e.target)) closeMenu(false); });
  }

  function flash(text, ms) {
    if (!msg) return;
    bar.setAttribute("data-busy", "");
    msg.textContent = text;
    clearTimeout(flash.t);
    flash.t = setTimeout(function () { msg.textContent = ""; bar.removeAttribute("data-busy"); }, ms || 1800);
  }

  document.querySelectorAll(".post-body h1[id], .post-body h2[id], .post-body h3[id]").forEach(function (h) {
    var a = document.createElement("a");
    a.className = "anchor";
    a.href = "#" + h.id;
    a.textContent = "[link]";
    a.setAttribute("aria-label", "Copy link to this section");
    a.addEventListener("click", function (e) {
      e.preventDefault();
      var url = location.origin + location.pathname + "#" + h.id;
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).catch(function () {});
      history.replaceState(null, "", "#" + h.id);
      a.textContent = "[copied]";
      setTimeout(function () { a.textContent = "[link]"; }, 1400);
    });
    h.appendChild(a);
  });

  var FOLD_AT = 28, FOLD_TO = 20;
  document.querySelectorAll("figure.highlight").forEach(function (fig) {
    var pre = fig.querySelector("td.code pre") || fig.querySelector("pre");
    var outer = fig.querySelector(":scope > pre");
    if (!pre || !outer) return;
    var lines = pre.textContent.replace(/\n$/, "").split("\n").length;
    if (lines <= FOLD_AT) return;

    var lh = parseFloat(getComputedStyle(pre).lineHeight) || 23;
    fig.style.setProperty("--collapsed-h", Math.round(lh * FOLD_TO + 20) + "px");
    fig.classList.add("is-collapsed");

    var more = document.createElement("button");
    more.type = "button";
    more.className = "code-more";
    var rest = lines - FOLD_TO;
    more.textContent = "[+" + rest + " more lines]";
    more.addEventListener("click", function () {
      var folded = fig.classList.toggle("is-collapsed");
      more.textContent = folded ? "[+" + rest + " more lines]" : "[collapse]";
    });
    fig.appendChild(more);
  });

  var help = document.createElement("div");
  help.className = "help";
  help.setAttribute("role", "dialog");
  help.setAttribute("aria-label", "Keyboard shortcuts");
  var pre = document.createElement("pre");
  [
    ["HELP(1)                  eredotpkfr                  HELP(1)\n\n"],
    ["KEYS", "k"], ["\n  j / k      scroll down / up\n  gg / G     top / bottom\n  /          search (home: filter projects)\n  q          back to ~/\n  [theme]    pick a theme (status bar)\n  ?          this help\n  Esc        close\n\n"],
    ["press Esc to close", "d"]
  ].forEach(function (part) {
    var node = part[1] ? document.createElement("span") : document.createDocumentFragment();
    if (part[1]) node.className = part[1];
    node.appendChild(document.createTextNode(part[0]));
    pre.appendChild(node);
  });
  help.appendChild(pre);
  document.body.appendChild(help);
  help.addEventListener("click", function (e) { if (e.target === help) help.classList.remove("open"); });

  var searching = false, buf = "";

  function paintSearch() {
    msg.textContent = "";
    msg.appendChild(document.createTextNode("/" + buf));
    var c = document.createElement("span");
    c.className = "cursor";
    msg.appendChild(c);
  }

  function startSearch() {
    if (!msg) return;
    searching = true;
    buf = "";
    bar.setAttribute("data-busy", "");
    paintSearch();
  }

  function endSearch() {
    searching = false;
    bar.removeAttribute("data-busy");
    msg.textContent = "";
  }

  function applySearch() {
    var q = buf.trim().toLowerCase();
    endSearch();
    if (isHome) {
      var items = document.querySelectorAll(".post-list li");
      var hits = 0;
      items.forEach(function (li) {
        var hit = !q || li.textContent.toLowerCase().indexOf(q) > -1;
        li.classList.toggle("dim", !hit);
        if (hit) hits++;
      });
      if (q) flash("/" + q + "  [" + hits + "/" + items.length + "]", 2400);
    } else if (q) {
      var found = window.find ? window.find(q, false, false, true, false, false, false) : false;
      if (!found) flash("E486: Pattern not found: " + q, 2400);
    }
  }

  var lastG = 0;

  document.addEventListener("keydown", function (e) {
    var t = e.target;
    var typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);

    if (picking) {
      if (e.key === "Escape") { closeMenu(false); }
      else if (e.key === "Enter") { e.preventDefault(); closeMenu(true); }
      else if (e.key === "ArrowDown" || e.key === "j") { e.preventDefault(); mark(idx + 1); }
      else if (e.key === "ArrowUp" || e.key === "k") { e.preventDefault(); mark(idx - 1); }
      return;
    }

    if (e.key === "Escape") {
      if (help.classList.contains("open")) { help.classList.remove("open"); return; }
      if (searching) { endSearch(); return; }
      if (isHome) document.querySelectorAll(".post-list li.dim").forEach(function (li) { li.classList.remove("dim"); });
      return;
    }

    if (searching) {
      e.preventDefault();
      if (e.key === "Enter") applySearch();
      else if (e.key === "Backspace") { buf = buf.slice(0, -1); paintSearch(); }
      else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) { buf += e.key; paintSearch(); }
      return;
    }

    if (typing || e.ctrlKey || e.metaKey || e.altKey) return;

    if (e.key === "?") { e.preventDefault(); help.classList.add("open"); return; }
    if (e.key === "/") { e.preventDefault(); startSearch(); return; }
    if (isHome) return;

    var step = 64;
    if (e.key === "j") { window.scrollBy(0, step); }
    else if (e.key === "k") { window.scrollBy(0, -step); }
    else if (e.key === "G") { window.scrollTo(0, document.documentElement.scrollHeight); }
    else if (e.key === "g") {
      var now = Date.now();
      if (now - lastG < 500) { window.scrollTo(0, 0); lastG = 0; } else { lastG = now; }
    }
    else if (e.key === "q") {
      var home = document.querySelector('.menu ul a[href="/"]') || document.querySelector(".menu ul a");
      if (home) home.click();
    }
  });
})();
