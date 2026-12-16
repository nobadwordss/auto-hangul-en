"use strict";

const editor = document.querySelector("#editor");
const toggle = document.querySelector("#toggle");
const mode = document.querySelector("#mode");
const hint = document.querySelector("#preview");
const session = new Dubeolsik.TypingSession();
let anchor = null;
let preview = "";
let editing = false;

function reset() {
  session.resetContext();
  anchor = null;
  preview = "";
  mode.textContent = "입력 대기";
  hint.textContent = "";
  toggle.disabled = true;
}

function atEnd() {
  const end = anchor + preview.length;
  return anchor !== null && editor.selectionStart === end && editor.selectionEnd === end &&
    editor.value.slice(anchor, end) === preview;
}

function apply(action, shift = false) {
  if (!atEnd()) reset();
  let start = anchor ?? editor.selectionStart;
  const end = anchor === null ? editor.selectionEnd : anchor + preview.length;
  const length = action === "toggle" ? session.previousLength : 0;
  const before = length ? editor.value.slice(Math.max(0, start - length), start) : "";
  const result = session.pressPreedit(action, start, before, shift);
  // A second native input event would reset the unit or chat context.
  if (!result.handled && anchor !== null && (action === "space" || /^[-.,!?~;:/@_^…°μµ]$/.test(action))) {
    result.commit += action === "space" ? " " : action;
    result.handled = true;
  }
  if (result.remove) start -= result.remove;
  const insert = result.commit + result.text;
  if (!result.handled && !preview && !insert) {
    reset();
    return false;
  }
  editing = true;
  try {
    if (editor.value.slice(start, end) !== insert || start !== end && anchor === null) {
      editor.setSelectionRange(start, end);
      if (!document.execCommand?.(insert ? "insertText" : "delete", false, insert)) {
        editor.setRangeText(insert, start, end, "end");
      }
    }
    anchor = start + result.commit.length;
    preview = result.text;
  } finally {
    editing = false;
  }
  const names = { ko: "한글", en: "영문", mixed: "한영 혼용" };
  mode.textContent = result.language ? names[result.language] + (result.forced ? " · 직접 선택" : " · 자동") : "입력 대기";
  hint.textContent = session.previousLength ? "F2 직전 단어 전환" : result.hint;
  toggle.disabled = !preview && !session.previousLength;
  return result.handled;
}

editor.addEventListener("keydown", event => {
  if (event.isComposing || event.keyCode === 229 || ["Shift", "CapsLock"].includes(event.key)) return;
  let action = "break";
  if (!(event.ctrlKey || event.metaKey || event.altKey)) {
    if (/^[-a-z.,!?~;:/@_^…°μµ]$/i.test(event.key)) action = event.key;
    else if (event.key === " ") action = event.shiftKey ? "boundary" : "space";
    else if (event.key === "Backspace") action = "backspace";
    else if (event.key === "Escape") action = "escape";
    else if (event.key === "F2") action = "toggle";
  }
  if (apply(action, event.shiftKey)) event.preventDefault();
});
editor.addEventListener("pointerdown", reset);
editor.addEventListener("blur", reset);
editor.addEventListener("compositionstart", reset);
editor.addEventListener("input", event => {
  if (editing) return;
  reset();
  if (event.inputType === "insertText" && /^[0-9]$/.test(event.data)) {
    session.press("0");
    anchor = editor.selectionStart;
  }
});
editor.addEventListener("select", () => { if (!editing && anchor !== null && !atEnd()) reset(); });
toggle.addEventListener("mousedown", event => event.preventDefault());
toggle.addEventListener("click", () => { editor.focus(); apply("toggle"); });
