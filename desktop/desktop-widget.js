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
    #cp-menu { position: fixed; z-index: 9999; min-width: 230px; padding: 6px;
      background: rgba(16,25,41,.97); border: 1px solid #2b3d5c; border-radius: 12px;
      box-shadow: 0 12px 32px rgba(0,0,0,.5); font-family: inherit; }
    #cp-menu button { display: flex; justify-content: space-between; width: 100%;
      padding: 9px 11px; border: 0; border-radius: 8px; background: transparent;
      color: #eef3fa; font-size: 14px; cursor: pointer; text-align: left; }
    #cp-menu button:hover { background: #1d2c46; }
    #cp-menu .cp-check { color: #e0b95f; }
  `;
  document.head.appendChild(style);

  // Arrastrar desde la escena (sin pelear con botones ni el slider de horas).
  document.addEventListener("mousedown", (e) => {
    if (e.button !== 0) return;
    if (e.target.closest("button, input, a, .timeline-zone, .sheet-backdrop, #cp-menu")) return;
    if (e.target.closest(".hero-card")) win.startDragging().catch(() => {});
  });

  let alwaysOnTop = false;
  const menu = document.createElement("div");
  menu.id = "cp-menu";
  menu.hidden = true;
  document.body.appendChild(menu);

  async function renderMenu() {
    let autostart = false;
    try { autostart = await invoke("plugin:autostart|is_enabled"); } catch (_) {}
    menu.innerHTML = "";
    const items = [
      ["📍 Cambiar zona", "", () => document.getElementById("locationBtn")?.click()],
      ["📌 Siempre encima", alwaysOnTop ? "✓" : "", async () => {
        alwaysOnTop = !alwaysOnTop;
        await win.setAlwaysOnTop(alwaysOnTop).catch(() => {});
      }],
      ["🚀 Abrir al encender la PC", autostart ? "✓" : "", async () => {
        try { await invoke(autostart ? "plugin:autostart|disable" : "plugin:autostart|enable"); } catch (_) {}
      }],
      ["➖ Minimizar", "", () => win.minimize().catch(() => {})],
      ["✖ Cerrar", "", () => win.close().catch(() => {})],
    ];
    for (const [label, check, fn] of items) {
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
    menu.style.left = Math.min(e.clientX, innerWidth - 250) + "px";
    menu.style.top = Math.min(e.clientY, innerHeight - 260) + "px";
  });
  document.addEventListener("mousedown", (e) => {
    if (!menu.hidden && !e.target.closest("#cp-menu")) menu.hidden = true;
  });
})();
