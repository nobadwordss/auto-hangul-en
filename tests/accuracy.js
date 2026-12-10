"use strict";

// Type the fixed sentences key by key, without F2, and compare with the original.
//   node tests/accuracy.js [--errors] [another-engine.js]
const fs = require("node:fs");
const path = require("node:path");
const { encode } = require("./replay-keys");

// Exact sentences when the files were frozen. A lower count is a regression.
// English lost one (500ff became 500ㄹㄹ) when a doubled consonant key became
// chat jamo.
const recorded = { korean: 1888, english: 1452, mixed: 1758 };
const args = process.argv.slice(2);
const other = args.find(arg => !arg.startsWith("--"));
const { TypingSession } = require(other ? path.resolve(other) : "../dubeolsik");
const word = /[A-Za-z가-힣ㄱ-ㅎㅏ-ㅣ]+/g;

function type(text) {
  const session = new TypingSession();
  let output = "";
  for (const key of Array.from(text, encode).join("")) {
    const { commit, handled } = session.press(key === " " ? "space" : key);
    output += commit + (handled ? "" : key);
  }
  return output + session.press("break").commit;
}

for (const [name, minimum] of Object.entries(recorded)) {
  const lines = fs.readFileSync(path.join(__dirname, "data", name + ".txt"), "utf8").trimEnd().split("\n");
  const errors = new Map();
  let exact = 0, words = 0, wrong = 0;
  for (const text of lines) {
    const output = type(text);
    if (output === text) exact++;
    const typed = output.match(word) ?? [];
    (text.match(word) ?? []).forEach((expected, i) => {
      words++;
      if (typed[i] === expected) return;
      wrong++;
      const change = expected + "→" + typed[i];
      errors.set(change, (errors.get(change) ?? 0) + 1);
    });
  }
  console.log(`${name}: 문장 ${exact}/${lines.length} (${(100 * exact / lines.length).toFixed(1)}%), ` +
    `어절 ${words - wrong}/${words} (${(100 * (1 - wrong / words)).toFixed(2)}%)`);
  if (args.includes("--errors")) {
    for (const [change, count] of [...errors].sort((a, b) => b[1] - a[1]).slice(0, 20)) console.log(`  ${count} ${change}`);
  }
  if (!other && exact < minimum) {
    console.error(`${name}: 기록된 ${minimum}개보다 줄었습니다.`);
    process.exitCode = 1;
  }
}
