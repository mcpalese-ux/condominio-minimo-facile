#!/usr/bin/env bash
set -euo pipefail
app=it.condominiominimofacile.app
# Only the disposable CI emulator. Restore network even if the offline smoke fails.
trap 'adb shell svc wifi enable || true; adb shell svc data enable || true' EXIT
adb install native/android/app/build/outputs/apk/debug/app-debug.apk
adb shell am start -n "$app/.MainActivity"
python3 native/smoke/wait.py android emulator first native-smoke-android-first.json
adb shell am force-stop "$app"
adb shell svc wifi disable
adb shell svc data disable
adb shell am start -n "$app/.MainActivity"
python3 native/smoke/wait.py android emulator restart native-smoke-android-restart.json
adb shell svc wifi enable
adb shell svc data enable
