#include <ibus.h>
#include <quickjs.h>

typedef struct {
    IBusEngine parent;
    JSValue session;
    gboolean visible;
    gboolean private_field;
} AutoEngine;
typedef IBusEngineClass AutoEngineClass;

G_DEFINE_TYPE(AutoEngine, auto_engine, IBUS_TYPE_ENGINE)

static JSContext *js;
static JSValue session_class;
static JSAtom press_method, reset_method;

static void discard_exception(void) {
    JSValue error = JS_GetException(js);
    JS_FreeValue(js, error);
    g_warning("Auto Hangul: candidate evaluation failed");
}

static void preedit(AutoEngine *self, const char *text) {
    IBusText *value = ibus_text_new_from_string(text);
    guint length = ibus_text_get_length(value);
    if (length)
        ibus_text_append_attribute(value, IBUS_ATTR_TYPE_UNDERLINE, IBUS_ATTR_UNDERLINE_SINGLE, 0, length);
    ibus_engine_update_preedit_text_with_mode(IBUS_ENGINE(self), value, length, length > 0,
                                              IBUS_ENGINE_PREEDIT_COMMIT);
}

static void clear_session(AutoEngine *self, gboolean hide) {
    JSValue value = JS_Invoke(js, self->session, reset_method, 0, NULL);
    if (JS_IsException(value)) discard_exception();
    JS_FreeValue(js, value);
    if (hide && self->visible) preedit(self, "");
    self->visible = FALSE;
}

static gboolean process_key(IBusEngine *engine, guint key, guint code, guint state) {
    (void) code;
    AutoEngine *self = (AutoEngine *)engine;
    const guint shortcuts = IBUS_CONTROL_MASK | IBUS_MOD1_MASK | IBUS_MOD3_MASK |
        IBUS_MOD4_MASK | IBUS_MOD5_MASK | IBUS_SUPER_MASK | IBUS_META_MASK | IBUS_HYPER_MASK;
    if (self->private_field || (state & IBUS_RELEASE_MASK) ||
        key == IBUS_KEY_Shift_L || key == IBUS_KEY_Shift_R || key == IBUS_KEY_Caps_Lock)
        return FALSE;

    const char *action = "break";
    char letter[] = { (char)key, 0 };
    if (!(state & shortcuts)) {
        if ((key >= 'A' && key <= 'Z') || (key >= 'a' && key <= 'z') ||
            (key >= '0' && key <= '9') || key == ',' || key == '.' || key == '/' || key == '~' || key == '-' ||
            key == ':' || key == '(') action = letter;
        else if (key == IBUS_KEY_space) action = state & IBUS_SHIFT_MASK ? "boundary" : "space";
        else if (key == IBUS_KEY_F2) action = "toggle";
        else if (key == IBUS_KEY_BackSpace) action = "backspace";
        else if (key == IBUS_KEY_Escape) action = "escape";
    }

    JSValue arg = JS_NewString(js, action);
    JSValue result = JS_Invoke(js, self->session, press_method, 1, &arg);
    JS_FreeValue(js, arg);
    if (JS_IsException(result)) {
        discard_exception();
        clear_session(self, TRUE);
        return FALSE;
    }
    JSValue commit = JS_GetPropertyStr(js, result, "commit");
    JSValue display = JS_GetPropertyStr(js, result, "text");
    JSValue handled = JS_GetPropertyStr(js, result, "handled");
    const char *text = JS_ToCString(js, commit);
    const char *shown = JS_ToCString(js, display);
    if (text && *text) {
        if (self->visible) preedit(self, "");
        self->visible = FALSE;
        ibus_engine_commit_text(engine, ibus_text_new_from_string(text));
    }
    if (shown && (*shown || self->visible)) preedit(self, shown);
    self->visible = shown && *shown;
    gboolean consumed = JS_ToBool(js, handled) > 0;
    if (text) JS_FreeCString(js, text);
    if (shown) JS_FreeCString(js, shown);
    JS_FreeValue(js, handled);
    JS_FreeValue(js, display);
    JS_FreeValue(js, commit);
    JS_FreeValue(js, result);
    return consumed;
}

static void content_type(IBusEngine *engine, guint purpose, guint hints) {
    AutoEngine *self = (AutoEngine *)engine;
    self->private_field = purpose == IBUS_INPUT_PURPOSE_PASSWORD || purpose == IBUS_INPUT_PURPOSE_PIN ||
        (hints & (IBUS_INPUT_HINT_PRIVATE | IBUS_INPUT_HINT_HIDDEN_TEXT));
    if (self->private_field)
        clear_session(self, TRUE);
}

static void reset(IBusEngine *engine) { clear_session((AutoEngine *)engine, TRUE); }
static void focus_out(IBusEngine *engine) { clear_session((AutoEngine *)engine, FALSE); }

static void finalize(GObject *object) {
    AutoEngine *self = (AutoEngine *)object;
    JS_FreeValue(js, self->session);
    G_OBJECT_CLASS(auto_engine_parent_class)->finalize(object);
}

static void auto_engine_init(AutoEngine *self) {
    self->session = JS_CallConstructor(js, session_class, 0, NULL);
}

static void auto_engine_class_init(AutoEngineClass *klass) {
    klass->process_key_event = process_key;
    klass->set_content_type = content_type;
    klass->focus_out = focus_out;
    klass->reset = reset;
    klass->disable = reset;
    G_OBJECT_CLASS(klass)->finalize = finalize;
}

static gboolean load_core(void) {
    GBytes *bytes = g_resources_lookup_data("/ime/dubeolsik.js", 0, NULL);
    if (!bytes)
        return FALSE;
    gsize length;
    const char *data = g_bytes_get_data(bytes, &length);
    char *source = g_strndup(data, length);
    JSValue result = JS_Eval(js, source, length, "dubeolsik.js", JS_EVAL_TYPE_GLOBAL);
    g_free(source);
    g_bytes_unref(bytes);
    if (JS_IsException(result)) {
        discard_exception();
        return FALSE;
    }
    JS_FreeValue(js, result);
    JSValue global = JS_GetGlobalObject(js);
    JSValue api = JS_GetPropertyStr(js, global, "Dubeolsik");
    session_class = JS_GetPropertyStr(js, api, "TypingSession");
    press_method = JS_NewAtom(js, "press");
    reset_method = JS_NewAtom(js, "reset");
    JS_FreeValue(js, api);
    JS_FreeValue(js, global);
    return JS_IsConstructor(js, session_class);
}

static void disconnected(IBusBus *bus, gpointer data) {
    (void)bus;
    (void)data;
    ibus_quit();
}

int main(void) {
    ibus_init();
    IBusBus *bus = ibus_bus_new();
    if (!ibus_bus_is_connected(bus))
        return 1;
    JSRuntime *runtime = JS_NewRuntime();
    if (!runtime || !(js = JS_NewContext(runtime)) || !load_core())
        return 1;
    IBusFactory *factory = ibus_factory_new(ibus_bus_get_connection(bus));
    ibus_factory_add_engine(factory, "auto-hangul-en", auto_engine_get_type());
    ibus_factory_add_engine(factory, "auto-hangul-en-raw", IBUS_TYPE_ENGINE);
    g_signal_connect(bus, "disconnected", G_CALLBACK(disconnected), NULL);
    if (ibus_bus_request_name(bus, "org.freedesktop.IBus.AutoHangulEn", IBUS_BUS_NAME_FLAG_DO_NOT_QUEUE)
            != IBUS_BUS_REQUEST_NAME_REPLY_PRIMARY_OWNER)
        return 1;
    ibus_main();
    // Destroy all engine instances (and their JS references) before the runtime.
    ibus_object_destroy(IBUS_OBJECT(factory));
    g_object_unref(factory);
    g_object_unref(bus);
    JS_FreeValue(js, session_class);
    JS_FreeAtom(js, press_method);
    JS_FreeAtom(js, reset_method);
    JS_FreeContext(js);
    JS_FreeRuntime(runtime);
    return 0;
}
