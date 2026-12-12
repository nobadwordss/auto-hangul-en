#!/usr/bin/env bash
# Test Kime in a private KWin (input-method v1) or Sway (v2) session.
set -euo pipefail
cd "$(dirname "$0")/.."
export KIME_STAGE="$PWD/build/kime/stage/usr"
test -x "$KIME_STAGE/bin/kime-wayland"
work=$(mktemp -d)
echo "Test logs: $work"
export HOME="$work" XDG_RUNTIME_DIR="$work/run" XDG_CONFIG_HOME="$work/config" XDG_CACHE_HOME="$work/cache"
export XDG_DATA_HOME="$work/data" XDG_STATE_HOME="$work/state"
mkdir -p "$XDG_CONFIG_HOME/kime" "$XDG_CACHE_HOME" "$XDG_DATA_HOME/applications"
mkdir -m 700 "$XDG_RUNTIME_DIR"
printf 'engine:\n  auto_hangul_en: true\n  default_category: Hangul\n' > "$XDG_CONFIG_HOME/kime/config.yaml"
unset DISPLAY WAYLAND_DISPLAY WAYLAND_SOCKET DBUS_SESSION_BUS_ADDRESS AT_SPI_BUS_ADDRESS SESSION_MANAGER XAUTHORITY
unset GTK_IM_MODULE QT_IM_MODULE QT_IM_MODULES XMODIFIERS IBUS_ADDRESS KIME_AUTO_HANGUL_EN QT_PLUGIN_PATH
export XDG_CURRENT_DESKTOP=KDE XDG_SESSION_TYPE=wayland QT_QPA_PLATFORMTHEME=gnome
export GIO_USE_VFS=local GSETTINGS_BACKEND=memory GTK_A11Y=none GSK_RENDERER=cairo LIBGL_ALWAYS_SOFTWARE=1
cat > "$work/launch-kime" <<'LAUNCH'
#!/bin/sh
# Only this isolated test records the protocol to check the native route.
# Kime itself must not log key events or surrounding text even at trace.
exec env WAYLAND_DEBUG=client "$KIME_STAGE/bin/kime-wayland" --log trace 2>> "$HOME/protocol.log"
LAUNCH
chmod +x "$work/launch-kime"
check_diagnostics() {
    if grep -Eq '\[TRACE\]|input_method_v2 event:|Start repeating ' "$work/protocol.log"; then
        echo 'Unexpected Kime event trace' >&2
        exit 1
    fi
}
if [[ ${1:-kwin} == sway ]]; then
    # Xvfb hosts a nested compositor. Its clients connect only to Wayland.
    export WLR_BACKENDS=x11 WLR_RENDERER=pixman XDG_CURRENT_DESKTOP=sway
    echo 'xwayland disable' > "$work/sway.conf"
    dbus-run-session -- xvfb-run -a timeout 60 bash -euo pipefail <<'SWAY'
sway -c "$HOME/sway.conf" >"$HOME/sway.log" 2>&1 &
wm=$!
trap 'kill "$wm" 2>/dev/null || true' EXIT
for i in {1..50}; do
    socket=$(find "$XDG_RUNTIME_DIR" -type s -name 'wayland-*' -print -quit)
    [[ -n $socket ]] && break
    sleep .1
done
test -n "$socket" || { tail -12 "$HOME/sway.log"; exit 1; }
export WAYLAND_DISPLAY="${socket##*/}"
"$HOME/launch-kime" &
ime=$!
sleep .6
kill -0 "$ime" || { tail -12 "$HOME/protocol.log"; exit 1; }
win=$(xdotool search --onlyvisible --name ".*" | tail -1)
xdotool windowfocus "$win" mousemove 300 300
tests/kime-wayland.py
SWAY
    cat "$work/result.log"
    grep -q '^All Kime checks passed$' "$work/result.log"
    check_diagnostics
    exit
fi
desktop="$XDG_DATA_HOME/applications/kime-test.desktop"
cat > "$desktop" <<DESKTOP
[Desktop Entry]
Name=Kime Test
Exec=$work/launch-kime
Type=Application
X-KDE-Wayland-VirtualKeyboard=true
DESKTOP
printf '[Wayland]\nInputMethod=%s\nVirtualKeyboardEnabled=true\n' "$desktop" > "$XDG_CONFIG_HOME/kwinrc"
status=0
dbus-run-session -- timeout 100 kwin_wayland --virtual --width 1200 --height 760 --socket ime-kime \
    --no-lockscreen --no-global-shortcuts --exit-with-session "$PWD/tests/kime-wayland.py" > "$work/kwin.log" 2>&1 || status=$?
cat "$work/result.log" || true
if ! grep -q '^All Kime checks passed$' "$work/result.log"; then
    echo "KWin exit status: $status"
    tail -30 "$work/kwin.log"
    exit 1
fi
check_diagnostics
