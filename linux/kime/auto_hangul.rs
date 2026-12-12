//! Optional Kime Hangul backend. Each input context owns its own typing history.
use crate::{config::HangulData, InputEngineBackend, Key, KeyCode, ModifierState};
use rquickjs::{Context, Function, Object, Runtime};
use rustix::{fs, process, termios};
use std::os::unix::fs::MetadataExt;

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
                // Kime can't verify or replace text preceding the cursor.
                "globalThis.autoPress = (key, shift) => session.press(key, -1, '', shift);"
            )))?;
            self.context = Some(context);
        }
        let (text, word, handled) = self.context.as_ref().unwrap().with(|ctx| {
            let press: Function = ctx.globals().get("autoPress")?;
            let out: Object = press.call((action, shift))?;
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
