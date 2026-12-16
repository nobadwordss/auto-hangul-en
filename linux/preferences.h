// Settings are read at word boundaries. Never pass the application's contents
// through the settings interface or start a subprocess from the input path.
#pragma once
#include <errno.h>
#include <glib/gstdio.h>

static inline char *preference_path(const char *name) {
    return g_build_filename(g_get_user_config_dir(), "auto-hangul-en", name, NULL);
}

static inline char *read_preference(const char *name) {
    char *path = preference_path(name);
    // A missing file is empty. Never mistake a failed read for permission
    // to replace an existing file with a single new correction.
    int fd = g_open(path, O_RDONLY | O_CLOEXEC | O_NOFOLLOW | O_NONBLOCK | O_NOCTTY, 0);
    int error = errno;
    g_free(path);
    if (fd < 0) return error == ENOENT ? g_strdup("") : NULL;
    struct stat st;
    if (fstat(fd, &st) || !S_ISREG(st.st_mode) || st.st_size < 0 || st.st_size > 65536) {
        close(fd);
        return NULL;
    }
    gsize size = (gsize)st.st_size;
    char *text = (char *)g_malloc(size + 1);
    ssize_t count;
    do {
        count = read(fd, text, size + 1);
    } while (count < 0 && errno == EINTR);
    close(fd);
    if (count != st.st_size || !g_utf8_validate(text, count, NULL)) {
        g_free(text);
        return NULL;
    }
    text[size] = '\0';
    return text;
}

// Caller owns the returned policy. The revision lets an explicit CLI
// command override a temporary Hangul-key selection, even on repeated "on".
static inline char *session_policy(JSValue session, const char *app, gboolean terminal) {
    char *settings = read_preference("settings.tsv");
    char *learned = settings && g_str_has_prefix(settings, "learning\ton\n") ? read_preference("learned.tsv") : NULL;
    JSValue args[] = { JS_NewString(js, settings ? settings : ""), learned ? JS_NewString(js, learned) : JS_NULL,
                       JS_NewString(js, app ? app : ""), JS_NewBool(js, terminal) };
    g_free(settings);
    g_free(learned);
    JSAtom configure = JS_NewAtom(js, "configure");
    JSValue out = JS_Invoke(js, session, configure, 4, args);
    JS_FreeAtom(js, configure);
    for (int i = 0; i < 4; i++) JS_FreeValue(js, args[i]);
    if (JS_IsException(out)) {
        JS_FreeValue(js, JS_GetException(js));
        return g_strdup("default:");
    }
    const char *value = JS_ToCString(js, out);
    char *policy = g_strdup(value ? value : "default:");
    if (value) JS_FreeCString(js, value);
    JS_FreeValue(js, out);
    return policy;
}

static inline void save_correction(JSValue out) {
    JSValue value = JS_GetPropertyStr(js, out, "learned");
    if (JS_IsString(value)) {
        char *settings = read_preference("settings.tsv");
        char *original = session_take_string(out, "learningSettings");
        char *base = session_take_string(out, "learnedBase");
        char *current = settings && g_str_has_prefix(settings, "learning\ton\n") ? read_preference("learned.tsv") : NULL;
        const char *text = JS_ToCString(js, value);
        if (text && current && !strcmp(settings, original) && !strcmp(current, base)) {
            char *path = preference_path("learned.tsv");
            if (!g_file_set_contents_full(path, text, -1, G_FILE_SET_CONTENTS_CONSISTENT, 0600, NULL))
                g_warning("Auto Hangul: could not save correction");
            g_free(path);
        }
        if (text) JS_FreeCString(js, text);
        g_free(current);
        g_free(base);
        g_free(original);
        g_free(settings);
    }
    JS_FreeValue(js, value);
}
