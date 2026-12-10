// The part shared by the IBus and Fcitx 5 engines: which keys mean what, and
// one JavaScript TypingSession per input context.
#pragma once
#include <dirent.h>
#include <errno.h>
#include <fcntl.h>
#include <gio/gio.h>
#include <quickjs.h>
#include <sys/stat.h>
#include <termios.h>
#include <unistd.h>

// sudo, ssh and passwd read a password with line editing on and echo off.
// Terminals do not tell input methods, and the engine cannot see which
// terminal has the focus, so any terminal of this user in that state counts.
static inline gboolean session_password_prompt(void) {
    DIR *dir = opendir("/dev/pts");
    if (!dir)
        return FALSE;
    gboolean found = FALSE;
    struct dirent *entry;
    while (!found && (entry = readdir(dir))) {
        struct stat info;
        struct termios mode;
        if (entry->d_name[0] < '0' || entry->d_name[0] > '9' ||
            fstatat(dirfd(dir), entry->d_name, &info, 0) || info.st_uid != getuid())
            continue;
        int fd = openat(dirfd(dir), entry->d_name, O_RDONLY | O_NOCTTY | O_NONBLOCK | O_CLOEXEC);
        if (fd < 0)
            continue;
        found = !tcgetattr(fd, &mode) && (mode.c_lflag & ICANON) && !(mode.c_lflag & ECHO);
        close(fd);
    }
    closedir(dir);
    return found;
}

static JSContext *js;
static JSValue api, session_class;
static JSAtom press_method, reset_method;
static char *learned_path;

typedef struct {
    char *commit;     // text to send to the application
    char *shown;      // text still being composed
    gboolean handled; // FALSE: the application gets the key as well
} SessionResult;

static inline void core_call(const char *name, JSValue *arg, char **text) {
    JSValue function = JS_GetPropertyStr(js, api, name);
    JSValue value = JS_Call(js, function, api, arg ? 1 : 0, arg);
    if (JS_IsException(value)) {
        JS_FreeValue(js, JS_GetException(js));
        g_warning("Auto Hangul: %s failed", name);
    } else if (text) {
        const char *result = JS_ToCString(js, value);
        *text = g_strdup(result ? result : "");
        if (result)
            JS_FreeCString(js, result);
    }
    JS_FreeValue(js, value);
    JS_FreeValue(js, function);
}

// Words the writer corrected, kept between sessions, readable only by them.
static inline void learned_load(void) {
    learned_path = g_build_filename(g_get_user_data_dir(), "auto-hangul-en", "learned.txt", NULL);
    char *text = NULL;
    if (!g_file_get_contents(learned_path, &text, NULL, NULL))
        return;
    JSValue arg = JS_NewString(js, text);
    core_call("loadLearned", &arg, NULL);
    JS_FreeValue(js, arg);
    g_free(text);
}

static inline void learned_save(void) {
    char *text = NULL;
    core_call("learnedText", NULL, &text);
    char *dir = g_path_get_dirname(learned_path);
    GError *error = NULL;
    if (!text || g_mkdir_with_parents(dir, 0700) ||
        !g_file_set_contents_full(learned_path, text, -1, G_FILE_SET_CONTENTS_CONSISTENT, 0600, &error)) {
        g_warning("Auto Hangul: cannot save %s: %s", learned_path, error ? error->message : g_strerror(errno));
        g_clear_error(&error);
    }
    g_free(dir);
    g_free(text);
}

static inline gboolean core_load(void) {
    JSRuntime *runtime = JS_NewRuntime();
    if (!runtime || !(js = JS_NewContext(runtime)))
        return FALSE;
    GBytes *bytes = g_resources_lookup_data("/ime/dubeolsik.js", G_RESOURCE_LOOKUP_FLAGS_NONE, NULL);
    if (!bytes)
        return FALSE;
    gsize length;
    const char *data = (const char *)g_bytes_get_data(bytes, &length);
    char *source = g_strndup(data, length);
    JSValue result = JS_Eval(js, source, length, "dubeolsik.js", JS_EVAL_TYPE_GLOBAL);
    g_free(source);
    g_bytes_unref(bytes);
    if (JS_IsException(result))
        return FALSE;
    JS_FreeValue(js, result);
    JSValue global = JS_GetGlobalObject(js);
    api = JS_GetPropertyStr(js, global, "Dubeolsik");
    session_class = JS_GetPropertyStr(js, api, "TypingSession");
    press_method = JS_NewAtom(js, "press");
    reset_method = JS_NewAtom(js, "reset");
    JS_FreeValue(js, global);
    if (!JS_IsConstructor(js, session_class))
        return FALSE;
    learned_load();
    return TRUE;
}

// Free every session first.
static inline void core_unload(void) {
    JSRuntime *runtime = JS_GetRuntime(js);
    JS_FreeValue(js, session_class);
    JS_FreeValue(js, api);
    g_free(learned_path);
    JS_FreeAtom(js, press_method);
    JS_FreeAtom(js, reset_method);
    JS_FreeContext(js);
    JS_FreeRuntime(runtime);
}

static inline JSValue session_new(void) { return JS_CallConstructor(js, session_class, 0, NULL); }

static inline void session_reset(JSValue session) {
    JSValue value = JS_Invoke(js, session, reset_method, 0, NULL);
    if (JS_IsException(value))
        JS_FreeValue(js, JS_GetException(js));
    JS_FreeValue(js, value);
}

static inline char *session_take_string(JSValue result, const char *name) {
    JSValue value = JS_GetPropertyStr(js, result, name);
    const char *text = JS_ToCString(js, value);
    char *copy = g_strdup(text ? text : "");
    if (text)
        JS_FreeCString(js, text);
    JS_FreeValue(js, value);
    return copy;
}

// Both frameworks report X11 keysyms. Shift and Caps Lock only change the next key.
static inline gboolean session_ignores(guint key) {
    return key == 0xffe1 || key == 0xffe2 || key == 0xffe5;
}

static inline SessionResult session_press(JSValue session, guint key, gboolean shift, gboolean shortcut) {
    const char *action = "break";
    char letter[] = { (char)key, 0 };
    if (!shortcut) {
        if ((key >= 'A' && key <= 'Z') || (key >= 'a' && key <= 'z')) action = letter;
        else if (key == ' ') action = shift ? "boundary" : "space";
        else if (key == 0xffbf) action = "toggle"; // F2
        else if (key == 0xff08) action = "backspace";
        else if (key == 0xff1b) action = "escape";
    }
    JSValue arg = JS_NewString(js, action);
    JSValue result = JS_Invoke(js, session, press_method, 1, &arg);
    JS_FreeValue(js, arg);
    if (JS_IsException(result)) {
        JS_FreeValue(js, JS_GetException(js));
        g_warning("Auto Hangul: candidate evaluation failed");
        session_reset(session);
        SessionResult failed = { g_strdup(""), g_strdup(""), FALSE };
        return failed;
    }
    JSValue handled = JS_GetPropertyStr(js, result, "handled");
    JSValue learned = JS_GetPropertyStr(js, result, "learned");
    SessionResult out = { session_take_string(result, "commit"), session_take_string(result, "text"),
                          JS_ToBool(js, handled) > 0 };
    if (JS_ToBool(js, learned) > 0)
        learned_save();
    JS_FreeValue(js, learned);
    JS_FreeValue(js, handled);
    JS_FreeValue(js, result);
    return out;
}

static inline void session_result_clear(SessionResult *result) {
    g_free(result->commit);
    g_free(result->shown);
}
