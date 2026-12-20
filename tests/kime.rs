use kime_engine_core::{
    Config, EngineConfig, InputCategory, InputEngine, InputResult, Key, KeyCode, ModifierState,
    RawConfig,
};
use KeyCode::*;

fn auto() -> (Config, InputEngine) {
    let raw: RawConfig = serde_yaml::from_str(
        "engine:\n  auto_hangul_en: true\n  default_category: Hangul\n",
    ).unwrap();
    let config = Config::new(raw.engine);
    let engine = InputEngine::new(&config);
    (config, engine)
}

fn type_hangul(config: &Config, engine: &mut InputEngine) {
    for key in [G, K, S, R, M, F] {
        let ret = engine.press_key(Key::normal(key), config);
        assert!(ret.contains(InputResult::CONSUMED | InputResult::HAS_PREEDIT));
        assert!(engine.commit_str().is_empty());
    }
    assert_eq!(engine.preedit_str(), "한글");
}

#[test]
fn mixed_words_and_boundaries() {
    let (config, mut engine) = auto();
    type_hangul(&config, &mut engine);
    let ret = engine.press_key(Key::normal(Space), &config);
    assert_eq!(ret, InputResult::HAS_COMMIT); // native space passes through once
    assert_eq!(engine.commit_str(), "한글");
    engine.clear_commit();
    assert!(engine.press_key(Key::normal(F2), &config).is_empty());
    for key in [Key::shift(C), Key::normal(O), Key::normal(D), Key::normal(E), Key::normal(X)] {
        engine.press_key(key, &config);
    }
    let ret = engine.press_key(Key::shift(Space), &config);
    assert_eq!(ret, InputResult::CONSUMED | InputResult::HAS_COMMIT);
    assert_eq!(engine.commit_str(), "Codex");
    engine.clear_commit();
    for key in [D, P, T, J] {
        engine.press_key(Key::normal(key), &config);
    }
    assert_eq!(engine.press_key(Key::normal(Enter), &config), InputResult::HAS_COMMIT);
    assert_eq!(engine.commit_str(), "에서");
}

#[test]
fn command_before_an_option_stays_in_preedit() {
    let (config, mut engine) = auto();
    for (keys, expected) in [
        (vec![R, M, Space, Minus, R, F], "rm -rf"),
        (vec![D, U, Space, Minus, S, H], "du -sh"),
        (vec![R, M, Space, Minus, A, U, S], "그 -면"),
    ] {
        for key in keys {
            let ret = engine.press_key(Key::normal(key), &config);
            assert!(ret.contains(InputResult::CONSUMED | InputResult::HAS_PREEDIT));
            assert!(engine.commit_str().is_empty());
        }
        assert_eq!(engine.preedit_str(), expected);
        assert_eq!(engine.press_key(Key::normal(Enter), &config), InputResult::HAS_COMMIT);
        assert_eq!(engine.commit_str(), expected);
        engine.clear_commit();
    }
}

#[test]
fn correction_shortcuts_and_cancel() {
    let (config, mut engine) = auto();
    type_hangul(&config, &mut engine);
    engine.press_key(Key::normal(Backspace), &config);
    assert_eq!(engine.preedit_str(), "한그");
    engine.press_key(Key::normal(F), &config);
    engine.press_key(Key::normal(F2), &config);
    assert_eq!(engine.preedit_str(), "gksrmf");
    assert_eq!(engine.press_key(Key::normal(Esc), &config), InputResult::CONSUMED);
    assert_eq!(engine.category(), InputCategory::Hangul);
    assert_eq!(engine.preedit_str(), "");
    type_hangul(&config, &mut engine);
    let ret = engine.press_key(Key::new(C, ModifierState::CONTROL), &config);
    assert_eq!(ret, InputResult::HAS_COMMIT);
    assert_eq!(engine.commit_str(), "한글");
}

#[test]
fn independent_contexts_and_category_switch() {
    let (config, mut a) = auto();
    let mut b = InputEngine::new(&config);
    type_hangul(&config, &mut a);
    b.press_key(Key::shift(R), &config);
    b.press_key(Key::normal(K), &config);
    b.clear_preedit();
    assert_eq!(b.commit_str(), "까");
    a.reset();
    assert_eq!(a.preedit_str(), "");
    assert_eq!(a.commit_str(), "");
    type_hangul(&config, &mut a);
    a.set_input_category(InputCategory::Latin);
    assert_eq!(a.commit_str(), "한글");
    assert_eq!(a.preedit_str(), "");
    a.clear_commit();
    assert!(a.press_key(Key::normal(G), &config).is_empty());
    assert!(!EngineConfig::default().auto_hangul_en);
}

#[test]
fn measures_and_chat_survive_native_separators() {
    let (config, mut engine) = auto();
    let divide = KeyCode::from_hardware_code(106, true).unwrap();
    for (keys, expected) in [
        (vec![One, K, G, R, H, K], "kg과"),
        (vec![NumTwo, NumZero, NumFive, G, D, M, F], "g을"),
        (vec![One, Space, M, M, F, H], "mm로"),
        (vec![One, M, G, Slash, D, L, F, M, F], "dl를"),
        (vec![NumOne, M, G, divide, D, L, F, M, F], "dl를"),
        (vec![One, K, G, W, J, D, E, H, F, M, F], "kg정도를"),
        (vec![T, J, F, W, J, D, Period, S, H, F, M, F], "sh를"),
        (vec![D, K, S, S, U, D, Period, Period, Space, Z], "ㅋ"),
    ] {
        for key in keys {
            engine.press_key(Key::normal(key), &config);
            engine.clear_commit();
        }
        engine.press_key(Key::normal(Enter), &config);
        assert_eq!(engine.commit_str(), expected);
        engine.clear_commit();
    }
}
