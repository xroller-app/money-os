package com.moneyos.bridge;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.telephony.SmsMessage;
import androidx.core.content.ContextCompat;

/** Captures incoming bank SMS and hands them to the sender queue. */
public class SmsReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context ctx, Intent intent) {
        Bundle b = intent.getExtras();
        if (b == null) return;
        Object[] pdus = (Object[]) b.get("pdus");
        if (pdus == null) return;
        String format = b.getString("format");
        for (Object pdu : pdus) {
            SmsMessage sms = SmsMessage.createFromPdu((byte[]) pdu, format);
            if (sms == null) continue;
            String sender = sms.getOriginatingAddress();
            String body = sms.getMessageBody();
            if (sender == null || body == null) continue;
            if (!sender.toLowerCase().contains("rajhi") && !body.contains("الراجحي")) continue;
            Queue.add(ctx, sms.getTimestampMillis(), sender, body);
        }
        ContextCompat.startForegroundService(ctx, new Intent(ctx, SenderService.class));
    }
}
