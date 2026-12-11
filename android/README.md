# Money OS Bridge (Android)

Side-loaded helper app: it reads Rajhi SMS on the phone and posts them to the Money OS
server (`POST /api/bank/sms`) with a per-device token. No bank login, no screen scraping.

## Build (release only)

Debug builds are not shipped: a debug APK is not debuggable-safe to hand to a user and
Play Protect flags it. Build a signed release:

    cd android
    cat > keystore.properties <<EOF
    storeFile=/absolute/path/release.jks
    storePassword=...
    keyAlias=moneyos
    keyPassword=...
    EOF
    gradle wrapper --gradle-version 8.1.4
    ./gradlew assembleRelease     # app/build/outputs/apk/release/app-release.apk

Check it is not debuggable: `aapt dump badging app-release.apk | grep debuggable` prints
nothing. The app has no third-party dependencies (no AppCompat), so it needs no AppCompat
theme and cannot crash on a missing theme.

Install directly (no Play Store): `adb install -r app-release.apk`, or copy the APK to the
phone and install it there.

## Privacy model (v2)

All SMS parsing happens on the phone:

* the receiver parses the message locally and keeps only `kind`, `amount`, `merchant`,
  `last4`, `received_at`;
* verification codes (رمز التحقق / OTP / do-not-share phrasing) and promotional messages
  are dropped inside the receiver - they are never queued and never sent;
* the queue stores structured fields only, never message text;
* if parsing fails there is no fallback: nothing is sent.

The server refuses any payload that carries a text field (`400 raw_text_not_accepted`) and
keeps an audit log of exactly what each device sent.

## Setup

1. In the web app: Import page -> Bank SMS bridge -> generate a device token (shown once).
2. Open the app, paste the server URL and the token, tap save. Grant SMS permission.
3. Send a test message from the bank; it appears in the web app within seconds.

The app keeps a durable queue and retries with backoff, so a sleeping server or a dead
connection never loses a message. A 401 stops retries (revoked or wrong token).
