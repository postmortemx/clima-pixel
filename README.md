<div align="center">

# 🌤️ Clima Pixel

**El clima de tu zona, dibujado en pixel art sobre una casita de Nuevo León.**

[![Probar en el navegador](https://img.shields.io/badge/▶_Probar_en_el_navegador-e0b95f?style=for-the-badge)](https://postmortemx.github.io/clima-pixel/)
[![Descargar](https://img.shields.io/badge/⬇_Descargar-2788a1?style=for-the-badge)](https://github.com/postmortemx/clima-pixel/releases)

![Web](https://img.shields.io/badge/Web-0b111c?logo=html5)
![Windows](https://img.shields.io/badge/Windows-0b111c?logo=windows)
![Android](https://img.shields.io/badge/Android-0b111c?logo=android)
![Licencia MIT](https://img.shields.io/badge/licencia-MIT-green)

<img src="docs/recorrido.gif" width="300" alt="Recorrido de 24 horas sobre la casa en pixel art">

</div>

## 📸 Capturas

| ☀️ Día | 🌇 Atardecer | 🌧️ Lluvia | 🌙 Noche |
|:---:|:---:|:---:|:---:|
| <img src="docs/dia.png" width="200" alt="Escena de día"> | <img src="docs/atardecer.png" width="200" alt="Escena al atardecer"> | <img src="docs/lluvia.png" width="200" alt="Escena con lluvia"> | <img src="docs/noche.png" width="200" alt="Escena de noche"> |

<details>
<summary><b>Ver la app completa</b></summary>
<br>
<div align="center"><img src="docs/app.png" width="300" alt="Pantalla completa de Clima Pixel"></div>
</details>

Clima en pixel art con datos reales y la escena dibujada y animada en código: la casa beige de dos pisos de la esquina, el portón negro con macetas amarillas colgando, la bugambilia magenta, las plantas, el March blanco bajo el árbol y el gatito atigrado dormido en el techo del carro. La escena cambia de luz y de clima conforme recorres el día.

## Qué trae

- 🌡️ Temperatura gigante en pixel, condición y fecha de tu zona.
- 🎚️ Barras por hora con slider de sol/luna/gota: arrástralo y cambian la hora, la temperatura, la condición y la paleta de la escena.
- 📍 **Ubicación modificable**: Real de Palmas (por defecto), Monterrey y San Pedro, o busca tu ciudad o colonia. Tu zona se guarda solo en tu navegador; la casa de la escena se queda igual aunque cambies el clima de lugar.
- 🕐 Pronóstico de 5 días con % de lluvia, y detalles por hora: humedad, viento, lluvia, nubosidad, amanecer y atardecer.
- 🌡️ Sensación térmica, índice UV y punto de rocío con datos reales.
- 🎭 Simulador de condición: según pronóstico, despejado, parcial nublado, nublado, lluvia o tormenta.
- 🌅 Saltos a amanecer, mediodía, atardecer y medianoche, con las horas reales de tu zona.
- ▶️ Tour automático de 24 horas, botones Ahora y Actualizar.
- °C / °F, formato 12/24 h y textura CRT sutil.
- 🐾 Acaricia al gato del March: corazones y «Miau ♥».

## Cómo usarla

Abre el link de arriba y listo. Toca el nombre del lugar para cambiar la zona del clima. No necesitas cuenta ni instalar nada; también funciona guardándola en la pantalla de inicio de tu teléfono.

Si quieres correrla en tu compu, descarga `index.html` y ábrelo en tu navegador. Es un solo archivo, sin dependencias.

## Datos

Clima en vivo al abrir y buscador de lugares de [Open-Meteo](https://open-meteo.com/), gratis y sin API key. Tu zona se guarda solo en tu navegador (`localStorage`); nada se envía a ningún servidor propio.

## Licencia

MIT. Hecho por **PostMortem**.

## 🖥️ Widget para PC (Windows)

Descarga **`ClimaPixel-Setup.exe`** desde [Releases](https://github.com/postmortemx/clima-pixel/releases) e instálalo como cualquier programa. Te deja el ícono en el escritorio y abre una ventanita flotante sin bordes con tu casa pixel animada, la temperatura y el clima en vivo.

- 🖱️ **Arrastra** la escena para mover el widget a donde quieras.
- 👆 **Clic derecho** en el widget: cambiar zona, modo compacto (solo la casa), siempre encima, abrir al encender la PC, minimizar o cerrar.
- 📍 Tu zona se guarda solo en tu compu, igual que en la web.

> ⚠️ Como el instalador no está firmado, Windows mostrará el aviso de **«editor desconocido»**. Dale **Más información → Ejecutar de todas formas** para instalarlo.

Pesa poco (usa el WebView2 que ya trae Windows). El instalador se compila automáticamente con GitHub Actions (`.github/workflows/windows.yml`) cada vez que cambia la app; el proyecto de escritorio es [Tauri](https://tauri.app/) en `src-tauri/`, sobre el mismo `index.html` de la web.

## 📱 App para Android

Descarga **`ClimaPixel.apk`** desde [Releases](https://github.com/postmortemx/clima-pixel/releases), ábrelo en tu teléfono y permite la instalación. Requiere Android 8 o más nuevo.

**Widget:** deja presionada la pantalla de inicio → Widgets → Clima Pixel. Muestra tu casa, la temperatura y el clima de la zona elegida en la app.

Se compila con GitHub Actions (`.github/workflows/android.yml`) usando [Capacitor](https://capacitorjs.com/), sobre el mismo `index.html` de la web.

> ⚠️ Es un APK de pruebas (firma de depuración). Para instalar una versión nueva puede que tengas que desinstalar la anterior.
