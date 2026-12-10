"use strict";

const editor = document.querySelector("#editor");
const toggle = document.querySelector("#toggle");
const mode = document.querySelector("#mode");
const session = new Dubeolsik.TypingSession();
let anchor = null;
let preview = "";
let editing = false;

function reset() {
  session.reset();
  anchor = null;
  preview = "";
  mode.textContent = "입력 대기";
  toggle.disabled = true;
}

function atEnd() {
  const end = anchor + preview.length;
  return anchor !== null && editor.selectionStart === end && editor.selectionEnd === end &&
    editor.value.slice(anchor, end) === preview;
}

function apply(action) {
  if (!atEnd()) reset();
  const start = anchor ?? editor.selectionStart;
  const end = anchor === null ? editor.selectionEnd : anchor + preview.length;
  const result = session.press(action);
  // Insert tracked separators with the preedit so a native input notification
  // does not reset the size context before the next word.
  const separator = action === "space" ? " " : action;
  const literal = !result.handled && /^[ 0-9,./~:(-]$/.test(separator) ? separator : "";
  const insert = result.commit + literal + result.text;
  if (!result.handled && !literal && !preview && !insert) {
    reset();
    return false;
  }
  editing = true;
  try {
    if (editor.value.slice(start, end) !== insert || start !== end && anchor === null) {
      editor.setSelectionRange(start, end);
      if (!document.execCommand(insert ? "insertText" : "delete", false, insert)) {
        editor.setRangeText(insert, start, end, "end");
      }
    }
    anchor = start + result.commit.length + literal.length;
    preview = result.text;
  } finally {
    editing = false;
  }
  const names = { ko: "한글", en: "영문", mixed: "한영 혼용" };
  mode.textContent = result.language ? names[result.language] + (result.forced ? " · 직접 선택" : " · 자동") :
    preview ? "다음 단어 입력 대기" : "입력 대기";
  toggle.disabled = !session.raw;
  return result.handled || Boolean(literal);
}

editor.addEventListener("keydown", event => {
  if (event.isComposing || event.keyCode === 229 || ["Shift", "CapsLock"].includes(event.key)) return;
  let action = "break";
  if (!(event.ctrlKey || event.metaKey || event.altKey)) {
    if (/^[a-z0-9,./~:(-]$/i.test(event.key)) action = event.key;
    else if (event.key === " ") action = event.shiftKey ? "boundary" : "space";
    else if (event.key === "Backspace") action = "backspace";
    else if (event.key === "Escape") action = "escape";
    else if (event.key === "F2") action = "toggle";
  }
  if (apply(action)) event.preventDefault();
});
editor.addEventListener("pointerdown", reset);
editor.addEventListener("blur", reset);
editor.addEventListener("compositionstart", reset);
editor.addEventListener("input", () => { if (!editing) reset(); });
editor.addEventListener("select", () => { if (!editing && anchor !== null && !atEnd()) reset(); });
toggle.addEventListener("mousedown", event => event.preventDefault());
toggle.addEventListener("click", () => { editor.focus(); apply("toggle"); });
