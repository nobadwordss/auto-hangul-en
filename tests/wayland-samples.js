"use strict";

// Check the native preedit path and the real GTK entry against the same fixed originals.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { encode } = require("./replay-keys");
const { TypingSession } = require("../dubeolsik");

function replay(keys) {
  const session = new TypingSession();
  let output = "", visible = false;
  for (const key of keys) {
    // IBus supplies a collapsed cursor on Space while preedit is visible.
    const action = key === " " ? "space" : /[0-9]/.test(key) ? "0" : /[-a-z.,!?~;:/@_^]/i.test(key) ? key : "break";
    const cursor = action === "space" && visible ? output.length : -1;
    const result = session.pressPreedit(action, cursor, "", /[A-Z]/.test(key));
    output += result.commit + (result.handled ? "" : key);
    visible = Boolean(result.text);
  }
  return output + session.pressPreedit("break").commit; // Enter
}

const samples = [];
for (const group of ["korean", "english", "mixed"]) {
  const lines = fs.readFileSync(path.join(__dirname, "data", group + ".txt"), "utf8").trimEnd().split("\n")
    // The virtual seat sends printable US keys.
    .filter(text => /^[a-zA-Z가-힣0-9 ,.?!]{1,120}$/.test(text));
  // Spread the rows over the file, which lists one source after another.
  for (let i = 0; i < 16; i++) {
    const text = lines[Math.floor(i * lines.length / 16)];
    const keys = Array.from(text, encode).join("");
    assert.equal(replay(keys), text, `${group} sample ${i + 1} differs from the original`);
    samples.push({ group, text, keys, predicted: text });
  }
}
// Keep hand-written regression cases apart from the fixed samples.
for (const text of [
  "1kg과 1kg을 들었다.", "120mg/dL를 2.5 kg정도를", "Windows에서 Chrome으로", "A씨와B씨가",
  "안녕.. ㅋ 32 mm", "보고서.xls를", "https://en.example.com/ko",
  "mg을 kg으로", "MHz와 GHz", "OpenNetwork으로",
]) {
  const keys = Array.from(text, encode).join("");
  assert.equal(replay(keys), text);
  samples.push({ group: "regression", text, keys, predicted: text });
}
// A failed assertion must not leave a partial corpus for the GTK test.
for (const sample of samples) console.log(JSON.stringify(sample));
