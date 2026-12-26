#!/usr/bin/env bash
# tool/store_screenshots/capture.sh — captures raw screens for EVERY LANGUAGE and device (DEMO_MODE)
#   tool/store_screenshots/capture.sh            -> all languages × the devices the targets use
#   tool/store_screenshots/capture.sh es iphone  -> one language, one device ("" = all languages)
# iPhone and iPad need macOS. On Windows and Linux they are skipped: run the script once more on a Mac.
# Output: build/screenshots/raw/<lang>/<device>/<name>.png  -> then: node tool/store_screenshots/render.mjs
# Devices are in the "capture" field of screenshots.config.json: iOS simulator name or Android emulator id.
set -euo pipefail
cd "$(dirname "$0")/../.."
CONFIG=tool/store_screenshots/screenshots.config.json
json() { node -e "const c=require('./$CONFIG'); $1"; }

LANGS=${1:-$(json "console.log(Object.keys(c.locales).join(' '))")}
DEVICES=${2:-$(json "console.log([...new Set(c.targets.map((t) => t.raw))].join(' '))")}
is_ios() { json "process.exit(c.targets.some((t) => t.raw === '$1' && t.store === 'ios') ? 0 : 1)"; }

for device in $DEVICES; do
  target=$(json "console.log(c.capture['$device'] || '')")
  [[ -z "$target" ]] && { echo "ERROR: capture.$device is not in the config"; exit 1; }
  if is_ios "$device" && ! command -v xcrun >/dev/null; then
    echo "SKIPPED: $device needs macOS; run this script for it on a Mac"
    continue
  fi
  # Boot the iOS simulator if it is off (the Android emulator must already be running: flutter emulators --launch <id>)
  if xcrun simctl list devices available 2>/dev/null | grep -q "$target ("; then
    xcrun simctl boot "$target" 2>/dev/null || true
  fi
  for lang in $LANGS; do
    echo ">> $device / $lang ($target)"
    SCREENSHOT_LOCALE="$lang" SCREENSHOT_DEVICE="$device" flutter drive \
      --driver=test_driver/integration_test.dart \
      --target=integration_test/store_screenshots_test.dart \
      -d "$target" \
      --dart-define=DEMO_MODE=true --dart-define=SCREENSHOT_LOCALE="$lang"
  done
done
echo ">> Raw screens ready: build/screenshots/raw/  ->  node tool/store_screenshots/render.mjs"
