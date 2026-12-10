"""Send test keystrokes solely to the compositor started by wayland.sh."""
import os
import gi
import re
import subprocess
import sys
import tempfile
import time
from pathlib import Path

from gi.repository import Gio, GLib

def field_probe(tab=False):
    gi.require_version("Gtk", "4.0")
    from gi.repository import Gtk
    Gtk.init()
    loop = GLib.MainLoop()
    window = Gtk.Window()
    entry = Gtk.Entry()
    if not tab:
        entry.set_visibility(False)
        entry.set_input_purpose(Gtk.InputPurpose.PASSWORD)
    def submit(widget):
        print(widget.get_text(), flush=True)
        loop.quit()
    if tab:
        second = Gtk.Entry()
        box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL)
        box.append(entry)
        box.append(second)
        window.set_child(box)
        def submit_pair(widget):
            print(entry.get_text() + "|" + widget.get_text(), flush=True)
            loop.quit()
        second.connect("activate", submit_pair)
    else:
        entry.connect("activate", submit)
        window.set_child(entry)
    window.present()
    entry.grab_focus()
    loop.run()


if sys.argv[1:] in (["--password-probe"], ["--tab-probe"]):
    field_probe(tab=sys.argv[1] == "--tab-probe")
    sys.exit()

bus = Gio.bus_get_sync(Gio.BusType.SESSION)
service = "org.gnome.Mutter.RemoteDesktop"


def call(name, path, interface, method, args=None):
    return bus.call_sync(name, path, interface, method, args, None, 0, 4000, None).unpack()


owner_pid, = call("org.freedesktop.DBus", "/org/freedesktop/DBus", "org.freedesktop.DBus",
                  "GetConnectionUnixProcessID", GLib.Variant("(s)", (service,)))
if owner_pid != int(sys.argv[1]):
    raise RuntimeError("Expected the isolated compositor")
session, = call(service, "/org/gnome/Mutter/RemoteDesktop", service, "CreateSession")


def remote(method, args=None):
    call(service, session, service + ".Session", method, args)


def key(symbol, pressed):
    remote("NotifyKeyboardKeysym", GLib.Variant("(ub)", (symbol, pressed)))


def tap(symbol):
    key(symbol, True)
    key(symbol, False)
    time.sleep(.02)


def type_text(text):
    for char in text:
        tap(ord(char))


def check(app, hidden=False):
    args = [app, "--entry", "--title=IME Wayland test", "--text=Input"]
    if app in ("password-probe", "tab-probe"):
        args = [sys.executable, __file__, "--" + app]
    elif hidden:
        args.append("--hide-text")
    with tempfile.TemporaryDirectory(dir=os.environ["XDG_RUNTIME_DIR"]) as temp:
        trace = Path(temp) / "client.log"
        with trace.open("w") as log:
            proc = subprocess.Popen(args, stdout=subprocess.PIPE, text=True, stderr=log,
                                    env=dict(os.environ, WAYLAND_DEBUG="client"))
        try:
            for _ in range(160):
                # wl_keyboard.enter confirms that the native client got keyboard focus.
                data = trace.read_text(errors="replace")
                if re.search(r"wl_keyboard[#@]\d+\.enter\(", data):
                    break
                if proc.poll() is not None:
                    raise RuntimeError(data[-2000:])
                time.sleep(.05)
            else:
                raise RuntimeError("Wayland keyboard focus timed out: " + data[-2000:])
            time.sleep(.25)
            if app == "tab-probe":
                type_text("TVdptj xl ")
                tap(0xff09)  # Tab: commit and move to the next field
                type_text("tkdlwm Codexdptjsms")
                expected = "TV에서 티 |사이즈 Codex에서는"
            elif hidden:
                type_text("gkrh")
                expected = "gkrh"
            else:
                type_text("Claude Code gkrh Codex rmflrh Grok go")
                tap(0xffbf)  # F2
                type_text(" gkr")
                tap(0xff08)  # BackSpace
                type_text("s cancel")
                tap(0xff1b)  # Escape
                type_text("Codex")
                key(0xffe1, True)  # Shift+Space
                tap(32)
                key(0xffe1, False)
                type_text("dptj TVdptj Codexdptjsms URLdms Brmq Enterzlfmf Brmqdlsk AIahepf")
                type_text(" cosjfA cosjfAdptj roffjrtlS")
                type_text(" aucm")
                tap(0xff08)  # Return to 몇, then retype the unit and particle.
                type_text("mdlsk dhffptvdptj")
                type_text(" Rmx dudghkzz tvdptj YHandur mm anrpkg qkfcgeh")
                type_text(" mtkdlwm tkdlwmsms xl, xl tkdlwm, gmls xl gkswkd")
                type_text(" 183/76 xl, 2xl, fpdldjem xl tkdlwm, xl dksdp")
                type_text(" tkdlwm: xl, fhrh xl tkdlwm, qhxhd xl wkf dksskdy")
                expected = "Claude Code 하고 Codex 그리고 Grok 해 한 Codex에서 TV에서 Codex에서는 URL은 B급 Enter키를 B급이나 AI모델"
                expected += " 채널A 채널A에서 갤럭시S"
                expected += " 몇m이나 올레tv에서"
                expected += " 끝 영화ㅋㅋ tv에서 YH무역 mm 무게kg 발cg도"
                expected += " m사이즈 사이즈는 xl, xl 사이즈, 흰 티 한장"
                expected += " 183/76 xl, 2xl, 레이어드 티 사이즈, 티 안에"
                expected += " 사이즈: xl, 로고 티 사이즈, 보통 티 잘 안나요"
            tap(0xff0d)  # Return
            actual = proc.communicate(timeout=6)[0].rstrip("\n")
            protocol = trace.read_text(errors="replace")
            content_types = re.findall(r"zwp_text_input_v3[#@]\d+\.set_content_type\((\d+), (\d+)\)", protocol)
            print(f"{app} hidden={hidden}, text-input-v3: {list(dict.fromkeys(content_types))}", flush=True)
            if not content_types:
                raise AssertionError("No native Wayland text-input-v3 content type observed")
            if app == "password-probe" and not any(int(p) == 8 for _, p in content_types):
                raise AssertionError("GTK password purpose was not advertised")
            if hidden and app != "password-probe" and not proc.returncode and actual != expected:
                print(f"{app}: hidden-field bypass FAILED, synthetic input became {actual!r}", flush=True)
                return False
            if proc.returncode or actual != expected:
                raise AssertionError(f"{app}: expected {expected!r}, got {actual!r} (exit {proc.returncode})")
            print(f"{app} ({'hidden' if hidden else 'mixed'}): {actual}", flush=True)
            return True
        finally:
            if proc.poll() is None:
                proc.kill()
                proc.wait()


remote("Start")
try:
    tap(0xffe1)  # Establish the virtual keyboard seat.
    tap(0xff1b)  # Leave the shell startup overview.
    time.sleep(.5)
    check("yad")
    check("zenity")
    check("tab-probe")
    check("password-probe", hidden=True)
    hidden_results = [check(app, hidden=True) for app in ("yad", "zenity")]
    if not all(hidden_results):
        sys.exit(1)
finally:
    remote("Stop")
