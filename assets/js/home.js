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
    ["o", "Finished Load Kernel Modules.", 12],
    ["o", "Finished Apply Kernel Variables.", 9],
    ["o", "Mounted Huge Pages File System.", 7],
    ["o", "Mounted POSIX Message Queue File System.", 7],
    ["o", "Mounted Kernel Debug File System.", 7],
    ["o", "Mounted Kernel Trace File System.", 7],
    ["o", "Finished Create List of Static Device Nodes.", 9],
    ["o", "Finished Load Kernel Module configfs.", 7],
    ["o", "Finished Load Kernel Module drm.", 7],
    ["o", "Finished Load Kernel Module fuse.", 7],
    ["o", "Mounted FUSE Control File System.", 7],
    ["o", "Started Journal Service.", 23],
    ["p", "Starting Flush Journal to Persistent Storage...", 6],
    ["o", "Finished Flush Journal to Persistent Storage.", 18],
    ["p", "Starting Create System Users...", 6],
    ["o", "Finished Create System Users.", 12],
    ["p", "Starting Create Static Device Nodes in /dev...", 6],
    ["o", "Finished Create Static Device Nodes in /dev.", 12],
    ["o", "Started Rule-based Manager for Device Events and Files.", 18],
    ["o", "Finished Coldplug All udev Devices.", 41],
    ["o", "Reached target Local File Systems (Pre).", 7],
    ["o", "Mounted /boot/efi.", 9],
    ["o", "Reached target Local File Systems.", 9],
    ["o", "Finished Set Up Additional Binary Formats.", 9],
    ["o", "Finished Create Volatile Files and Directories.", 12],
    ["p", "Starting Network Time Synchronization...", 6],
    ["p", "Starting Record System Boot/Shutdown in UTMP...", 6],
    ["o", "Finished Record System Boot/Shutdown in UTMP.", 9],
    ["o", "Started Network Time Synchronization.", 15],
    ["o", "Reached target System Time Set.", 7],
    ["o", "Reached target System Initialization.", 9],
    ["o", "Started Daily apt download activities.", 7],
    ["o", "Started Daily apt upgrade and clean activities.", 7],
    ["o", "Started Daily dpkg database backup timer.", 7],
    ["o", "Started Periodic ext4 Online Metadata Check for All Filesystems.", 7],
    ["o", "Started Daily Cleanup of Temporary Directories.", 7],
    ["o", "Reached target Path Units.", 6],
    ["o", "Reached target Timer Units.", 6],
    ["o", "Listening on D-Bus System Message Bus Socket.", 7],
    ["o", "Reached target Socket Units.", 6],
    ["o", "Reached target Basic System.", 9],
    ["o", "Started D-Bus System Message Bus.", 12],
    ["o", "Started Regular background program processing daemon.", 9],
    ["p", "Starting Network Name Resolution...", 6],
    ["o", "Started Network Name Resolution.", 18],
    ["o", "Reached target Network.", 18],
    ["p", "Starting Login Service...", 6],
    ["o", "Started Login Service.", 47],
    ["o", "Started Unattended Upgrades Shutdown.", 12],
    ["p", "Starting OpenBSD Secure Shell server...", 6],
    ["o", "Started OpenBSD Secure Shell server.", 58],
    ["o", "Reached target Multi-User System.", 12],
    ["o", "Reached target Graphical Interface.", 9],
    ["p", "Starting Record Runlevel Change in UTMP...", 6],
    ["o", "Finished Record Runlevel Change in UTMP.", 35],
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

    // the console scrolls inside a fixed-height box, so lines moving up are scrolling, not layout shifts;
    // the bottom gap keeps the login prompt off the edge of the viewport
    const gap = Math.max(90, Math.round(innerHeight * 0.165));
    box.style.height = `${Math.max(120, innerHeight - gap - box.getBoundingClientRect().top)}px`;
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
