import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
await mkdir("dist", { recursive: true });
let html = await readFile("index.html", "utf8");
if (!html.includes("desktop-widget.js")) {
  html = html.replace("</body>", '  <script src="desktop-widget.js"></script>\n</body>');
}
await writeFile("dist/index.html", html);
await cp("desktop/desktop-widget.js", "dist/desktop-widget.js");
console.log("dist listo: index.html + desktop-widget.js");
