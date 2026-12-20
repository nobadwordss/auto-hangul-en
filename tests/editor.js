"use strict";

// Exercise the demo's real event handlers without reading or writing the
// system clipboard. Simulate native insertions (including the input event)
// for pass-through keys and synchronous edits made by execCommand.
const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs");
const vm = require("node:vm");
const { encode } = require("./replay-keys");
const source = fs.readFileSync(require.resolve("../editor.js"), "utf8");

function demo(useCommand) {
  function element() {
    const listeners = {};
    return {
      addEventListener(type, handler) { listeners[type] = handler; },
      fire(type, data = {}) {
        let canceled = false;
        listeners[type]({ ...data, preventDefault() { canceled = true; } });
        return canceled;
      },
    };
  }
  const editor = Object.assign(element(), {
    value: "", selectionStart: 0, selectionEnd: 0, focus() {},
    setSelectionRange(start, end) {
      assert.ok(0 <= start && start <= end && end <= this.value.length);
      this.selectionStart = start;
      this.selectionEnd = end;
      this.fire("select");
    },
    setRangeText(text, start, end, mode) {
      assert.equal(mode, "end");
      this.value = this.value.slice(0, start) + text + this.value.slice(end);
      this.setSelectionRange(start + text.length, start + text.length);
    },
    insert(text, inputType = "insertText") {
      this.setRangeText(text, this.selectionStart, this.selectionEnd, "end");
      this.fire("input", { inputType, data: text });
    },
  });
  const toggle = element(), hint = element(), mode = element();
  const document = {
    querySelector: id => ({ "#editor": editor, "#mode": mode, "#preview": hint, "#toggle": toggle })[id],
    execCommand(command, _ui, text) {
      if (!useCommand) return false;
      assert.equal(command, text ? "insertText" : "delete");
      editor.insert(text);
      return true;
    },
  };
  if (useCommand === null) delete document.execCommand;
  vm.runInNewContext(source, { document, Dubeolsik: require("../dubeolsik") });
  function key(key, options) {
    const handled = editor.fire("keydown", { key, shiftKey: /^[A-Z]$/.test(key), ...options });
    if (!handled && key.length === 1 && !options) editor.insert(key);
    return handled;
  }
  function type(text) {
    for (const letter of Array.from(text, encode).join("")) key(letter);
  }
  return { editor, toggle, hint, mode, key, type };
}

for (const commands of [true, false]) {
  test("데모에서 숫자와 구두점은 한 번만 입력 " + (commands ? "(execCommand)" : "(setRangeText)"), () => {
    for (const sample of ["1kg과 1kg을 들었다.", "2.5 kg에서 10kg정도였어요", "120mg/dL를 5μg씩",
      "5°C에서 30km/h로", "안녕.. ㅋ 32 mm", "https://en.example.com/ko", "보고서.xls를",
      "내 폰", "Windows에서 Chrome으로", "A씨와B씨가", "rm -rf b", "du -sh", "dd --help",
      "어미 -면", "어미 -데", "그 - 사람", "그 -안녕"]) {
      const { editor, type, key } = demo(commands);
      type(sample);
      assert.equal(key("Enter"), false);
      assert.equal(editor.value, sample);
      assert.equal(editor.selectionStart, sample.length);
      assert.equal(editor.selectionEnd, sample.length);
    }
  });
}

test("데모의 F2 버튼, 직전 단어 전환과 Shift+F2 경계 선택", () => {
  const { editor, toggle, hint, mode, type, key } = demo(true);
  type("go ");
  assert.equal(hint.textContent, "F2 직전 단어 전환");
  assert.equal(toggle.disabled, false);
  assert.equal(toggle.fire("mousedown"), true);
  toggle.fire("click");
  assert.equal(editor.value, "해 ");
  key("F2");
  assert.equal(editor.value, "go ");
  type("rkz");
  key("F2", { shiftKey: true });
  assert.match(mode.textContent, /직접 선택/);
  assert.equal(editor.value, "go 가ㅋ");
  key("Escape");
  assert.equal(editor.value, "go ");
  assert.equal(toggle.disabled, true);
});

test("데모의 선택 영역, 붙여넣기, 방향키와 시스템 IME에는 이전 조합을 적용하지 않음", () => {
  const { editor, key, type, toggle } = demo(null);
  editor.insert("🍎 원문입니다.", "insertFromPaste");
  editor.setSelectionRange(3, 5);
  type("한글");
  assert.equal(editor.value, "🍎 한글입니다.");
  key("Backspace");
  assert.equal(editor.value, "🍎 한그입니다.");
  editor.setSelectionRange(0, 0);
  assert.equal(key("F2"), false);
  assert.equal(key("ArrowRight"), false);
  type("go ");
  assert.equal(editor.value, "go 🍎 한그입니다.");
  editor.fire("blur");
  assert.equal(toggle.disabled, true);
  assert.equal(key("F2"), false);
  assert.equal(key("v", { ctrlKey: true }), false);
  editor.insert("ABC", "insertFromPaste");
  editor.fire("compositionstart");
  assert.equal(key("a", { isComposing: true }), false);
  assert.equal(key("a", { keyCode: 229 }), false);
  assert.equal(editor.value, "go ABC🍎 한그입니다.");
});
