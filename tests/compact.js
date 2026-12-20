"use strict";

// Compare the complete result of each keystroke, including hints and
// pass-through events. A final-text comparison alone misses transient errors.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { encode } = require("./replay-keys");
const source = require("../dubeolsik");
const compact = require("../build/compact/dubeolsik");

let strokes = 0;
for (const group of ["korean", "english", "mixed"]) {
  const lines = fs.readFileSync(__dirname + "/data/" + group + ".txt", "utf8").trimEnd().split("\n");
  for (const line of lines) {
    const a = new source.TypingSession(), b = new compact.TypingSession();
    let cursor = 0;
    for (const key of [...Array.from(line, encode).join(""), "break"]) {
      const press = s => s.pressPreedit(key === " " ? "space" : key, key === " " ? cursor : -1, "", /^[A-Z]$/.test(key));
      const result = press(a);
      assert.deepEqual(press(b), result, line);
      cursor += result.commit.length + (result.handled ? 0 : 1);
      strokes++;
    }
  }
}
console.log("Compact engine matched", strokes, "keystrokes");
