#!/usr/bin/python3
"""Run by kde.sh inside its private KWin. Keys and clicks enter through KWin's remote desktop input (libei)."""
import json
import os
from pathlib import Path
import subprocess
import sys
import time


def qt_fields():
    from PyQt6.QtWidgets import QApplication, QLineEdit, QVBoxLayout, QWidget
    app = QApplication([])
    window = QWidget()
    layout = QVBoxLayout(window)
    fields = [QLineEdit(), QLineEdit(), QLineEdit()]
    fields[2].setEchoMode(QLineEdit.EchoMode.Password)

    def submit():
        print(json.dumps([field.text() for field in fields]), flush=True)
        app.quit()

    for field in fields:
        layout.addWidget(field)
        field.returnPressed.connect(submit)
    window.showMaximized()
    fields[0].setFocus()
    app.exec()


# Four lines read by bash; the third one hidden, as sudo reads a password.
LINES = 'for v in a b c d; do if [ $v = c ]; then IFS= read -rs $v; else IFS= read -r $v; fi; done;' \
    ' printf "%s|%s|%s|%s" "$a" "$b" "$c" "$d" > "$1"'


def terminal(kind):
    out = Path(os.environ["XDG_RUNTIME_DIR"]) / f"{kind}-lines"
    shell = ["/bin/bash", "--norc", "--noprofile", "-c", LINES, "lines", str(out)]
    if kind == "--konsole":
        subprocess.run(["konsole", "--nofork", "-e", *shell], stderr=subprocess.DEVNULL)
    else:
        import gi
        gi.require_version("Gtk", "4.0")
        gi.require_version("Vte", "3.91")
        from gi.repository import GLib, Gtk, Vte
        Gtk.init()
        loop = GLib.MainLoop()
        window = Gtk.Window()
        vte = Vte.Terminal()
        window.set_child(vte)
        vte.spawn_async(Vte.PtyFlags.DEFAULT, None, shell, None, GLib.SpawnFlags.DEFAULT, None, None, -1, None, None)
        vte.connect("child-exited", lambda *_: loop.quit())
        window.maximize()
        window.present()
        vte.grab_focus()
        loop.run()
    print(out.read_text(), flush=True)


if sys.argv[1:] == ["--qt"]:
    qt_fields()
    sys.exit()
if sys.argv[1:] in (["--konsole"], ["--vte"]):
    terminal(sys.argv[1])
    sys.exit()

log = open(Path(os.environ["HOME"]) / "result.log", "w", buffering=1)


def remote(*args):
    return subprocess.run(["fcitx5-remote", *args], capture_output=True, text=True).stdout.strip()


def frontend():
    """How the focused field reaches Fcitx: wayland_v* through KWin, dbus through a toolkit module."""
    info = subprocess.run(["gdbus", "call", "--session", "--dest", "org.fcitx.Fcitx5", "--object-path", "/controller",
                           "--method", "org.fcitx.Fcitx.Controller1.DebugInfo"], capture_output=True, text=True).stdout
    focused = [line for line in info.split("\\n") if "focus:1" in line]
    return focused[0].split("frontend:")[1].split()[0] if focused else info


def run(name, command, steps, expected, modules):
    env = {k: v for k, v in os.environ.items() if k not in ("DISPLAY",)}
    env.update(QT_QPA_PLATFORM="wayland", GDK_BACKEND="wayland", **modules)
    with open(Path(os.environ["HOME"]) / "client.log", "a") as errors:
        client = subprocess.Popen(command, stdout=subprocess.PIPE, stderr=errors, text=True, env=env)
    time.sleep(2.5)
    if remote("-n") != "auto-hangul-en":
        remote("-s", "auto-hangul-en")
        time.sleep(.2)
    route = frontend()
    steps()
    time.sleep(.2)
    tap("Return")
    try:
        actual = client.communicate(timeout=6)[0].strip()
    except subprocess.TimeoutExpired:
        client.kill()
        actual = "(no answer)"
    if command[-1] == "--qt" and actual.startswith("["):
        actual = json.loads(actual)
    ok = actual == expected
    print(("ok   " if ok else "FAIL ") + name, f"[{route}]", actual if ok else f"{actual!r}, expected {expected!r}", file=log)
    return ok


def editing():
    type_text("cancel")
    tap("Escape")  # must not close the dialog
    type_text("1kgrhk 1kgdmf emfdjTek. 120mg/dLfmf 4GiBfh claude gksrmf go ")
    tap("F2")
    type_text("Claude Code gkrh go")
    tap("F2")
    type_text(" gkr")
    tap("BackSpace")
    type_text("s Codex")
    tap("shift+space")
    type_text("dptj Enterzlfmf cosjfAdptj vlt work 183/76, dudghkzz! TVdptj")


EDITED = ("1kg과 1kg을 들었다. 120mg/dL를 4GiB로 claude 한글 해 Claude Code 하고 해 한 "
          "Codex에서 Enter키를 채널A에서 핏 work 183/76, 영화ㅋㅋ! TV에서")


def fields():
    editing()
    tap("Tab")  # commits the word and moves on
    type_text("gkrh")
    tap("ctrl+a")  # a shortcut reaches the application after the word
    type_text("tkdlwm")
    tap("ctrl+space")  # leaving the input method keeps the word
    type_text(" gkrh")
    tap("ctrl+space")
    tap("Tab")
    type_text("gkrh-90")


def terminal_lines(gtk):
    def steps():
        if gtk:
            type_text("sudo dnf upgrade")  # terminals start with the plain keyboard
            tap("Return")
            tap("ctrl+space")
        else:
            type_text("gksrmf")  # Konsole does not say it is a terminal
            tap("Return")
        type_text("gksrmf")
        tap("Return")
        time.sleep(.3)
        type_text("dkssudgktpdy")  # the hidden line, like a sudo password
        tap("Return")
        time.sleep(.3)
        type_text("gksrmf")
    return steps


def click_away():
    type_text("gkrh")
    seat.click(600, 400)  # the second field
    time.sleep(.3)
    type_text("work")


try:
    for _ in range(100):
        if remote("--check") == "" and remote("-n"):
            break
        time.sleep(.1)
    time.sleep(2)
    print("Fcitx input method:", remote("-n"), file=log)
    from kwin_input import Input
    seat = Input()
    type_text, tap = seat.type_text, seat.tap
    qt = [sys.executable, __file__, "--qt"]
    results = []
    for label, modules in (("Wayland", {}), ("Fcitx module", {"QT_IM_MODULE": "fcitx", "GTK_IM_MODULE": "fcitx"})):
        results += [
            run(f"Qt fields, {label}:", qt, fields, [EDITED, "사이즈 gkrh", "gkrh-90"], modules),
            run(f"Qt click, {label}:", qt, click_away, ["하고", "work", ""], modules),
            run(f"GTK 4 entry, {label}:", ["zenity", "--entry"], editing, EDITED, modules),
            run(f"GTK 3 entry, {label}:", ["yad", "--entry"], editing, EDITED, modules),
            run(f"Konsole, {label}:", [sys.executable, __file__, "--konsole"], terminal_lines(False),
                "한글|한글|dkssudgktpdy|한글", modules),
            # Only KWin passes on that a GTK widget is a terminal; the GTK module does not.
            run(f"GTK terminal, {label}:", [sys.executable, __file__, "--vte"], terminal_lines(not modules),
                "sudo dnf upgrade|한글|dkssudgktpdy|한글" if not modules else "한글|한글|dkssudgktpdy|한글", modules),
        ]
    if all(results):
        print("All KDE checks passed", file=log)
except Exception as error:
    print("ERROR", repr(error), file=log)
    raise
