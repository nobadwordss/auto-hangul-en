"use strict";

// Simulate uppercase letters typed with Shift, not Caps Lock. Compare ordinary
// input with releasing Shift one vowel late in each Korean syllable.
const fs = require("node:fs");
const path = require("node:path");
const { encode } = require("./replay-keys");
const { TypingSession } = require(process.argv[2] ? path.resolve(process.argv[2]) : "../dubeolsik");

function type(keys) {
  const s = new TypingSession();
  let output = "";
  for (const key of keys) {
    const r = s.press(key === " " ? "space" : key, -1, "", /^[A-Z]$/.test(key));
    output += r.commit + (r.handled ? "" : key);
  }
  return output + s.press("break").commit;
}

const words = new Set();
for (const group of ["korean", "english", "mixed"]) {
  const text = fs.readFileSync(path.join(__dirname, "data", group + ".txt"), "utf8").trimEnd();
  const lines = text.split("\n");
  let exact = 0;
  for (const line of lines) {
    if (type(Array.from(line, encode).join("")) === line) exact++;
    for (const [word] of line.matchAll(/[a-zA-Z가-힣ㄱ-ㅣ]+/g)) {
      if (/^[가-힣]+$/.test(word)) words.add(word);
    }
  }
  console.log(group, { exact, sentences: lines.length });
}

let affected = 0, normal = 0, delayed = 0, capitals = 0;
for (const word of words) {
  const keys = Array.from(word, encode).join("");
  const late = keys.replace(/([QWERT])([yuiophjklbnm])/g, (_, onset, vowel) => onset + vowel.toUpperCase());
  if (late === keys) continue;
  affected++;
  if (type(keys) === word) normal++;
  if (type(late) === word) delayed++;
  if (/^[A-Z]+$/.test(late)) capitals++;
}
console.log("Distinct Hangul words", { affected, normal, delayed, capitals });
