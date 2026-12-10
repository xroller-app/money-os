package com.moneyos.bridge;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Durable outgoing queue in SharedPreferences: survives reboots and offline periods. */
public final class Queue {
    private static final String KEY = "queue";
    private static final int MAX = 500;

    private Queue() {}

    private static SharedPreferences sp(Context c) {
        return c.getSharedPreferences("bridge", Context.MODE_PRIVATE);
    }

    public static synchronized void add(Context c, long ts, String sender, String body) {
        try {
            JSONArray arr = new JSONArray(sp(c).getString(KEY, "[]"));
            JSONObject m = new JSONObject();
            m.put("id", String.valueOf(ts) + "-" + Math.abs(body.hashCode()));
            m.put("sender", sender);
            m.put("body", body);
            m.put("received_at", new java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US)
                .format(new java.util.Date(ts)));
            arr.put(m);
            while (arr.length() > MAX) arr.remove(0);
            sp(c).edit().putString(KEY, arr.toString()).apply();
        } catch (JSONException ignored) { }
    }

    public static synchronized JSONArray all(Context c) {
        try { return new JSONArray(sp(c).getString(KEY, "[]")); } catch (JSONException e) { return new JSONArray(); }
    }

    public static synchronized void clear(Context c) {
        sp(c).edit().putString(KEY, "[]").apply();
    }
}
