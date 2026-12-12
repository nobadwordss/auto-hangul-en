#!/usr/bin/env bash
# Run inside the clean runtime container, without using the checkout's modules.
set -euo pipefail
cd "$(dirname "$0")/.."
export KIME_RUN_GTK=/usr/bin/kime-auto-hangul-en
"$KIME_RUN_GTK" --help
if [[ -e /etc/fedora-release ]]; then
    test -s /usr/share/licenses/kime-auto-hangul-en/THIRD-PARTY
else
    test -s /usr/share/doc/kime-auto-hangul-en/copyright
fi
grep -Fx 'Exec=kime-auto-hangul-en --test' /usr/share/applications/kime-auto-hangul-en.desktop
test ! -e /etc/xdg/autostart/kime.desktop
HOME=$(mktemp -d)
export HOME
trap 'rm -rf -- "$HOME"' EXIT
export XDG_RUNTIME_DIR="$HOME/run" XDG_CONFIG_HOME="$HOME/config" XDG_CACHE_HOME="$HOME/cache"
mkdir -m 700 -p "$XDG_RUNTIME_DIR" "$XDG_CONFIG_HOME/kime"
printf 'engine:\n  default_category: Latin\n' > "$XDG_CONFIG_HOME/kime/config.yaml"
sha256sum "$XDG_CONFIG_HOME/kime/config.yaml" > "$HOME/settings.sha"
export GIO_USE_VFS=local LANG=C.UTF-8 GTK_A11Y=none GSETTINGS_BACKEND=memory GSK_RENDERER=cairo
bash tests/kime-gtk.sh
dbus-run-session -- xvfb-run -a timeout 45 bash -eu <<'SESSION'
"$KIME_RUN_GTK" --test >"$HOME/stdout" &
pid=$!
window=$(timeout 12 xdotool search --sync --onlyvisible --name '^Kime ' | head -1)
xdotool windowfocus --sync "$window"
sleep .5
grep -Fq /usr/libexec/kime-auto-hangul-en/gtk4/ /proc/$pid/maps
xdotool type --delay 35 'gksrmf hello '
xdotool key Return
wait "$pid"
test ! -s "$HOME/stdout"
echo 'Kime desktop test passed'

QT_QPA_PLATFORM=xcb "$KIME_RUN_GTK" qt6 python3 - >"$HOME/qt" <<'PY' &
from PyQt6.QtWidgets import QApplication, QWidget, QVBoxLayout, QLineEdit
app = QApplication([])
window = QWidget()
window.setWindowTitle("AutoInputQt")
layout = QVBoxLayout(window)
a, b = QLineEdit(), QLineEdit()
b.setEchoMode(QLineEdit.EchoMode.Password)
layout.addWidget(a)
layout.addWidget(b)
b.returnPressed.connect(app.quit)
window.show()
a.setFocus()
app.exec()
print(a.text())
print(b.text())
PY
pid=$!
window=$(timeout 12 xdotool search --sync --onlyvisible --name '^AutoInputQt$' | head -1)
xdotool windowfocus --sync "$window"
sleep .5
grep -Fq /usr/libexec/kime-auto-hangul-en/qt6/ /proc/$pid/maps
xdotool type --delay 45 'gksrmf hello gpt '
xdotool key Tab
sleep .3
xdotool type --delay 40 'gksrmf-90'
xdotool key Return
wait "$pid"
cat "$HOME/qt"
test "$(cat "$HOME/qt")" = $'한글 hello gpt \ngksrmf-90'
echo 'Kime Qt 6 passed'
SESSION
sha256sum --check "$HOME/settings.sha"
