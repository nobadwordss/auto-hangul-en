"""Exercise the installed Fcitx plugin in a private D-Bus session."""
import os
from pathlib import Path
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


def replay(keys, expected, *, keypad=False):
    output = ""
    for key in [*keys, "Return"]:
        sym = {"Return": 0xff0d, "F2": 0xffbf, "Shift+F2": 0xffbf, "BackSpace": 0xff08}.get(key, ord(key[0]))
        call("SetSurroundingText", "(suu)", output, len(output), len(output))
        state = int(key == "Shift+F2" or (len(key) == 1 and key.isupper()))
        if keypad:
            state |= 1 << 4  # Num Lock
            if key.isdecimal():
                sym = 0xffb0 + int(key)
            elif key in (".", "/"):
                sym = 0xffae if key == "." else 0xffaf
        events, handled = call("ProcessKeyEventBatch", "(uuubu)", sym, 0, state, False, 0)
        for kind, value in events:
            if kind == 0:  # CommitString
                output += value
            elif kind == 3:  # DeleteSurroundingText
                offset, length = value
                assert offset == -length
                output = output[:offset]
        if not handled and key != "Return":
            output = output[:-1] if key == "BackSpace" else output + key
    assert output == expected, (output, expected)
    print("Fcitx passed:", expected)


call("FocusIn")
subprocess.run(["fcitx5-remote", "-s", "auto-hangul-en"], check=True)
assert subprocess.check_output(["fcitx5-remote", "-n"], text=True).strip() == "auto-hangul-en"
call("SetCapability", "(t)", 64)  # SurroundingText
replay("Claude Code gkrh Codex", "Claude Code 하고 Codex")
replay("rm -rf b", "rm -rf b")
replay("du -sh x", "du -sh x")
replay("djal -aus", "어미 -면")
replay("gpt gptrk gptrkffudy", "gpt gpt가 헷갈려요")
replay([*"gksrmfAPIdhkSDKfmf gksrmfabcfmf", "Shift+F2", " "], "한글API와SDK를 한글abc를 ")
replay("dudghkz dmddd ddakwdk zzbb aldksb gptzz", "영화ㅋ 응ㅇㅇ ㅇㅇ맞아 ㅋㅋㅠㅠ 미안ㅠ gptㅋㅋ")
replay([*"rkz", "Shift+F2", " "], "가ㅋ ")
replay("dhsmfdms rmaks go", "오늘은 그만 해")
replay("EKqnsgo", "따분해")
replay("1kgrhk 1kgdmf emfdjTek", "1kg과 1kg을 들었다")
replay("2.5gdmf 120mg/dlfmf 32 mm", "2.5g을 120mg/dl를 32 mm", keypad=True)
replay("250mLfmf 3GHzfh 5mgTlr", "250mL를 3GHz로 5mg씩")
replay("dkssud.. z 32 mm", "안녕.. ㅋ 32 mm")
replay("Windowsdptj Chromedmfh", "Windows에서 Chrome으로")
replay("120mg/dLfmf 1kgwjdehfmf 4GiBfh", "120mg/dL를 1kg정도를 4GiB로")
replay("https://en.example.com/ko qhrhtj.xlsfmf", "https://en.example.com/ko 보고서.xls를")
replay("ATldhkBTlrk tlstprPIC", "A씨와B씨가 신세계IC")
replay(["g", "o", " ", "F2"], "해 ")


def check_private(name, flag):
    # Keep focus on the same context. Even a transition with no intervening
    # key must discard the pending, non-sensitive word and previous F2 state.
    normal = 2 | 16 | 64  # Preedit, FormattedPreedit, SurroundingText
    def stroke(sym):
        return call("ProcessKeyEventBatch", "(uuubu)", sym, 0, 0, False, 0)

    for sample in ("", "gksrmf"):
        call("Reset")
        call("SetCapability", "(t)", normal)
        assert stroke(ord("g"))[1]
        call("SetCapability", "(t)", normal | flag)
        for key in sample:
            events, handled = stroke(ord(key))
            assert not handled and not events, name
        call("SetCapability", "(t)", normal)
        events, _ = stroke(0xff0d)
        assert not any(kind in (0, 3) for kind, _ in events), name

    call("SetSurroundingText", "(suu)", "", 0, 0)
    for key in "go ":
        stroke(ord(key))
    call("SetCapability", "(t)", normal | flag)
    call("SetCapability", "(t)", normal)
    call("SetSurroundingText", "(suu)", "go ", 3, 3)
    events, handled = stroke(0xffbf)
    assert not handled and not any(kind in (0, 3) for kind, _ in events), name
    replay("gksrmf", "한글")
    print("Fcitx privacy passed:", name)


check_private("Password", 1 << 3)
check_private("Sensitive", 1 << 36)
replay("so vhs ", "내 폰 ")
replay("to branch ", "새 branch ")
replay("so vhs", "내 폰")
if os.environ.get("AUTO_HANGUL_PACKAGE_TEST") == "1":
    def control(*args):
        return subprocess.check_output(["auto-hangul-en", *args], text=True)

    control("app", "package-test", "off")
    replay("gksrmf", "gksrmf")
    control("app", "package-test", "-")
    control("word", "gksrmf", "한글입력")
    replay("gksrmf", "한글입력")
    control("learn", "on")
    retry = ["g", "o", "BackSpace", "BackSpace", "g", "o", " "]
    replay(retry, "해 ")
    assert not control("learn", "list")
    call("SetCapability", "(t)", 64 | (1 << 36))  # Sensitive
    call("SetCapability", "(t)", 64)
    replay(retry, "해 ")
    assert not control("learn", "list"), "First vote crossed a sensitive field"
    replay(retry, "해 ")
    assert control("learn", "list") == "go\t해\n"
    control("learn", "clear")
    records = Path(os.environ["XDG_CONFIG_HOME"]) / "auto-hangul-en/learned.tsv"
    for data in (b"go\tgo\x00\n", b"\xff", b"x" * 65537):
        records.write_bytes(data)
        replay(["g", "o", "F2", " "], "해 ")
        assert records.read_bytes() == data
        records.unlink()
    replay(["g", "o", "F2", " "], "해 ")
    assert control("learn", "list") == "go\t해\n"
    replay("go", "해")
    control("learn", "off")
    replay("go", "go")
    control("word", "gksrmf", "-")
    control("app", "@terminal", "off")
    call("SetCapability", "(t)", 64 | (1 << 32))  # Terminal
    replay("gksrmf", "gksrmf")
    control("app", "@terminal", "on")
    replay("gksrmf", "한글")
    replay("rm -rf b", "rm -rf b")
    replay("sh -c x", "sh -c x")
    replay("djal -sp", "어미 -네")
    replay("so vhs ", "so 폰 ")  # Never edit a previous shell word.
    replay(["g", "o", "F2", " "], "해 ")
call("DestroyIC")
