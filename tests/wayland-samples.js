// Select small, repeatable groups for key-by-key Wayland replay. Rank before scoring.
"use strict";
const fs = require("node:fs");
const { createHash } = require("node:crypto");
const { encode } = require("./replay-keys");
const { TypingSession } = require("../dubeolsik");

const groups = new Map();
for (const line of fs.readFileSync(0, "utf8").trim().split("\n")) {
  const { text } = JSON.parse(line);
  // Restrict the virtual seat to printable US keys and two-set Korean letters.
  if (!/[가-힣]/.test(text) || !/^[a-zA-Z가-힣0-9 ,.?!]+$/.test(text) || text.length > 120) continue;
  const mixed = /[a-z]/i.test(text);
  const words = text.match(/[a-zA-Z가-힣]+/g);
  const target = words.includes(mixed ? "xl" : "티");
  const group = (mixed ? "mixed" : "korean") + (target ? "-target" : "-general");
  if (!groups.has(group)) groups.set(group, []);
  groups.get(group).push({ text, rank: createHash("sha256").update(text).digest("hex") });
}

for (const [group, records] of groups) {
  records.sort((a, b) => a.rank.localeCompare(b.rank));
  for (const { text } of records.slice(0, 8)) {
    const keys = Array.from(text, encode).join("");
    let predicted = "";
    const session = new TypingSession();
    for (const key of keys) {
      const action = key === " " ? "space" : /^[A-Za-z0-9.,]$/.test(key) ? key : "break";
      const { commit, handled } = session.press(action);
      predicted += commit + (handled ? "" : key);
    }
    predicted += session.press("break").commit;
    console.log(JSON.stringify({ group, text, keys, predicted }));
  }
}
