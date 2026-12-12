// Minimal Xlib client for XIM applications that draw preedit text themselves.
#include <X11/Xlib.h>
#include <X11/keysym.h>
#include <locale.h>
#include <stdio.h>
#include <string.h>
#include <wchar.h>

static int start(XIM im, XPointer data, XPointer arg) {
    puts("start");
    return -1; // No limit on the number of preedit characters.
}

static void done(XIM im, XPointer data, XPointer arg) {
    puts("done");
}

static void draw(XIM im, XPointer data, XPointer arg) {
    XIMPreeditDrawCallbackStruct *event = (XIMPreeditDrawCallbackStruct *)arg;
    XIMText *text = event->text;
    if (text && text->length) {
        if (text->encoding_is_wchar)
            printf("draw %ls\n", text->string.wide_char);
        else
            printf("draw %s\n", text->string.multi_byte);
    }
}

static void caret(XIM im, XPointer data, XPointer arg) {}

int main(void) {
    if (!setlocale(LC_ALL, "") || !XSupportsLocale() || !XSetLocaleModifiers(""))
        return 1;
    Display *display = XOpenDisplay(NULL);
    if (!display) return 2;
    XIM im = XOpenIM(display, NULL, NULL, NULL);
    if (!im) return 3;
    Window win = XCreateSimpleWindow(display, DefaultRootWindow(display), 0, 0, 320, 80, 0, 0, 0);
    XStoreName(display, win, "Kime-XIM-callbacks");
    XIMCallback begin = {NULL, (XIMProc)start}, end = {NULL, done};
    XIMCallback update = {NULL, draw}, move = {NULL, caret};
    XVaNestedList attrs = XVaCreateNestedList(0,
        XNPreeditStartCallback, &begin, XNPreeditDoneCallback, &end,
        XNPreeditDrawCallback, &update, XNPreeditCaretCallback, &move, NULL);
    XIC ic = XCreateIC(im, XNInputStyle, XIMPreeditCallbacks | XIMStatusNothing,
                       XNClientWindow, win, XNFocusWindow, win,
                       XNPreeditAttributes, attrs, NULL);
    XFree(attrs);
    if (!ic) return 4;
    long mask = 0;
    XGetICValues(ic, XNFilterEvents, &mask, NULL);
    XSelectInput(display, win, KeyPressMask | mask);
    XMapWindow(display, win);
    XSetICFocus(ic);
    for (;;) {
        XEvent event;
        XNextEvent(display, &event);
        if (XFilterEvent(&event, None) || event.type != KeyPress) continue;
        char buf[256];
        KeySym sym = NoSymbol;
        Status status;
        int len = Xutf8LookupString(ic, &event.xkey, buf, sizeof(buf), &sym, &status);
        if (status == XBufferOverflow) return 5;
        if ((status == XLookupBoth || status == XLookupKeySym) && sym == XK_Return) break;
        if (len > 0) printf("commit %.*s\n", len, buf);
    }
    XDestroyIC(ic);
    XCloseIM(im);
    XCloseDisplay(display);
    return 0;
}
