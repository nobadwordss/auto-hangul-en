#!/usr/bin/gjs
"use strict";

imports.gi.versions.IBus = "1.0";
const { GLib, GObject, IBus } = imports.gi;
imports.searchPath.unshift(GLib.path_get_dirname(imports.system.programPath));
const { Dubeolsik } = imports.dubeolsik;

const mod = IBus.ModifierType;
const shortcuts = mod.CONTROL_MASK | mod.MOD1_MASK | mod.MOD3_MASK | mod.MOD4_MASK |
    mod.MOD5_MASK | mod.SUPER_MASK | mod.META_MASK | mod.HYPER_MASK;
const modifiers = new Set([IBus.KEY_Shift_L, IBus.KEY_Shift_R, IBus.KEY_Caps_Lock]);

const AutoHangul = GObject.registerClass(class AutoHangul extends IBus.Engine {
    _init(properties) {
        super._init(properties);
        this.session = new Dubeolsik.TypingSession();
        this.visible = false;
        this.privateField = false;
    }

    show(text) {
        const preedit = IBus.Text.new_from_string(text);
        if (text) preedit.append_attribute(IBus.AttrType.UNDERLINE, IBus.AttrUnderline.SINGLE, 0, text.length);
        this.update_preedit_text_with_mode(preedit, text.length,
            Boolean(text), IBus.PreeditFocusMode.COMMIT);
    }

    vfunc_process_key_event(key, _code, state) {
        if (this.privateField || (state & mod.RELEASE_MASK) || modifiers.has(key)) return false;
        let action = "break";
        if (!(state & shortcuts)) {
            if (key < 128 && /^[a-z0-9,./~:(-]$/i.test(String.fromCharCode(key))) action = String.fromCharCode(key);
            else if (key === IBus.KEY_space) action = state & mod.SHIFT_MASK ? "boundary" : "space";
            else if (key === IBus.KEY_F2) action = "toggle";
            else if (key === IBus.KEY_BackSpace) action = "backspace";
            else if (key === IBus.KEY_Escape) action = "escape";
        }
        const result = this.session.press(action);
        if (result.commit) {
            if (this.visible) this.show("");
            this.visible = false;
            this.commit_text(IBus.Text.new_from_string(result.commit));
        }
        if (this.visible || result.text) this.show(result.text);
        this.visible = Boolean(result.text);
        return result.handled;
    }

    vfunc_set_content_type(purpose, hints) {
        this.privateField = purpose === IBus.InputPurpose.PASSWORD || purpose === IBus.InputPurpose.PIN ||
            Boolean(hints & (IBus.InputHints.PRIVATE | IBus.InputHints.HIDDEN_TEXT));
        if (this.privateField) this.vfunc_reset();
    }

    vfunc_focus_out() {
        // IBus delivers the visible preedit to the old client in COMMIT mode.
        this.session.reset();
        this.visible = false;
    }

    vfunc_reset() {
        this.session.reset();
        if (this.visible) this.show("");
        this.visible = false;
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
