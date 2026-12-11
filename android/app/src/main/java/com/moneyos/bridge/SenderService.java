package com.moneyos.bridge;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.IBinder;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

/**
 * Drains the queue to POST /api/bank/sms. Retries with exponential backoff while the
 * server is asleep (Render free tier) or the phone is offline; nothing is dropped.
 * Every failure path is contained: a bad notification or an API-level difference must not
 * take the process down.
 */
public class SenderService extends Service {
    private static final String CH = "bridge";
    private static final int NOTIF_ID = 1;
    private volatile boolean running = false;

    @Override public IBinder onBind(Intent i) { return null; }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        try {
            Notification n = buildNotification();
            if (Build.VERSION.SDK_INT >= 29) {
                startForeground(NOTIF_ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC);
            } else {
                startForeground(NOTIF_ID, n);
            }
        } catch (Throwable t) {
            // if the foreground notification cannot start, stop quietly instead of crashing
            stopSelf();
            return START_NOT_STICKY;
        }
        if (!running) {
            running = true;
            Thread t = new Thread(new Runnable() { public void run() {
                try { drain(); } catch (Throwable ignored) { } finally { running = false; }
            } });
            t.setDaemon(true);
            t.start();
        }
        return START_STICKY;
    }

    private Notification buildNotification() {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager nm = getSystemService(NotificationManager.class);
            if (nm != null && nm.getNotificationChannel(CH) == null) {
                nm.createNotificationChannel(new NotificationChannel(CH, "Bank bridge", NotificationManager.IMPORTANCE_LOW));
            }
            return new Notification.Builder(this, CH)
                .setContentTitle("Money OS")
                .setContentText("بيبعت رسائل البنك…")
                .setSmallIcon(android.R.drawable.stat_notify_sync)
                .build();
        }
        return new Notification.Builder(this)
            .setContentTitle("Money OS")
            .setContentText("بيبعت رسائل البنك…")
            .setSmallIcon(android.R.drawable.stat_notify_sync)
            .build();
    }

    private void drain() {
        SharedPreferences sp = getSharedPreferences("bridge", MODE_PRIVATE);
        String base = sp.getString("url", "");
        String token = sp.getString("token", "");
        if (base == null || token == null || base.isEmpty() || token.isEmpty()) return;
        long backoff = 3000;
        for (int attempt = 0; attempt < 8; attempt++) {
            JSONArray q = Queue.all(this);
            if (q.length() == 0) break;
            try {
                JSONObject payload = new JSONObject().put("messages", q);
                HttpURLConnection c = (HttpURLConnection) new URL(base + "/api/bank/sms").openConnection();
                c.setRequestMethod("POST");
                c.setConnectTimeout(15000);
                c.setReadTimeout(20000);
                c.setRequestProperty("Content-Type", "application/json");
                c.setRequestProperty("X-Device-Token", token);
                c.setDoOutput(true);
                OutputStream os = c.getOutputStream();
                os.write(payload.toString().getBytes(StandardCharsets.UTF_8));
                os.close();
                int code = c.getResponseCode();
                if (code >= 200 && code < 300) {
                    Queue.clear(this);
                    backoff = 3000;
                    continue;
                }
                if (code == 401) return; // token revoked or wrong: stop retrying
            } catch (Throwable e) {
                // network failure or the service is asleep: wait and retry
            }
            try { Thread.sleep(backoff); } catch (InterruptedException e) { return; }
            backoff = Math.min(backoff * 2, 5 * 60 * 1000);
        }
    }
}
