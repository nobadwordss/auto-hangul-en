"use strict";

// Every disjoint sentence pair with identical physical keys and different gold
// text forces at least one whole-sentence error for a context-free word decoder.
const { encode } = require("./replay-keys");
const fs = require("node:fs");
const readings = new Map();
const rows = fs.readFileSync(0, "utf8").trim().split("\n");
for (const [i, row] of rows.entries()) {
  for (const [word] of JSON.parse(row).text.matchAll(/[A-Za-z가-힣ㄱ-ㅎㅏ-ㅣ]+/g)) {
    const raw = Array.from(word, encode).join("");
    if (!readings.has(raw)) readings.set(raw, new Map());
    const words = readings.get(raw);
    if (!words.has(word)) words.set(word, new Set());
    words.get(word).add(i);
  }
}
const used = new Set();
const examples = [];
let lowerBound = 0;
for (const [raw, words] of readings) {
  if (words.size < 2) continue;
  const lists = [...words].map(([word, indexes]) => ({ word, indexes: [...indexes] }));
  for (;;) {
    for (const { indexes } of lists) {
      while (indexes.length && used.has(indexes.at(-1))) indexes.pop();
    }
    lists.sort((a, b) => b.indexes.length - a.indexes.length);
    if (!lists[1].indexes.length) break;
    const [a, b] = lists;
    used.add(a.indexes.pop());
    used.add(b.indexes.pop());
    lowerBound++;
    if (examples.length < 8 && !examples.some(x => x.raw === raw)) examples.push({ raw, readings: [a.word, b.word] });
  }
}
console.log(JSON.stringify({ sentences: rows.length, lowerBound, examples }));
