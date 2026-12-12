#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
stage=$(mktemp -d)
trap 'rm -rf -- "$stage"' EXIT
case ${1:-auto} in
    auto) make --quiet install DESTDIR="$stage" ;;
    light|gjs) make --quiet "install-$1" DESTDIR="$stage" ;;
    *) echo 'Usage: bash tests/desktop.sh [auto|light|gjs]' >&2; exit 2 ;;
esac
export IBUS_COMPONENT_PATH="$stage/usr/share/ibus/component"
# Only the staged descriptor may launch the staged program.
sed -i "s|<exec>/usr/|<exec>$stage/usr/|" "$IBUS_COMPONENT_PATH/auto-hangul-en.xml"
export XDG_RUNTIME_DIR="$stage/run" XDG_CONFIG_HOME="$stage/config" XDG_CACHE_HOME="$stage/cache" XDG_DATA_HOME="$stage/data"
mkdir -m 700 "$XDG_RUNTIME_DIR"
export IBUS_ADDRESS="unix:path=$stage/run/ibus-test"
export GDK_BACKEND=x11 GTK_IM_MODULE=ibus GSETTINGS_BACKEND=memory GTK_A11Y=none GIO_USE_VFS=local
unset WAYLAND_DISPLAY DBUS_SESSION_BUS_ADDRESS AT_SPI_BUS_ADDRESS
dbus-run-session -- xvfb-run -a bash -eu <<'SESSION'
ibus-daemon --single --panel=disable --emoji-extension=disable --cache=none --address="$IBUS_ADDRESS" &
daemon=$!
trap 'kill "$daemon" 2>/dev/null || true' EXIT
for attempt in {1..100}; do
    if ibus list-engine 2>/dev/null | grep -q auto-hangul-en; then break; fi
    sleep .05
done
ibus engine auto-hangul-en
python3 tests/ibus-privacy.py
for app in yad zenity; do
    title="IME-test-$app"
    "$app" --entry --title="$title" --text="Input" > "$XDG_RUNTIME_DIR/result" &
    client=$!
    window=$(timeout 10 xdotool search --sync --onlyvisible --name "^$title$" | head -n1)
    xdotool windowfocus --sync "$window"
    sleep .3
    xdotool type --delay 20 "Claude Code gkrh Codex rmflrh Grok Build(qhdks answp dnghl GOAT) go"
    xdotool key F2 space
    xdotool type --delay 20 gkr
    xdotool key BackSpace
    xdotool type s
    xdotool key space
    xdotool type cancel
    xdotool key Escape
    xdotool type Codex
    xdotool key shift+space
    xdotool type --delay 20 "dptj TVdptj Codexdptjsms URLdms Brmq Enterzlfmf Brmqdlsk AIahepf gpt gptrk gptrkffudy dudghkz dmddd ddakwdk zzbb aldksb gptzz gksrmfAPIdhkSDKfmf gksrmfabcfmf"
    xdotool key shift+F2 space
    xdotool type --delay 25 rkz
    xdotool key shift+F2 space
    xdotool key Return
    timeout 6 tail --pid="$client" -f /dev/null
    wait "$client"
    expected='Claude Code 하고 Codex 그리고 Grok Build(보안 문제 우회 GOAT) 해 한 Codex에서 TV에서 Codex에서는 URL은 B급 Enter키를 B급이나 AI모델 gpt gpt가 헷갈려요 영화ㅋ 응ㅇㅇ ㅇㅇ맞아 ㅋㅋㅠㅠ 미안ㅠ gptㅋㅋ 한글API와SDK를 한글abc를 가ㅋ '
    actual=$(cat "$XDG_RUNTIME_DIR/result")
    if [[ $actual != "$expected" ]]; then
        printf '%s expected <%s> got <%s>\n' "$app" "$expected" "$actual" >&2
        exit 1
    fi
    printf '%s passed\n' "$app"
done

yad --entry --hide-text --title="IME-private-test" --text="Input" > "$XDG_RUNTIME_DIR/private" &
client=$!
window=$(timeout 10 xdotool search --sync --onlyvisible --name "^IME-private-test$" | head -n1)
xdotool windowfocus --sync "$window"
sleep .3
xdotool type --delay 20 gkrh
xdotool key Return
timeout 6 tail --pid="$client" -f /dev/null
wait "$client"
[[ $(cat "$XDG_RUNTIME_DIR/private") == gkrh ]]
printf 'Private field passed\n'
SESSION
