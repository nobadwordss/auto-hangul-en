"""Exercise both IBus engines on a disposable bus with synthetic keys only."""
import os
import time
import gi

gi.require_version("IBus", "1.0")
from gi.repository import GLib, IBus

# Require the test bus so this probe cannot switch the desktop input method.
if not __debug__ or os.environ.get("IBUS_ADDRESS") != "unix:path=" + os.environ["XDG_RUNTIME_DIR"] + "/ibus-test":
    raise SystemExit("Run through tests/desktop.sh with Python assertions enabled")
IBus.init()
bus = IBus.Bus.new()
ic = bus.create_input_context("auto-hangul-privacy-test")
ic.set_capabilities(IBus.Capabilite.PREEDIT_TEXT | IBus.Capabilite.AUXILIARY_TEXT | IBus.Capabilite.FOCUS)
events = []
# Keep each borrowed IBusText alive until the native signal returns.
pending = []


def receive(kind, text, visible=True):
    pending.append(text)
    if visible:
        events.append((kind, text.get_text()))


ic.connect("commit-text", lambda _ic, text: receive("commit", text))
ic.connect("update-preedit-text", lambda _ic, text, pos, visible: receive("preedit", text, visible))
ic.connect("update-auxiliary-text", lambda _ic, text, visible: receive("hint", text, visible))


def drain():
    context = GLib.MainContext.default()
    time.sleep(.04)
    while context.pending():
        context.iteration(False)
    pending.clear()


def type_sample():
    return [ic.process_key_event(ord(key), 0, 0) for key in "gksrmf"]


ic.focus_in()
ic.set_engine("auto-hangul-en")
for _ in range(60):
    drain()
    engine = ic.get_engine()
    if engine and engine.get_name() == "auto-hangul-en":
        break
else:
    raise TimeoutError("Test engine did not activate")

for name, purpose, hints in [
    ("password", IBus.InputPurpose.PASSWORD, 0),
    ("PIN", IBus.InputPurpose.PIN, 0),
    ("private", IBus.InputPurpose.FREE_FORM, IBus.InputHints.PRIVATE),
    ("hidden", IBus.InputPurpose.FREE_FORM, 1 << 12),
]:
    ic.set_content_type(IBus.InputPurpose.FREE_FORM, 0)
    drain()
    events.clear()
    assert all(type_sample()), "Normal control failed"
    drain()
    assert ("preedit", "한글") in events, "No positive control"
    ic.set_content_type(purpose, hints)
    drain()
    events.clear()
    assert not any(type_sample()), name
    drain()
    assert not events, name
    ic.set_content_type(IBus.InputPurpose.FREE_FORM, 0)
    drain()
    ic.process_key_event(IBus.KEY_Return, 0, 0)
    drain()
    assert not events, "Stale composition after " + name
    print("IBus privacy passed:", name)

ic.focus_out()
ic.destroy()
