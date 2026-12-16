#!/usr/bin/python3
"""Type synthetic fixture text into native Wayland widgets under a private compositor."""
import json
import os
from pathlib import Path
import subprocess
import sys
import time

home = Path.home()
stage = Path(os.environ["KIME_STAGE"])


def qt_client(version):
    if version == "6":
        from PyQt6.QtWidgets import QApplication, QLineEdit, QVBoxLayout, QWidget
    else:
        from PyQt5.QtWidgets import QApplication, QLineEdit, QVBoxLayout, QWidget

    class Field(QLineEdit):
        def __init__(self):
            super().__init__()
            self.composing = False
            self.saw_hangul = False

        def inputMethodEvent(self, event):
            self.composing |= bool(event.preeditString())
            self.saw_hangul |= event.preeditString() == "한글"
            super().inputMethodEvent(event)

    app = QApplication([])
    assert app.platformName().startswith("wayland")
    window = QWidget()
    layout = QVBoxLayout(window)
    fields = [Field(), Field(), Field()]
    fields[2].setEchoMode(QLineEdit.EchoMode.Password)

    def submit():
        loaded = "libkimeplatforminputcontextplugin.so" in Path("/proc/self/maps").read_text()
        print(json.dumps([*[f.text() for f in fields], fields[0].saw_hangul,
                          fields[2].composing, loaded]), flush=True)
        app.quit()

    for field in fields:
        layout.addWidget(field)
        field.returnPressed.connect(submit)
    window.showMaximized()
    fields[0].setFocus()
    (app.exec if version == "6" else app.exec_)()


def gtk_client():
    import gi
    gi.require_version("Gtk", "4.0")
    from gi.repository import GLib, Gtk
    loop = GLib.MainLoop()
    window = Gtk.Window()
    layout = Gtk.Box(orientation=Gtk.Orientation.VERTICAL)
    fields = [Gtk.Entry() for _ in range(3)]
    fields[2].set_visibility(False)
    fields[2].set_input_purpose(Gtk.InputPurpose.PASSWORD)

    def submit(_):
        print(json.dumps([f.get_text() for f in fields]), flush=True)
        loop.quit()

    for field in fields:
        layout.append(field)
        field.connect("activate", submit)
    window.set_child(layout)
    window.present()
    fields[0].grab_focus()
    loop.run()


def check(seat, toolkit, plugin, log):
    env = dict(os.environ, QT_QPA_PLATFORM="wayland", GDK_BACKEND="wayland")
    env.pop("DISPLAY", None)
    if plugin:
        lib = next(stage.rglob("libkime_engine.so")).parent
        module = next(stage.rglob(f"qt{toolkit}/plugins/platforminputcontexts/libkimeplatforminputcontextplugin.so"))
        env.update(QT_IM_MODULE="kime", QT_PLUGIN_PATH=str(module.parent.parent),
                   LD_LIBRARY_PATH=str(lib))
    trace = home / "protocol.log"
    offset = trace.stat().st_size if trace.exists() else 0
    with open(home / "clients.log", "a") as errors:
        client = subprocess.Popen([sys.executable, __file__, toolkit], stdout=subprocess.PIPE,
                                  stderr=errors, text=True, env=env)
    time.sleep(1.4)
    if client.poll() is None:
        seat.type_text("1kgrhk 1kgdmf emfdjTek. 120mg/dLfmf 4GiBfh gksrmf hello gksrmf")
        seat.tap("F2", "space")
        seat.type_text("Codex")
        seat.tap("shift+space")
        seat.type_text("dptj")
        seat.tap("Tab")
        time.sleep(.2)
        seat.type_text("gkr")
        seat.tap("BackSpace")
        seat.type_text("s")
        seat.tap("space")
        seat.type_text("cancel")
        seat.tap("Escape")
        seat.type_text("gkrh")
        seat.tap("Tab")
        time.sleep(.2)
        seat.type_text("gksrmf-90")
        seat.tap("Return")
    try:
        raw = client.communicate(timeout=4)[0]
    except subprocess.TimeoutExpired:
        client.kill()
        raw = client.communicate()[0]
    actual = json.loads(raw) if raw else None
    expected = ["1kg과 1kg을 들었다. 120mg/dL를 4GiB로 한글 hello gksrmf Codex에서", "한 하고", "gksrmf-90"]
    if toolkit != "gtk":
        expected += [True, False, plugin]
    protocol = trace.read_bytes()[offset:] if trace.exists() else b""
    native = b".commit_string(" in protocol
    expected_protocol = b"zwp_input_method_v2" if isinstance(seat, NestedInput) else b"zwp_input_method_context_v1"
    route_ok = not native if plugin else any(
        expected_protocol in line and b".commit_string(" in line for line in protocol.splitlines()
    )
    ok = client.returncode == 0 and actual == expected and route_ok
    print("PASS" if ok else "FAIL", "GTK4" if toolkit == "gtk" else "Qt" + toolkit,
          "plugin" if plugin else "native", actual, "protocol commits:", native, file=log, flush=True)
    return ok


class NestedInput:
    def type_text(self, text):
        subprocess.run(["xdotool", "type", "--delay", "45", text], check=True)

    def tap(self, *keys):
        subprocess.run(["xdotool", "key", "--delay", "60", *keys], check=True)


def run():
    if os.environ.get("XDG_CURRENT_DESKTOP") == "sway":
        seat = NestedInput()
        routes = [("gtk", False), ("6", False)]
    else:
        from kwin_input import Input
        seat = Input()
        routes = [("6", False), ("5", False), ("gtk", False), ("6", True), ("5", True)]
    with open(home / "result.log", "w") as log:
        time.sleep(1)
        results = [check(seat, tool, plugin, log) for tool, plugin in routes]
        if all(results):
            print("All Kime checks passed", file=log)


if __name__ == "__main__":
    if len(sys.argv) == 1:
        run()
    elif sys.argv[1] == "gtk":
        gtk_client()
    else:
        qt_client(sys.argv[1])
