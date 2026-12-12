"use strict";

// Usage: node tests/context-eval.js <directory with UD files> [baseline.js] [--wayland]
// Run on the full eligible set. The engines only see keystrokes, never the language label.
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { encode } = require("./replay-keys");

const [directory, baseline] = process.argv.slice(2).filter(arg => !arg.startsWith("--"));
const current = require("../dubeolsik");
const previous = baseline && require(path.resolve(baseline));
const keysOf = text => Array.from(text, encode).join("");
const seen = new Set();
const groups = { korean: [], english: [], mixed: [] };
for (const group of Object.keys(groups)) {
  const fixed = fs.readFileSync(path.join(__dirname, "data", group + ".txt"), "utf8");
  for (const text of fixed.trimEnd().split("\n")) seen.add(keysOf(text));
}
for (const [name, digest] of [
  ["gsd", "0bd96ceae934d1089ece599b8904b43b0074df75e41a8e07e4b72264337b39f8"],
  ["kaist", "6f99de7e21b8119022831afda52643dd8ff60ea386f2679c938dd7f652725d94"],
  ["gum", "4c00aca285e0f3845bd811dd1fb61a67322bebf5d0317af005d774d167f50c52"],
]) {
  const source = fs.readFileSync(path.join(directory, name + ".conllu"), "utf8");
  if (createHash("sha256").update(source).digest("hex") !== digest) throw new Error("Unexpected file: " + name);
  for (const [, line] of source.matchAll(/^# text = (.+)$/gm)) {
    const text = line.trim().replace(/\s+/g, " ");
    if (!/^[ -~ㄱ-ㅣ가-힣]+$/.test(text) || text.split(" ").length < 4) continue;
    const korean = /[가-힣]/.test(text);
    const english = /[a-zA-Z]/.test(text);
    if (name === "gum" ? !english || korean : !korean) continue;
    const keys = keysOf(text);
    if (seen.has(keys)) continue;
    seen.add(keys);
    const group = !korean ? "english" : english ? "mixed" : "korean";
    groups[group].push({ text, keys });
  }
}

function replay(engine, keys) {
  const session = new engine.TypingSession();
  let output = "";
  for (const key of keys) {
    const result = session.press(key === " " ? "space" : key);
    output += result.commit + (result.handled ? "" : key);
  }
  return output + session.press("break").commit;
}

for (const [group, rows] of Object.entries(groups)) {
  if (process.argv.includes("--wayland")) {
    const short = rows.filter(row => /^[a-zA-Z0-9 ,.?!]{1,120}$/.test(row.keys));
    for (let i = 0; i < 16; i++) {
      const { text, keys } = short[Math.floor(i * short.length / 16)];
      console.log(JSON.stringify({ group, text, keys, predicted: replay(current, keys) }));
    }
    continue;
  }
  let before = 0, after = 0, gained = 0, lost = 0;
  for (const { keys, text } of rows) {
    const old = (previous ? replay(previous, keys) :
      keys.replace(/[A-Za-z]+/g, raw => current.candidate(raw).text)) === text;
    const exact = replay(current, keys) === text;
    if (old) before++;
    if (exact) after++;
    if (!old && exact) gained++;
    if (old && !exact) lost++;
  }
  console.log({ group, total: rows.length, before, after, gained, lost });
}
