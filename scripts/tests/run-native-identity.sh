#!/usr/bin/env bash
set -euo pipefail
umask 077
[[ "$GITHUB_ACTIONS" == "true" && "$CMF_TEST_ONLY" == "1" ]]
dir="$RUNNER_TEMP/cmf-native-identity"
node scripts/tests/native-identity-fixture.mjs serve "$dir" > "$dir/server.log" 2>&1 &
pid=$!
cleanup(){
 adb reverse --remove tcp:18765 >/dev/null 2>&1 || true
 kill "$pid" >/dev/null 2>&1 || true
 wait "$pid" 2>/dev/null || true
}
trap cleanup EXIT
ready=0
for attempt in $(seq 1 30); do
  code="$(curl -s --max-time 2 --cacert "$dir/tls.crt" -X POST -H 'Content-Type: application/json' --data '{}' -o /dev/null -w '%{http_code}' https://127.0.0.1:18765/challenge || true)"
  if [[ "$code" == "401" ]]; then ready=1; break; fi
  kill -0 "$pid"
  sleep 1
done
[[ "$ready" == "1" ]]
adb reverse tcp:18765 tcp:18765
cd native/android
./gradlew --no-daemon :app:connectedDebugAndroidTest -Pandroid.testInstrumentationRunnerArguments.class="it.condominiominimofacile.app.CMFNativeIdentityTest#actualNativeIdentitySessionToValidator,it.condominiominimofacile.app.CMFNativeIdentityTest#serverClockOffsetDoesNotExtendNonceLifetime"
