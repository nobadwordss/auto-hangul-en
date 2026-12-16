#!/usr/bin/env bash
# Run a real Xlib IM client with no toolkit IM modules in a private X server.
set -euo pipefail
cd "$(dirname "$0")/.."
export KIME_TESTS="$PWD/tests"
export KIME_XIM="${KIME_XIM:-$PWD/build/kime/stage/usr/bin/kime-xim}"
test -x "$KIME_XIM"
work=$(mktemp -d)
echo "Test logs: $work"
export HOME="$work" XDG_RUNTIME_DIR="$work/run" XDG_CONFIG_HOME="$work/config" XDG_CACHE_HOME="$work/cache"
mkdir -m 700 -p "$XDG_RUNTIME_DIR" "$XDG_CONFIG_HOME/kime"
printf 'engine:\n  auto_hangul_en: true\n  default_category: Hangul\n' > "$XDG_CONFIG_HOME/kime/config.yaml"
unset DISPLAY WAYLAND_DISPLAY WAYLAND_SOCKET DBUS_SESSION_BUS_ADDRESS XAUTHORITY GTK_IM_MODULE QT_IM_MODULE IBUS_ADDRESS
"${CC:-cc}" -Wall tests/kime-xim.c $(pkg-config --cflags --libs x11) -o "$work/callbacks"
export LC_ALL=ko_KR.UTF-8 XMODIFIERS=@im=kime
cat > "$work/driver" <<'SESSION'
#!/usr/bin/env bash
set -euo pipefail
if [[ $XDG_SESSION_TYPE == wayland ]]; then
    LC_ALL=C xrandr --query 2> "$HOME/xrandr.log" | grep ' connected'
    cat "$HOME/xrandr.log"
fi
send_keys() {
    if [[ $XDG_SESSION_TYPE == wayland ]]; then
        # Route synthetic keys through KWin instead of XWayland's XTEST bridge.
        PYTHONDONTWRITEBYTECODE=1 PYTHONPATH="$KIME_TESTS" python3 -c '
import sys
from kwin_input import Input
seat = Input()
if sys.argv[1] == "type":
    seat.type_text(sys.argv[2])
else:
    seat.tap(*sys.argv[2:])
' "$@"
    else
        local action=$1
        shift
        xdotool "$action" --delay 40 "$@"
    fi
}
"$KIME_XIM" --log trace >"$HOME/server.log" 2>&1 &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
for _ in {1..100}; do
    if xprop -root XIM_SERVERS | grep -q '@server=kime'; then break; fi
    sleep .05
done
xprop -root XIM_SERVERS | grep '@server=kime'
test_xterm() {
    local style=$1
    echo "xterm $style"
    export RESULT="$HOME/$style"
    mkdir "$RESULT"
    xterm -u8 -title Kime-XIM-test -fa monospace -xrm '*openIm: true' -xrm '*inputMethod: kime' \
        -xrm "*preeditType: $style" -e bash --noprofile --norc -ec '
        IFS= read -r line
        printf "%s\n" "$line" > "$RESULT/normal"
        stty -echo
        touch "$RESULT/hidden"
        IFS= read -r line
        stty echo
        printf "%s\n" "$line" > "$RESULT/password"
        IFS= read -r line
        printf "%s\n" "$line" > "$RESULT/again"
    ' >"$RESULT/xterm.log" 2>&1 &
    client=$!
    window=$(timeout 6 xdotool search --sync --onlyvisible --name '^Kime-XIM-test$' | head -1)
    xdotool windowfocus --sync "$window"
    sleep .3
    send_keys type gks
    sleep .15
    popup=$(xdotool search --onlyvisible --class '^kime$' | head -1)
    xdotool getwindowgeometry --shell "$popup" > "$RESULT/short"
    send_keys type rmfdlqslek
    sleep .15
    popup=$(xdotool search --onlyvisible --class '^kime$' | head -1)
    xdotool getwindowgeometry --shell "$popup" > "$RESULT/long"
    short=$(sed -n 's/^WIDTH=//p' "$RESULT/short")
    long=$(sed -n 's/^WIDTH=//p' "$RESULT/long")
    echo "Preedit width: $short -> $long"
    (( long > short ))
    send_keys key Escape
    send_keys type '1kgrhk 1kgdmf emfdjTek. 120mg/dLfmf 4GiBfh gksrmf hello gksrmf'
    send_keys key F2 space
    send_keys type Codex
    send_keys key shift+space
    send_keys type 'dptj gkr'
    send_keys key BackSpace
    send_keys type 's gkrh gpt gptrk gptrkffudy dudghkz dmddd ddakwdk zzbb aldksb gptzz gksrmfAPIdhkSDKfmf gksrmfabcfmf'
    send_keys key shift+F2 space
    send_keys type rkz
    send_keys key shift+F2
    send_keys key Return
    for _ in {1..60}; do [[ -f $RESULT/hidden ]] && break; sleep .05; done
    test -f "$RESULT/hidden"
    send_keys type gksrmf-90
    send_keys key Return
    for _ in {1..60}; do [[ -f $RESULT/password ]] && break; sleep .05; done
    test -f "$RESULT/password"
    send_keys type gksrmf
    send_keys key Return
    wait "$client"
    cat "$RESULT/normal" "$RESULT/password" "$RESULT/again"
    test "$(cat "$RESULT/normal")" = '1kg과 1kg을 들었다. 120mg/dL를 4GiB로 한글 hello gksrmf Codex에서 한 하고 gpt gpt가 헷갈려요 영화ㅋ 응ㅇㅇ ㅇㅇ맞아 ㅋㅋㅠㅠ 미안ㅠ gptㅋㅋ 한글API와SDK를 한글abc를 가ㅋ'
    test "$(cat "$RESULT/password")" = 'gksrmf-90'
    test "$(cat "$RESULT/again")" = '한글'
    if xdotool search --onlyvisible --class '^kime$' >/dev/null; then
        echo 'Preedit popup stayed open after commit' >&2
        exit 1
    fi
}
test_xterm Root
test_xterm OverTheSpot

"$HOME/callbacks" >"$HOME/events" &
client=$!
window=$(timeout 6 xdotool search --sync --onlyvisible --name '^Kime-XIM-callbacks$' | head -1)
xdotool windowfocus --sync "$window"
send_keys type gksrmf
send_keys key Return
wait "$client"
cat "$HOME/events"
grep -qx 'draw 한글' "$HOME/events"
grep -qx 'done' "$HOME/events"
test "$(grep '^commit ' "$HOME/events")" = 'commit 한글'
kill -0 "$server"
if grep -Eq 'KeyPressEvent|KeyReleaseEvent|Redraw:|한글|gksrmf|\[TRACE\]' "$HOME/server.log"; then
    echo "XIM diagnostics included input data or raw protocol events" >&2
    exit 1
fi
echo 'XIM passed'
SESSION
chmod +x "$work/driver"
if [[ ${1:-x11} == xwayland ]]; then
    unset WAYLAND_SOCKET SESSION_MANAGER QT_IM_MODULES
    export XDG_SESSION_TYPE=wayland XDG_CURRENT_DESKTOP=KDE LIBGL_ALWAYS_SOFTWARE=1
    export XDG_DATA_HOME="$work/data" XDG_STATE_HOME="$work/state"
    dbus-run-session -- timeout 75 kwin_wayland --virtual --xwayland --socket ime-xwayland \
        --no-lockscreen --no-global-shortcuts --exit-with-session "$work/driver" >"$work/kwin.log" 2>&1
    tail -26 "$work/kwin.log"
    grep -q '^XIM passed$' "$work/kwin.log"
else
    XDG_SESSION_TYPE=x11 xvfb-run -a timeout 60 "$work/driver"
fi
