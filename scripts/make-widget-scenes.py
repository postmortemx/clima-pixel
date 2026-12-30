"""Genera las imágenes del widget dibujando la escena de index.html.
Uso (desde la raíz): python3 scripts/make-widget-scenes.py   (requiere playwright)
Vuelve a correrlo si cambias el dibujo de la casa."""
import base64, pathlib
from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).resolve().parent.parent
out = root / "android-widget/res/drawable-nodpi"
out.mkdir(parents=True, exist_ok=True)
MOMENTS = {"day": "jumpNoon", "dusk": "jumpSunset", "night": "jumpMidnight"}
KINDS = ["clear", "partly", "cloudy", "rain", "storm"]
SCALE = """() => {
  const c = document.getElementById('sceneCanvas'), o = document.createElement('canvas');
  o.width = c.width * 4; o.height = c.height * 4;
  const x = o.getContext('2d'); x.imageSmoothingEnabled = false;
  x.drawImage(c, 0, 0, o.width, o.height);
  return o.toDataURL('image/png').split(',')[1];
}"""

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.route("https://**", lambda r: r.abort())
    page.goto((root / "index.html").as_uri())
    page.wait_for_timeout(500)
    page.evaluate("() => { Math.random = () => 0.99; }")  # sin relámpago en la foto
    for moment, button in MOMENTS.items():
        for kind in KINDS:
            page.evaluate(f"""() => {{ document.querySelector('[data-weather="{kind}"]').click();
                                       document.getElementById('{button}').click(); }}""")
            page.wait_for_timeout(600)
            (out / f"scene_{moment}_{kind}.png").write_bytes(base64.b64decode(page.evaluate(SCALE)))
    browser.close()
