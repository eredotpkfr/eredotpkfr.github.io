(() => {
  const doc = document;
  const root = doc.documentElement;
  const bar = doc.querySelector(".tmux");
  const msg = bar.querySelector(".t-msg");
  const motion = window.eredot.motion;
  const isHome = !!doc.querySelector(".term:not(.static)");
  const themes = window.eredot.themes;
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const pad = (n) => String(n).padStart(2, "0");
  const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

  async function type(cmd, text, min, spread, cap = Infinity, abort = () => false) {
    const out = doc.createTextNode("");
    cmd.replaceChildren(out);
    for (const ch of text) {
      if (abort()) { cmd.textContent = text; return; }
      out.appendData(ch);
      await sleep(Math.min(min + Math.random() * spread, cap));
    }
  }

  function go(href) {
    doc.body.classList.add("leaving");
    location.href = href;
  }

  Object.assign(window.eredot, { sleep, type, go });

  const currentTheme = () => root.getAttribute("data-theme") || themes[0].id;

  function setTheme(id, persist = true, preview = false) {
    const theme = themes.find((t) => t.id === id);
    if (!theme) return;
    if (theme === themes[0]) root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", id);
    if (!preview) {
      doc.querySelector('meta[name="theme-color"]').content = theme.bg;
      window.eredot.icon(theme);
    }
    if (persist) try { localStorage.setItem("theme", id); } catch (e) {}
  }

  function flash(text, ms = 1800) {
    bar.setAttribute("data-busy", "");
    msg.textContent = text;
    clearTimeout(flash.timer);
    flash.timer = setTimeout(() => { msg.textContent = ""; bar.removeAttribute("data-busy"); }, ms);
  }

  // Status bar: clock, scroll position, link under the pointer
  const clock = bar.querySelector(".t-clock");
  const pos = bar.querySelector(".t-pos");

  function tick() {
    const d = new Date();
    clock.firstChild.textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    clock.lastChild.textContent = ` ${pad(d.getDate())}-${MONTHS[d.getMonth()]}-${String(d.getFullYear()).slice(2)}`;
  }
  tick();
  setInterval(tick, 20000);

  function place() {
    const max = root.scrollHeight - innerHeight;
    if (max <= 0) { pos.textContent = "All"; return; }
    const pct = Math.round(scrollY / max * 100);
    pos.textContent = pct <= 0 ? "Top" : pct >= 99 ? "Bot" : `${pct}%`;
  }
  place();
  let queued = false;
  addEventListener("scroll", () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; place(); });
  }, { passive: true });
  addEventListener("resize", place);

  // tmux window list: every page visited in this session is a window
  const win = bar.querySelector(".t-win");
  const here = location.pathname;
  const winName = (doc.body.dataset.win || "bash").replace(/^(.{15}).+$/, "$1…");
  let wins = [{ p: here, n: winName }];
  let prev = "";

  try {
    const saved = JSON.parse(sessionStorage.getItem("tmux") || "{}");
    wins = Array.isArray(saved.wins) ? saved.wins : [];
    prev = saved.cur && saved.cur !== here ? saved.cur : saved.prev || "";
    if (!wins.some((w) => w.p === here)) wins.push({ p: here, n: winName });
    while (wins.length > 6) wins.splice(wins.findIndex((w) => w.p !== here), 1);
    sessionStorage.setItem("tmux", JSON.stringify({ wins, cur: here, prev }));
  } catch (e) {}

  let fitted = "";
  function paintWins(measure = true) {
    if (msg.firstChild) return;
    if (!measure && fitted) { win.textContent = fitted; return; }
    let from = 0;
    const draw = () => {
      win.textContent = wins
        .map((w, i) => (i < from ? "" : `${i}:${w.n}${w.p === here ? "*" : w.p === prev ? "-" : ""}`))
        .filter(Boolean)
        .join(" ");
    };
    draw();
    while (from < wins.length - 1 && wins[from].p !== here && win.scrollWidth > win.clientWidth) {
      from++;
      draw();
    }
    fitted = win.textContent;
  }
  paintWins();
  // the list is hidden while a message shows; restore the last fitted text without measuring again
  new MutationObserver(() => paintWins(false)).observe(msg, { childList: true });
  addEventListener("resize", () => paintWins());
  addEventListener("pageshow", (e) => { if (e.persisted) paintWins(); });

  // Cursor goes hollow when the window loses focus, like a real terminal
  const focus = () => root.classList.toggle("blurred", !doc.hasFocus());
  addEventListener("focus", focus);
  addEventListener("blur", focus);
  focus();

  const linkOf = (e) => e.target.closest && e.target.closest("a[href]");
  const hint = (on) => (e) => {
    if (bar.hasAttribute("data-busy")) return;
    const a = linkOf(e);
    if (!a || (!on && e.relatedTarget && a.contains(e.relatedTarget))) return;
    const text = on ? `-> ${a.href}` : "";
    if (msg.textContent !== text) msg.textContent = text;
  };
  ["mouseover", "focusin"].forEach((ev) => doc.addEventListener(ev, hint(true)));
  ["mouseout", "focusout"].forEach((ev) => doc.addEventListener(ev, hint(false)));

  // Elapsed time since a date, computed in the visitor's browser
  doc.querySelectorAll("[data-since]").forEach((el) => {
    const since = new Date(el.dataset.since);
    if (isNaN(since)) return;
    const now = new Date();
    let months = (now.getFullYear() - since.getFullYear()) * 12 + now.getMonth() - since.getMonth();
    if (now.getDate() < since.getDate()) months--;
    const y = Math.floor(Math.max(months, 0) / 12);
    const m = Math.max(months, 0) % 12;
    el.textContent = el.dataset.fmt === "y" ? y : `${plural(y, "year")}, ${plural(m, "month")}`;
  });

  // Prefetch pages the pointer is heading to
  if (!(navigator.connection && navigator.connection.saveData)) {
    const seen = new Set();
    const prefetch = (e) => {
      const a = linkOf(e);
      if (!a || a.origin !== location.origin || a.pathname === location.pathname || seen.has(a.pathname)) return;
      seen.add(a.pathname);
      const l = doc.createElement("link");
      l.rel = "prefetch";
      l.href = a.href;
      doc.head.appendChild(l);
    };
    ["mouseover", "touchstart", "focusin"].forEach((ev) => doc.addEventListener(ev, prefetch, { passive: true }));
    doc.addEventListener("click", prefetch, true);
  }

  // Page transitions: menu links type their command first
  let typing = false;

  doc.addEventListener("click", async (e) => {
    const a = linkOf(e);
    if (motion.off || !a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if ((a.target && a.target !== "_self") || a.origin !== location.origin || a.hasAttribute("download")) return;
    if (/\.(?!html?$)[a-z0-9]+$/i.test(a.pathname)) return;
    if (a.pathname === location.pathname && a.search === location.search) return;
    e.preventDefault();

    if (!a.closest(".menu ul, .ps1")) {
      doc.body.classList.add("leaving");
      setTimeout(() => { location.href = a.href; }, 120);
      return;
    }
    if (typing) return;
    typing = true;

    const cmd = doc.querySelector(".term .final .cmd") || doc.querySelector(".ps1-cmd");
    const cursor = doc.querySelector(".cursor") || doc.createElement("span");
    cursor.className = "cursor typing";
    cmd.after(cursor);
    if (a.pathname !== "/") try { sessionStorage.setItem("cd", a.pathname); } catch (err) {}
    await type(cmd, `cd ${a.classList.contains("ps1") ? "~/" : a.textContent.trim()}`, 22, 26);
    await sleep(140);
    go(a.href);
  });

  addEventListener("pageshow", (e) => {
    doc.body.classList.remove("leaving");
    if (!e.persisted) return;
    const slot = doc.querySelector(".ps1-cmd");
    if (!slot) return;
    slot.textContent = "";
    if (slot.nextElementSibling?.classList.contains("cursor")) slot.nextElementSibling.remove();
  });

  // Page headers type their command(s) after arriving from the menu or listing
  const heads = [...doc.querySelectorAll(".post-head .cmd")];
  if (heads.length && root.classList.contains("cd-in")) {
    const done = () => root.classList.remove("cd-in", "cd-1");
    try { sessionStorage.removeItem("cd"); } catch (e) {}
    setTimeout(done, 4000);
    let skipped = false;
    ["keydown", "pointerdown"].forEach((ev) => addEventListener(ev, () => { skipped = true; }, { once: true }));
    (async () => {
      for (const [i, head] of heads.entries()) {
        const cursor = doc.createElement("span");
        cursor.className = "cursor typing";
        head.textContent = "";
        head.after(cursor);
        await type(head, head.dataset.text, 18, 24, Infinity, () => skipped);
        await sleep(skipped ? 0 : 140);
        cursor.remove();
        if (!i) root.classList.add("cd-1");
      }
      done();
    })();
  }

  // Fenced blocks (```lang) get the same markup as {% highlight %} blocks
  doc.querySelectorAll("div.highlighter-rouge").forEach((div) => {
    const code = div.querySelector("pre code");
    if (!code) return;
    const lang = div.className.match(/language-(\S+)/)?.[1];
    if (lang && lang !== "plaintext") code.dataset.lang = lang;
    const fig = doc.createElement("figure");
    fig.className = "highlight";
    fig.appendChild(doc.createElement("pre")).appendChild(code);
    div.replaceWith(fig);
  });

  // Code blocks: language tag, copy button, fold when long
  const FOLD_AT = 28;
  const FOLD_TO = 20;
  doc.querySelectorAll("figure.highlight").forEach((fig) => {
    const lang = fig.querySelector("code[data-lang]")?.dataset.lang || "";
    const shell = /^(bash|sh|shell|shell-session|console|zsh)$/.test(lang);
    const codeEl = fig.querySelector("td.code pre") || fig.querySelector("pre code");

    if (shell) {
      fig.querySelectorAll("span.nv").forEach((el) => {
        const prev = el.previousSibling;
        if (el.textContent === "$ " && (!prev || (prev.nodeType === 3 && /\n$/.test(prev.textContent)))) el.classList.add("ps");
      });
    }

    const tools = doc.createElement("div");
    tools.className = "code-tools";
    if (lang) tools.appendChild(Object.assign(doc.createElement("span"), { textContent: lang }));
    const copy = doc.createElement("button");
    copy.type = "button";
    copy.textContent = "[copy]";
    copy.addEventListener("click", async () => {
      let text = codeEl.textContent.replace(/\n$/, "");
      if (shell) text = text.replace(/^\$ /gm, "");
      try {
        if (navigator.clipboard) await navigator.clipboard.writeText(text);
        else {
          const ta = Object.assign(doc.createElement("textarea"), { value: text });
          doc.body.appendChild(ta);
          ta.select();
          doc.execCommand("copy");
          ta.remove();
        }
        copy.textContent = "[copied]";
        setTimeout(() => { copy.textContent = "[copy]"; }, 1400);
      } catch (e) {}
    });
    const file = codeEl.dataset.download || fig.querySelector("code[data-download]")?.dataset.download;
    if (file) tools.appendChild(Object.assign(doc.createElement("a"), { href: file, textContent: "[download]", download: file.split("/").pop() }));
    tools.appendChild(copy);
    fig.prepend(tools);

    const lines = codeEl.textContent.replace(/\n$/, "").split("\n").length;
    const outer = fig.querySelector(":scope > pre");
    if (!shell && lang !== "pgp" && outer) {
      const nums = doc.createElement("span");
      nums.className = "lineno";
      nums.setAttribute("aria-hidden", "true");
      nums.textContent = Array.from({ length: lines }, (_, i) => i + 1).join("\n");
      outer.classList.add("numbered");
      outer.prepend(nums);
    }
    if (lines <= FOLD_AT || !outer) return;
    const lh = parseFloat(getComputedStyle(codeEl).lineHeight) || 23;
    fig.style.setProperty("--collapsed-h", `${Math.round(lh * FOLD_TO + 20)}px`);
    fig.classList.add("is-collapsed");
    const more = doc.createElement("button");
    more.type = "button";
    more.className = "code-more";
    const rest = `[+${lines - FOLD_TO} more lines]`;
    more.textContent = rest;
    more.addEventListener("click", () => {
      more.textContent = fig.classList.toggle("is-collapsed") ? rest : "[collapse]";
    });
    fig.appendChild(more);
  });

  // Heading links
  doc.querySelectorAll(".post-body :is(h1, h2, h3)[id]").forEach((h) => {
    const a = doc.createElement("a");
    a.className = "anchor";
    a.href = `#${h.id}`;
    a.textContent = "[link]";
    a.setAttribute("aria-label", "Copy link to this section");
    a.addEventListener("click", (e) => {
      e.preventDefault();
      navigator.clipboard?.writeText(`${location.origin}${location.pathname}#${h.id}`).catch(() => {});
      history.replaceState(null, "", `#${h.id}`);
      a.textContent = "[copied]";
      setTimeout(() => { a.textContent = "[link]"; }, 1400);
    });
    h.appendChild(a);
  });

  // Theme picker in the status bar
  const themeBtn = bar.querySelector(".t-theme");
  const menu = doc.createElement("div");
  menu.className = "theme-menu";
  menu.innerHTML = '<div class="tm-title">theme</div>';
  const list = menu.appendChild(Object.assign(doc.createElement("div"), { role: "listbox" }));
  list.setAttribute("aria-label", "Theme");
  const options = themes.map((t) => {
    const b = doc.createElement("button");
    b.type = "button";
    b.setAttribute("role", "option");
    b.innerHTML = `<span class="tm-mark">&gt;</span><span>${t.id}</span><span class="tm-sw" style="color:${t.sw}">■</span>`;
    list.appendChild(b);
    return b;
  });

  // Animations switch, kept in the same menu as the theme
  menu.insertAdjacentHTML("beforeend", '<div class="tm-title tm-sep">motion</div>');
  const motionBtn = menu.appendChild(Object.assign(doc.createElement("button"), { type: "button", className: "tm-motion" }));
  motionBtn.setAttribute("role", "switch");
  const paintMotion = () => {
    motionBtn.setAttribute("aria-checked", !motion.off);
    motionBtn.innerHTML = `<span class="tm-mark">${motion.off ? "[ ]" : "[x]"}</span><span>animations</span>`;
  };

  function toggleMotion() {
    motion.off = !motion.off;
    root.classList.toggle("no-motion", motion.off);
    try { localStorage.setItem("motion", motion.off ? "off" : "on"); } catch (e) {}
    paintMotion();
    flash(`animations ${motion.off ? "off" : "on"}`);
  }

  paintMotion();
  motionBtn.addEventListener("click", (e) => { e.stopPropagation(); toggleMotion(); });
  // hovering the switch drops the theme preview, so only one row looks highlighted
  motionBtn.addEventListener("mouseenter", () => {
    if (!picking) return;
    index = themes.findIndex((t) => t.id === original);
    options.forEach((b) => { b.classList.remove("sel"); b.setAttribute("aria-selected", "false"); });
    setTheme(original, false, true);
  });
  doc.body.appendChild(menu);

  let picking = false;
  let index = 0;
  let original = "";

  function highlight(i, scroll = true) {
    index = (i + themes.length) % themes.length;
    options.forEach((b, n) => {
      b.classList.toggle("sel", n === index);
      b.setAttribute("aria-selected", n === index);
    });
    if (scroll) options[index].scrollIntoView({ block: "nearest" });
    setTheme(themes[index].id, false, true);
  }

  function openMenu() {
    picking = true;
    original = currentTheme();
    menu.classList.add("open");
    themeBtn.setAttribute("aria-expanded", "true");
    highlight(themes.findIndex((t) => t.id === original));
  }

  function closeMenu(commit) {
    picking = false;
    menu.classList.remove("open");
    themeBtn.setAttribute("aria-expanded", "false");
    setTheme(commit ? themes[index].id : original, commit);
    paintButton();
  }

  const paintButton = () => { themeBtn.textContent = `[${currentTheme()}]`; };
  paintButton();

  themeBtn.addEventListener("click", (e) => { e.stopPropagation(); picking ? closeMenu(false) : openMenu(); });
  options.forEach((b, n) => {
    b.addEventListener("mouseenter", () => picking && highlight(n, false));
    b.addEventListener("click", (e) => { e.stopPropagation(); highlight(n, false); closeMenu(true); });
  });
  doc.addEventListener("click", (e) => { if (picking && !menu.contains(e.target)) closeMenu(false); });

  // Keyboard: help overlay, search, vim-style scrolling
  const help = doc.createElement("div");
  help.className = "help";
  help.setAttribute("role", "dialog");
  help.setAttribute("aria-label", "Keyboard shortcuts");
  const host = doc.body.dataset.host || "";
  const gap = 52 - 14 - host.length;
  const title = `HELP(1)${" ".repeat(gap >> 1)}${host}${" ".repeat(gap - (gap >> 1))}HELP(1)`;
  help.innerHTML = `<pre>${title}\n\n<span class="k">KEYS</span>
  j / k        scroll down / up
  gg / G       top / bottom
  /            search (home: filter projects)
  q            back to ~/
  [theme]      pick a theme (status bar)
  Alt+Shift+A  toggle animations
  ?            this help
  Esc          close

<span class="d">press Esc to close</span></pre>`;
  doc.body.appendChild(help);
  help.addEventListener("click", (e) => { if (e.target === help) help.classList.remove("open"); });

  let searching = false;
  let query = "";

  function paintSearch() {
    msg.textContent = `/${query}`;
    const c = doc.createElement("span");
    c.className = "cursor";
    msg.appendChild(c);
  }

  function endSearch() {
    searching = false;
    bar.removeAttribute("data-busy");
    msg.textContent = "";
  }

  function applySearch() {
    const q = query.trim().toLowerCase();
    endSearch();
    if (isHome) {
      const items = doc.querySelectorAll(".post-list li");
      let hits = 0;
      items.forEach((li) => {
        const hit = !q || li.textContent.toLowerCase().includes(q);
        li.classList.toggle("dim", !hit);
        if (hit) hits++;
      });
      if (q) flash(`/${q}  [${hits}/${items.length}]`, 2400);
    } else if (q && !(window.find && window.find(q, false, false, true, false, false, false))) {
      flash(`E486: Pattern not found: ${q}`, 2400);
    }
  }

  let lastG = 0;

  doc.addEventListener("keydown", (e) => {
    const t = e.target;
    const typingInField = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);

    if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && e.code === "KeyA") { e.preventDefault(); toggleMotion(); return; }

    if (picking) {
      if (e.key === "Escape") closeMenu(false);
      else if (e.key === "Enter") { e.preventDefault(); closeMenu(true); }
      else if (e.key === "ArrowDown" || e.key === "j") { e.preventDefault(); highlight(index + 1); }
      else if (e.key === "ArrowUp" || e.key === "k") { e.preventDefault(); highlight(index - 1); }
      return;
    }

    if (e.key === "Escape") {
      if (help.classList.contains("open")) help.classList.remove("open");
      else if (searching) endSearch();
      else if (isHome) doc.querySelectorAll(".post-list li.dim").forEach((li) => li.classList.remove("dim"));
      return;
    }

    if (searching) {
      e.preventDefault();
      if (e.key === "Enter") applySearch();
      else if (e.key === "Backspace") { query = query.slice(0, -1); paintSearch(); }
      else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) { query += e.key; paintSearch(); }
      return;
    }

    if (typingInField || e.ctrlKey || e.metaKey || e.altKey) return;

    if (e.key === "?") { e.preventDefault(); help.classList.add("open"); return; }
    if (e.key === "/") {
      e.preventDefault();
      searching = true;
      query = "";
      bar.setAttribute("data-busy", "");
      paintSearch();
      return;
    }
    if (isHome) return;

    if (e.key === "j") scrollBy(0, 64);
    else if (e.key === "k") scrollBy(0, -64);
    else if (e.key === "G") scrollTo(0, root.scrollHeight);
    else if (e.key === "g") {
      const now = Date.now();
      if (now - lastG < 500) { scrollTo(0, 0); lastG = 0; } else lastG = now;
    } else if (e.key === "q") {
      (doc.querySelector('.menu ul a[href="/"]') || doc.querySelector(".menu ul a"))?.click();
    }
  });
})();
