(() => {
  const term = document.querySelector(".term");
  const { reduced, sleep, type, go } = window.eredot;
  const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const SIX_MONTHS = 15778800;
  const pad = (n) => String(n).padStart(2, "0");

  // ls shows the time for recent files and the year for old ones
  const now = Date.now() / 1000;
  term.querySelectorAll(".ls-date").forEach((el) => {
    const age = now - Number(el.dataset.ts);
    el.textContent = age > SIX_MONTHS || age < 0 ? el.dataset.old : el.dataset.recent;
  });

  // 404: the failed command echoes whatever path was requested
  let wanted = location.pathname.replace(/^\/+|\/+$/g, "").replace(/\.html$/, "") || "requested-page";
  try { wanted = decodeURIComponent(wanted); } catch (e) {}
  term.querySelectorAll(".nf-path").forEach((el) => { el.textContent = wanted; });
  term.querySelectorAll("[data-nf]").forEach((el) => {
    el.dataset.text = el.dataset.nf + wanted;
    el.textContent = el.dataset.text;
  });

  const stamp = document.getElementById("lastlogin");
  if (stamp) {
    let last = null;
    try {
      last = Number(localStorage.getItem("lastlogin"));
      localStorage.setItem("lastlogin", Date.now());
    } catch (e) {}
    const d = last ? new Date(last) : new Date();
    stamp.textContent = `${DAYS[d.getDay()]} ${MONTHS[d.getMonth()]} ${String(d.getDate()).padStart(2, " ")} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())} ${d.getFullYear()}`;
  }

  const nodes = [...term.children];
  const cursor = Object.assign(document.createElement("span"), { className: "cursor" });
  const finalCmd = term.querySelector(".final .cmd");
  const nav = performance.getEntriesByType("navigation")[0];
  const restored = nav?.type === "back_forward";

  const reveal = (n) => { n.style.visibility = "visible"; };

  function park() {
    finalCmd.after(cursor);
    cursor.classList.remove("typing");
    window.__termReady = true;
  }

  function showAll() {
    nodes.forEach(reveal);
    park();
  }

  let skip = false;
  ["keydown", "pointerdown"].forEach((ev) => addEventListener(ev, () => { skip = true; }, { once: true }));

  const UNITS = [
    "Started Network Manager.",
    "Reached target Network is Online.",
    "Started OpenBSD Secure Shell server.",
    "Reached target Multi-User System.",
  ];

  async function boot() {
    try {
      if (sessionStorage.getItem("booted")) return;
      sessionStorage.setItem("booted", "1");
    } catch (e) {}

    const box = Object.assign(document.createElement("div"), { className: "boot" });
    term.prepend(box);
    const pause = (min, spread) => skip ? 0 : sleep(min + Math.random() * spread);

    for (const unit of UNITS) {
      const row = document.createElement("div");
      const ok = Object.assign(document.createElement("span"), { className: "ok", textContent: "OK" });
      row.append("[  ", ok, `  ] ${unit}`);
      box.appendChild(row);
      await pause(110, 90);
    }
    const login = Object.assign(document.createElement("div"), { textContent: `${term.dataset.host} login: ` });
    box.appendChild(login);
    for (const ch of term.dataset.user) {
      await pause(70, 60);
      login.textContent += ch;
    }
    await pause(260, 0);
    box.remove();
  }

  async function play() {
    for (const n of nodes) {
      const cmd = n.querySelector(".cmd");
      reveal(n);
      if (!cmd) { await sleep(90); continue; }

      const text = cmd.dataset.text;
      cmd.after(cursor);
      if (!text) break;

      cursor.classList.add("typing");
      await sleep(325);
      await type(cmd, text, 20, 40, 1175 / text.length);
      cursor.classList.remove("typing");
      await sleep(200);
    }
    park();
  }

  // Clicking a project types the cd before navigating
  let busy = false;
  term.addEventListener("click", async (e) => {
    const a = e.target.closest(".post-list a, .ls-names a");
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || reduced) return;
    e.preventDefault();
    e.stopPropagation();
    if (busy) return;
    busy = true;

    const dir = (term.hasAttribute("data-home") ? "projects/" : "") + a.textContent.replace(/\/$/, "");
    finalCmd.after(cursor);
    cursor.classList.add("typing");
    await type(finalCmd, `cd ${dir}`, 22, 36);
    await sleep(225);
    try { sessionStorage.setItem("cd", a.pathname); } catch (err) {}
    go(a.href);
  });

  addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    busy = false;
    finalCmd.textContent = "";
    park();
  });

  if (reduced || restored) {
    showAll();
  } else {
    nodes.forEach((n) => { const cmd = n.querySelector(".cmd"); if (cmd) cmd.textContent = ""; });
    boot().then(play).catch(showAll);
  }
})();
