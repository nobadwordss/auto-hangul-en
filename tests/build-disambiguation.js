"use strict";

// Print the offline evidence used by the shared core. Only pass development data.
const fs = require("node:fs");
const path = require("node:path");
const { encode } = require("./replay-keys");
const [oldFile, koFile, enFile, ...corpora] = process.argv.slice(2);
if (!corpora.length) throw new Error("Pass baseline JS, ko.dic, en.dic and development JSONL");
const baseline = require(path.resolve(oldFile));

function vocabulary(file, pattern) {
  return new Set(fs.readFileSync(file, "utf8").split(/\r?\n/)
    .map(line => line.split(/[/\s]/, 1)[0].normalize("NFC")).filter(word => pattern.test(word)));
}
const korean = vocabulary(koFile, /^[가-힣]+$/);
const english = vocabulary(enFile, /^[a-z]+$/);
const single = new Set([...korean].filter(w => w.length === 1));
const prefixes = new Map();
const observedEnglish = new Set();
const mixedCaseNames = new Set();
const lowercaseStems = new Map();
const literalLowercase = new Set();
const labeled = new Set();
for (const file of corpora) {
  for (const line of fs.readFileSync(file, "utf8").trim().split("\n")) {
    for (const [word] of JSON.parse(line).text.matchAll(/[A-Za-z가-힣ㄱ-ㅎㅏ-ㅣ]+/g)) {
      labeled.add(word);
      if (/^[가-힣]+$/.test(word)) {
        korean.add(word);
        if (word.length === 1) single.add(word);
      }
      if (/^[A-Za-z]+$/.test(word)) observedEnglish.add(word.toLowerCase());
      if (/^[a-z]+$/.test(word)) literalLowercase.add(word);
      if (/^[A-Za-z]+$/.test(word) && /[a-z]/.test(word) && /[A-Z]/.test(word.slice(1))) mixedCaseNames.add(word);
      const stem = /^([A-Za-z]{2,})(?=[가-힣])/.exec(word)?.[1].toLowerCase();
      if (stem) prefixes.set(stem, (prefixes.get(stem) ?? 0) + 1);
      const lowerStem = /^([a-z]{2,})(?=[가-힣])/.exec(word)?.[1];
      if (lowerStem) lowercaseStems.set(lowerStem, (lowercaseStems.get(lowerStem) ?? 0) + 1);
    }
  }
}
const learnedKorean = [...single].filter(w => {
  const raw = encode(w);
  return !english.has(raw) && !literalLowercase.has(raw) && baseline.candidate(raw).text !== w;
});
const learnedStems = [...prefixes].filter(([w, n]) => n >= 2 && !korean.has(baseline.compose(w))).map(([w]) => w);
const stemSet = new Set(learnedStems);
const learnedEnglish = [...new Set([...english, ...observedEnglish])].filter(w => {
  if (w.length < 3 || korean.has(baseline.compose(w))) return false;
  if (english.has(w) && /([zgbnmed])\1+$/.test(w)) return true;
  for (const match of w.matchAll(/(?=(tv|pc|cg|vs|ai|vr|ar|fm|ui|ux|ip|it|pd|mc|dj|os|id|qr|cd|db|of|or|sf|gv|ps|xx|x))/g)) {
    if (/^[가-힣]+$/.test(baseline.compose(w.slice(0, match.index))) &&
        /^[가-힣]*$/.test(baseline.compose(w.slice(match.index + match[1].length)))) return true;
  }
  if (baseline.candidate(w).text !== w) return true;
  for (let i = 1; i <= w.length - 2; i++) {
    if (i !== 1 && !stemSet.has(w.slice(0, i))) continue;
    const tail = baseline.compose(w.slice(i));
    if (/^[가-힣]+$/.test(tail)) return true;
  }
  return false;
});

function lines(name, words, separator) {
  const chunks = [""];
  for (const word of words.sort()) {
    if (chunks.at(-1).length + word.length > 94) chunks.push("");
    const i = chunks.length - 1;
    chunks[i] += (chunks[i] ? separator : "") + word;
  }
  const literals = chunks.map((s, i) => JSON.stringify(s + (i + 1 < chunks.length ? separator : "")));
  const literal = literals.join(" +\n    ");
  console.log("  const " + name + " = new Set(" + (separator ? "(\n    " + literal + '\n  ).split(" ")' : "\n    " + literal + "\n  ") + ");");
}
lines("additionalSyllables", learnedKorean, "");
lines("ambiguousEnglish", learnedEnglish, " ");
lines("knownStems", learnedStems, " ");
lines("mixedCaseNames", [...mixedCaseNames], " ");
lines("lowercaseBeforeParticle", [...lowercaseStems].filter(([w, count]) => count >= 2 &&
  !korean.has(baseline.compose(w))).map(([w]) => w), " ");

// Learn transferable left/right cues, e.g. a Korean noun ending followed
// by a lowercase label, or a grade letter followed by a Korean suffix.
// Drop a cue if it gives a competing reading in either lexicon or in development.
const cues = new Map();
for (const word of labeled) {
  const match = /^([가-힣]+)([a-z]{1,2})([가-힣]*)$/.exec(word);
  if (!match) continue;
  const [, left, label, right] = match;
  for (const cue of new Set([left.slice(-2) + label, left.slice(-1) + label,
    ...(right ? [label + right.slice(0, 2), label + right[0]] : [])])) {
    const raw = Array.from(cue, encode).join("");
    const offset = /^[a-z]/.test(cue) ? 0 : raw.length - label.length;
    if (!cues.has(raw)) cues.set(raw, { cue, offset, label, valid: true });
    const entry = cues.get(raw);
    if (entry.offset !== offset || entry.label !== label) entry.valid = false;
  }
}
const cueProbe = new RegExp([...cues.keys()].sort((a, b) => b.length - a.length).join("|"), "g");
for (const word of new Set([...labeled, ...korean, ...english])) {
  const raw = Array.from(word, encode).join("");
  cueProbe.lastIndex = 0;
  let match;
  while ((match = cueProbe.exec(raw))) {
    cueProbe.lastIndex = match.index + 1;
    // Include shorter cues at the same position when checking false positives.
    for (let n = 1; n <= match[0].length; n++) {
      const entry = cues.get(match[0].slice(0, n));
      if (!entry?.valid) continue;
      const split = match.index + entry.offset;
      const head = baseline.compose(raw.slice(0, split));
      const tail = baseline.compose(raw.slice(split + entry.label.length));
      if (/^[가-힣]+$/.test(head) && /^[가-힣]*$/.test(tail) && head + entry.label + tail !== word) entry.valid = false;
    }
  }
}
lines("shortBoundaryCues", [...cues.values()].filter(entry => entry.valid).map(entry => entry.cue), " ");
