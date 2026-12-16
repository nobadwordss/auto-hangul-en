"use strict";

// Stress test only: deliberately teach the non-default spelling at a fresh
// start for every key sequence with two readings in the fixed corpus.
// Run with an optional path to an earlier learning-enabled engine.
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { encode } = require("./replay-keys");
const { TypingSession } = require(process.argv[2] ? path.resolve(process.argv[2]) : "../dubeolsik");
const sentences = ["korean", "english", "mixed"].flatMap(name =>
  fs.readFileSync(path.join(__dirname, "data", name + ".txt"), "utf8").trimEnd().split("\n"));
const keys = text => Array.from(text, encode).join("");
const settings = "learning\ton\n";

function replay(text, saved = "") {
  const s = new TypingSession();
  s.configure(settings, saved);
  let output = "";
  for (const key of [...keys(text), "break"]) {
    const r = s.pressPreedit(key === " " ? "space" : key, key === " " ? output.length : -1);
    output += r.commit + (r.handled || key === "break" ? "" : key);
  }
  return output;
}

const words = new Set(sentences.flatMap(text => text.match(/[A-Za-z가-힣ㄱ-ㅣ]+/g) || []));
const examples = [];
for (const word of words) {
  if (!/^[가-힣]+$/.test(word)) continue;
  const raw = keys(word);
  if (raw.length > 32 || !words.has(raw)) continue;
  const original = replay(raw);
  if (original === raw || original === word) examples.push([raw, original === raw ? word : raw]);
}

let saved = "";
for (const [raw] of examples) {
  const s = new TypingSession();
  s.configure(settings, saved);
  for (let n = 0; n < 2; n++) {
    s.pressPreedit("break");
    for (const key of [...raw, ...Array(raw.length).fill("backspace"), ...raw]) s.pressPreedit(key);
    saved = s.pressPreedit("space").learned || saved;
  }
}
const retained = examples.filter(([raw, target]) => replay(raw, saved) === target).length;
let gained = 0, lost = 0;
for (const text of sentences) {
  const before = replay(text) === text;
  const after = replay(text, saved) === text;
  if (before && !after) lost++;
  if (!before && after) gained++;
}
console.log({ pairs: examples.length, retained, sentences: sentences.length, gained, lost });
if (!process.argv[2]) {
  assert.equal(examples.length, 15);
  assert.equal(retained, examples.length);
  assert.ok(lost <= 6, "Too many previously correct sentences changed after learning");
}
