"""Exercise both IBus engines on a disposable bus with synthetic keys only."""
import os
import time
from pathlib import Path
import subprocess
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

def control(*args):
    return subprocess.check_output(["linux/auto-hangul-en", *args], text=True)


def commit(keys, correct=False, *, erase="", before_space=None):
    ic.process_key_event(IBus.KEY_Return, 0, 0)  # independent context for each example
    drain()
    events.clear()
    for char in erase:
        assert ic.process_key_event(ord(char), 0, 0)
    for _ in erase:
        assert ic.process_key_event(IBus.KEY_BackSpace, 0, 0)
    for char in keys:
        assert ic.process_key_event(ord(char), 0, 0)
    if correct:
        assert ic.process_key_event(IBus.KEY_F2, 0, 0)
    if before_space:
        before_space()
    ic.process_key_event(IBus.KEY_space, 0, 0)
    drain()
    return "".join(text for kind, text in events if kind == "commit").rstrip()


assert Path(os.environ["XDG_CONFIG_HOME"]) == Path(os.environ["XDG_RUNTIME_DIR"]).parent / "config"
def replay(raw, expected, *, keypad=False):
    # Track pass-through digits, punctuation and native Space alongside commits.
    ic.process_key_event(IBus.KEY_Return, 0, 0)
    drain()
    events.clear()
    for char in raw:
        sym = {"μ": IBus.KEY_Greek_mu, "°": IBus.KEY_degree}.get(char, ord(char))
        state = IBus.ModifierType.SHIFT_MASK if char.isupper() else 0
        if keypad:
            state |= IBus.ModifierType.MOD2_MASK  # Num Lock
            if char.isdecimal():
                sym = IBus.KEY_KP_0 + int(char)
            elif char in "./":
                sym = IBus.KEY_KP_Decimal if char == "." else IBus.KEY_KP_Divide
        handled = ic.process_key_event(sym, 0, state)
        if not handled:
            drain()
            events.append(("commit", char))
    ic.process_key_event(IBus.KEY_Return, 0, 0)
    drain()
    output = "".join(text for kind, text in events if kind == "commit")
    assert output == expected, (output, expected)


replay("1kgrhk 1kgdmf emfdjTek", "1kg과 1kg을 들었다")
replay("2.5gdmf 120mg/dlfmf 32 mm", "2.5g을 120mg/dl를 32 mm", keypad=True)
replay("250mLfmf 3GHzfh 5mgTlr", "250mL를 3GHz로 5mg씩")
replay("5μmfh 25°Cdptj", "5μm로 25°C에서")
replay("dkssud.. z 32 mm", "안녕.. ㅋ 32 mm")
replay("Windowsdptj Chromedmfh", "Windows에서 Chrome으로")
replay("120mg/dLfmf 1kgwjdehfmf 4GiBfh", "120mg/dL를 1kg정도를 4GiB로")
replay("https://en.example.com/ko qhrhtj.xlsfmf", "https://en.example.com/ko 보고서.xls를")
replay("ATldhkBTlrk tlstprPIC", "A씨와B씨가 신세계IC")
print("IBus mixed endings, unit symbols and punctuation passed")

control("off")
assert not any(type_sample())
control("toggle")
assert commit("gksrmf") == "한글"
control("app", "auto-hangul-privacy-test", "off")
assert not any(type_sample()), "Client-specific opt-out failed"
control("app", "auto-hangul-privacy-test", "-")
control("word", "gksrmf", "한글입력")
assert commit("gksrmf") == "한글입력"
control("word", "gksrmf", "-")
control("default")
ic.set_content_type(IBus.InputPurpose.TERMINAL, 0)
drain()
assert not any(type_sample())
control("app", "@terminal", "on")
replay("rm -rf b", "rm -rf b")
replay("cp -r a b", "cp -r a b")
replay("du -sh x", "du -sh x")
replay("sh -c x", "sh -c x")
replay("djal -aus", "어미 -면")
replay("djal -ep", "어미 -데")
replay("djal -sp", "어미 -네")
replay("rm - tkfka", "그 - 사람")
assert commit("gksrmf") == "한글"
assert commit("go", True) == "해"
assert not control("learn", "list")
control("learn", "on")
assert commit("go", True) == "해"
assert control("learn", "list") == "go\t해\n"
assert commit("go") == "해"
# A deletion during preedit invalidates the pending save, not the displayed choice.
assert commit("gh", True, before_space=lambda: control("learn", "clear")) == "gh"
assert not control("learn", "list")
assert commit("go") == "go"
assert commit("go", True) == "해"
assert commit("gh", True) == "gh"
assert commit("al", True, before_space=lambda: control("learn", "forget", "go")) == "al"
assert control("learn", "list") == "gh\tgh\n"
assert commit("go", True, before_space=lambda: control("learn", "off")) == "해"
assert commit("gh") == "호"
for _ in range(2):
    assert commit("go", erase="go") == "go"
assert control("learn", "list") == "gh\tgh\n"
control("learn", "clear")
control("learn", "on")
ic.set_content_type(IBus.InputPurpose.FREE_FORM, 0)
drain()
# A tentative vote belongs to the old field. Never count it toward a
# correction made after the field becomes private, even on the same client.
assert commit("go", erase="go") == "해"
ic.set_content_type(IBus.InputPurpose.PASSWORD, 0)
drain()
events.clear()
for key in (ord("g"), ord("o"), IBus.KEY_F2, IBus.KEY_space):
    assert not ic.process_key_event(key, 0, 0)
drain()
assert not events and not control("learn", "list")
ic.set_content_type(IBus.InputPurpose.FREE_FORM, 0)
drain()
assert commit("go", erase="go") == "해"
assert not control("learn", "list"), "Retry votes crossed a private field"
control("learn", "clear")
for _ in range(2):
    assert commit("go", erase="good") == "go"
    assert not control("learn", "list")
# Clearing an empty file also revokes the first, in-memory retry vote.
assert commit("go", erase="go") == "해"
assert commit("go", erase="go", before_space=lambda: control("learn", "clear")) == "해"
assert not control("learn", "list")
for attempt in range(2):
    assert commit("go", erase="go") == "해"
    assert control("learn", "list") == ("go\t해\n" if attempt else "")
assert commit("go") == "해"
print("IBus mid-word deletion, opt-out, prefix rejection and exact retry passed")
control("learn", "clear")
# Simulate an app that handles Backspace and reports each remaining prefix.
ic.set_capabilities(IBus.Capabilite.PREEDIT_TEXT | IBus.Capabilite.AUXILIARY_TEXT |
                    IBus.Capabilite.FOCUS | IBus.Capabilite.SURROUNDING_TEXT)
def surrounding(text):
    ic.set_surrounding_text(IBus.Text.new_from_string(text), len(text), len(text))
    drain()

surrounding("")
assert commit("al") == "미"
for prefix in ("미 ", "미"):
    surrounding(prefix)
    assert not ic.process_key_event(IBus.KEY_BackSpace, 0, 0)
surrounding("")
events.clear()
for char in "al":
    assert ic.process_key_event(ord(char), 0, 0)
ic.process_key_event(IBus.KEY_space, 0, 0)
drain()
assert ("commit", "al") in events, events
assert not control("learn", "list")
assert commit("go", True) == "해"
surrounding("")
ic.process_key_event(IBus.KEY_Return, 0, 0)
events.clear()
for key in "go test":
    ic.process_key_event(ord(key), 0, 0)
ic.process_key_event(IBus.KEY_Return, 0, 0)
drain()
assert "".join(text for kind, text in events if kind == "commit") == "go test", events
assert commit("gh", True) == "gh"
control("learn", "forget", "go")
assert control("learn", "list") == "gh\tgh\n"
control("learn", "clear")
control("learn", "off")
control("app", "@terminal", "-")
print("IBus client, terminal, dictionary, CLI and learning passed")

# A missing learned file can be created. A damaged or non-regular one
# must not be mistaken for an empty file, even if it changes during preedit.
folder = Path(os.environ["XDG_CONFIG_HOME"]) / "auto-hangul-en"
records = folder / "learned.tsv"
control("learn", "on")
for contents in (b"go\tgo\x00\n", b"\xff\xfe", b"x" * 65537):
    records.write_bytes(contents)
    assert commit("go", True) == "해"
    assert records.read_bytes() == contents
    records.unlink()
    assert commit("go", True, before_space=lambda: records.write_bytes(contents)) == "해"
    assert records.read_bytes() == contents
    records.unlink()
records.symlink_to(folder / "not-found")
assert commit("go", True) == "해"
assert records.is_symlink()
records.unlink()
os.mkfifo(records)
assert commit("go", True) == "해"
assert records.is_fifo()
records.unlink()
assert commit("go", True) == "해"
assert control("learn", "list") == "go\t해\n"
assert records.stat().st_mode & 0o777 == 0o600
control("learn", "clear")
control("learn", "off")
print("IBus rejected unsafe learning files and recovered after removal")

ic.focus_out()
ic.destroy()
