#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::{fs, path::PathBuf, sync::Mutex};

use tauri::{
    menu::{CheckMenuItem, MenuBuilder, MenuItem, PredefinedMenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, LogicalPosition, LogicalSize, Manager, PhysicalPosition, PhysicalSize, State,
    WebviewWindow, WindowEvent,
};
use tauri_plugin_autostart::ManagerExt;

#[derive(Default)]
struct WidgetState {
    always_on_top: Mutex<bool>,
    always_on_top_item: Mutex<Option<CheckMenuItem<tauri::Wry>>>,
    autostart_item: Mutex<Option<CheckMenuItem<tauri::Wry>>>,
}

impl WidgetState {
    fn set_always_on_top_item(&self, checked: bool) {
        if let Ok(item) = self.always_on_top_item.lock() {
            if let Some(item) = item.as_ref() {
                let _ = item.set_checked(checked);
            }
        }
    }

    fn set_autostart_item(&self, checked: bool) {
        if let Ok(item) = self.autostart_item.lock() {
            if let Some(item) = item.as_ref() {
                let _ = item.set_checked(checked);
            }
        }
    }

    fn store_always_on_top_item(&self, menu_item: CheckMenuItem<tauri::Wry>) {
        if let Ok(mut item) = self.always_on_top_item.lock() {
            *item = Some(menu_item);
        }
    }

    fn store_autostart_item(&self, menu_item: CheckMenuItem<tauri::Wry>) {
        if let Ok(mut item) = self.autostart_item.lock() {
            *item = Some(menu_item);
        }
    }
}

fn main_window(app: &AppHandle) -> Result<WebviewWindow, String> {
    app.get_webview_window("main")
        .ok_or_else(|| "No se encontró la ventana principal".to_string())
}

fn show_window(app: &AppHandle) {
    if let Ok(window) = main_window(app) {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
    }
}

fn toggle_window(app: &AppHandle) {
    if let Ok(window) = main_window(app) {
        let visible = window.is_visible().unwrap_or(false);
        let minimized = window.is_minimized().unwrap_or(false);
        if visible && !minimized {
            save_webview_window_state(&window);
            let _ = window.hide();
        } else {
            show_window(app);
        }
    }
}

fn apply_always_on_top(
    app: &AppHandle,
    state: &WidgetState,
    enabled: bool,
) -> Result<bool, String> {
    let window = main_window(app)?;
    window
        .set_always_on_top(enabled)
        .map_err(|error| error.to_string())?;
    if let Ok(mut current) = state.always_on_top.lock() {
        *current = enabled;
    }
    state.set_always_on_top_item(enabled);
    save_always_on_top(app, enabled);
    Ok(enabled)
}

fn apply_autostart(app: &AppHandle, state: &WidgetState, enabled: bool) -> Result<bool, String> {
    let manager = app.autolaunch();
    if enabled {
        manager.enable().map_err(|error| error.to_string())?;
    } else {
        manager.disable().map_err(|error| error.to_string())?;
    }
    let current = manager.is_enabled().map_err(|error| error.to_string())?;
    state.set_autostart_item(current);
    Ok(current)
}

#[tauri::command]
fn get_widget_state(app: AppHandle, state: State<'_, WidgetState>) -> Result<(bool, bool), String> {
    let always_on_top = state
        .always_on_top
        .lock()
        .map(|value| *value)
        .unwrap_or(false);
    let autostart = app
        .autolaunch()
        .is_enabled()
        .map_err(|error| error.to_string())?;
    state.set_autostart_item(autostart);
    Ok((always_on_top, autostart))
}

#[tauri::command]
fn set_always_on_top(
    app: AppHandle,
    state: State<'_, WidgetState>,
    enabled: bool,
) -> Result<bool, String> {
    apply_always_on_top(&app, state.inner(), enabled)
}

#[tauri::command]
fn set_autostart(
    app: AppHandle,
    state: State<'_, WidgetState>,
    enabled: bool,
) -> Result<bool, String> {
    apply_autostart(&app, state.inner(), enabled)
}

#[tauri::command]
fn hide_to_tray(window: WebviewWindow) {
    save_webview_window_state(&window);
    let _ = window.hide();
}

#[tauri::command]
fn exit_app(app: AppHandle) {
    if let Ok(window) = main_window(&app) {
        save_webview_window_state(&window);
    }
    app.exit(0);
}

fn on_top_path(app: &AppHandle) -> Option<PathBuf> {
    app.path()
        .app_config_dir()
        .ok()
        .map(|dir| dir.join("always-on-top.txt"))
}

fn load_always_on_top(app: &AppHandle) -> bool {
    on_top_path(app)
        .and_then(|path| fs::read_to_string(path).ok())
        .is_some_and(|value| value.trim() == "1")
}

fn save_always_on_top(app: &AppHandle, enabled: bool) {
    let Some(path) = on_top_path(app) else {
        return;
    };
    if let Some(parent) = path.parent() {
        let _ = fs::create_dir_all(parent);
    }
    let _ = fs::write(path, if enabled { "1" } else { "0" });
}

fn window_state_path(app: &AppHandle) -> Option<PathBuf> {
    app.path()
        .app_config_dir()
        .ok()
        .map(|dir| dir.join("window-state.txt"))
}

fn position_is_visible(window: &WebviewWindow, x: f64, y: f64, width: f64, height: f64) -> bool {
    let Ok(monitors) = window.available_monitors() else {
        return true;
    };
    if monitors.is_empty() {
        return true;
    }

    monitors.iter().any(|monitor| {
        let scale = monitor.scale_factor();
        let position = monitor.position().to_logical::<f64>(scale);
        let size = monitor.size().to_logical::<f64>(scale);
        x < position.x + size.width
            && x + width > position.x
            && y < position.y + size.height
            && y + height > position.y
    })
}

fn restore_window_state(app: &AppHandle, window: &WebviewWindow) {
    let Some(path) = window_state_path(app) else {
        return;
    };
    let Ok(contents) = fs::read_to_string(path) else {
        return;
    };
    let values: Vec<f64> = contents
        .split_whitespace()
        .filter_map(|value| value.parse::<f64>().ok())
        .collect();
    if values.len() != 4 || values.iter().any(|value| !value.is_finite()) {
        return;
    }

    let (x, y, width, height) = (values[0], values[1], values[2], values[3]);
    if !(220.0..=1200.0).contains(&width) || !(260.0..=1400.0).contains(&height) {
        return;
    }

    let _ = window.set_size(LogicalSize::new(width, height));
    if position_is_visible(window, x, y, width, height) {
        let _ = window.set_position(LogicalPosition::new(x, y));
    }
}

fn save_window_state(window: &tauri::Window) {
    persist_window_state(
        window.app_handle(),
        window.is_minimized().unwrap_or(false),
        window.scale_factor(),
        window.inner_size(),
        window.outer_position(),
    );
}

fn save_webview_window_state(window: &WebviewWindow) {
    persist_window_state(
        window.app_handle(),
        window.is_minimized().unwrap_or(false),
        window.scale_factor(),
        window.inner_size(),
        window.outer_position(),
    );
}

fn persist_window_state(
    app: &AppHandle,
    minimized: bool,
    scale_factor: tauri::Result<f64>,
    inner_size: tauri::Result<PhysicalSize<u32>>,
    outer_position: tauri::Result<PhysicalPosition<i32>>,
) {
    if minimized {
        return;
    }
    let Some(path) = window_state_path(app) else {
        return;
    };
    let Ok(scale) = scale_factor else {
        return;
    };
    let Ok(size) = inner_size else {
        return;
    };
    let Ok(position) = outer_position else {
        return;
    };
    let size = size.to_logical::<f64>(scale);
    let position = position.to_logical::<f64>(scale);
    if size.width < 220.0 || size.height < 260.0 {
        return;
    }
    if let Some(parent) = path.parent() {
        let _ = fs::create_dir_all(parent);
    }
    let _ = fs::write(
        path,
        format!(
            "{} {} {} {}\n",
            position.x, position.y, size.width, size.height
        ),
    );
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            show_window(app);
        }))
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            None,
        ))
        .manage(WidgetState::default())
        .invoke_handler(tauri::generate_handler![
            get_widget_state,
            set_always_on_top,
            set_autostart,
            hide_to_tray,
            exit_app
        ])
        .setup(|app| {
            let window = app
                .get_webview_window("main")
                .ok_or("No se encontró la ventana principal")?;
            restore_window_state(app.handle(), &window);
            // Se respeta lo último que se eligió; la primera vez queda detrás.
            let on_top = load_always_on_top(app.handle());
            let _ = window.set_always_on_top(on_top);
            if let Ok(mut current) = app.state::<WidgetState>().always_on_top.lock() {
                *current = on_top;
            }

            let autostart_enabled = app.autolaunch().is_enabled().unwrap_or(false);
            let show_item = MenuItem::with_id(app, "show", "Mostrar", true, None::<&str>)?;
            let always_on_top_item = CheckMenuItem::with_id(
                app,
                "always-on-top",
                "Siempre encima",
                true,
                on_top,
                None::<&str>,
            )?;
            let autostart_item = CheckMenuItem::with_id(
                app,
                "autostart",
                "Abrir al encender la PC",
                true,
                autostart_enabled,
                None::<&str>,
            )?;
            let separator = PredefinedMenuItem::separator(app)?;
            let quit_item = MenuItem::with_id(app, "quit", "Cerrar", true, None::<&str>)?;
            let menu = MenuBuilder::new(app)
                .item(&show_item)
                .item(&always_on_top_item)
                .item(&autostart_item)
                .item(&separator)
                .item(&quit_item)
                .build()?;

            {
                // Handle clonado y propio: el estado no queda prestado
                // de `app` mientras se guardan los ítems del menú.
                let handle = app.handle().clone();
                let state = handle.state::<WidgetState>();
                state.store_always_on_top_item(always_on_top_item.clone());
                state.store_autostart_item(autostart_item.clone());
            }

            let mut tray = TrayIconBuilder::with_id("clima-pixel-tray")
                .tooltip("Clima Pixel")
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| {
                    let state = app.state::<WidgetState>();
                    match event.id().as_ref() {
                        "show" => show_window(app),
                        "always-on-top" => {
                            let current = state
                                .always_on_top
                                .lock()
                                .map(|value| *value)
                                .unwrap_or(false);
                            let _ = apply_always_on_top(app, state.inner(), !current);
                        }
                        "autostart" => {
                            let current = app.autolaunch().is_enabled().unwrap_or(false);
                            let _ = apply_autostart(app, state.inner(), !current);
                        }
                        "quit" => {
                            if let Ok(window) = main_window(app) {
                                save_webview_window_state(&window);
                            }
                            app.exit(0);
                        }
                        _ => {}
                    }
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        toggle_window(tray.app_handle());
                    }
                });
            if let Some(icon) = app.default_window_icon().cloned() {
                tray = tray.icon(icon);
            }
            tray.build(app)?;
            Ok(())
        })
        .on_window_event(|window, event| match event {
            WindowEvent::CloseRequested { api, .. } => {
                save_window_state(window);
                let _ = window.hide();
                api.prevent_close();
            }
            WindowEvent::Resized(_) | WindowEvent::Moved(_) | WindowEvent::Focused(false) => {
                save_window_state(window);
            }
            _ => {}
        })
        .run(tauri::generate_context!())
        .expect("error al iniciar Clima Pixel");
}
