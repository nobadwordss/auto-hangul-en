#!/usr/bin/env bash
# Run in a disposable container with only the installed packages and runtime dependencies.
set -euo pipefail
export LANG=C.UTF-8
bash tests/footprint.sh /
export HOME=$(mktemp -d)
export XDG_RUNTIME_DIR="$HOME/run" XDG_CONFIG_HOME="$HOME/config"
mkdir -m 700 "$XDG_RUNTIME_DIR"
mkdir -p "$XDG_CONFIG_HOME/fcitx5"
cat > "$XDG_CONFIG_HOME/fcitx5/profile" <<'PROFILE'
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
PROFILE
dbus-run-session -- bash -eu <<'SESSION'
fcitx5 --disable=all --enable=keyboard,dbus,dbusfrontend,autohangul &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
export AUTO_HANGUL_PACKAGE_TEST=1
python3 tests/fcitx-input.py
fcitx5-remote -e
wait "$pid"
trap - EXIT
SESSION
