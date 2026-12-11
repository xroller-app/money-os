package com.moneyos.bridge;

import android.app.Activity;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.text.InputType;
import android.view.View;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

/**
 * Setup screen. Deliberately extends android.app.Activity (not AppCompatActivity) so the app
 * needs no AppCompat theme: a missing theme was one cause of the first-launch crash.
 * Any exception during startup is caught and shown on screen, so a crash can be reported
 * from a screenshot instead of logcat.
 */
public class MainActivity extends Activity {
    private EditText urlField;
    private EditText tokenField;
    private TextView status;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        try {
            buildUi();
        } catch (Throwable t) {
            showFatal(t);
        }
    }

    private void buildUi() {
        ScrollView scroll = new ScrollView(this);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        int pad = (int) (20 * getResources().getDisplayMetrics().density);
        root.setPadding(pad, pad, pad, pad);
        scroll.addView(root);

        TextView title = new TextView(this);
        title.setText("Money OS - جسر رسائل البنك");
        title.setTextSize(20);
        root.addView(title);

        TextView hint = new TextView(this);
        hint.setText("الصق رابط الموقع والتوكن اللي عملته من صفحة الاستيراد.");
        hint.setTextSize(13);
        root.addView(hint);

        urlField = new EditText(this);
        urlField.setHint("https://money-os-k1cm.onrender.com");
        urlField.setInputType(InputType.TYPE_TEXT_VARIATION_URI);
        root.addView(urlField);

        tokenField = new EditText(this);
        tokenField.setHint("التوكن");
        tokenField.setInputType(InputType.TYPE_CLASS_TEXT);
        root.addView(tokenField);

        Button save = new Button(this);
        save.setText("حفظ وتشغيل");
        root.addView(save);

        status = new TextView(this);
        status.setTextSize(13);
        root.addView(status);

        setContentView(scroll);

        SharedPreferences sp = getSharedPreferences("bridge", MODE_PRIVATE);
        urlField.setText(safe(sp.getString("url", "https://money-os-k1cm.onrender.com")));
        tokenField.setText(safe(sp.getString("token", "")));

        save.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                try {
                    String url = urlField.getText().toString().trim();
                    String token = tokenField.getText().toString().trim();
                    if (!url.startsWith("https://")) { toast("لازم رابط HTTPS"); return; }
                    if (token.length() < 20) { toast("التوكن مش صحيح"); return; }
                    sp.edit().putString("url", url.replaceAll("/+$", "")).putString("token", token).apply();
                    ensurePermissions();
                    startBridge();
                    status.setText("شغال — الرسائل الجديدة بتتبعت للسيرفر");
                } catch (Throwable t) {
                    status.setText("خطأ: " + t.getClass().getSimpleName() + " - " + t.getMessage());
                }
            }
        });

        ensurePermissions();
        status.setText("الصلاحيات: قراءة الرسائل بس. مفيش أي طلب لبيانات البنك.");
    }

    private static String safe(String s) { return s == null ? "" : s; }

    private void toast(String msg) {
        try { Toast.makeText(this, msg, Toast.LENGTH_SHORT).show(); } catch (Throwable ignored) { }
    }

    private void ensurePermissions() {
        try {
            java.util.ArrayList<String> ask = new java.util.ArrayList<>();
            if (checkSelfPermission(android.Manifest.permission.RECEIVE_SMS) != PackageManager.PERMISSION_GRANTED) ask.add(android.Manifest.permission.RECEIVE_SMS);
            if (checkSelfPermission(android.Manifest.permission.READ_SMS) != PackageManager.PERMISSION_GRANTED) ask.add(android.Manifest.permission.READ_SMS);
            if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED) {
                ask.add("android.permission.POST_NOTIFICATIONS");
            }
            if (!ask.isEmpty()) requestPermissions(ask.toArray(new String[0]), 1);
        } catch (Throwable ignored) { }
    }

    private void startBridge() {
        try {
            Intent i = new Intent(this, SenderService.class);
            if (Build.VERSION.SDK_INT >= 26) startForegroundService(i); else startService(i);
        } catch (Throwable t) {
            // never let a service start failure crash the setup screen
            if (status != null) status.setText("مش قدرت أشغّل الخدمة: " + t.getClass().getSimpleName());
        }
    }

    private void showFatal(Throwable t) {
        TextView tv = new TextView(this);
        tv.setPadding(40, 80, 40, 40);
        tv.setTextSize(14);
        StringBuilder sb = new StringBuilder("حصل خطأ عند التشغيل:\n\n");
        sb.append(t.getClass().getName()).append("\n").append(t.getMessage()).append("\n\n");
        StackTraceElement[] st = t.getStackTrace();
        for (int i = 0; i < Math.min(st.length, 6); i++) sb.append(st[i].toString()).append("\n");
        tv.setText(sb.toString());
        setContentView(tv);
    }
}
