#!/usr/bin/env bash
# Type into Qt and GTK fields in a private KWin session, with Fcitx 5 started by KWin as in Plasma.
# The staged engine must be visible to Fcitx: pass its DESTDIR, or install it first.
set -euo pipefail
cd "$(dirname "$0")/.."
stage=${1:-}
work=$(mktemp -d)
echo "Logs: $work"
export HOME="$work" XDG_RUNTIME_DIR="$work/run" XDG_CONFIG_HOME="$work/config" XDG_CACHE_HOME="$work/cache"
export XDG_DATA_HOME="$work/data" XDG_STATE_HOME="$work/state"
mkdir -p "$XDG_CONFIG_HOME/fcitx5" "$XDG_CACHE_HOME" "$XDG_DATA_HOME"
mkdir -m 700 "$XDG_RUNTIME_DIR"
if [[ $stage ]]; then
    export FCITX_ADDON_DIRS="$(realpath "$stage$(pkg-config --variable=libdir Fcitx5Core)/fcitx5"):$(pkg-config --variable=libdir Fcitx5Core)/fcitx5"
    cp -r "$stage/usr/share/fcitx5" "$XDG_DATA_HOME/"
fi
cat > "$XDG_CONFIG_HOME/kwinrc" <<'CONF'
[Wayland]
InputMethod=/usr/share/applications/fcitx5-wayland-launcher.desktop
VirtualKeyboardEnabled=true
CONF
cat > "$XDG_CONFIG_HOME/fcitx5/profile" <<'CONF'
[Groups/0]
Name=Default
Default Layout=us
DefaultIM=auto-hangul-en
[Groups/0/Items/0]
Name=keyboard-us
[Groups/0/Items/1]
Name=auto-hangul-en
[GroupOrder]
0=Default
CONF
printf '[Behavior]\nActiveByDefault=True\n' > "$XDG_CONFIG_HOME/fcitx5/config"
unset DISPLAY WAYLAND_DISPLAY DBUS_SESSION_BUS_ADDRESS AT_SPI_BUS_ADDRESS SESSION_MANAGER XAUTHORITY
unset GTK_IM_MODULE QT_IM_MODULE QT_IM_MODULES XMODIFIERS IBUS_ADDRESS
export XDG_CURRENT_DESKTOP=KDE XDG_SESSION_TYPE=wayland QT_QPA_PLATFORMTHEME=gnome
export GIO_USE_VFS=local GSETTINGS_BACKEND=memory GTK_A11Y=none GSK_RENDERER=cairo LIBGL_ALWAYS_SOFTWARE=1
dbus-run-session -- bash -eu <<'SESSION'
status=0
timeout 380 kwin_wayland --virtual --width 1200 --height 760 --socket ime-kde --no-lockscreen \
    --no-global-shortcuts --exit-with-session "$PWD/tests/kde-input.py" > "$HOME/kwin.log" 2>&1 || status=$?
echo "KWin exit status: $status"
cat "$HOME/result.log"
grep -q '^All KDE checks passed$' "$HOME/result.log" || { tail -n 40 "$HOME/kwin.log"; exit 1; }
SESSION
