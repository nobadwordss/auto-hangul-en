"""Exercise the installed Fcitx plugin in a private D-Bus session."""
import subprocess
import time
from gi.repository import Gio, GLib

bus = Gio.bus_get_sync(Gio.BusType.SESSION)
service = "org.fcitx.Fcitx5"
for _ in range(100):
    if bus.call_sync("org.freedesktop.DBus", "/org/freedesktop/DBus", "org.freedesktop.DBus",
                     "NameHasOwner", GLib.Variant("(s)", (service,)), None, 0, 3000, None).unpack()[0]:
        break
    time.sleep(.05)
else:
    raise TimeoutError("Fcitx did not register")

interface = "org.fcitx.Fcitx.InputContext1"
path, _ = bus.call_sync(
    service, "/org/freedesktop/portal/inputmethod", "org.fcitx.Fcitx.InputMethod1",
    "CreateInputContext", GLib.Variant("(a(ss))", ([("program", "package-test")],)),
    None, 0, 3000, None).unpack()


def call(method, signature=None, *args):
    params = GLib.Variant(signature, args) if signature else None
    return bus.call_sync(service, path, interface, method, params, None, 0, 3000, None).unpack()


def replay(keys, expected):
    output = ""
    for key in [*keys, "Return"]:
        sym = {"Return": 0xff0d, "F2": 0xffbf}.get(key, ord(key[0]))
        call("SetSurroundingText", "(suu)", output, len(output), len(output))
        events, handled = call("ProcessKeyEventBatch", "(uuubu)", sym, 0, int(len(key) == 1 and key.isupper()), False, 0)
        for kind, value in events:
            if kind == 0:  # CommitString
                output += value
            elif kind == 3:  # DeleteSurroundingText
                offset, length = value
                assert offset == -length
                output = output[:offset]
        if not handled and key != "Return":
            output += key
    assert output == expected, (output, expected)
    print("Fcitx passed:", expected)


call("FocusIn")
subprocess.run(["fcitx5-remote", "-s", "auto-hangul-en"], check=True)
assert subprocess.check_output(["fcitx5-remote", "-n"], text=True).strip() == "auto-hangul-en"
call("SetCapability", "(t)", 64)  # SurroundingText
replay("Claude Code gkrh Codex", "Claude Code 하고 Codex")
replay("dhsmfdms rmaks go", "오늘은 그만 해")
replay("EKqnsgo", "따분해")
replay(["g", "o", " ", "F2"], "해 ")
call("DestroyIC")
