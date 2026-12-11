package com.moneyos.bridge;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.telephony.SmsMessage;

/**
 * Captures incoming SMS and parses them on the device. Only completed transactions are
 * queued, and only as structured fields. Verification codes and anything that is not a
 * transaction are dropped here: their text never leaves this method.
 * Any failure is swallowed: a receiver must never crash the messaging app.
 */
public class SmsReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context ctx, Intent intent) {
        try {
            if (ctx.checkSelfPermission(android.Manifest.permission.RECEIVE_SMS) != PackageManager.PERMISSION_GRANTED) return;
            Bundle b = intent == null ? null : intent.getExtras();
            if (b == null) return;
            Object[] pdus = (Object[]) b.get("pdus");
            if (pdus == null) return;
            String format = b.getString("format");
            boolean queued = false;
            for (Object pdu : pdus) {
                SmsMessage sms = SmsMessage.createFromPdu((byte[]) pdu, format);
                if (sms == null) continue;
                String sender = sms.getOriginatingAddress();
                String body = sms.getMessageBody();
                SmsParser.Tx tx = SmsParser.parse(sender, body);
                body = null; // the text is not kept anywhere past this point
                if (tx == null) continue;
                Queue.add(ctx, sms.getTimestampMillis(), tx);
                queued = true;
            }
            if (queued) {
                Intent svc = new Intent(ctx, SenderService.class);
                if (Build.VERSION.SDK_INT >= 26) ctx.startForegroundService(svc); else ctx.startService(svc);
            }
        } catch (Throwable ignored) { }
    }
}
