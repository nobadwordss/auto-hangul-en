"use strict";

// Run from the repository root. Only the two sorted, generated tables are
// packed. Decode once at startup, before building the usual lookup indexes.
const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const { minify } = require("terser");

function syllables(data) {
  let code = 0;
  return Array.from(data, c => String.fromCharCode(code += c.charCodeAt(0) - 32)).join("");
}

function words(data) {
  let last = "";
  return data.match(/[A-Z][a-z]*/g).map(part =>
    last = last.slice(0, part.charCodeAt(0) - 65) + part.slice(1));
}

function packed(table, encode, decode) {
  const data = Array.from(table, (value, i) => encode(value, table[i - 1] || "")).join("");
  assert.deepEqual(decode(data), table);
  return "(" + decode.toString() + ")(" + JSON.stringify(data) + ")";
}

// Only accept the literal format emitted by tests/build-words.js.
function literals(expression) {
  return expression.trim().split(/\s*\+\s*/).map(s => JSON.parse(s)).join("");
}

async function build() {
  const source = fs.readFileSync("dubeolsik.js", "utf8");
  const code = source.replace(/const additionalSyllables = \(([^;]+)\);/, (_, body) => {
    const chars = literals(body);
    // Consecutive Hangul code points usually differ by just a few positions.
    return "const additionalSyllables = " + packed(chars, (c, last) =>
      String.fromCharCode(32 + c.charCodeAt(0) - (last.charCodeAt(0) || 0)), syllables) + ";";
  });
  assert.notEqual(code, source, "Missing syllable table");
  const result = code.replace(/const ambiguousEnglish = indexByPrefix\(\(([^;]+)\)\.split\(" "\)\);/, (_, body) => {
    // Front coding. An uppercase letter counts the shared prefix, then
    // lowercase letters spell the remainder of the word.
    const list = literals(body).split(" ");
    return "const ambiguousEnglish = indexByPrefix(" + packed(list, (word, last) => {
      let n = 0;
      while (n < 25 && n < word.length && word[n] === last[n]) n++;
      return String.fromCharCode(65 + n) + word.slice(n);
    }, words) + ");";
  });
  assert.notEqual(result, code, "Missing English table");
  const output = await minify(result, {
    compress: { passes: 2 },
    format: { preamble: "/*! MIT | Word tables CC BY-SA 4.0 | https://github.com/nobadwordss/auto-hangul-en */" },
  });
  const bytes = Buffer.byteLength(output.code);
  console.log("dubeolsik.js", Buffer.byteLength(source), "→", bytes, "bytes");
  assert.ok(bytes <= 71069, "Exceeded half of the original 142,139 bytes");
  const hash = createHash("sha256").update(source).digest("hex");
  fs.writeFileSync("build/compact/core.sha256", hash + "  dubeolsik.js\n");
  fs.writeFileSync("build/compact/dubeolsik.js", output.code);
}

build();
