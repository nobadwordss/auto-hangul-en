"use strict";

// Count changes of the displayed script, not changes of syllables within a
// script. Include the final decision so moving a change to Space still counts.
const fs = require("node:fs");
const path = require("node:path");
const { encode } = require("./replay-keys");
const { TypingSession } = require(process.argv[2] ? path.resolve(process.argv[2]) : "../dubeolsik");
const limits = {
  korean: { repeated: 311, onSpace: 22 },
  english: { repeated: 1461, onSpace: 23 },
  mixed: { repeated: 795, onSpace: 18 },
};

function script(text) {
  if (!/[ㄱ-ㅣ가-힣]/.test(text)) return "en";
  return /[A-Za-z]/.test(text) ? "mixed" : "ko";
}

for (const group of ["korean", "english", "mixed"]) {
  const corpus = fs.readFileSync(path.join(__dirname, "data", group + ".txt"), "utf8");
  let words = 0, changes = 0, repeated = 0, onSpace = 0;
  let latin = 0, spellingKept = 0;
  for (const [word] of corpus.matchAll(/[A-Za-z가-힣ㄱ-ㅣ]+/g)) {
    const session = new TypingSession();
    const english = /^[A-Za-z]+$/.test(word);
    let previous, count = 0, kept = english;
    const keys = Array.from(word, encode).join("");
    for (let i = 0; i < keys.length; i++) {
      const shown = session.press(keys[i]).text;
      if (english && shown !== word.slice(0, i + 1)) kept = false;
      const current = script(shown);
      if (previous && current !== previous) count++;
      previous = current;
    }
    const end = session.press("space");
    if (script(end.commit + end.text) !== previous) {
      count++;
      onSpace++;
    }
    words++;
    if (english) latin++;
    if (kept) spellingKept++;
    changes += count;
    if (count >= 2) repeated++;
  }
  console.log(group, { words, changes, repeated, onSpace, latin, spellingKept });
  if (!process.argv[2] && (repeated > limits[group].repeated || onSpace > limits[group].onSpace)) {
    console.error(group, "조합 중 반복 전환 또는 공백에서의 전환이 늘었습니다.", limits[group]);
    process.exitCode = 1;
  }
}
