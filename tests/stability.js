"use strict";

// Count changes of the displayed script, not changes of syllables within a
// script. Include the final decision so moving a change to Space still counts.
const fs = require("node:fs");
const path = require("node:path");
const { encode } = require("./replay-keys");
const { TypingSession } = require(process.argv[2] ? path.resolve(process.argv[2]) : "../dubeolsik");

function script(text) {
  if (!/[ㄱ-ㅣ가-힣]/.test(text)) return "en";
  return /[A-Za-z]/.test(text) ? "mixed" : "ko";
}

for (const group of ["korean", "english", "mixed"]) {
  const corpus = fs.readFileSync(path.join(__dirname, "data", group + ".txt"), "utf8");
  let words = 0, changes = 0, repeated = 0, onSpace = 0;
  for (const [word] of corpus.matchAll(/[A-Za-z가-힣ㄱ-ㅣ]+/g)) {
    const session = new TypingSession();
    let previous, count = 0;
    for (const key of Array.from(word, encode).join("")) {
      const current = script(session.press(key).text);
      if (previous && current !== previous) count++;
      previous = current;
    }
    const end = session.press("space");
    if (script(end.commit + end.text) !== previous) {
      count++;
      onSpace++;
    }
    words++;
    changes += count;
    if (count >= 2) repeated++;
  }
  console.log(group, { words, changes, repeated, onSpace });
}
