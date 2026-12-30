// Copia el widget al proyecto Android generado y lo registra en el manifest.
import { cp, readFile, writeFile } from "node:fs/promises";

const main = "android/app/src/main";
await cp("android-widget/java", `${main}/java`, { recursive: true });
await cp("android-widget/res", `${main}/res`, { recursive: true });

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
