"use strict";

// Rewrite the generated word tables in dubeolsik.js from general dictionaries.
// Evaluation sentences are not an input:
//   python3 tests/build-words.py ko_50k.txt | node tests/build-words.js /usr/share/hunspell/ko_KR.dic
const fs = require("node:fs");
const path = require("node:path");
const { encode } = require("./replay-keys");

const common = 2.5; // Zipf 2.5 is about three uses per ten million words.
const margin = 1; // Korean counts include bound morphemes (셔+츠), so ask for 10 times the English.

const target = path.join(__dirname, "../dubeolsik.js");
const source = fs.readFileSync(target, "utf8");
const block = /(  \/\/ BEGIN GENERATED[^]*?\n)(  const [^]*?)(  \/\/ END GENERATED)/;
const frequency = { en: new Map(), ko: new Map() };
for (const line of fs.readFileSync(0, "utf8").trim().split("\n")) {
  const [language, word, zipf] = line.split("\t");
  frequency[language].set(word, Number(zipf));
}
const keys = word => Array.from(word, encode).join("");
// Shift also types ㄲ, ㅒ and so on: dO (얘) is not "do", and "The" is rarer than "the".
const english = raw => /^.[a-z]*$/.test(raw) ?
  (frequency.en.get(raw.toLowerCase()) ?? 0) - (/^[A-Z]/.test(raw) ? 1 : 0) : 0;
const korean = word => frequency.ko.get(word) ?? 0;

const headwords = fs.readFileSync(process.argv[2], "utf8").split(/\r?\n/)
  .map(line => line.split(/[/\s]/, 1)[0].normalize("NFC")).filter(word => /^[가-힣]$/.test(word));
const syllables = [...new Set([...headwords, ...frequency.ko.keys()])].filter(word => {
  if (word.length !== 1) return false;
  const rival = english(keys(word));
  return korean(word) >= rival + margin || (headwords.includes(word) && (rival < common || korean(word) > rival));
});

function table(name, words, separator) {
  const rows = [""];
  for (const word of words.sort()) {
    if (rows.at(-1).length + word.length > 94) rows.push("");
    rows[rows.length - 1] += word + separator;
  }
  rows[rows.length - 1] = rows.at(-1).trimEnd();
  const literal = rows.map(row => "    " + JSON.stringify(row)).join(" +\n");
  return separator ? `  const ${name} = new Set((\n${literal}\n  ).split(" "));\n` :
    `  const ${name} = new Set(\n${literal}\n  );\n`;
}
const render = words => source.replace(block, (_, head, _old, tail) => head +
  table("additionalSyllables", syllables, "") + table("ambiguousEnglish", words, " ") + tail);

// List only the English words that the other rules would turn into Korean,
// in lower case or at the start of a sentence (Friday).
const load = text => { const m = { exports: {} }; new Function("module", text)(m); return m.exports; };
const bare = load(render([]));
// The Korean lists omit chat jamo, so they say nothing about zz (ㅋㅋ) or bb (ㅠㅠ).
const words = [...frequency.en.keys()].filter(word => {
  if (/^(.)\1*$/.test(word) || english(word) < common) return false;
  const broken = [word, word[0].toUpperCase() + word.slice(1)].filter(form => bare.candidate(form).text !== form);
  // Nobody holds Shift for the ㅇ of 양, so "Did" has no Korean rival.
  return broken.length && broken.every(form => {
    const rival = bare.compose(form);
    return keys(rival) !== form || english(form) > korean(rival);
  });
});
fs.writeFileSync(target, render(words));
console.log(JSON.stringify({ syllables: syllables.length, english: words.length }));
