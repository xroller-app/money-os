package com.moneyos.bridge;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Durable queue of structured transactions only - never message text. */
public final class Queue {
    private static final String KEY = "queue";
    private static final int MAX = 500;

    private Queue() {}

    private static SharedPreferences sp(Context c) {
        return c.getSharedPreferences("bridge", Context.MODE_PRIVATE);
    }

    public static synchronized void add(Context c, long ts, SmsParser.Tx tx) {
        try {
            JSONArray arr = new JSONArray(sp(c).getString(KEY, "[]"));
            JSONObject m = new JSONObject();
            m.put("id", String.valueOf(ts) + "-" + Math.abs((tx.merchant + tx.amountMinor).hashCode()));
            m.put("kind", tx.kind);
            m.put("amount", tx.amountMinor);
            m.put("merchant", tx.merchant);
            m.put("last4", tx.last4);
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
