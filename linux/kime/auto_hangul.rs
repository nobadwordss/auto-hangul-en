//! Optional Kime Hangul backend. Each input context owns its own typing history.
use crate::{config::HangulData, InputEngineBackend, Key, KeyCode, ModifierState};
use rquickjs::{Context, Function, Object, Runtime};
use rustix::{fs, process, termios};
use std::io::{Read, Write};
use std::os::unix::fs::{MetadataExt, OpenOptionsExt};
use std::path::PathBuf;

fn preferences() -> Option<PathBuf> {
    let base = std::env::var_os("XDG_CONFIG_HOME").map(PathBuf::from)
        .filter(|p| p.is_absolute())
        .or_else(|| std::env::var_os("HOME").map(|p| PathBuf::from(p).join(".config")))?;
    Some(base.join("auto-hangul-en"))
}

// Only a missing file is equivalent to an empty one. Never replace a file
// whose contents couldn't be read and compared with the original snapshot.
fn setting(name: &str) -> Option<String> {
    let flags = fs::OFlags::NOFOLLOW | fs::OFlags::NONBLOCK | fs::OFlags::NOCTTY;
    let file = match std::fs::OpenOptions::new().read(true).custom_flags(flags.bits() as i32)
        .open(preferences()?.join(name)) {
        Ok(file) => file,
        Err(err) if err.kind() == std::io::ErrorKind::NotFound => return Some(String::new()),
        Err(_) => return None,
    };
    let info = file.metadata().ok()?;
    if !info.is_file() || info.len() > 65536 {
        return None;
    }
    let mut value = String::new();
    file.take(info.len() + 1).read_to_string(&mut value).ok()?;
    (value.len() as u64 == info.len() && !value.contains('\0')).then_some(value)
}

fn save_correction(text: &str, settings: &str, base: &str) {
    let Some(dir) = preferences() else { return };
    if !settings.starts_with("learning\ton\n") || setting("settings.tsv").as_deref() != Some(settings)
        || setting("learned.tsv").as_deref() != Some(base)
    {
        return;
    }
    let temp = dir.join(format!(".learned-{}", std::process::id()));
    if let Ok(mut file) = std::fs::OpenOptions::new().write(true).create_new(true).mode(0o600).open(&temp) {
        if file.write_all(text.as_bytes()).is_err() || std::fs::rename(&temp, dir.join("learned.tsv")).is_err() {
            let _ = std::fs::remove_file(temp);
        }
    }
}


// Same conservative local terminal check as linux/session.h. XIM has no
// password-field hints. Never read terminal data or pass it to JavaScript.
fn password_prompt() -> bool {
    let Ok(entries) = std::fs::read_dir("/dev/pts") else {
        return false;
    };
    let flags = fs::OFlags::RDONLY | fs::OFlags::NOCTTY | fs::OFlags::NONBLOCK | fs::OFlags::CLOEXEC;
    entries.flatten().any(|entry| {
        if !entry.file_name().as_encoded_bytes().iter().all(u8::is_ascii_digit)
            || !entry.metadata().is_ok_and(|m| m.uid() == process::getuid().as_raw())
        {
            return false;
        }
        let Ok(fd) = fs::open(entry.path(), flags, fs::Mode::empty()) else {
            return false;
        };
        termios::tcgetattr(fd).is_ok_and(|mode| {
            mode.local_modes.contains(termios::LocalModes::ICANON)
                && !mode.local_modes.contains(termios::LocalModes::ECHO)
        })
    })
}

#[derive(Default)]
pub(super) struct AutoHangul {
    context: Option<Context>,
    shown: String,
}

impl AutoHangul {
    fn press(&mut self, action: &str, shift: bool, commit: &mut String) -> rquickjs::Result<bool> {
        if self.context.is_none() {
            // Avoid starting a runtime for empty fields or navigation keys.
            if !matches!(action.as_bytes(), [b'a'..=b'z' | b'A'..=b'Z' | b'0']) {
                return Ok(false);
            }
            let context = Context::full(&Runtime::new()?)?;
            context.with(|ctx| ctx.eval::<(), _>(concat!(
                include_str!("dubeolsik.js"),
                "\nconst session = new Dubeolsik.TypingSession();",
                "globalThis.autoPolicy = (config, learned, app) => session.configure(config, learned, app);",
                // Kime can't verify or replace text preceding the cursor.
                "globalThis.autoPress = (key, shift) => session.pressPreedit(key, -1, '', shift);"
            )))?;
            self.context = Some(context);
        }
        let (text, word, handled) = self.context.as_ref().unwrap().with(|ctx| {
            if self.shown.is_empty() {
                let config = setting("settings.tsv").unwrap_or_default();
                let learned = if config.starts_with("learning\ton\n") { setting("learned.tsv") } else { None };
                let app = std::env::current_exe().ok().and_then(|p| p.file_name()?.to_str().map(str::to_owned)).unwrap_or_default();
                let configure: Function = ctx.globals().get("autoPolicy")?;
                let policy: String = configure.call((config, learned, app))?;
                if policy.starts_with("off:") {
                    return Ok((String::new(), String::new(), false));
                }
            }
            let press: Function = ctx.globals().get("autoPress")?;
            let out: Object = press.call((action, shift))?;
            if let Some(value) = out.get::<_, Option<String>>("learned")? {
                let settings: String = out.get("learningSettings")?;
                let base: String = out.get("learnedBase")?;
                save_correction(&value, &settings, &base);
            }
            rquickjs::Result::Ok((
                out.get::<_, String>("text")?,
                out.get::<_, String>("commit")?,
                out.get::<_, bool>("handled")?,
            ))
        })?;
        self.shown = text;
        commit.push_str(&word);
        Ok(handled)
    }

    fn apply(&mut self, action: &str, shift: bool, commit: &mut String) -> bool {
        self.press(action, shift, commit).unwrap_or_else(|_| {
            // Preserve visible text and let the application handle this key.
            commit.push_str(&self.shown);
            self.reset();
            false
        })
    }
}

impl InputEngineBackend for AutoHangul {
    type ConfigData = HangulData;

    fn press_key(&mut self, _: &HangulData, key: Key, commit: &mut String) -> bool {
        use KeyCode::*;
        if matches!(key.code, Shift | ControlL | ControlR | AltL | AltR | SuperL | SuperR) {
            return false;
        }
        if password_prompt() {
            self.reset();
            return false;
        }
        let shift = key.state.contains(ModifierState::SHIFT);
        let mut name = key.code.to_string();
        let action = match key.code {
            _ if !(key.state - ModifierState::SHIFT).is_empty() => "break",
            Minus => if shift { "_" } else { "-" },
            Period if !shift => ".",
            Comma if !shift => ",",
            SemiColon => if shift { ":" } else { ";" },
            Slash => if shift { "?" } else { "/" },
            NumDivide => "/",
            One if shift => "!",
            Two if shift => "@",
            Six if shift => "^",
            Grave if shift => "~",
            Space if shift => "boundary",
            Space => "space",
            F2 => "toggle",
            Backspace => "backspace",
            Esc => "escape",
            _ if name.len() == 1 && name.as_bytes()[0].is_ascii_alphabetic() => {
                if !shift {
                    name.make_ascii_lowercase();
                }
                &name
            }
            _ if !shift && matches!(name.as_bytes(), [b'0'..=b'9'] | [b'N', b'0'..=b'9']) => "0",
            _ => "break",
        };
        self.apply(action, shift, commit)
    }

    fn clear_preedit(&mut self, commit: &mut String) {
        self.apply("break", false, commit);
    }

    fn reset(&mut self) {
        self.context = None;
        self.shown.clear();
    }

    fn preedit_str(&self, buf: &mut String) {
        buf.push_str(&self.shown);
    }

    fn has_preedit(&self) -> bool {
        !self.shown.is_empty()
    }
}
