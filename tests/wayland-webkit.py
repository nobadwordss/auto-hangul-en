"""Render the local demo in an ephemeral WebKitGTK view on the test display."""
from pathlib import Path

import gi

gi.require_version("Gtk", "4.0")
gi.require_version("WebKit", "6.0")
from gi.repository import GLib, Gtk, WebKit

Gtk.init()
win = Gtk.Window()
win.set_default_size(830, 520)
manager = WebKit.UserContentManager()
manager.register_script_message_handler("sample", None)
manager.connect("script-message-received::sample", lambda _, result: print(result.to_string(), flush=True))
view = WebKit.WebView(network_session=WebKit.NetworkSession.new_ephemeral(), user_content_manager=manager)


def loaded(web, event):
    # Listen after editor.js has handled the key. Report the selection as
    # well if the insertion point did not end up after the last character.
    if event == WebKit.LoadEvent.FINISHED:
        web.evaluate_javascript("""
            const box = document.querySelector('#editor');
            const emit = data => window.webkit.messageHandlers.sample.postMessage(JSON.stringify(data));
            document.addEventListener("keydown", event => {
                if (event.key !== "Enter") return;
                event.preventDefault();
                const atEnd = box.selectionStart === box.value.length && box.selectionEnd === box.value.length;
                emit(atEnd ? box.value : [box.value, box.selectionStart, box.selectionEnd]);
                box.blur();
                box.value = "";
                box.focus();
            });
            box.focus();
            emit(document.activeElement === box);
        """, -1, None, None, None, None)


win.set_child(view)
view.connect("load-changed", loaded)
win.present()
view.grab_focus()
view.load_uri((Path(__file__).resolve().parents[1] / "index.html").as_uri())
GLib.MainLoop().run()
