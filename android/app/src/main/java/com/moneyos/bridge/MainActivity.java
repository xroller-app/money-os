package com.moneyos.bridge;

import android.Manifest;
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
import android.widget.TextView;
import android.widget.Toast;

import androidx.appcompat.app.AppCompatActivity;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

/** Minimal setup screen: server URL + device token, then start the foreground bridge. */
public class MainActivity extends AppCompatActivity {
    private EditText urlField;
    private EditText tokenField;
    private TextView status;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        int pad = (int) (20 * getResources().getDisplayMetrics().density);
        root.setPadding(pad, pad, pad, pad);

        TextView title = new TextView(this);
        title.setText("Money OS - جسر رسائل البنك");
        title.setTextSize(20);
        root.addView(title);

        urlField = new EditText(this);
        urlField.setHint("https://money-os-k1cm.onrender.com");
        urlField.setInputType(InputType.TYPE_TEXT_VARIATION_URI);
        root.addView(urlField);

        tokenField = new EditText(this);
        tokenField.setHint("التوكن من صفحة الاستيراد");
        tokenField.setInputType(InputType.TYPE_CLASS_TEXT);
        root.addView(tokenField);

        Button save = new Button(this);
        save.setText("حفظ وتشغيل");
        root.addView(save);

        status = new TextView(this);
        status.setTextSize(13);
        root.addView(status);

        setContentView(root);

        SharedPreferences sp = getSharedPreferences("bridge", MODE_PRIVATE);
        urlField.setText(sp.getString("url", "https://money-os-k1cm.onrender.com"));
        tokenField.setText(sp.getString("token", ""));

        save.setOnClickListener(new View.OnClickListener() {
            @Override public void onClick(View v) {
                String url = urlField.getText().toString().trim();
                String token = tokenField.getText().toString().trim();
                if (!url.startsWith("https://")) { Toast.makeText(MainActivity.this, "لازم HTTPS", Toast.LENGTH_SHORT).show(); return; }
                if (token.length() < 20) { Toast.makeText(MainActivity.this, "التوكن مش صحيح", Toast.LENGTH_SHORT).show(); return; }
                sp.edit().putString("url", url.replaceAll("/+$", "")).putString("token", token).apply();
                ensurePermissions();
                ContextCompat.startForegroundService(MainActivity.this, new Intent(MainActivity.this, SenderService.class));
                status.setText("شغال — الرسائل الجديدة بتتبعت للسيرفر");
            }
        });

        ensurePermissions();
        status.setText("الصلاحيات المطلوبة: قراءة الرسائل. مفيش أي طلب لبيانات البنك.");
    }

    private void ensurePermissions() {
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECEIVE_SMS) != PackageManager.PERMISSION_GRANTED
            || ContextCompat.checkSelfPermission(this, Manifest.permission.READ_SMS) != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(this, new String[]{Manifest.permission.RECEIVE_SMS, Manifest.permission.READ_SMS}, 1);
        }
        if (Build.VERSION.SDK_INT >= 33
            && ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            ActivityCompat.requestPermissions(this, new String[]{Manifest.permission.POST_NOTIFICATIONS}, 2);
        }
    }
}
