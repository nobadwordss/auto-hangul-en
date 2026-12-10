// Read the same JSONL as accuracy.js. Each call corresponds to one typed letter.
"use strict";
const native = typeof imports !== "undefined";
const quick = typeof std !== "undefined";
const files = quick ? ["dubeolsik.js"] : native ? ARGV : process.argv.slice(2);
if (!files.length) throw new Error("Pass one or more engine .js paths to compare.");
let encodeKey, engines, records, now, report, runtime;
if (quick) {
  encodeKey = encode;
  engines = [Dubeolsik];
  records = std.in.readAsString();
  now = () => performance.now();
  report = print;
  runtime = "QuickJS-ng";
} else if (native) {
  const { GLib } = imports.gi;
  imports.searchPath.unshift(GLib.path_get_dirname(imports.system.programPath));
  encodeKey = imports["replay-keys"].encode;
  engines = files.map(file => {
    const absolute = GLib.canonicalize_filename(file, GLib.get_current_dir());
    const dir = GLib.path_get_dirname(absolute);
    imports.searchPath.unshift(GLib.path_get_dirname(dir));
    return imports[GLib.path_get_basename(dir)][GLib.path_get_basename(file).replace(/\.js$/, "")].Dubeolsik;
  });
  records = new TextDecoder().decode(GLib.file_get_contents("/dev/stdin")[1]);
  now = () => GLib.get_monotonic_time() / 1000;
  report = print;
  runtime = "GJS " + imports.system.version;
} else {
  const fs = require("node:fs");
  const path = require("node:path");
  const { performance } = require("node:perf_hooks");
  encodeKey = require("./replay-keys").encode;
  engines = files.map(file => require(path.resolve(file)));
  records = fs.readFileSync(0, "utf8");
  now = () => performance.now();
  report = console.log;
  runtime = process.version;
}

const inputs = [];
for (const line of records.trim().split("\n")) {
  for (const [word] of JSON.parse(line).text.matchAll(/[A-Za-z가-힣ㄱ-ㅎㅏ-ㅣ]+/g)) {
    const keys = Array.from(word, encodeKey).join("");
    for (let end = 1; end <= keys.length; end++) inputs.push(keys.slice(0, end));
  }
}
function measure(engine) {
  let checksum = 0;
  const start = now();
  for (const raw of inputs) checksum += engine.candidate(raw).text.length;
  return { us: (now() - start) * 1000 / inputs.length, checksum };
}
const runs = engines.map(() => []);
const checksums = engines.map(engine => measure(engine).checksum);
for (let round = 0; round < 8; round++) {
  for (let i = 0; i < engines.length; i++) {
    const index = (round + i) % engines.length;
    const run = measure(engines[index]);
    if (run.checksum !== checksums[index]) throw new Error("Unstable output");
    runs[index].push(run.us);
  }
}
for (let i = 0; i < engines.length; i++) {
  const sorted = [...runs[i]].sort((a, b) => a - b);
  report(JSON.stringify({ file: files[i], keys: inputs.length, runsUsPerKey: runs[i],
    medianUsPerKey: (sorted[3] + sorted[4]) / 2, runtime }));
}
