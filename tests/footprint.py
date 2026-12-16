"""Measure the IBus engine process. IME_TIMING=1 also measures D-Bus round trips."""
import json
import os
from pathlib import Path
import subprocess
import time
import xml.etree.ElementTree as ET

import gi
gi.require_version("IBus", "1.0")
from gi.repository import Gio, GLib, IBus

IBus.init()
bus = IBus.Bus.new()
exe = ET.parse(Path(os.environ["IBUS_COMPONENT_PATH"]) / "engine.xml").findtext("exec")
engine = subprocess.Popen([exe])
try:
    for _ in range(100):
        if bus.name_has_owner("org.freedesktop.IBus.AutoHangulEn"):
            break
        if engine.poll() is not None:
            raise RuntimeError("Engine exited before registration")
        time.sleep(.05)
    else:
        raise TimeoutError("Engine did not register")
    ctx = bus.create_input_context("ime-footprint")
    ctx.set_capabilities(IBus.Capabilite.FOCUS | IBus.Capabilite.PREEDIT_TEXT)
    committed = []
    def commit(_connection, _sender, _path, _iface, _signal, params):
        text = params.get_child_value(0).get_variant()
        committed.append(text.get_child_value(2).get_string())

    bus.get_connection().signal_subscribe(None, "org.freedesktop.IBus.InputContext", "CommitText",
                                          ctx.get_object_path(), None, Gio.DBusSignalFlags.NONE, commit)
    ctx.focus_in()
    assert bus.set_global_engine("auto-hangul-en")
    expected = ["Claude", "하고", "B급", "Enter키를", "TV에서"]
    timings = []
    measure = os.environ.get("IME_TIMING") == "1"
    for batch in range(10):
        for raw in ["Claude", "gkrh", "Brmq", "Enterzlfmf", "TVdptj"]:
            for key in raw + " ":
                if measure:
                    start = time.perf_counter_ns()
                handled = ctx.process_key_event(ord(key), 0, 0)
                if measure and batch:  # Exclude the warm-up, include Space.
                    timings.append((time.perf_counter_ns() - start) / 1000)
                assert handled or key == " "
    loop = GLib.MainContext.default()
    deadline = time.monotonic() + 3
    while len(committed) < 50 and time.monotonic() < deadline:
        while loop.iteration(False):
            pass
        time.sleep(.01)
    assert committed == expected * 10, committed[:10]
    time.sleep(.25)
    memory = {}
    for line in Path(f"/proc/{engine.pid}/smaps_rollup").read_text().splitlines():
        fields = line.split()
        if len(fields) == 3 and fields[2] == "kB":
            memory[fields[0].rstrip(":")] = int(fields[1])
    result = dict(rssKiB=memory["Rss"], pssKiB=memory["Pss"],
                  privateKiB=memory["Private_Clean"] + memory["Private_Dirty"])
    if timings:
        timings.sort()
        result.update(keys=len(timings), medianUs=timings[len(timings) // 2], p95Us=timings[len(timings) * 95 // 100])
    print(json.dumps(result))
    bus.exit(False)
    if engine.wait(timeout=3) != 0:
        raise RuntimeError("Engine did not shut down cleanly")
finally:
    if engine.poll() is None:
        engine.terminate()
    engine.wait(timeout=3)
