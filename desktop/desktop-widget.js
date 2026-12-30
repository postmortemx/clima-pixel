// Capa de escritorio (solo dentro de Tauri): arrastre, menú contextual y ajustes.
(function () {
  const T = window.__TAURI__;
  if (!T) return;
  const win = T.window.getCurrentWindow();
  const invoke = T.core.invoke;

  const style = document.createElement("style");
  style.textContent = `
    html, body { background: transparent !important; }
    body { padding: 6px !important; }
    .app-shell { max-width: none !important; }
    #cp-menu { position: fixed; z-index: 9999; min-width: 240px; padding: 6px;
      background: rgba(16,25,41,.97); border: 1px solid #2b3d5c; border-radius: 12px;
      box-shadow: 0 12px 32px rgba(0,0,0,.5); font-family: inherit; }
    #cp-menu button { display: flex; justify-content: space-between; width: 100%;
      padding: 8px 11px; border: 0; border-radius: 8px; background: transparent;
      color: #eef3fa; font-size: 14px; cursor: pointer; text-align: left; }
    #cp-menu button:hover { background: #1d2c46; }
    #cp-menu .cp-check { color: #e0b95f; }
    #cp-menu .cp-label { padding: 7px 11px 3px; color: #8ea3c1;
      font-size: 12px; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; }
    #cp-menu { max-height: calc(100vh - 12px); overflow-y: auto; }
    body.cp-compact { overflow: hidden; min-height: 0; }
    body.cp-compact .hero-location { font-size: 18px; white-space: nowrap; }
    body.cp-compact .hero-date { display: none; }
    body.cp-compact .app-shell > :not(.hero-card) { display: none !important; }
    body.cp-compact .hero-card { width: min(100%, calc((100vh - 12px) * 128 / 158)); margin: 0 auto; }
  `;
  document.head.appendChild(style);

  // Modo compacto: solo la casa. Se recuerda entre arranques.
  const COMPACT_KEY = "climaPixelCompact";
  const FULL_KEY = "climaPixelFullSize";
  const isCompact = () => document.body.classList.contains("cp-compact");
  const compactHeight = (width) => Math.round((width - 12) * 158 / 128) + 12;
  const read = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch (_) { return null; } };
  const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) {} };
  const resize = (width, height) => win.setSize(new T.window.LogicalSize(width, height)).catch(() => {});

  async function setCompact(on) {
    const size = await currentLogicalSize();
    if (on) write(FULL_KEY, size);
    document.body.classList.toggle("cp-compact", on);
    window.scrollTo(0, 0);
    write(COMPACT_KEY, on);
    if (on) {
      const width = Math.min(Math.round(size.width), 300);
      await resize(width, compactHeight(width));
    } else {
      const full = read(FULL_KEY);
      await resize(full?.width || 340, Math.max(full?.height || 620, 520));
    }
    window.dispatchEvent(new Event("resize"));
  }
  if (read(COMPACT_KEY) === true) document.body.classList.add("cp-compact");

  // Arrastrar desde la escena (sin pelear con botones ni el slider de horas).
  document.addEventListener("mousedown", (e) => {
    if (e.button !== 0) return;
    if (e.target.closest("button, input, a, .timeline-zone, .sheet-backdrop, #cp-menu")) return;
    if (e.target.closest(".hero-card")) win.startDragging().catch(() => {});
  });

  const sizes = [
    ["Chico", 300, 540],
    ["Mediano", 340, 620],
    ["Grande", 440, 800],
  ];
  const menu = document.createElement("div");
  menu.id = "cp-menu";
  menu.hidden = true;
  document.body.appendChild(menu);

  async function currentLogicalSize() {
    try {
      const [size, scale] = await Promise.all([win.innerSize(), win.scaleFactor()]);
      return { width: size.width / scale, height: size.height / scale };
    } catch (_) {
      return { width: innerWidth, height: innerHeight };
    }
  }

  async function renderMenu() {
    let alwaysOnTop = false;
    let autostart = false;
    try {
      [alwaysOnTop, autostart] = await invoke("get_widget_state");
    } catch (_) {
      try { autostart = await invoke("plugin:autostart|is_enabled"); } catch (_) {}
    }
    const currentSize = await currentLogicalSize();
    const nearestSize = sizes.reduce((best, size) => {
      const distance = Math.abs(size[1] - currentSize.width) + Math.abs(size[2] - currentSize.height);
      return distance < best.distance ? { label: size[0], distance } : best;
    }, { label: "", distance: Infinity }).label;

    menu.innerHTML = "";
    const items = [
      ["📍 Cambiar zona", "", () => document.getElementById("locationBtn")?.click()],
      ["🏠 Modo compacto", isCompact() ? "✓" : "", () => setCompact(!isCompact())],
      { label: "Tamaño" },
      ...sizes.map(([label, width, fullHeight]) => {
        const height = isCompact() ? compactHeight(width) : fullHeight;
        return [
          `↔️ ${label} (${width}×${height})`,
          (isCompact() ? Math.abs(currentSize.width - width) < 5 : nearestSize === label) ? "✓" : "",
          () => resize(width, height),
        ];
      }),
      ["📌 Siempre encima", alwaysOnTop ? "✓" : "", async () => {
        try {
          await invoke("set_always_on_top", { enabled: !alwaysOnTop });
        } catch (_) {
          await win.setAlwaysOnTop(!alwaysOnTop).catch(() => {});
        }
      }],
      ["🚀 Abrir al encender la PC", autostart ? "✓" : "", async () => {
        try {
          await invoke("set_autostart", { enabled: !autostart });
        } catch (_) {
          try { await invoke(autostart ? "plugin:autostart|disable" : "plugin:autostart|enable"); } catch (_) {}
        }
      }],
      ["🔽 Minimizar a la bandeja", "", async () => {
        try { await invoke("hide_to_tray"); } catch (_) { await win.hide().catch(() => {}); }
      }],
      ["✖ Salir de verdad", "", async () => {
        try { await invoke("exit_app"); } catch (_) { await win.close().catch(() => {}); }
      }],
    ];

    for (const item of items) {
      if (!Array.isArray(item)) {
        const label = document.createElement("div");
        label.className = "cp-label";
        label.textContent = item.label;
        menu.appendChild(label);
        continue;
      }
      const [label, check, fn] = item;
      const b = document.createElement("button");
      b.innerHTML = `<span>${label}</span><span class="cp-check">${check}</span>`;
      b.onclick = async () => { menu.hidden = true; await fn(); };
      menu.appendChild(b);
    }
  }

  document.addEventListener("contextmenu", async (e) => {
    e.preventDefault();
    await renderMenu();
    menu.hidden = false;
    menu.style.left = Math.max(6, Math.min(e.clientX, innerWidth - 258)) + "px";
    menu.style.top = Math.max(6, Math.min(e.clientY, innerHeight - menu.offsetHeight - 6)) + "px";
  });
  document.addEventListener("mousedown", (e) => {
    if (!menu.hidden && !e.target.closest("#cp-menu")) menu.hidden = true;
  });
})();
