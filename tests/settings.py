"""Test the installed command and GTK controls in a disposable home and display."""
from pathlib import Path
import os
import runpy
import shutil
import subprocess
import tempfile
import traceback

import gi
gi.require_version("Gtk", "4.0")
from gi.repository import Gtk, GLib

command = shutil.which("auto-hangul-en")
assert command
assert not os.path.lexists("/usr/share/applications/auto-hangul-en.desktop")
assert not list(Path("/usr/share/auto-hangul-en").glob("auto-hangul-en-*.desktop"))


def cli(*args):
    return subprocess.check_output([command, *args], text=True)


def verify():
    window, = Gtk.Window.list_toplevels()
    root = window.get_child()
    top, tabs, bottom = list(root)
    top.get_last_child().set_selected(1)
    for index, key, value in [(1, "cmd", "명령"), (2, "firefox", 1)]:
        tabs.set_current_page(index)
        _, fields, _ = list(tabs.get_nth_page(index))
        name, entry, add = list(fields)
        name.set_text(key)
        if index == 1:
            entry.set_text(value)
        else:
            entry.set_selected(value)
        add.emit("clicked")
    tabs.set_current_page(3)
    learning = tabs.get_nth_page(3)
    learning.get_first_child().set_active(True)
    bottom.get_last_child().emit("clicked")
    assert "mode=on  learning=on  words=1  apps=1" in cli("status")
    assert records.read_bytes() == b"go\tgo\0\n"
    learning.get_last_child().set_active(True)
    bottom.get_last_child().emit("clicked")
    assert not records.exists()
    assert cli("word") == "cmd\t명령\n"
    assert cli("app") == "firefox\toff\n"
    assert (Path(os.environ["XDG_CONFIG_HOME"]) / "auto-hangul-en/settings.tsv").stat().st_mode & 0o777 == 0o600
    cli("word", "cmd", "-")
    cli("app", "firefox", "-")
    assert "mode=off  learning=on  words=0  apps=0" in cli("toggle")
    assert "mode=default" in cli("default")
    assert "learning=off" in cli("learn", "off")
    assert subprocess.run([command, "word", "ab", "a\nb"], stderr=subprocess.DEVNULL).returncode
    assert not cli("word")
    # Stale windows should report the conflict and leave CLI changes intact.
    bottom.get_last_child().emit("clicked")
    assert "다시 열어" in bottom.get_first_child().get_text()
    assert "mode=default  learning=off  words=0  apps=0" in cli("status")


def exercise():
    global passed
    try:
        verify()
        passed = True
    except Exception:
        traceback.print_exc()
    finally:
        for window in Gtk.Window.list_toplevels():
            window.close()
    return False


with tempfile.TemporaryDirectory() as home:
    os.environ.update(XDG_CONFIG_HOME=home, GSETTINGS_BACKEND="memory", GTK_A11Y="none", GSK_RENDERER="cairo")
    api = runpy.run_path(command)
    records = api["learned"]
    records.parent.mkdir(mode=0o700)
    records.write_bytes(b"go\tgo\0\n")
    passed = False
    GLib.timeout_add(400, exercise)
    assert api["gui"](api["Preferences"]()) == 0 and passed
    print("Settings window and command passed")
