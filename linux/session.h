// The part shared by the IBus and Fcitx 5 engines: which keys mean what, and
// one JavaScript TypingSession per input context.
#pragma once
#include <dirent.h>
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
static JSValue session_class;
static JSAtom press_method, reset_method;

typedef struct {
    char *commit;     // text to send to the application
    char *shown;      // text still being composed
    char *hint;       // auxiliary text, separate from the document
    gboolean handled; // FALSE: the application gets the key as well
    int remove;       // verified preceding characters to replace
} SessionResult;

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
    JSValue api = JS_GetPropertyStr(js, global, "Dubeolsik");
    session_class = JS_GetPropertyStr(js, api, "TypingSession");
    press_method = JS_NewAtom(js, "pressPreedit");
    reset_method = JS_NewAtom(js, "resetContext");
    JS_FreeValue(js, api);
    JS_FreeValue(js, global);
    return JS_IsConstructor(js, session_class);
}

// Free every session first.
static inline void core_unload(void) {
    JSRuntime *runtime = JS_GetRuntime(js);
    JS_FreeValue(js, session_class);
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

#include "preferences.h"

// Both frameworks report X11 keysyms. Shift and Caps Lock only change the next key.
static inline gboolean session_ignores(guint key) {
    return key == 0xffe1 || key == 0xffe2 || key == 0xffe5;
}

static inline SessionResult session_press(JSValue session, guint key, gboolean shift, gboolean shortcut,
                                           const char *surrounding, int cursor) {
    const char *action = "break";
    char letter[] = { (char)key, 0 };
    if (!shortcut) {
        if ((key >= 'A' && key <= 'Z') || (key >= 'a' && key <= 'z')) action = letter;
        // Top row and numeric keypad. Only retain the boundary, and let
        // the application insert the actual digits and slash.
        else if ((key >= '0' && key <= '9') || (key >= 0xffb0 && key <= 0xffb9)) action = "0";
        else if (key == 0xffaf) action = "/"; // KP_Divide
        else if (key == 0xb0 || key == 0x10000b0) action = "°";
        else if (key == 0xb5 || key == 0x7ec || key == 0x10003bc || key == 0x10000b5) action = "μ";
        else if (key > 0 && key < 128 && strchr("-.,!?~;:/@_^", key)) action = letter;
        else if (key == 0x0aae || key == 0x1002026) action = "…";
        else if (key == ' ') action = shift ? "boundary" : "space";
        else if (key == 0xffbf) action = "toggle"; // F2
        else if (key == 0xff08) action = "backspace";
        else if (key == 0xff1b) action = "escape";
    }
    JSValue args[] = { JS_NewString(js, action), JS_NewInt32(js, cursor), JS_UNDEFINED, JS_NewBool(js, shift) };
    if ((key == 0xffbf || key == 0xff08) && !shortcut && surrounding && cursor > 0) {
        JSValue length = JS_GetPropertyStr(js, session, "previousLength");
        int32_t chars = 0;
        JS_ToInt32(js, &chars, length);
        JS_FreeValue(js, length);
        if (chars > 0 && chars <= cursor && cursor <= g_utf8_strlen(surrounding, -1)) {
            const char *end = g_utf8_offset_to_pointer(surrounding, cursor);
            const char *start = g_utf8_offset_to_pointer(end, -chars);
            args[2] = JS_NewStringLen(js, start, end - start);
        }
    }
    JSValue result = JS_Invoke(js, session, press_method, 4, args);
    JS_FreeValue(js, args[0]);
    JS_FreeValue(js, args[2]);
    if (JS_IsException(result)) {
        JS_FreeValue(js, JS_GetException(js));
        g_warning("Auto Hangul: candidate evaluation failed");
        session_reset(session);
        SessionResult failed = { g_strdup(""), g_strdup(""), g_strdup(""), FALSE, 0 };
        return failed;
    }
    JSValue handled = JS_GetPropertyStr(js, result, "handled");
    SessionResult out = { session_take_string(result, "commit"), session_take_string(result, "text"),
                          session_take_string(result, "hint"), JS_ToBool(js, handled) > 0, 0 };
    if (key == 32) save_correction(result);
    if (key == 0xffbf) {
        JSValue count = JS_GetPropertyStr(js, result, "remove");
        if (JS_IsNumber(count)) JS_ToInt32(js, &out.remove, count);
        JS_FreeValue(js, count);
    }
    JS_FreeValue(js, handled);
    JS_FreeValue(js, result);
    return out;
}

static inline void session_result_clear(SessionResult *result) {
    g_free(result->commit);
    g_free(result->shown);
    g_free(result->hint);
}
