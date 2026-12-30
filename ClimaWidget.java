package com.postmortem.climapixel;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.BroadcastReceiver;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Locale;

public class ClimaWidget extends AppWidgetProvider {
    private static final long MAX_CACHE_MS = 3 * 60 * 60 * 1000L;

    static void requestUpdate(Context context) {
        int[] ids = AppWidgetManager.getInstance(context)
                .getAppWidgetIds(new ComponentName(context, ClimaWidget.class));
        if (ids.length == 0) return;
        context.sendBroadcast(new Intent(context, ClimaWidget.class)
                .setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE)
                .putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids));
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        Context app = context.getApplicationContext();
        Place place = Place.load(app);
        show(app, manager, ids, place, cached(app, place));

        BroadcastReceiver.PendingResult pending = goAsync();
        new Thread(() -> {
            try {
                JSONObject weather = download(place);
                app.getSharedPreferences("widget", Context.MODE_PRIVATE).edit()
                        .putString("weather", weather.toString())
                        .putString("place", place.key())
                        .putLong("at", System.currentTimeMillis())
                        .apply();
                show(app, manager, ids, place, weather);
            } catch (Exception ignored) {
                // Sin internet: se queda lo que ya se mostró.
            } finally {
                pending.finish();
            }
        }).start();
    }

    private static JSONObject cached(Context context, Place place) {
        SharedPreferences prefs = context.getSharedPreferences("widget", Context.MODE_PRIVATE);
        if (!place.key().equals(prefs.getString("place", ""))) return null;
        if (System.currentTimeMillis() - prefs.getLong("at", 0) > MAX_CACHE_MS) return null;
        try {
            return new JSONObject(prefs.getString("weather", ""));
        } catch (Exception e) {
            return null;
        }
    }

    private static JSONObject download(Place place) throws Exception {
        URL url = new URL(String.format(Locale.US,
                "https://api.open-meteo.com/v1/forecast?latitude=%f&longitude=%f"
                        + "&current=temperature_2m,weather_code,is_day"
                        + "&daily=sunrise,sunset&forecast_days=1&timezone=auto",
                place.lat, place.lon));
        HttpURLConnection connection = (HttpURLConnection) url.openConnection();
        connection.setConnectTimeout(4000);
        connection.setReadTimeout(4000);
        try (InputStream in = connection.getInputStream()) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buffer = new byte[4096];
            int read;
            while ((read = in.read(buffer)) != -1) out.write(buffer, 0, read);
            return new JSONObject(out.toString("UTF-8"));
        } finally {
            connection.disconnect();
        }
    }

    private static void show(Context context, AppWidgetManager manager, int[] ids,
                             Place place, JSONObject weather) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.clima_widget);
        String temperature = "--°";
        String condition = "Sin datos";
        int image = R.drawable.scene_day_clear;

        if (weather != null) {
            try {
                JSONObject current = weather.getJSONObject("current");
                String kind = kind(current.getInt("weather_code"));
                String moment = moment(weather, current);
                temperature = Math.round(current.getDouble("temperature_2m")) + "°";
                condition = label(kind);
                image = context.getResources().getIdentifier(
                        "scene_" + moment + "_" + kind, "drawable", context.getPackageName());
            } catch (Exception ignored) {
                // Respuesta incompleta: se muestra "Sin datos".
            }
        }

        views.setImageViewResource(R.id.widget_scene, image);
        views.setTextViewText(R.id.widget_temp, temperature);
        views.setTextViewText(R.id.widget_condition, condition);
        views.setTextViewText(R.id.widget_place, place.name);
        views.setOnClickPendingIntent(R.id.widget_root, PendingIntent.getActivity(
                context, 0, new Intent(context, MainActivity.class),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        manager.updateAppWidget(ids, views);
    }

    private static String moment(JSONObject weather, JSONObject current) throws Exception {
        JSONObject daily = weather.getJSONObject("daily");
        LocalDateTime now = LocalDateTime.parse(current.getString("time"));
        for (String key : new String[] {"sunrise", "sunset"}) {
            LocalDateTime sun = LocalDateTime.parse(daily.getJSONArray(key).getString(0));
            if (Math.abs(Duration.between(sun, now).toMinutes()) <= 45) return "dusk";
        }
        return current.getInt("is_day") == 1 ? "day" : "night";
    }

    // Misma tabla que wmoToKind() en index.html.
    private static String kind(int code) {
        if (code >= 95) return "storm";
        if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return "rain";
        if (code == 3 || code == 45 || code == 48) return "cloudy";
        if (code == 1 || code == 2) return "partly";
        return "clear";
    }

    private static String label(String kind) {
        switch (kind) {
            case "storm": return "Tormenta";
            case "rain": return "Lluvia";
            case "cloudy": return "Nublado";
            case "partly": return "Parcial";
            default: return "Despejado";
        }
    }

    /** Zona elegida en la app (la guarda el plugin Preferences). */
    private static final class Place {
        String name = "Real de Palmas";
        double lat = 25.887;
        double lon = -100.145;

        static Place load(Context context) {
            Place place = new Place();
            String json = context.getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE)
                    .getString("place", null);
            if (json == null) return place;
            try {
                JSONObject saved = new JSONObject(json);
                double lat = saved.getDouble("lat");
                double lon = saved.getDouble("lon");
                place.name = saved.getString("name");
                place.lat = lat;
                place.lon = lon;
            } catch (Exception ignored) {
                return new Place();
            }
            return place;
        }

        String key() {
            return lat + "," + lon;
        }
    }
}
