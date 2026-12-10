// Emit every unique typed prefix once. Compare the resulting JSONL across runtimes.
"use strict";
let encodeKey, core, lines, out;
if (typeof std !== "undefined") {
  // qjs --std -I dubeolsik.js -I tests/replay-keys.js tests/runtime-output.js
  encodeKey = encode;
  core = Dubeolsik;
  lines = std.in.readAsString();
  out = print;
} else if (typeof imports !== "undefined") {
  const { GLib } = imports.gi;
  const tests = GLib.path_get_dirname(imports.system.programPath);
  imports.searchPath.unshift(tests, GLib.path_get_dirname(tests));
  encodeKey = imports["replay-keys"].encode;
  core = imports.dubeolsik.Dubeolsik;
  lines = new TextDecoder().decode(GLib.file_get_contents("/dev/stdin")[1]);
  out = print;
} else {
  encodeKey = require("./replay-keys").encode;
  core = require("../dubeolsik");
  lines = require("node:fs").readFileSync(0, "utf8");
  out = console.log;
}

const seen = new Set();
for (const line of lines.trim().split("\n")) {
  for (const [word] of JSON.parse(line).text.matchAll(/[A-Za-z가-힣ㄱ-ㅎㅏ-ㅣ]+/g)) {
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
