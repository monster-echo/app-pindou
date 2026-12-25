#!/usr/bin/env bash
# Local arm64 QA build, using the test ad unit and debug signing only.
set -euo pipefail
cd "$(dirname "$0")/../.."
export APP_NAME="${APP_NAME:-Pindou}"
STAGE=debug bash tools/build_android.sh
if [[ -x /opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home/bin/java ]]; then
    export JAVA_HOME=/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home
fi
(cd build/android/proj && ./gradlew :Pindou:assemblePreview --no-daemon --max-workers=5)
apk="build/android/proj/build/Pindou/outputs/apk/preview/Pindou-preview.apk"
cp "$apk" "export/android/$APP_NAME-preview.apk"
du -h "export/android/$APP_NAME-preview.apk"
