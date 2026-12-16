"use strict";

// python3 tests/holdout.py <data-dir> | node tests/holdout.js [baseline.js]
// All statistics are aggregate. Never use a held-out sentence to tune a rule.
const fs = require("node:fs");
const path = require("node:path");
const { encode } = require("./replay-keys");
const current = require("../dubeolsik");
const previous = process.argv[2] && require(path.resolve(process.argv[2]));

function replay(engine, keys) {
  const session = new engine.TypingSession();
  let output = "";
  for (const key of keys) {
    const action = key === " " ? "space" : key;
    const r = session.pressPreedit(action, action === "space" ? output.length : -1, "", /^[A-Z]$/.test(key));
    if (r.remove) output = output.slice(0, -r.remove);
    output += r.commit + (r.handled ? "" : key);
  }
  return output + session.pressPreedit("break").commit;
}

const totals = new Map();
for (const line of fs.readFileSync(0, "utf8").trimEnd().split("\n")) {
  const { group, text } = JSON.parse(line);
  const keys = Array.from(text, encode).join("");
  const before = previous && replay(previous, keys) === text;
  const after = replay(current, keys) === text;
  for (const name of group === "desktop" ? [group] : [group, "public"]) {
    if (!totals.has(name)) totals.set(name, { total: 0, after: 0, ...(previous && { before: 0, gained: 0, lost: 0 }) });
    const stats = totals.get(name);
    stats.total++;
    if (after) stats.after++;
    if (previous) {
      if (before) stats.before++;
      if (!before && after) stats.gained++;
      if (before && !after) stats.lost++;
    }
  }
}
for (const [group, stats] of totals) console.log(JSON.stringify({ group, ...stats }));
