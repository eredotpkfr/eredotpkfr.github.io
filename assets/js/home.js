(() => {
  const term = document.querySelector(".term");
  const { motion, sleep, type, go } = window.eredot;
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
  const restored = nav?.type === "back_forward" || nav?.type === "reload";

  const reveal = (n) => { n.style.visibility = "visible"; };

  function park() {
    finalCmd.after(cursor);
    cursor.classList.remove("typing");
    window.__termReady = true;
  }

  function showAll() {
    document.documentElement.classList.remove("booting");
    nodes.forEach(reveal);
    park();
  }

  let skip = false;
  ["keydown", "pointerdown"].forEach((ev) => addEventListener(ev, () => { skip = true; }, { once: true }));

  // [kind, text, ms]: "o" prints an [ OK ] line, "p" a plain "Starting ..." line
  const LOG = [
    ["o", "Finished Load Kernel Modules.", 25],
    ["o", "Finished Apply Kernel Variables.", 20],
    ["o", "Mounted Kernel Debug File System.", 20],
    ["o", "Started Journal Service.", 45],
    ["o", "Finished Flush Journal to Persistent Storage.", 30],
    ["o", "Started Rule-based Manager for Device Events and Files.", 35],
    ["o", "Finished Coldplug All udev Devices.", 80],
    ["o", "Reached target Local File Systems.", 20],
    ["o", "Finished Create Volatile Files and Directories.", 25],
    ["o", "Started Network Time Synchronization.", 30],
    ["o", "Reached target System Time Synchronized.", 20],
    ["o", "Started Network Name Resolution.", 30],
    ["o", "Reached target Network.", 40],
    ["p", "Starting Login Service...", 15],
    ["o", "Started Login Service.", 90],
    ["o", "Started D-Bus System Message Bus.", 20],
    ["o", "Started Regular background program processing daemon.", 20],
    ["o", "Started Daily apt download activities.", 15],
    ["o", "Started Daily apt upgrade and clean activities.", 15],
    ["o", "Started Unattended Upgrades Shutdown.", 25],
    ["p", "Starting OpenBSD Secure Shell server...", 15],
    ["o", "Started OpenBSD Secure Shell server.", 120],
    ["o", "Reached target Multi-User System.", 25],
    ["o", "Reached target Graphical Interface.", 20],
    ["p", "Starting Record Runlevel Change in UTMP...", 15],
    ["o", "Finished Record Runlevel Change in UTMP.", 80],
  ];

  async function boot() {
    try {
      if (sessionStorage.getItem("booted")) return;
      sessionStorage.setItem("booted", "1");
    } catch (e) {}

    const box = Object.assign(document.createElement("div"), { className: "boot" });
    term.prepend(box);
    document.documentElement.classList.add("booting");
    const pause = (ms, spread = 0.6) => skip ? 0 : sleep(ms * (1 - spread / 2 + Math.random() * spread));

    // the console scrolls inside a fixed-height box, so lines moving up are scrolling, not layout shifts
    box.style.height = `${Math.max(120, innerHeight - 24 - box.getBoundingClientRect().top)}px`;
    const print = (...parts) => {
      const row = document.createElement("div");
      row.append(...parts);
      box.appendChild(row);
      box.scrollTop = box.scrollHeight;
      return row;
    };

    for (const [kind, text, ms] of LOG) {
      if (kind === "o") print("[  ", Object.assign(document.createElement("span"), { className: "ok", textContent: "OK" }), `  ] ${text}`);
      else print(`         ${text}`);
      await pause(ms * 0.6);
    }

    print(" ");
    print(`Ubuntu 24.04.1 LTS ${term.dataset.host} tty1`);
    print(" ");
    await pause(120);
    const login = print(`${term.dataset.host} login: `);
    for (const ch of term.dataset.user) {
      await pause(60);
      login.textContent += ch;
    }
    await pause(120);
    print("Password: ");
    await pause(200);
    box.remove();
    document.documentElement.classList.remove("booting");
  }

  async function play() {
    const nap = (ms) => skip ? 0 : sleep(ms);
    for (const n of nodes) {
      const cmd = n.querySelector(".cmd");
      reveal(n);
      if (!cmd) { await nap(80); continue; }

      const text = cmd.dataset.text;
      cmd.after(cursor);
      if (!text) break;

      cursor.classList.add("typing");
      await nap(250);
      await type(cmd, text, 20, 30, 950 / text.length, () => skip);
      cursor.classList.remove("typing");
      await nap(150);
    }
    park();
  }

  // Clicking a project types the cd before navigating
  let busy = false;
  term.addEventListener("click", async (e) => {
    const a = e.target.closest(".post-list a, .ls-names a");
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || motion.off) return;
    e.preventDefault();
    e.stopPropagation();
    if (busy) return;
    busy = true;

    const dir = (term.hasAttribute("data-home") ? "projects/" : "") + a.textContent.replace(/\/$/, "");
    finalCmd.after(cursor);
    cursor.classList.add("typing");
    await type(finalCmd, `cd ${dir}`, 22, 26);
    await sleep(140);
    try { sessionStorage.setItem("cd", a.pathname); } catch (err) {}
    go(a.href);
  });

  addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    busy = false;
    finalCmd.textContent = "";
    park();
  });

  if (motion.off || restored) {
    showAll();
  } else {
    nodes.forEach((n) => { const cmd = n.querySelector(".cmd"); if (cmd) cmd.textContent = ""; });
    boot().then(play).catch(showAll);
  }
})();
