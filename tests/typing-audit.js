"use strict";

// Measure which errors F2 or Shift+F2 could fix at the last keystroke, without feeding a
// correction back into the next word or exposing the expected text to the IME.
const fs = require("node:fs");
const path = require("node:path");
const { encode } = require("./replay-keys");
const { TypingSession } = require(process.argv[2] ? path.resolve(process.argv[2]) : "../dubeolsik");

const totals = new Map();
function record(group, taps) {
  if (!totals.has(group)) totals.set(group, [0, 0, 0, 0, 0, 0, 0]);
  totals.get(group)[taps]++;
}

function classify(word) {
  if (/^[A-Za-z]+$/.test(word)) return word.length <= 3 ? "Latin 1-3" : "Latin 4+";
  if (/[A-Za-z]/.test(word)) return "mixed within word";
  if (/[ㄱ-ㅣ]/.test(word)) return "includes jamo";
  return word.length === 1 ? "Hangul 1" : "Hangul 2+";
}

for (const source of ["korean", "english", "mixed"]) {
  const lines = fs.readFileSync(path.join(__dirname, "data", source + ".txt"), "utf8").trimEnd().split("\n");
  for (const line of lines) {
    const session = new TypingSession();
    for (const [token] of line.matchAll(/[A-Za-z가-힣ㄱ-ㅣ]+|[^A-Za-z가-힣ㄱ-ㅣ]/gu)) {
      if (!/^[A-Za-z가-힣ㄱ-ㅣ]/.test(token)) {
        session.press(token === " " ? "space" : token);
        continue;
      }
      for (const key of Array.from(token, encode).join("")) session.press(key);
      // TypingSession's composition and history are strings. The copy can
      // commit without changing the live session or consuming its separator.
      const probe = Object.assign(new TypingSession(), session);
      let taps = 0;
      while (Object.assign(new TypingSession(), probe).press("break").commit !== token) {
        if (++taps === 3) break;
        probe.press("toggle");
      }
      if (taps === 3) {
        const boundaries = Object.assign(new TypingSession(), session);
        taps = 6;
        for (let n = 1; n <= 5; n++) {
          const next = boundaries.press("toggle", -1, "", true);
          if (!next.forced) break;
          if (Object.assign(new TypingSession(), boundaries).press("break").commit === token) {
            taps = n === 1 ? 3 : n <= 3 ? 4 : 5;
            break;
          }
        }
      }
      record(source, taps);
      record(classify(token), taps);
      record("all", taps);
    }
  }
}

console.log("group\tauto\tF2 once\tF2 twice\tShift+F2 once\t2-3 times\t4-5 times\tother correction");
for (const [group, counts] of totals) console.log([group, ...counts].join("\t"));
