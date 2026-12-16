"use strict";

// Type the fixed sentences key by key, without F2, and compare with the original.
//   node tests/accuracy.js [--errors] [--surrounding|--preedit] [another-engine.js]
const fs = require("node:fs");
const path = require("node:path");
const { encode } = require("./replay-keys");

// Exact sentences on the fixed sets with context enabled.
const args = process.argv.slice(2);
const preedit = args.includes("--preedit");
const surrounding = args.includes("--surrounding");
if (preedit && surrounding) throw new Error("Choose either --preedit or --surrounding");
const recorded = preedit ? { korean: 1958, english: 1487, mixed: 1852 }
  : surrounding ? { korean: 1958, english: 1487, mixed: 1851 }
  : { korean: 1952, english: 1486, mixed: 1846 };
const other = args.find(arg => !arg.startsWith("--"));
const { TypingSession } = require(other ? path.resolve(other) : "../dubeolsik");
const word = /[A-Za-z가-힣ㄱ-ㅎㅏ-ㅣ]+/g;

function type(text) {
  const session = new TypingSession();
  let output = "";
  for (const key of [...Array.from(text, encode).join(""), "break"]) {
    const action = key === " " ? "space" : key;
    const canReplace = surrounding && (action === "space" || action === "break");
    const { commit, handled, remove } = preedit
      ? session.pressPreedit(action, action === "space" ? output.length : -1)
      : session.press(action, canReplace ? output.length : -1, canReplace ? output : "");
    if (remove) output = output.slice(0, -remove);
    output += commit + (handled || key === "break" ? "" : key);
  }
  return output;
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
