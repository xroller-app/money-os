# Money OS Bridge (Android)

Side-loaded helper app: it reads Rajhi SMS on the phone and posts them to the Money OS
server (`POST /api/bank/sms`) with a per-device token. No bank login, no screen scraping.

## Build

Needs Android SDK 34 + Gradle 8 (Android Studio, or on a build machine):

    cd android
    gradle wrapper --gradle-version 8.1.4
    ./gradlew assembleDebug     # app/build/outputs/apk/debug/app-debug.apk
    ./gradlew assembleRelease   # sign with your own keystore before installing

Install directly (no Play Store): `adb install -r app-debug.apk`, or copy the APK to the
phone and allow install from unknown sources.

## Setup

1. In the web app: Import page -> Bank SMS bridge -> generate a device token (shown once).
2. Open the app, paste the server URL and the token, tap save. Grant SMS permission.
3. Send a test message from the bank; it appears in the web app within seconds.

The app keeps a durable queue and retries with backoff, so a sleeping server or a dead
connection never loses a message. A 401 stops retries (revoked or wrong token).
