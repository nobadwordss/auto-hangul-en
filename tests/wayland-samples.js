"use strict";

// Print short fixed sentences with the core's output, to compare with a real GTK entry.
const fs = require("node:fs");
const path = require("node:path");
const { encode } = require("./replay-keys");
const { TypingSession } = require("../dubeolsik");

for (const group of ["korean", "english", "mixed"]) {
  const lines = fs.readFileSync(path.join(__dirname, "data", group + ".txt"), "utf8").trimEnd().split("\n")
    // The virtual seat sends printable US keys.
    .filter(text => /^[a-zA-Z가-힣0-9 ,.?!]{1,120}$/.test(text));
  // Spread the rows over the file, which lists one source after another.
  for (let i = 0; i < 16; i++) {
    const text = lines[Math.floor(i * lines.length / 16)];
    const keys = Array.from(text, encode).join("");
    const session = new TypingSession();
    let predicted = "";
    for (const key of keys) {
      const { commit, handled } = session.press(key === " " ? "space" : key);
      predicted += commit + (handled ? "" : key);
    }
    predicted += session.press("break").commit;
    console.log(JSON.stringify({ group, text, keys, predicted }));
  }
}
