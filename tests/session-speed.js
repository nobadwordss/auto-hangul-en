"use strict";

// End-to-end JS cost per key, including preedit, hints, corrections and commit.
// Node: node tests/session-speed.js [path/to/dubeolsik.js]
// QuickJS: qjs --std -I dubeolsik.js -I tests/replay-keys.js tests/session-speed.js
// Neither includes the IM framework, window system, or disk I/O.
{
  const quick = typeof std !== "undefined";
  const engine = quick ? Dubeolsik : require(require("node:path").resolve(process.argv[2] || "dubeolsik.js"));
  const encodeKey = quick ? encode : require("./replay-keys").encode;
  const read = quick ? path => std.loadFile(path) : path => require("node:fs").readFileSync(path, "utf8");
  const log = quick ? print : console.log;
  const inputs = [];
  for (const group of ["korean", "english", "mixed"]) {
    const lines = read("tests/data/" + group + ".txt").trimEnd().split("\n");
    for (let i = 0; i < lines.length; i += 12) {
      const keys = Array.from(lines[i], encodeKey).join("");
      for (const key of keys) {
        inputs.push([key === " " ? "space" : key, /^[A-Z]$/.test(key)]);
      }
      inputs.push(["break", false]);
    }
  }
  function measure() {
    const session = new engine.TypingSession();
    let length = 0, checksum = 0;
    const start = performance.now();
    for (const [key, shift] of inputs) {
      const r = session.pressPreedit(key, key === "space" ? length : -1, "", shift);
      checksum += r.commit.length + r.text.length + r.hint.length;
      length = key === "break" ? 0 : length + r.commit.length + (r.handled ? 0 : 1);
    }
    return { us: (performance.now() - start) * 1000 / inputs.length, checksum };
  }
  const { checksum } = measure();
  const samples = [];
  for (let i = 0; i < 7; i++) {
    const run = measure();
    if (run.checksum !== checksum) throw new Error("Non-deterministic replay");
    samples.push(run.us);
  }
  const sorted = [...samples].sort((a, b) => a - b);
  log(JSON.stringify({ runtime: quick ? "QuickJS" : process.version, keys: inputs.length,
    medianUsPerKey: sorted[3], samples, checksum }));
}
