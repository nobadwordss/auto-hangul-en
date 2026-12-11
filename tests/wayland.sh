#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
stage=$(mktemp -d)
# The document portal may unmount $stage/run/doc a moment after the session ends.
trap 'status=$?; rm -rf -- "$stage" 2>/dev/null || { sleep 1; rm -rf -- "$stage"; }; exit $status' EXIT
make --quiet install DESTDIR="$stage"
components="$stage/usr/share/ibus/component"
sed -i "s|<exec>/usr/|<exec>$stage/usr/|" "$components/auto-hangul-en.xml"
# Keep the user's installed engine descriptors out of the isolated session.
cp /usr/share/ibus/component/simple.xml "$components/"
export IBUS_COMPONENT_PATH="$components"
export XDG_RUNTIME_DIR="$stage/run" XDG_CONFIG_HOME="$stage/config" XDG_CACHE_HOME="$stage/cache" XDG_DATA_HOME="$stage/data" XDG_STATE_HOME="$stage/state"
mkdir -m 700 "$XDG_RUNTIME_DIR"
export IBUS_ADDRESS="unix:path=$XDG_RUNTIME_DIR/ibus-test"
export WAYLAND_DISPLAY=ime-test GDK_BACKEND=wayland XDG_SESSION_TYPE=wayland
export GIO_USE_VFS=local GSK_RENDERER=cairo GTK_A11Y=none GSETTINGS_BACKEND=keyfile
unset DISPLAY XAUTHORITY GTK_IM_MODULE DBUS_SESSION_BUS_ADDRESS AT_SPI_BUS_ADDRESS SESSION_MANAGER
dbus-run-session -- bash -eu <<'SESSION'
gsettings set org.gnome.shell welcome-dialog-last-shown-version "99"
gsettings set org.gnome.shell disable-user-extensions true
gsettings set org.gnome.desktop.input-sources sources "[('ibus', 'auto-hangul-en'), ('ibus', 'auto-hangul-en-raw')]"
gsettings set org.gnome.desktop.input-sources xkb-options "['korean:ralt_hangul']"  # right Alt is the Hangul key
ibus-daemon --single --panel=disable --emoji-extension=disable --cache=none --address="$IBUS_ADDRESS" >"$XDG_RUNTIME_DIR/ibus.log" 2>&1 &
daemon=$!
for i in {1..150}; do
    if ibus list-engine 2>/dev/null | grep -q auto-hangul-en; then break; fi
    sleep .1
done
gnome-shell --headless --no-x11 --virtual-monitor 1280x800 --wayland-display="$WAYLAND_DISPLAY" >"$XDG_RUNTIME_DIR/shell.log" 2>&1 &
shell_pid=$!
cleanup() {
    status=$?
    if ((status)); then cat "$XDG_RUNTIME_DIR/"{shell,ibus}.log >&2; fi
    kill "$shell_pid" "$daemon" 2>/dev/null || true
    wait "$shell_pid" "$daemon" 2>/dev/null || true
}
trap cleanup EXIT
for i in {1..150}; do
    if [[ -S "$XDG_RUNTIME_DIR/$WAYLAND_DISPLAY" ]] && [[ $(ibus engine 2>/dev/null) = auto-hangul-en ]]; then break; fi
    kill -0 "$shell_pid"
    sleep .1
done
[[ $(ibus engine) = auto-hangul-en ]]
sleep 3
/usr/bin/python3 tests/wayland-input.py "$shell_pid"
SESSION
