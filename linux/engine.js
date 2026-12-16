#!/usr/bin/gjs
"use strict";

imports.gi.versions.IBus = "1.0";
const { Gio, GLib, GObject, IBus } = imports.gi;
imports.searchPath.unshift(GLib.path_get_dirname(imports.system.programPath));
const { Dubeolsik } = imports.dubeolsik;

const mod = IBus.ModifierType;
// Older GJS bindings may not name the newer D-Bus hint yet.
const hiddenText = IBus.InputHints.HIDDEN_TEXT ?? (1 << 12);
const shortcuts = mod.CONTROL_MASK | mod.MOD1_MASK | mod.MOD3_MASK | mod.MOD4_MASK |
    mod.MOD5_MASK | mod.SUPER_MASK | mod.META_MASK | mod.HYPER_MASK;
const modifiers = new Set([IBus.KEY_Shift_L, IBus.KEY_Shift_R, IBus.KEY_Caps_Lock]);

// The Hangul key switches between automatic and plain typing. Terminals start
// plain: shell commands are short Latin words that often spell Hangul too.
const plain = [false, true]; // [in a terminal]
const policies = [];
const folder = GLib.build_filenamev([GLib.get_user_config_dir(), "auto-hangul-en"]);
const decoder = new TextDecoder("utf-8", {fatal: true});
function load(name) {
    const attrs = "standard::type,standard::size,id::file";
    try {
        const file = Gio.File.new_for_path(folder + "/" + name);
        const info = file.query_info(attrs, Gio.FileQueryInfoFlags.NOFOLLOW_SYMLINKS, null);
        const size = info.get_size();
        if (info.get_file_type() !== Gio.FileType.REGULAR || size > 65536) return null;
        const stream = file.read(null);
        try {
            const opened = stream.query_info(attrs, null);
            if (opened.get_attribute_string("id::file") !== info.get_attribute_string("id::file")) return null;
            const data = stream.read_bytes(size + 1, null).get_data();
            return data.length === size && !data.includes(0) ? decoder.decode(data) : null;
        } finally {
            stream.close(null);
        }
    } catch (err) {
        return err.matches?.(Gio.IOErrorEnum, Gio.IOErrorEnum.NOT_FOUND) ? "" : null;
    }
}
const blank = IBus.Text.new_from_string("");
const mode = IBus.Property.new("InputMode", IBus.PropType.NORMAL, blank, "", blank, true, true,
    IBus.PropState.UNCHECKED, IBus.PropList.new());
const properties = IBus.PropList.new();
properties.append(mode);

// sudo, ssh and passwd read a password with line editing on and echo off.
// Terminals do not tell input methods, and the engine cannot see which
// terminal has the focus, so any terminal of this user in that state counts.
function passwordPrompt() {
    const user = new Gio.Credentials().get_unix_user();
    const terminals = Gio.File.new_for_path("/dev/pts")
        .enumerate_children("standard::name,unix::uid", Gio.FileQueryInfoFlags.NONE, null);
    for (let info; (info = terminals.next_file(null));) {
        const name = info.get_name();
        if (!/^\d+$/.test(name) || info.get_attribute_uint32("unix::uid") !== user) continue;
        const [, out] = GLib.spawn_sync(null, ["stty", "-g", "-F", `/dev/pts/${name}`], null,
            GLib.SpawnFlags.SEARCH_PATH, null);
        const flags = parseInt(new TextDecoder().decode(out).split(":")[3], 16); // c_lflag
        if ((flags & 2) && !(flags & 8)) return true; // ICANON without ECHO
    }
    return false;
}

const AutoHangul = GObject.registerClass(class AutoHangul extends IBus.Engine {
    _init(properties) {
        super._init({ ...properties, has_focus_id: true });
        this.app = "";
        this.session = new Dubeolsik.TypingSession();
        this.visible = false;
        this.offered = false;
        this.privateField = false;
        this.terminal = false;
    }

    refresh() {
        const settings = load("settings.tsv") || "";
        const learned = settings.startsWith("learning\ton\n") ? load("learned.tsv") : null;
        const policy = this.session.configure(settings, learned, this.app, this.terminal);
        const index = Number(this.terminal);
        if (policy === policies[index]) return;
        policies[index] = policy;
        plain[index] = policy.startsWith("off:") || (this.terminal && !policy.startsWith("on:"));
        this.showMode();
    }

    showMode() {
        const on = plain[Number(this.terminal)];
        mode.set_symbol(IBus.Text.new_from_string(on ? "A" : "한A"));
        mode.set_label(IBus.Text.new_from_string(on ? "영문 입력 (한/영 키로 전환)" : "한영 자동 입력 (한/영 키로 전환)"));
        this.update_property(mode);
    }

    toggleMode() {
        this.press("break");
        this.session.resetContext();
        plain[Number(this.terminal)] = !plain[Number(this.terminal)];
        this.showMode();
    }

    show(text) {
        const preedit = IBus.Text.new_from_string(text);
        if (text) preedit.append_attribute(IBus.AttrType.UNDERLINE, IBus.AttrUnderline.SINGLE, 0, text.length);
        this.update_preedit_text_with_mode(preedit, text.length,
            Boolean(text), IBus.PreeditFocusMode.COMMIT);
    }

    vfunc_process_key_event(key, _code, state) {
        if (this.privateField || (state & mod.RELEASE_MASK) || modifiers.has(key)) return false;
        if (!this.visible) this.refresh();
        if (key === IBus.KEY_Hangul && !(state & shortcuts)) {
            this.toggleMode();
            return true;
        }
        if (plain[Number(this.terminal)]) return false;
        if (passwordPrompt()) {
            this.vfunc_reset(); // never show or send the converted password
            return false;
        }
        let action = "break";
        if (!(state & shortcuts)) {
            if (key < 128 && /^[-a-z.,!?~;:/@_^]$/i.test(String.fromCharCode(key))) action = String.fromCharCode(key);
            else if ((key >= 48 && key <= 57) || (key >= IBus.KEY_KP_0 && key <= IBus.KEY_KP_9)) action = "0";
            else if (key === IBus.KEY_KP_Divide) action = "/";
            else if (key === IBus.KEY_degree || key === 0x10000b0) action = "°";
            else if ([IBus.KEY_mu, IBus.KEY_Greek_mu, 0x10003bc, 0x10000b5].includes(key)) action = "μ";
            else if (key === IBus.KEY_ellipsis || key === 0x1002026) action = "…";
            else if (key === IBus.KEY_space) action = state & mod.SHIFT_MASK ? "boundary" : "space";
            else if (key === IBus.KEY_F2) action = "toggle";
            else if (key === IBus.KEY_BackSpace) action = "backspace";
            else if (key === IBus.KEY_Escape) action = "escape";
        }
        return this.press(action, Boolean(state & mod.SHIFT_MASK));
    }

    press(action, shift = false) {
        let cursor = -1, before = "";
        const length = (action === "toggle" || action === "backspace") ? this.session.previousLength : 0;
        if (!this.terminal && this.hasSurrounding &&
            ((action === "space" && this.visible) || (length && !this.visible))) {
            const [text, pos, anchor] = this.get_surrounding_text();
            if (text && pos === anchor && pos <= text.get_length()) {
                cursor = pos;
                if (length && pos >= length)
                    before = GLib.utf8_substring(text.get_text(), pos - length, pos);
            }
        }
        const result = this.session.pressPreedit(action, cursor, before, shift);
        if (result.learned && result.learningSettings.startsWith("learning\ton\n") &&
            load("settings.tsv") === result.learningSettings && load("learned.tsv") === result.learnedBase) {
            try {
                Gio.File.new_for_path(folder + "/learned.tsv").replace_contents(
                    new TextEncoder().encode(result.learned), null, false,
                    Gio.FileCreateFlags.PRIVATE | Gio.FileCreateFlags.REPLACE_DESTINATION, null);
            } catch (_) { log("Auto Hangul: could not save correction"); }
        }
        if (result.remove) this.delete_surrounding_text(-result.remove, result.remove);
        if (result.commit) {
            if (this.visible) this.show("");
            this.visible = false;
            this.commit_text(IBus.Text.new_from_string(result.commit));
        }
        if (this.visible || result.text) this.show(result.text);
        this.visible = Boolean(result.text);
        this.offer(result.hint);
        return result.handled;
    }

    offer(text) {
        if (!text && !this.offered) return;
        this.update_auxiliary_text(IBus.Text.new_from_string(text), Boolean(text));
        this.offered = Boolean(text);
    }

    vfunc_set_content_type(purpose, hints) {
        this.privateField = purpose === IBus.InputPurpose.PASSWORD || purpose === IBus.InputPurpose.PIN ||
            Boolean(hints & (IBus.InputHints.PRIVATE | hiddenText));
        if (this.privateField) this.vfunc_reset();
        if (this.terminal !== (purpose === IBus.InputPurpose.TERMINAL)) {
            this.vfunc_reset();
            this.terminal = !this.terminal;
            this.refresh();
            this.showMode();
        }
    }

    vfunc_enable() {
        this.get_surrounding_text();
    }

    vfunc_set_capabilities(caps) {
        this.hasSurrounding = Boolean(caps & IBus.Capabilite.SURROUNDING_TEXT);
        super.vfunc_set_capabilities(caps);
    }

    vfunc_focus_in_id(_path, client) {
        this.app = client.replace(/^[^:]+:/, "");
        this.vfunc_focus_in();
    }

    vfunc_focus_out_id() { this.vfunc_focus_out(); }

    vfunc_focus_in() {
        this.refresh();
        this.register_properties(properties);
        this.showMode();
    }

    vfunc_property_activate(name) {
        if (name === "InputMode") this.toggleMode();
    }

    vfunc_focus_out() {
        // IBus delivers the visible preedit to the old client in COMMIT mode.
        this.session.resetContext();
        this.visible = false;
        this.offer("");
    }

    vfunc_reset() {
        this.session.resetContext();
        if (this.visible) this.show("");
        this.visible = false;
        this.offer("");
    }

    vfunc_disable() { this.vfunc_reset(); }
});

IBus.init();
const bus = IBus.Bus.new();
if (!bus.is_connected()) throw new Error("IBus 연결 실패");
const factory = IBus.Factory.new(bus.get_connection());
factory.add_engine("auto-hangul-en", AutoHangul.$gtype);
factory.add_engine("auto-hangul-en-raw", IBus.Engine.$gtype);
bus.connect("disconnected", () => IBus.quit());
bus.request_name("org.freedesktop.IBus.AutoHangulEn", 0);
IBus.main();
