// macOS input method: one shared JavaScriptCore context and one TypingSession
// per client. Candidate decisions stay in dubeolsik.js, as on Linux.
#import <Carbon/Carbon.h>
#import <Cocoa/Cocoa.h>
#import <InputMethodKit/InputMethodKit.h>
#import <JavaScriptCore/JavaScriptCore.h>
#include <dirent.h>
#include <fcntl.h>
#include <sys/stat.h>
#include <termios.h>
#include <unistd.h>

static JSContext *js;
static JSValue *sessionClass;

static BOOL loadCore(void) {
    NSString *path = [NSBundle.mainBundle pathForResource:@"dubeolsik" ofType:@"js"];
    NSString *source = path ? [NSString stringWithContentsOfFile:path encoding:NSUTF8StringEncoding error:nil] : nil;
    if (!source) return NO;
    js = [[JSContext alloc] init];
    js.exceptionHandler = ^(JSContext *context, JSValue *error) {
        // Keep the default behavior (a failed call returns undefined) and never
        // log the error: it could quote typed text.
        (void)context;
        (void)error;
        NSLog(@"Auto Hangul: script failed");
    };
    [js evaluateScript:source];
    sessionClass = js[@"Dubeolsik"][@"TypingSession"];
    return sessionClass.isObject;
}

// sudo and ssh read a password with line editing on and echo off. The engine
// cannot see which terminal has the focus, so any terminal of this user counts.
static BOOL passwordPrompt(void) {
    if (IsSecureEventInputEnabled()) return YES;
    DIR *dir = opendir("/dev");
    if (!dir) return NO;
    BOOL found = NO;
    struct dirent *entry;
    while (!found && (entry = readdir(dir))) {
        struct stat info;
        struct termios mode;
        if (strncmp(entry->d_name, "ttys", 4) || fstatat(dirfd(dir), entry->d_name, &info, 0) ||
            !S_ISCHR(info.st_mode) || info.st_uid != getuid()) continue;
        int fd = openat(dirfd(dir), entry->d_name, O_RDONLY | O_NOCTTY | O_NONBLOCK | O_CLOEXEC);
        if (fd < 0) continue;
        found = !tcgetattr(fd, &mode) && (mode.c_lflag & ICANON) && !(mode.c_lflag & ECHO);
        close(fd);
    }
    closedir(dir);
    return found;
}

// The same optional settings file as on Linux. Learning is not supported yet.
static NSString *settingsText(void) {
    NSString *path = [NSHomeDirectory() stringByAppendingPathComponent:@".config/auto-hangul-en/settings.tsv"];
    NSDictionary *info = [NSFileManager.defaultManager attributesOfItemAtPath:path error:nil];
    if (![info.fileType isEqualToString:NSFileTypeRegular] || info.fileSize > 65536) return @"";
    return [NSString stringWithContentsOfFile:path encoding:NSUTF8StringEncoding error:nil] ?: @"";
}

static BOOL isTerminal(NSString *app) {
    static NSSet *terminals;
    if (!terminals) terminals = [NSSet setWithObjects:@"com.apple.Terminal", @"com.googlecode.iterm2",
        @"com.mitchellh.ghostty", @"net.kovidgoyal.kitty", @"org.alacritty", @"io.alacritty",
        @"com.github.wez.wezterm", @"dev.warp.Warp-Stable", nil];
    return app && [terminals containsObject:app];
}

// Terminals start plain: shell commands are short Latin words that often
// spell Hangul too. The input menu switches between the two.
static BOOL plain[2] = { NO, YES }; // [in a terminal]
static NSString *policies[2];

@interface AutoSession : NSObject
@property(nonatomic) BOOL terminal;
- (void)focus:(NSString *)app;
- (BOOL)handleEvent:(NSEvent *)event client:(id)client;
- (void)finish:(id)client;
@end

@implementation AutoSession {
    JSValue *_session;
    NSString *_app;
    BOOL _visible;
}

- (instancetype)init {
    if ((self = [super init])) _session = [sessionClass constructWithArguments:@[]];
    return self;
}

- (void)focus:(NSString *)app {
    _app = [app copy];
    self.terminal = isTerminal(app);
    [self refresh];
}

- (void)refresh {
    JSValue *value = [_session invokeMethod:@"configure" withArguments:@[ settingsText(), NSNull.null, _app ?: @"", @(self.terminal) ]];
    if (!value.isString) return;
    NSString *policy = value.toString;
    int index = self.terminal ? 1 : 0;
    if ([policies[index] isEqualToString:policy]) return;
    policies[index] = policy;
    plain[index] = [policy hasPrefix:@"off:"] || (self.terminal && ![policy hasPrefix:@"on:"]);
}

- (void)mark:(NSString *)text client:(id)client {
    NSAttributedString *marked = [[NSAttributedString alloc] initWithString:text
        attributes:@{ NSUnderlineStyleAttributeName: @(NSUnderlineStyleSingle), NSMarkedClauseSegmentAttributeName: @0 }];
    [client setMarkedText:marked selectionRange:NSMakeRange(text.length, 0)
         replacementRange:NSMakeRange(NSNotFound, 0)];
    _visible = text.length > 0;
}

- (void)reset { [_session invokeMethod:@"resetContext" withArguments:@[]]; }

// Offsets are UTF-16 units, as in JavaScript. An app may not report them.
- (NSInteger)cursorOf:(id)client {
    NSRange range = _visible ? [client markedRange] : [client selectedRange];
    if (range.location == NSNotFound || (!_visible && range.length) || range.location > INT32_MAX) return -1;
    return (NSInteger)range.location;
}

- (BOOL)press:(NSString *)action shift:(BOOL)shift client:(id)client {
    NSInteger cursor = -1;
    NSString *before = @"";
    BOOL erase = [action isEqualToString:@"toggle"] || [action isEqualToString:@"backspace"];
    if (!self.terminal && _visible && [action isEqualToString:@"space"]) cursor = [self cursorOf:client];
    else if (!self.terminal && !_visible && erase) {
        NSInteger length = _session[@"previousLength"].toInt32;
        NSInteger end = length > 0 ? [self cursorOf:client] : -1;
        if (end >= length && length > 0) {
            NSAttributedString *text = [client attributedSubstringFromRange:NSMakeRange(end - length, length)];
            if (text.length == (NSUInteger)length) {
                cursor = end;
                before = text.string;
            }
        }
    }
    JSValue *result = [_session invokeMethod:@"pressPreedit" withArguments:@[ action, @(cursor), before, @(shift) ]];
    if (!result.isObject) {
        [self reset];
        if (_visible) [self mark:@"" client:client];
        return NO;
    }
    NSString *commit = result[@"commit"].toString, *shown = result[@"text"].toString;
    JSValue *count = result[@"remove"];
    NSInteger remove = count.isNumber ? count.toInt32 : 0;
    if (commit.length) {
        // Inserting replaces the marked text, if any.
        NSRange range = remove > 0 && remove <= cursor ? NSMakeRange(cursor - remove, remove) : NSMakeRange(NSNotFound, 0);
        [client insertText:commit replacementRange:range];
        _visible = NO;
    }
    if (shown.length || _visible) [self mark:shown client:client];
    return result[@"handled"].toBool;
}

- (void)finish:(id)client {
    if (_visible) [self press:@"break" shift:NO client:client];
    [self reset];
}

- (void)toggleMode:(id)client {
    [self finish:client];
    plain[self.terminal] = !plain[self.terminal];
}

- (BOOL)handleEvent:(NSEvent *)event client:(id)client {
    if (event.type != NSEventTypeKeyDown) return NO;
    if (!_visible) [self refresh];
    if (plain[self.terminal]) return NO;
    if (passwordPrompt()) {
        [self reset]; // never show or send the converted password
        if (_visible) [self mark:@"" client:client];
        return NO;
    }
    NSEventModifierFlags flags = event.modifierFlags;
    BOOL shift = (flags & NSEventModifierFlagShift) != 0;
    NSString *action = @"break", *typed = event.characters;
    if (!(flags & (NSEventModifierFlagCommand | NSEventModifierFlagControl | NSEventModifierFlagOption))) {
        unichar key = typed.length == 1 ? [typed characterAtIndex:0] : 0;
        if (event.keyCode == kVK_F2) action = @"toggle";
        else if (event.keyCode == kVK_Delete) action = @"backspace";
        else if (event.keyCode == kVK_Escape) action = @"escape";
        else if ((key >= 'A' && key <= 'Z') || (key >= 'a' && key <= 'z')) action = typed;
        else if (key >= '0' && key <= '9') action = @"0"; // the app inserts the digit itself
        else if (key == ' ') action = shift ? @"boundary" : @"space";
        else if (key == 0xb0 || key == 0x2026 || (key && key < 128 && strchr("-.,!?~;:/@_^", key))) action = typed;
        else if (key == 0xb5 || key == 0x3bc) action = @"μ";
    }
    return [self press:action shift:shift client:client];
}
@end

@interface AutoHangulController : IMKInputController
@end

@implementation AutoHangulController {
    AutoSession *_auto;
}

- (instancetype)initWithServer:(IMKServer *)server delegate:(id)delegate client:(id)client {
    if ((self = [super initWithServer:server delegate:delegate client:client])) _auto = [[AutoSession alloc] init];
    return self;
}

- (void)activateServer:(id)sender {
    [super activateServer:sender];
    [sender overrideKeyboardWithKeyboardNamed:@"com.apple.keylayout.ABC"];
    [_auto focus:[sender bundleIdentifier]];
}

- (void)deactivateServer:(id)sender {
    [_auto finish:sender];
    [super deactivateServer:sender];
}

- (void)commitComposition:(id)sender { [_auto finish:sender]; }

- (NSUInteger)recognizedEvents:(id)sender {
    (void)sender;
    return NSEventMaskKeyDown;
}

- (BOOL)handleEvent:(NSEvent *)event client:(id)sender { return [_auto handleEvent:event client:sender]; }

- (NSMenu *)menu {
    NSMenu *menu = [[NSMenu alloc] initWithTitle:@""];
    NSMenuItem *item = [menu addItemWithTitle:@"한영 자동 입력" action:@selector(toggleAuto:) keyEquivalent:@""];
    item.target = self;
    item.state = plain[_auto.terminal] ? NSControlStateValueOff : NSControlStateValueOn;
    return menu;
}

- (void)toggleAuto:(id)sender {
    (void)sender;
    [_auto toggleMode:self.client];
}
@end

// A text field without a window, for --self-test.
@interface FakeClient : NSObject
@property(nonatomic) NSMutableString *text;
@property(nonatomic) NSRange marked;
@end

@implementation FakeClient
- (instancetype)init {
    if ((self = [super init])) {
        _text = [NSMutableString string];
        _marked = NSMakeRange(NSNotFound, 0);
    }
    return self;
}
- (NSRange)markedRange { return _marked; }
- (NSRange)selectedRange { return NSMakeRange(_text.length, 0); }
- (NSAttributedString *)attributedSubstringFromRange:(NSRange)range {
    if (NSMaxRange(range) > _text.length) return nil;
    return [[NSAttributedString alloc] initWithString:[_text substringWithRange:range]];
}
- (void)replace:(NSRange)range with:(NSString *)text {
    if (range.location == NSNotFound)
        range = _marked.location == NSNotFound ? NSMakeRange(_text.length, 0) : _marked;
    [_text replaceCharactersInRange:range withString:text];
    _marked = NSMakeRange(range.location, text.length);
}
- (void)insertText:(id)text replacementRange:(NSRange)range {
    [self replace:range with:text];
    _marked = NSMakeRange(NSNotFound, 0);
}
- (void)setMarkedText:(id)text selectionRange:(NSRange)selection replacementRange:(NSRange)range {
    (void)selection;
    NSString *plainText = [text isKindOfClass:NSAttributedString.class] ? [text string] : text;
    [self replace:range with:plainText];
    if (!plainText.length) _marked = NSMakeRange(NSNotFound, 0);
}
@end

// Replay lines of "keys, tab, expected text" through the same
// event handler the system calls. \x02 stands for F2 and \x08 for Backspace.
static int selfTest(const char *file) {
    NSString *cases = [NSString stringWithContentsOfFile:@(file) encoding:NSUTF8StringEncoding error:nil];
    if (!cases.length) return 2;
    int total = 0, failed = 0;
    double slowest = 0;
    for (NSString *line in [cases componentsSeparatedByString:@"\n"]) {
        NSArray<NSString *> *parts = [line componentsSeparatedByString:@"\t"];
        if (parts.count != 2) continue;
        FakeClient *client = [[FakeClient alloc] init];
        AutoSession *session = [[AutoSession alloc] init];
        [session focus:@"self.test"];
        for (NSUInteger i = 0; i < parts[0].length; i++) {
            NSString *typed = [parts[0] substringWithRange:NSMakeRange(i, 1)];
            unichar c = [typed characterAtIndex:0];
            BOOL capital = c >= 'A' && c <= 'Z';
            unsigned short code = c == 2 ? kVK_F2 : c == 8 ? kVK_Delete : c == ' ' ? kVK_Space : 0;
            NSEvent *event = [NSEvent keyEventWithType:NSEventTypeKeyDown location:NSZeroPoint
                modifierFlags:capital ? NSEventModifierFlagShift : 0 timestamp:0 windowNumber:0 context:nil
                characters:typed charactersIgnoringModifiers:typed isARepeat:NO keyCode:code];
            CFAbsoluteTime start = CFAbsoluteTimeGetCurrent();
            BOOL handled = [session handleEvent:event client:client];
            slowest = MAX(slowest, CFAbsoluteTimeGetCurrent() - start);
            if (handled) continue;
            if (c == 8) {
                if (client.text.length) [client.text deleteCharactersInRange:NSMakeRange(client.text.length - 1, 1)];
            } else if (c != 2) [client.text appendString:typed];
        }
        [session finish:client];
        total++;
        if (![client.text isEqualToString:parts[1]]) {
            failed++;
            printf("FAIL %s\n  expected %s\n  got      %s\n", parts[0].UTF8String, parts[1].UTF8String, client.text.UTF8String);
        }
    }
    printf("%d cases, %d failed, slowest key %.1f ms\n", total, failed, slowest * 1000);
    return !total || failed ? 1 : 0;
}

// Find this input method (and its input mode) in the system list.
static int eachSource(OSStatus (*apply)(TISInputSourceRef), const char *name) {
    NSDictionary *filter = @{ (__bridge NSString *)kTISPropertyBundleID: NSBundle.mainBundle.bundleIdentifier };
    NSArray *sources = CFBridgingRelease(TISCreateInputSourceList((__bridge CFDictionaryRef)filter, true));
    int count = 0, failed = 0;
    for (id item in sources) {
        TISInputSourceRef source = (__bridge TISInputSourceRef)item;
        CFBooleanRef selectable = TISGetInputSourceProperty(source, kTISPropertyInputSourceIsSelectCapable);
        if (apply == TISSelectInputSource && !(selectable && CFBooleanGetValue(selectable))) continue;
        OSStatus status = apply ? apply(source) : noErr;
        if (status != noErr) failed = 1;
        CFBooleanRef enabled = TISGetInputSourceProperty(source, kTISPropertyInputSourceIsEnabled);
        CFBooleanRef selected = TISGetInputSourceProperty(source, kTISPropertyInputSourceIsSelected);
        printf("%s %s status=%d enabled=%d selected=%d\n", name,
            [(__bridge NSString *)TISGetInputSourceProperty(source, kTISPropertyInputSourceID) UTF8String], (int)status,
            enabled && CFBooleanGetValue(enabled), selected && CFBooleanGetValue(selected));
        count++;
    }
    if (!count) printf("%s: not in the system list\n", name);
    return count && !failed ? 0 : 1;
}

int main(int argc, const char *argv[]) {
    @autoreleasepool {
        NSString *option = argc > 1 ? @(argv[1]) : @"";
        if ([option isEqualToString:@"--register"]) {
            OSStatus status = TISRegisterInputSource((__bridge CFURLRef)NSBundle.mainBundle.bundleURL);
            printf("register status=%d\n", (int)status);
            return status != noErr;
        }
        if ([option isEqualToString:@"--status"]) return eachSource(NULL, "status");
        if ([option isEqualToString:@"--enable"]) return eachSource(TISEnableInputSource, "enable");
        if ([option isEqualToString:@"--select"]) return eachSource(TISSelectInputSource, "select");
        if ([option isEqualToString:@"--disable"]) return eachSource(TISDisableInputSource, "disable");
        if (!loadCore()) return 1;
        if ([option isEqualToString:@"--self-test"]) return argc > 2 ? selfTest(argv[2]) : 2;
        NSString *name = [NSBundle.mainBundle objectForInfoDictionaryKey:@"InputMethodConnectionName"];
        IMKServer *server = [[IMKServer alloc] initWithName:name bundleIdentifier:NSBundle.mainBundle.bundleIdentifier];
        if (!server) return 1;
        [NSApplication.sharedApplication run];
        (void)server;
    }
    return 0;
}
