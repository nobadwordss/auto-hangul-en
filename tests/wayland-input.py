"""Send test keystrokes solely to the compositor started by wayland.sh."""
import json
import os
import select
import gi
from itertools import groupby
import re
import subprocess
import sys
import tempfile
import time
from pathlib import Path

from gi.repository import Gio, GLib

def field_probe(mode):
    gi.require_version("Gtk", "4.0")
    from gi.repository import Gtk
    Gtk.init()
    loop = GLib.MainLoop()
    window = Gtk.Window()
    entry = Gtk.Entry()
    if mode == "--password-probe":
        entry.set_visibility(False)
        entry.set_input_purpose(Gtk.InputPurpose.PASSWORD)
    def submit(widget):
        print(widget.get_text(), flush=True)
        loop.quit()
    if mode in ("--tab-probe", "--focus-probe"):
        second = Gtk.Entry()
        box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL)
        box.append(entry)
        box.append(second)
        window.set_child(box)
        def submit_pair(widget):
            print(entry.get_text() + "|" + widget.get_text(), flush=True)
            loop.quit()
        second.connect("activate", submit_pair)
        if mode == "--focus-probe":
            # Move focus without a key event that could flush a pending preedit.
            def on_change(widget):
                if widget.get_text() == "티 ":
                    GLib.idle_add(move_focus)

            def move_focus():
                second.grab_focus()
                return False

            entry.connect("changed", on_change)
    elif mode == "--corpus-probe":
        def emit_row(widget):
            print(json.dumps(widget.get_text()), flush=True)
            widget.set_text("")
        entry.connect("activate", emit_row)
        window.set_child(entry)
    else:
        entry.connect("activate", submit)
        window.set_child(entry)
    window.present()
    entry.grab_focus()
    loop.run()


def terminal_probe():
    """A VTE terminal: a command line, a Korean line, a hidden password line, a Korean line."""
    gi.require_version("Gtk", "4.0")
    gi.require_version("Vte", "3.91")
    from gi.repository import Gtk, Vte
    Gtk.init()
    loop = GLib.MainLoop()
    window = Gtk.Window()
    terminal = Vte.Terminal()
    window.set_child(terminal)
    out = Path(os.environ["XDG_RUNTIME_DIR"]) / "terminal-probe"
    script = 'for v in a b c d; do if [ $v = c ]; then IFS= read -rs $v; else IFS= read -r $v; fi; done;' \
        f' printf "%s|%s|%s|%s" "$a" "$b" "$c" "$d" > "{out}"'
    terminal.spawn_async(Vte.PtyFlags.DEFAULT, None, ["/bin/bash", "--norc", "--noprofile", "-c", script],
                         None, GLib.SpawnFlags.DEFAULT, None, None, -1, None, None)

    def exited(*_):
        print(out.read_text(), flush=True)
        loop.quit()
    terminal.connect("child-exited", exited)
    window.present()
    terminal.grab_focus()
    loop.run()


if sys.argv[1:] in (["--password-probe"], ["--tab-probe"], ["--focus-probe"], ["--corpus-probe"]):
    field_probe(sys.argv[1])
    sys.exit()
if sys.argv[1:] == ["--terminal-probe"]:
    terminal_probe()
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


def shifted_pair(first, second):
    # Send physical evdev keycodes so Shift stays down across both presses.
    def send(code, pressed):
        remote("NotifyKeyboardKeycode", GLib.Variant("(ub)", (code, pressed)))

    send(42, True)  # Left Shift
    try:
        for code in (first, second):
            send(code, True)
            send(code, False)
            time.sleep(.07)
    finally:
        send(42, False)


def type_text(text, *, observe=False):
    for char in text:
        tap(ord(char))
        if observe:
            # Allow the compositor to send this preedit before the next key.
            time.sleep(.04)


def switch_source(expected):
    key(0xffeb, True)  # Super+Space: GNOME input source selector
    tap(32)
    key(0xffeb, False)
    for _ in range(50):
        if subprocess.check_output(["ibus", "engine"], text=True).strip() == expected:
            return
        time.sleep(.05)
    raise AssertionError("GNOME did not select " + expected)


def read_result(proc, description):
    if not select.select([proc.stdout], [], [], 10)[0]:
        raise RuntimeError(f"Timed out waiting for {description}")
    line = proc.stdout.readline()
    if not line:
        raise RuntimeError(f"Client closed before reporting {description}")
    return json.loads(line)


def replay_corpus(proc, client="GTK"):
    scores = {}
    with open(os.environ["IME_WAYLAND_CASES"]) as src:
        for index, line in enumerate(src, 1):
            row = json.loads(line)
            for char in row["keys"]:
                key(ord(char), True)
                key(ord(char), False)
                time.sleep(.003)
            tap(0xff0d)
            actual = read_result(proc, f"{client} row {index}")
            if actual != row["predicted"]:
                raise AssertionError(f"{client} row {index}: expected {row['predicted']!r}, got {actual!r}")
            score = scores.setdefault(row["group"], [0, 0])
            score[0] += actual == row["text"]
            score[1] += 1
    if not scores:
        raise AssertionError("Empty Wayland corpus")
    print(f"{client} corpus, exact original / tested:", scores, flush=True)


def check_demo():
    # Use a plain keyboard so that the demo, not IBus, handles these keys.
    switch_source("auto-hangul-en-raw")
    proc = subprocess.Popen([sys.executable, Path(__file__).with_name("wayland-webkit.py")],
                            stdout=subprocess.PIPE, text=True)
    try:
        if read_result(proc, "WebKitGTK focus") is not True:
            raise RuntimeError("The demo did not focus its input field")
        time.sleep(.4)
        if os.environ.get("IME_WAYLAND_CASES"):
            replay_corpus(proc, "WebKitGTK")
        for actions, expected in [
            (["1kgrhk 1kgdmf emfdjTek."], "1kg과 1kg을 들었다."),
            (["so vhs"], "내 폰"),
            (["rm -rf b"], "rm -rf b"),
            (["du -sh djal -aus"], "du -sh 어미 -면"),
            (["rm -", 0xff08, "tkfka"], "그 사람"),
            (["GitHubfkrh"], "GitHub라고"),
            (["go ", 0xffbf], "해 "),                 # F2 after Space
            (["1kgrhk", 0xff08, "k"], "1kg과"),      # Backspace and retype
            (["1galaks", "Shift+F2"], "1gal만"),    # 1g미만 → 1gal만
            (["Claude", 0xff1b, "gksrmf"], "한글"),  # Escape
        ]:
            for action in actions:
                if action == "Shift+F2":
                    key(0xffe1, True)
                    tap(0xffbf)
                    key(0xffe1, False)
                elif isinstance(action, int):
                    tap(action)
                else:
                    type_text(action)
            tap(0xff0d)
            actual = read_result(proc, "WebKitGTK edit")
            assert actual == expected, (actions, expected, actual)
        print("WebKitGTK demo editing passed", flush=True)
    finally:
        proc.terminate()
        proc.wait(timeout=5)


def check(app, hidden=False, korean=False):
    args = [app.replace("other-password", "zenity"), "--entry", "--title=IME Wayland test", "--text=Input"]
    if app in ("password-probe", "tab-probe", "focus-probe", "corpus-probe", "terminal-probe"):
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
            if app == "corpus-probe":
                replay_corpus(proc)
                if "zwp_text_input_v3" not in trace.read_text(errors="replace"):
                    raise AssertionError("No Wayland text input protocol for corpus")
                return True
            if app == "terminal-probe":
                type_text("sudo dnf upgrade")  # terminals start with plain typing
                tap(0xff0d)
                tap(0xff31)  # Hangul
                type_text("rm -rf b djal -aus gksrmf go")
                tap(0xffbf)  # F2 before Space, without executing a command
                tap(32)
                tap(0xff0d)
                time.sleep(.3)
                type_text("dkssudgktpdy")  # a password: hidden line
                tap(0xff0d)
                time.sleep(.3)
                type_text("auto-hangul-en off ")
                for mode in ("off", "on"):
                    subprocess.run(["linux/auto-hangul-en", mode], check=True, stdout=subprocess.DEVNULL)
                    type_text("gksrmf ")
                    time.sleep(.2)
                subprocess.run(["linux/auto-hangul-en", "default"], check=True, stdout=subprocess.DEVNULL)
                expected = "sudo dnf upgrade|rm -rf b 어미 -면 한글 해 |dkssudgktpdy|auto-hangul-en off gksrmf 한글 "
            elif app == "other-password":
                # A terminal elsewhere waits for a password; this field cannot tell it apart.
                import pty, termios
                waiting, prompt = pty.openpty()
                flags = termios.tcgetattr(prompt)
                flags[3] &= ~termios.ECHO
                termios.tcsetattr(prompt, termios.TCSANOW, flags)
                type_text("dkssudgktpdy")
                os.close(prompt)
                os.close(waiting)
                type_text(" gksrmf")
                expected = "dkssudgktpdy 한글"
            elif app == "focus-probe":
                type_text("xl ")
                time.sleep(.35)
                type_text("go")
                expected = "티 |go"
            elif app == "tab-probe":
                type_text("TVdptj xl ")
                tap(0xff09)  # Tab: commit and move to the next field
                type_text("tkdlwm Codexdptjsms")
                expected = "TV에서 티 |사이즈 Codex에서는"
            elif korean:
                type_text("so vhs ", observe=True)
                type_text("gmlstor xl rndlq. vlt whgdk qnxsms dht. so vhs", observe=True)
                expected = "내 폰 흰색 티 구입. 핏 좋아 붙는 옷. 내 폰"
            elif hidden:
                if app != "password-probe":
                    switch_source("auto-hangul-en-raw")
                type_text("gkrh-90x")
                tap(0xff08)
                expected = "gkrh-90"
            else:
                type_text("claude gksrmf go ", observe=True)
                tap(0xffbf)  # F2 after Space: change go to 해, retaining the space.
                type_text("xl ")
                tap(0xffbf)  # 티 to xl
                type_text("xl")
                tap(0xff1b)  # Cancel the word; Esc must not reach the dialog.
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
                type_text(" Rmx dudghkzz tvdptj YHandur mm anrpkg")
                type_text(" mtkdlwm 183/76 work did 2xl")
                tap(0xffbf)  # F2
                type_text(", zi vi zip github visual chrome zzdkssud dkzzakwsp bbakwdk gggkgk xl", observe=True)
                type_text(". dlrjs so rjdi. dhsmfdms rmaks go. This is al. 32gb 32 gb 5th")
                type_text(". dlrjs so ", observe=True)
                tap(0xffbf)  # The automatic reading was 내. F2 should restore so.
                type_text("go")
                type_text(". ")
                shifted_pair(18, 37)  # E + K
                type_text("qnsgo ", observe=True)
                shifted_pair(18, 25)  # E + P
                type_text("dj ")
                shifted_pair(18, 37)
                type_text(" ")
                shifted_pair(18, 37)
                tap(0xffbf)
                expected = "claude 한글 해 xl Claude Code 하고 Codex 그리고 Grok 해 한 Codex에서 TV에서 Codex에서는 URL은 B급 Enter키를 B급이나 AI모델"
                expected += " 채널A 채널A에서 갤럭시S"
                expected += " 몇m이나 올레tv에서"
                expected += " 끝 영화ㅋㅋ tv에서 YH무역 mm 무게kg"
                expected += " m사이즈 183/76 work did 2xl, 캬 vi zip github visual chrome ㅋㅋ안녕 아ㅋㅋ맞네 ㅠㅠ맞아 ㅎㅎ하하 티"
                expected += ". 이건 내 거야. 오늘은 그만 해. This is al. 32gb 32 gb 5th. 이건 so go"
                expected += ". 따분해 떼어 EK 따"
            tap(0xff0d)  # Return
            actual = proc.communicate(timeout=6)[0].rstrip("\n")
            protocol = trace.read_text(errors="replace")
            content_types = re.findall(r"zwp_text_input_v3[#@]\d+\.set_content_type\((\d+), (\d+)\)", protocol)
            print(f"{app} hidden={hidden}, text-input-v3: {list(dict.fromkeys(content_types))}", flush=True)
            if not content_types:
                raise AssertionError("No native Wayland text-input-v3 content type observed")
            shown = "".join(re.findall(r'\.preedit_string\("([^"]*)', protocol))
            if korean:
                messages = re.findall(r'\.preedit_string\("([^"]+)', protocol)
                if "내 폰" not in messages or "so 폰" in messages:
                    raise AssertionError(f"{app}: expected live correction before commit: {messages}")
            if app in ("yad", "zenity") and not hidden and not korean:
                # A compositor can resend the same preedit after a cursor update.
                messages = re.findall(r'\.preedit_string\("([^"]+)', protocol)
                preedits = [value for value, _ in groupby(messages)]
                for word in ["claude", "github", "visual", "chrome"]:
                    if word not in preedits:
                        raise AssertionError(f"{app}: missing {word!r} in {preedits!r}, committed {actual!r}")
                    end = preedits.index(word) + 1
                    steps = preedits[end - len(word):end]
                    if steps != [word[:i] for i in range(1, len(word) + 1)]:
                        raise AssertionError(f"English spelling changed for {word}: {steps}")
                for word in ["한ㄱ", "한글", "go", "티", "ㅋㅋㅇ", "아ㅋㅋㅁ", "아ㅋㅋ맞ㄴ", "ㅠㅠㅁ", "ㅎㅎ하하",
                             "따", "땁", "따부", "따분", "따분해", "떼"]:
                    if word not in preedits:
                        raise AssertionError(f"Missing {word!r} in {preedits[:30]!r}")
            if app in ("terminal-probe", "other-password") and ("안" in shown or "녕" in shown):
                raise AssertionError("The password was shown as Korean")
            if app == "password-probe" and not any(int(p) == 8 for _, p in content_types):
                raise AssertionError("GTK password purpose was not advertised")
            if hidden and app != "password-probe":
                if re.search(r'\.preedit_string\("[^"]+', protocol):
                    raise AssertionError("Raw source exposed preedit")
                switch_source("auto-hangul-en")
            if proc.returncode or actual != expected:
                raise AssertionError(f"{app}: expected {expected!r}, got {actual!r} (exit {proc.returncode})")
            case = "hidden" if hidden else "korean" if korean else "mixed"
            print(f"{app} ({case}): {actual}", flush=True)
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
    for app in ("yad", "zenity"):
        check(app, korean=True)
    check("tab-probe")
    check("focus-probe")
    check("password-probe", hidden=True)
    check("terminal-probe")
    check("other-password")
    for app in ("yad", "zenity"):
        check(app, hidden=True)
    if os.environ.get("IME_WAYLAND_CASES"):
        check("corpus-probe")
    # Meta may be mapped to a physical Mod on this seat. Test the IBus bit directly.
    gi.require_version("IBus", "1.0")
    from gi.repository import IBus
    IBus.init()
    ibus = IBus.Bus.new()
    context = ibus.create_input_context("ime-shortcut-probe")
    context.set_capabilities(IBus.Capabilite.FOCUS | IBus.Capabilite.PREEDIT_TEXT |
                             IBus.Capabilite.AUXILIARY_TEXT)
    context.focus_in()
    assert ibus.set_global_engine("auto-hangul-en")
    # The application sees the preedit, GNOME Shell receives this separate hint.
    offers = []
    context.connect("update-auxiliary-text",
                    lambda _, text, visible: offers.append(text.get_text() if visible else ""))
    for char in "claude":
        assert context.process_key_event(ord(char), 0, 0)
    assert context.process_key_event(0xff1b, 0, 0)
    for char in "gksrmf":
        assert context.process_key_event(ord(char), 0, 0)
    assert not context.process_key_event(32, 0, 0)
    assert not context.process_key_event(0xffbf, 0, 0)
    assert not context.process_key_event(0xff0d, 0, 0)
    while GLib.MainContext.default().iteration(False):
        pass
    assert "Space 치명 · F2 고정" in offers and "F2 gksrmf" in offers, offers
    assert offers[-1] == "", offers
    print("IBus preview and dismissal passed", flush=True)
    assert context.process_key_event(ord("x"), 0, 0)
    assert context.process_key_event(0xff1b, 0, 0)
    assert not context.process_key_event(ord("x"), 0, IBus.ModifierType.META_MASK)
    print("IBus Meta+x passed through", flush=True)
    if os.environ.get("IME_TEST_WEBKIT") == "1":
        check_demo()
finally:
    remote("Stop")
