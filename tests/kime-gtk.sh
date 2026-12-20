#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
stage=$(mktemp -d)
trap 'rm -rf -- "$stage"' EXIT
export XDG_CONFIG_HOME="$stage/config" XDG_RUNTIME_DIR="$stage/run" XDG_CACHE_HOME="$stage/cache"
mkdir -m 700 -p "$XDG_RUNTIME_DIR" "$XDG_CONFIG_HOME"
export GSK_RENDERER=cairo GTK_A11Y=none GDK_BACKEND=x11 GSETTINGS_BACKEND=memory
unset WAYLAND_DISPLAY DBUS_SESSION_BUS_ADDRESS AT_SPI_BUS_ADDRESS
dbus-run-session -- xvfb-run -a bash -euo pipefail <<'SESSION'
if [[ -z ${KIME_RUN_GTK:-} ]]; then
    # Exercise the in-tree settings command together with the staged modules.
    export PATH="$PWD/linux:$PATH"
fi
for version in 3 4; do
    "${KIME_RUN_GTK:-linux/kime/run-gtk}" "$version" "${PYTHON:-python3}" - "$version" > "$XDG_RUNTIME_DIR/result" <<'PY' &
import gi, sys
gi.require_version("Gtk", sys.argv[1] + ".0")
from gi.repository import Gtk, GLib
loop = GLib.MainLoop()
window = Gtk.Window(title="Kime-test-" + sys.argv[1])
entry = Gtk.Entry()
# Exercise visibility independently from the password and PIN purposes,
# then return to an ordinary field without changing focus.
cases = [
    (False, Gtk.InputPurpose.FREE_FORM, Gtk.InputHints.NONE),
    (True, Gtk.InputPurpose.PASSWORD, Gtk.InputHints.NONE),
    (True, Gtk.InputPurpose.PIN, Gtk.InputHints.NONE),
]
if sys.argv[1] == "4":
    cases.append((True, Gtk.InputPurpose.FREE_FORM, Gtk.InputHints.PRIVATE))
cases.append((True, Gtk.InputPurpose.FREE_FORM, Gtk.InputHints.NONE))
cases = iter(cases)
def submit(widget):
    print(widget.get_text(), flush=True)
    setting = next(cases, None)
    if setting is None:
        loop.quit()
        return
    widget.set_text("")
    widget.set_visibility(setting[0])
    widget.set_input_purpose(setting[1])
    widget.set_input_hints(setting[2])
entry.connect("activate", submit)
if sys.argv[1] == "3":
    window.add(entry)
    window.show_all()
else:
    window.set_child(entry)
    window.present()
entry.grab_focus()
GLib.timeout_add_seconds(30, loop.quit)
loop.run()
PY
    client=$!
    window=$(timeout 10 xdotool search --sync --onlyvisible --name "^Kime-test-$version$" | head -n1)
    xdotool windowfocus --sync "$window"
    sleep .3
    prefix=""
    if [[ -z ${KIME_RUN_GTK:-} || $KIME_RUN_GTK == /usr/bin/kime-auto-hangul-en ]]; then
        auto-hangul-en off >/dev/null
        xdotool type --delay 35 "gksrmf "
        auto-hangul-en on >/dev/null
        auto-hangul-en word gksrmf 한글입력 >/dev/null
        xdotool type --delay 35 "gksrmf "
        auto-hangul-en word gksrmf - >/dev/null
        auto-hangul-en learn on >/dev/null
        xdotool type --delay 35 ". go"
        xdotool key 68 space
        sleep .2
        [[ $(auto-hangul-en learn list) == $'go\t해' ]]
        auto-hangul-en learn clear
        records="$XDG_CONFIG_HOME/auto-hangul-en/learned.tsv"
        printf 'go\tgo\0\n' > "$records"
        xdotool type --delay 35 ". go"
        xdotool key 68 space
        sleep .2
        "${PYTHON:-python3}" -c 'import pathlib, sys; assert pathlib.Path(sys.argv[1]).read_bytes() == b"go\tgo\0\n"' "$records"
        auto-hangul-en learn clear
        auto-hangul-en learn off >/dev/null
        prefix="gksrmf 한글입력 . 해 . 해 "
    fi
    xdotool type --delay 32 "rm -rf b du -sh djal -aus 1kgrhk 1kgdmf emfdjTek. 120mg"
    # Use the Xvfb hardware codes for keypad divide and main slash.
    # Resolving KP_Divide by name can inject modifiers on Ubuntu 26.04.
    xdotool key 106
    xdotool type --delay 32 "dlfmf 100mg"
    xdotool key 61
    xdotool type --delay 32 "dLfmf 4GiBfh gksrmf hello "
    xdotool type --delay 32 "gksrmf"
    # Xvfb's F2 is keycode 68. Resolving the name with xdotool on
    # Ubuntu 26.04 also presses Alt, which changes the shortcut.
    xdotool key 68 space
    xdotool type --delay 32 "Codex"
    xdotool key shift+space
    xdotool type --delay 32 "dptj dudghkz dmddd ddakwdk zzbb aldksb gptzz gksrmfAPIdhkSDKfmf gksrmfabcfmf"
    xdotool key shift+68 space
    xdotool type --delay 25 rkz
    xdotool key shift+68 space
    xdotool key Return
    expected=$prefix'rm -rf b du -sh 어미 -면 1kg과 1kg을 들었다. 120mg/dl를 100mg/dL를 4GiB로 한글 hello gksrmf Codex에서 영화ㅋ 응ㅇㅇ ㅇㅇ맞아 ㅋㅋㅠㅠ 미안ㅠ gptㅋㅋ 한글API와SDK를 한글abc를 가ㅋ '
    private_cases=3
    if [[ $version == 4 ]]; then private_cases=4; fi
    for ((i = 0; i <= private_cases; ++i)); do
        sleep .2
        xdotool type --delay 32 "gksrmf"
        xdotool key Return
        if (( i < private_cases )); then expected+=$'\ngksrmf'; else expected+=$'\n한글'; fi
    done
    wait "$client"
    actual=$(cat "$XDG_RUNTIME_DIR/result")
    if [[ $actual != "$expected" ]]; then
        printf 'GTK %s unexpected result <%s>\n' "$version" "$actual" >&2
        exit 1
    fi
    echo "GTK $version passed"
done
SESSION
