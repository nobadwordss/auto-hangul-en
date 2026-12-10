"use strict";

// Compare exact candidates for distinct, single-script Hunspell headwords.
const fs = require("node:fs");
const path = require("node:path");
const current = require("../dubeolsik");
const { encode } = require("./replay-keys");

const [baseline, koreanFile, englishFile] = process.argv.slice(2);
if (!baseline || !koreanFile || !englishFile) {
  throw new Error("Pass the previous engine .js, a Korean .dic and an English .dic");
}
const previous = require(path.resolve(baseline));
for (const [file, alphabet] of [[koreanFile, /^[가-힣]+$/], [englishFile, /^[a-z]+$/]]) {
  const words = new Set();
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const word = line.split(/[/\s]/, 1)[0].normalize("NFC");
    if (alphabet.test(word)) words.add(word);
  }
  const gained = [], lost = [];
  for (const word of words) {
    const raw = Array.from(word, encode).join("");
    const before = previous.candidate(raw).text === word;
    const after = current.candidate(raw).text === word;
    if (before && !after) lost.push(word);
    if (!before && after) gained.push(word);
  }
  console.log(JSON.stringify({ file, tested: words.size, gained, lost }));
  if (lost.length) process.exitCode = 1;
}
