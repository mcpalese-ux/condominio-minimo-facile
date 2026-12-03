#!/usr/bin/env bash
set -euo pipefail
app=it.condominiominimofacile.app
device="$(xcrun simctl list devices available -j | python3 -c 'import json,sys; d=json.load(sys.stdin)["devices"]; print(next(x["udid"] for v in reversed(list(d.values())) for x in v if x["name"].startswith("iPhone") and x["isAvailable"]))')"
xcrun simctl boot "$device" || true
xcrun simctl bootstatus "$device" -b
xcrun simctl install "$device" native/build-ios/Build/Products/Debug-iphonesimulator/App.app
xcrun simctl launch "$device" "$app"
python3 native/smoke/wait.py ios "$device" first native-smoke-ios-first.json
xcrun simctl terminate "$device" "$app"
xcrun simctl launch "$device" "$app"
python3 native/smoke/wait.py ios "$device" restart native-smoke-ios-restart.json
