#!/usr/bin/env bash
# Measure one installed tree in an isolated IBus session (no live desktop).
set -euo pipefail
stage=$(realpath "${1:?Pass a staged installation directory}")
cd "$(dirname "$0")"
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
export XDG_RUNTIME_DIR="$tmp/run" XDG_CONFIG_HOME="$tmp/config" XDG_CACHE_HOME="$tmp/cache" XDG_DATA_HOME="$tmp/data"
mkdir -m 700 "$XDG_RUNTIME_DIR"
export IBUS_ADDRESS="unix:path=$XDG_RUNTIME_DIR/bus"
export IBUS_COMPONENT_PATH="$tmp/components" GIO_USE_VFS=local GSETTINGS_BACKEND=memory
mkdir "$IBUS_COMPONENT_PATH"
sed "s|<exec>/usr/|<exec>$stage/usr/|" "$stage/usr/share/ibus/component/auto-hangul-en.xml" > "$IBUS_COMPONENT_PATH/engine.xml"
unset DISPLAY WAYLAND_DISPLAY DBUS_SESSION_BUS_ADDRESS AT_SPI_BUS_ADDRESS
dbus-run-session -- bash -eu -c '
    ibus-daemon --single --panel=disable --emoji-extension=disable --cache=none --address="$IBUS_ADDRESS" >&2 &
    daemon=$!
    trap "kill $daemon 2>/dev/null || true" EXIT
    for i in {1..100}; do
        if ibus list-engine 2>/dev/null | grep -q auto-hangul-en; then break; fi
        sleep .05
    done
    /usr/bin/python3 footprint.py
'
