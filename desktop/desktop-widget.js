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
  `;
  document.head.appendChild(style);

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
      { label: "Tamaño" },
      ...sizes.map(([label, width, height]) => [
        `↔️ ${label} (${width}×${height})`,
        nearestSize === label ? "✓" : "",
        () => win.setSize(new T.window.LogicalSize(width, height)).catch(() => {}),
      ]),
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
    menu.style.top = Math.max(6, Math.min(e.clientY, innerHeight - 430)) + "px";
  });
  document.addEventListener("mousedown", (e) => {
    if (!menu.hidden && !e.target.closest("#cp-menu")) menu.hidden = true;
  });
})();
