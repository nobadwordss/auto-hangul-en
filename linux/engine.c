#include <ibus.h>
#include "session.h"

// The D-Bus hint bit also works with clients newer than the build headers.
#if !IBUS_CHECK_VERSION(1, 5, 34)
#define IBUS_INPUT_HINT_HIDDEN_TEXT (1u << 12)
#endif

typedef struct {
    IBusEngine parent;
    JSValue session;
    gboolean visible;
    gboolean offered;
    gboolean private_field;
    gboolean terminal;
    char *app;
} AutoEngine;
typedef IBusEngineClass AutoEngineClass;

G_DEFINE_TYPE(AutoEngine, auto_engine, IBUS_TYPE_ENGINE)

// The Hangul key switches between automatic and plain typing. Terminals start
// plain: shell commands are short Latin words that often spell Hangul too.
static gboolean plain[2] = { FALSE, TRUE }; // [in a terminal]
static char *policies[2];
static IBusProperty *mode;
static IBusPropList *properties;

// GNOME shows the symbol of the InputMode property in the top bar.
static void show_mode(AutoEngine *self) {
    gboolean on = plain[self->terminal];
    ibus_property_set_symbol(mode, ibus_text_new_from_static_string(on ? "A" : "한A"));
    ibus_property_set_label(mode, ibus_text_new_from_static_string(on ? "영문 입력 (한/영 키로 전환)" : "한영 자동 입력 (한/영 키로 전환)"));
    ibus_engine_update_property(IBUS_ENGINE(self), mode);
}

static void refresh(AutoEngine *self) {
    gboolean terminal = self->terminal;
    char *policy = session_policy(self->session, self->app, terminal);
    if (g_strcmp0(policies[terminal], policy) == 0) {
        g_free(policy);
        return;
    }
    g_free(policies[terminal]);
    policies[terminal] = policy;
    plain[terminal] = g_str_has_prefix(policy, "off:") ||
        (terminal && !g_str_has_prefix(policy, "on:"));
    show_mode(self);
}

static void preedit(AutoEngine *self, const char *text) {
    IBusText *value = ibus_text_new_from_string(text);
    guint length = ibus_text_get_length(value);
    if (length)
        ibus_text_append_attribute(value, IBUS_ATTR_TYPE_UNDERLINE, IBUS_ATTR_UNDERLINE_SINGLE, 0, length);
    ibus_engine_update_preedit_text_with_mode(IBUS_ENGINE(self), value, length, length > 0,
                                              IBUS_ENGINE_PREEDIT_COMMIT);
}

static void offer(AutoEngine *self, const char *text) {
    if (!*text && !self->offered)
        return;
    ibus_engine_update_auxiliary_text(IBUS_ENGINE(self), ibus_text_new_from_string(text), *text != 0);
    self->offered = *text != 0;
}

static void clear_session(AutoEngine *self, gboolean hide) {
    session_reset(self->session);
    if (hide && self->visible) preedit(self, "");
    self->visible = FALSE;
    offer(self, "");
}

static gboolean press(AutoEngine *self, guint key, gboolean shift, gboolean shortcut) {
    IBusEngine *engine = IBUS_ENGINE(self);
    int cursor = -1;
    const char *before = NULL;
    if (!self->terminal && !shortcut && (engine->client_capabilities & IBUS_CAP_SURROUNDING_TEXT) &&
        ((key == IBUS_KEY_space && !shift && self->visible) || ((key == IBUS_KEY_F2 || key == IBUS_KEY_BackSpace) && !self->visible))) {
        IBusText *text = NULL;
        guint pos, anchor;
        ibus_engine_get_surrounding_text(engine, &text, &pos, &anchor);
        if (text && pos == anchor && pos <= ibus_text_get_length(text)) {
            cursor = pos;
            before = ibus_text_get_text(text);
        }
    }
    SessionResult result = session_press(self->session, key, shift, shortcut, before, cursor);
    if (result.remove)
        ibus_engine_delete_surrounding_text(engine, -result.remove, result.remove);
    if (*result.commit) {
        if (self->visible) preedit(self, "");
        self->visible = FALSE;
        ibus_engine_commit_text(engine, ibus_text_new_from_string(result.commit));
    }
    if (*result.shown || self->visible) preedit(self, result.shown);
    self->visible = *result.shown != 0;
    offer(self, result.hint);
    session_result_clear(&result);
    return result.handled;
}

static void toggle_mode(AutoEngine *self) {
    press(self, 0, FALSE, TRUE); // finishes the word
    session_reset(self->session);
    plain[self->terminal] = !plain[self->terminal];
    show_mode(self);
}

static gboolean process_key(IBusEngine *engine, guint key, guint code, guint state) {
    (void) code;
    AutoEngine *self = (AutoEngine *)engine;
    const guint shortcuts = IBUS_CONTROL_MASK | IBUS_MOD1_MASK | IBUS_MOD3_MASK |
        IBUS_MOD4_MASK | IBUS_MOD5_MASK | IBUS_SUPER_MASK | IBUS_META_MASK | IBUS_HYPER_MASK;
    if (self->private_field || (state & IBUS_RELEASE_MASK) || session_ignores(key))
        return FALSE;
    if (!self->visible) refresh(self);
    if (key == IBUS_KEY_Hangul && !(state & shortcuts)) {
        toggle_mode(self);
        return TRUE;
    }
    if (plain[self->terminal])
        return FALSE;
    if (session_password_prompt()) {
        clear_session(self, TRUE); // never show or send the converted password
        return FALSE;
    }
    return press(self, key, (state & IBUS_SHIFT_MASK) != 0, (state & shortcuts) != 0);
}

static void property_activate(IBusEngine *engine, const gchar *name, guint state) {
    (void)state;
    if (!g_strcmp0(name, "InputMode"))
        toggle_mode((AutoEngine *)engine);
}

static void enable(IBusEngine *engine) {
    ibus_engine_get_surrounding_text(engine, NULL, NULL, NULL);
}

static void focus_in(IBusEngine *engine) {
    ibus_engine_register_properties(engine, properties);
    refresh((AutoEngine *)engine);
    show_mode((AutoEngine *)engine);
}

static void content_type(IBusEngine *engine, guint purpose, guint hints) {
    AutoEngine *self = (AutoEngine *)engine;
    self->private_field = purpose == IBUS_INPUT_PURPOSE_PASSWORD || purpose == IBUS_INPUT_PURPOSE_PIN ||
        (hints & (IBUS_INPUT_HINT_PRIVATE | IBUS_INPUT_HINT_HIDDEN_TEXT));
    if (self->private_field)
        clear_session(self, TRUE);
    if (self->terminal != (purpose == IBUS_INPUT_PURPOSE_TERMINAL)) {
        clear_session(self, TRUE);
        self->terminal = !self->terminal;
        refresh(self);
        show_mode(self);
    }
}

static void reset(IBusEngine *engine) { clear_session((AutoEngine *)engine, TRUE); }
static void focus_out(IBusEngine *engine) { clear_session((AutoEngine *)engine, FALSE); }

static void focus_in_id(IBusEngine *engine, const gchar *path, const gchar *client) {
    (void)path;
    AutoEngine *self = (AutoEngine *)engine;
    g_free(self->app);
    const char *colon = client ? strchr(client, ':') : NULL;
    self->app = g_strdup(colon ? colon + 1 : client);
    focus_in(engine);
}

static void focus_out_id(IBusEngine *engine, const gchar *path) {
    (void)path;
    focus_out(engine);
}

static GObject *construct(GType type, guint n, GObjectConstructParam *params) {
    for (guint i = 0; i < n; i++)
        if (!strcmp(params[i].pspec->name, "has-focus-id"))
            g_value_set_boolean(params[i].value, TRUE);
    return G_OBJECT_CLASS(auto_engine_parent_class)->constructor(type, n, params);
}

static void destroy(IBusObject *object) {
    g_clear_pointer(&((AutoEngine *)object)->app, g_free);
    AutoEngine *self = (AutoEngine *)object;
    JS_FreeValue(js, self->session);
    IBUS_OBJECT_CLASS(auto_engine_parent_class)->destroy(object);
}

static void auto_engine_init(AutoEngine *self) {
    self->session = session_new();
}

static void auto_engine_class_init(AutoEngineClass *klass) {
    G_OBJECT_CLASS(klass)->constructor = construct;
    klass->focus_in_id = focus_in_id;
    klass->focus_out_id = focus_out_id;
    klass->process_key_event = process_key;
    klass->set_content_type = content_type;
    klass->enable = enable;
    klass->focus_in = focus_in;
    klass->focus_out = focus_out;
    klass->property_activate = property_activate;
    klass->reset = reset;
    klass->disable = reset;
    IBUS_OBJECT_CLASS(klass)->destroy = destroy;
}

static void disconnected(IBusBus *bus, gpointer data) {
    (void)bus;
    (void)data;
    ibus_quit();
}

int main(void) {
    ibus_init();
    IBusBus *bus = ibus_bus_new();
    if (!ibus_bus_is_connected(bus) || !core_load())
        return 1;
    mode = g_object_ref_sink(ibus_property_new("InputMode", PROP_TYPE_NORMAL, NULL, NULL, NULL, TRUE, TRUE,
                                               PROP_STATE_UNCHECKED, NULL));
    properties = g_object_ref_sink(ibus_prop_list_new());
    ibus_prop_list_append(properties, mode);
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
    g_object_unref(properties);
    g_object_unref(mode);
    g_free(policies[0]);
    g_free(policies[1]);
    core_unload();
    return 0;
}
