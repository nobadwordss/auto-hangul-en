"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const { TypingSession, lexicalCandidate } = require("../dubeolsik");
const { encode } = require("./replay-keys");
const compare = process.argv.indexOf("--compare-engine");
const oldSession = compare < 0 ? null : require(require("node:path").resolve(process.argv[compare + 1])).TypingSession;

const modes = oldSession ? ["priorContext", "both"] : ["previous", "none", "left", "both"];
const tokens = /[A-Za-z가-힣ㄱ-ㅎㅏ-ㅣ]+/g;
const count = () => ({ correct: 0, total: 0 });
const totals = Object.fromEntries(modes.map(mode => [mode, {
  reviews: count(), koreanReviews: count(), mixedReviews: count(), koreanWithoutLatinOutput: count(), koreanTee: count(), mSize: count(), xl: count(), digitXL: count(), otherXL: count(), tee: count(), sizes: count(),
}]));
const paired = Object.fromEntries(modes.filter(m => m !== "both").map(mode => [mode, { gained: 0, lost: 0 }]));
const targets = { xl: { gained: 0, lost: 0 }, tee: { gained: 0, lost: 0 } };

function replay(text, mode) {
  if (mode === "previous") return text.replace(tokens, word => lexicalCandidate(Array.from(word, encode).join("")).text);
  const old = mode === "priorContext";
  const session = old ? new oldSession() : new TypingSession(mode);
  let output = "";
  for (const ch of text) {
    for (const key of encode(ch)) {
      const literal = /^[a-z0-9,./~:(-]$/i.test(key);
      const action = literal ? key : key === " " ? "space" : "break";
      const event = session.press(action);
      output += event.commit;
      if (!event.handled) output += key;
    }
  }
  return output + session.press("break").commit;
}

function record(metric, correct) {
  metric.total++;
  if (correct) metric.correct++;
}

const diagnostics = process.argv.includes("--errors");
let row = 0;
for (const line of fs.readFileSync(0, "utf8").trim().split("\n")) {
  row++;
  const { text } = JSON.parse(line);
  const koreanOnly = !/[A-Za-z]/.test(text);
  const matches = [...text.matchAll(tokens)];
  const words = matches.map(m => m[0]);
  let before;
  const answers = {};
  for (const mode of modes) {
    const predicted = replay(text, mode);
    answers[mode] = predicted === text;
    record(totals[mode].reviews, answers[mode]);
    record(koreanOnly ? totals[mode].koreanReviews : totals[mode].mixedReviews, answers[mode]);
    if (koreanOnly) record(totals[mode].koreanWithoutLatinOutput, !/[A-Za-z]/.test(predicted));
    const predictedWords = predicted.match(tokens);
    if (mode === "priorContext") before = predictedWords;
    assert.equal(predictedWords.length, words.length, "Changed token boundaries");
    words.forEach((word, i) => {
      const ok = word === predictedWords[i];
      if (/^m사이즈[가-힣]*$/.test(word)) record(totals[mode].mSize, ok);
      if (word === "xl") {
        record(totals[mode].xl, ok);
        const attachedDigit = /\d/.test(text.charAt(matches[i].index - 1));
        record(attachedDigit ? totals[mode].digitXL : totals[mode].otherXL, ok);
      }
      if (word === "티") {
        record(totals[mode].tee, ok);
        if (koreanOnly) record(totals[mode].koreanTee, ok);
      }
      if (before && mode === "both" && (word === "xl" || word === "티")) {
        if ((before[i] === word) !== ok) targets[word === "xl" ? "xl" : "tee"][ok ? "gained" : "lost"]++;
        if (diagnostics && (!ok || before[i] !== word)) {
          const start = matches[i].index;
          const end = start + word.length;
          console.error(JSON.stringify({ row, token: i + 1, word, before: before[i], after: predictedWords[i],
            left: text.slice(Math.max(0, start - 23), start), right: text.slice(end, end + 20) }));
        }
      }
      if (/^(?:xxxl|xxl|xxs|xl|xs|[sml])[가-힣]*$/i.test(word)) record(totals[mode].sizes, ok);
    });
  }
  for (const mode of Object.keys(paired)) {
    if (answers.both && !answers[mode]) paired[mode].gained++;
    if (!answers.both && answers[mode]) paired[mode].lost++;
  }
}
console.log(JSON.stringify({ totals, paired, ...(oldSession ? { targets } : {}) }, null, 2));
