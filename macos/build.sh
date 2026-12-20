#!/bin/bash
# Build AutoHangulEn.app with the Command Line Tools. It installs nothing.
set -euo pipefail
cd "$(dirname "$0")"
# Signing rejects Finder or file provider attributes, which a synced folder can
# add. Use a new local folder by default.
out=${1:-$(mktemp -d "${TMPDIR:-/tmp}/auto-hangul-en.XXXXXX")}
app="$out/AutoHangulEn.app/Contents"
mkdir -p "$app/MacOS" "$app/Resources/ko.lproj"
cp Info.plist "$app/Info.plist"
cp "${CORE_DIR:-..}/dubeolsik.js" "$app/Resources/dubeolsik.js"
printf '%s\n' '"CFBundleName" = "한영 자동";' '"CFBundleDisplayName" = "한영 자동";' \
    '"io.github.nobadwordss.inputmethod.AutoHangulEn" = "한영 자동";' > "$app/Resources/ko.lproj/InfoPlist.strings"
mkdir -p "$app/Resources/en.lproj"
printf '%s\n' '"CFBundleName" = "Auto Hangul";' '"CFBundleDisplayName" = "Auto Hangul";' \
    '"io.github.nobadwordss.inputmethod.AutoHangulEn" = "Auto Hangul";' > "$app/Resources/en.lproj/InfoPlist.strings"
plutil -lint "$app/Info.plist"
sdk=$(xcrun --show-sdk-path 2>/dev/null)
# No modules, so the compiler needs no cache outside this folder.
"$(xcrun --find clang 2>/dev/null)" -isysroot "$sdk" -mmacosx-version-min=12.0 -fobjc-arc -O2 -Wall -Wextra \
    -framework Cocoa -framework Carbon -framework InputMethodKit -framework JavaScriptCore \
    main.m -o "$app/MacOS/AutoHangulEn"
codesign --force --sign - "$out/AutoHangulEn.app"
echo "$out/AutoHangulEn.app"
