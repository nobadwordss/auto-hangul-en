"""Key and pointer input for the isolated KWin tests."""
import ctypes
import time

ei = ctypes.CDLL("libei.so.1")
P = ctypes.c_void_p
for name in ("ei_new_sender", "ei_get_event", "ei_event_get_seat", "ei_event_get_device", "ei_device_ref"):
    getattr(ei, name).restype = P
ei.ei_now.restype = ctypes.c_uint64
SEAT_ADDED, DEVICE_RESUMED = 3, 8
ABSOLUTE, KEYBOARD, BUTTON = 2, 4, 32
CODES = {"Escape": 1, "BackSpace": 14, "Tab": 15, "Return": 28, "ctrl": 29, "shift": 42, "space": 57, "F2": 60}
for first, plain, shifted in ((2, "1234567890-=", "!@#$%^&*()_+"), (16, "qwertyuiop[]", "QWERTYUIOP{}"),
                              (30, "asdfghjkl;'`", 'ASDFGHJKL:"~'), (43, "\\zxcvbnm,./", "|ZXCVBNM<>?"), (57, " ", " ")):
    for i, (low, high) in enumerate(zip(plain, shifted)):
        CODES[low] = first + i
        if high != low:
            CODES[high] = (first + i,)


class Input:
    def __init__(self):
        from gi.repository import Gio, GLib
        bus = Gio.bus_get_sync(Gio.BusType.SESSION)
        reply, fds = bus.call_with_unix_fd_list_sync(
            "org.kde.KWin", "/org/kde/KWin/EIS/RemoteDesktop", "org.kde.KWin.EIS.RemoteDesktop", "connectToEIS",
            GLib.Variant("(i)", (3,)), None, Gio.DBusCallFlags.NONE, 5000, None, None)
        self.bus = bus  # KWin drops the input when its owner leaves the bus
        self.ei = P(ei.ei_new_sender(None))
        self.devices = {}
        if ei.ei_setup_backend_fd(self.ei, fds.get(reply.unpack()[0])):
            raise RuntimeError("libei cannot use KWin's connection")
        for _ in range(50):
            self.dispatch()
            if {ABSOLUTE, KEYBOARD} <= self.devices.keys():
                return
            time.sleep(.1)
        raise RuntimeError(f"KWin gave only these input devices: {self.devices}")

    def dispatch(self):
        ei.ei_dispatch(self.ei)
        while event := ei.ei_get_event(self.ei):
            event = P(event)
            kind = ei.ei_event_get_type(event)
            if kind == SEAT_ADDED:
                ei.ei_seat_bind_capabilities(P(ei.ei_event_get_seat(event)), ABSOLUTE, KEYBOARD, BUTTON, None)
            elif kind == DEVICE_RESUMED:
                device = P(ei.ei_device_ref(P(ei.ei_event_get_device(event))))
                ei.ei_device_start_emulating(device, 1)
                for capability in (ABSOLUTE, KEYBOARD):
                    if ei.ei_device_has_capability(device, capability):
                        self.devices[capability] = device
            ei.ei_event_unref(event)

    def send(self, capability, function, *args):
        self.dispatch()
        device = self.devices[capability]
        function(device, *args)
        ei.ei_device_frame(device, ctypes.c_uint64(ei.ei_now(self.ei)))
        time.sleep(.012)

    def chord(self, *codes):
        for code in codes:
            self.send(KEYBOARD, ei.ei_device_keyboard_key, code, True)
        for code in reversed(codes):
            self.send(KEYBOARD, ei.ei_device_keyboard_key, code, False)

    def click(self, x, y):
        self.send(ABSOLUTE, ei.ei_device_pointer_motion_absolute, ctypes.c_double(x), ctypes.c_double(y))
        for pressed in (True, False):
            self.send(ABSOLUTE, ei.ei_device_button_button, 0x110, pressed)

    # Send Shift with uppercase and punctuation on the US keyboard layout.
    def type_text(self, text):
        for char in text:
            code = CODES[char]
            self.chord(*((CODES["shift"], *code) if isinstance(code, tuple) else (code,)))

    def tap(self, *keys):
        for key in keys:
            self.chord(*(CODES[part] for part in key.split("+")))
            time.sleep(.06)
