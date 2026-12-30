// Copia el widget al proyecto Android generado y lo registra en el manifest.
import { cp, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";

const main = "android/app/src/main";
await cp("android-widget/java", `${main}/java`, { recursive: true });
await cp("android-widget/res", `${main}/res`, { recursive: true });

// Los PNG de escenas quedaron sueltos en la raíz del repo al subir la carpeta
// desde la web de GitHub (se aplanó la estructura). Se copian desde ahí.
const scenes = (await readdir(".")).filter((f) => /^scene_.*\.png$/.test(f));
if (scenes.length) {
  const nodpi = `${main}/res/drawable-nodpi`;
  await mkdir(nodpi, { recursive: true });
  for (const f of scenes) await cp(f, `${nodpi}/${f}`);
  console.log(`${scenes.length} escenas copiadas desde la raíz del repo`);
}
if (!existsSync(`${main}/res/drawable-nodpi/scene_day_clear.png`)) {
  throw new Error("Faltan los PNG scene_*.png del widget (ni en android-widget/res/drawable-nodpi ni en la raíz)");
}

const receiver = `
        <receiver android:name=".ClimaWidget" android:exported="true" android:label="@string/widget_name">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data android:name="android.appwidget.provider" android:resource="@xml/clima_widget_info" />
        </receiver>
`;
const path = `${main}/AndroidManifest.xml`;
const manifest = await readFile(path, "utf8");
if (!manifest.includes(".ClimaWidget")) {
  if (!manifest.includes("</application>")) throw new Error("Manifest sin </application>");
  await writeFile(path, manifest.replace("</application>", `${receiver}    </application>`));
}
console.log("widget agregado al proyecto Android");
