// Emit every unique typed prefix once, or use --session to include every
// preedit, hint and commit in context. Compare the JSONL across runtimes.
"use strict";
let encodeKey, core, lines, out, args;
if (typeof std !== "undefined") {
  // qjs --std -I dubeolsik.js -I tests/replay-keys.js tests/runtime-output.js
  encodeKey = encode;
  core = Dubeolsik;
  lines = std.in.readAsString();
  out = print;
  args = scriptArgs.slice(1);
} else if (typeof imports !== "undefined") {
  const { GLib } = imports.gi;
  const tests = GLib.path_get_dirname(imports.system.programPath);
  imports.searchPath.unshift(tests, GLib.path_get_dirname(tests));
  encodeKey = imports["replay-keys"].encode;
  core = imports.dubeolsik.Dubeolsik;
  lines = new TextDecoder().decode(GLib.file_get_contents("/dev/stdin")[1]);
  out = print;
  args = ARGV;
} else {
  encodeKey = require("./replay-keys").encode;
  core = require("../dubeolsik");
  lines = require("node:fs").readFileSync(0, "utf8");
  out = console.log;
  args = process.argv.slice(2);
}

const seen = new Set();
for (const line of lines.trim().split("\n")) {
  const { text } = JSON.parse(line);
  if (args.includes("--session")) {
    const session = new core.TypingSession();
    let cursor = 0;
    const steps = [];
    for (const key of [...Array.from(text, encodeKey).join(""), "break"]) {
      const action = key === " " ? "space" : key;
      const r = session.pressPreedit(action, key === " " ? cursor : -1, "", /^[A-Z]$/.test(key));
      cursor += r.commit.length + (r.handled ? 0 : 1) - (r.remove || 0);
      steps.push([r.text, r.hint, r.commit, r.handled, r.remove, r.language]);
    }
    out(JSON.stringify(steps));
    continue;
  }
  for (const [word] of text.matchAll(/[A-Za-z가-힣ㄱ-ㅎㅏ-ㅣ]+/g)) {
    let raw = "";
    for (const letter of word) {
      for (const key of encodeKey(letter)) {
        raw += key;
        if (seen.has(raw)) continue;
        seen.add(raw);
        out(JSON.stringify([raw, core.candidate(raw)]));
      }
    }
  }
}
