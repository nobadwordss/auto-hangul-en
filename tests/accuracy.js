// Scores the final preedit at each real commit boundary, without manual shortcuts.
"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const crypto = require("node:crypto");
const { compose, detect, candidate } = require("../dubeolsik");

const { encode } = require("./replay-keys");

for (let i = 0; i < 11172; i++) {
  const ch = String.fromCharCode(0xac00 + i);
  assert.equal(compose(encode(ch)), ch);
}

const baseline = process.argv.includes("--baseline");
const compareIndex = process.argv.indexOf("--compare-engine");
const previous = compareIndex >= 0 ? require(require("node:path").resolve(process.argv[compareIndex + 1])) :
  process.argv.includes("--compare-particles") ? require("./fixtures/particle-engine/dubeolsik") : null;
const totals = new Map();
const lang = ch => /[a-z]/i.test(ch) ? "en" : "ko";
function score(t, { text }) {
  let previousGold, previousMode, sampleOK = true, oldSampleOK = true;
  for (const [word] of text.matchAll(/[A-Za-z가-힣ㄱ-ㅎㅏ-ㅣ]+/g)) {
    const keys = Array.from(word, encode).join("");
    const korean = compose(keys);
    const oldLanguage = detect(keys, korean);
    const before = previous ? previous.candidate(keys) : {
      text: oldLanguage === "ko" ? korean : keys, englishKeys: oldLanguage === "en" ? keys.length : 0
    };
    const oldText = before.text;
    const result = baseline ? before : candidate(keys);
    const output = result.text;
    if (oldText !== word) oldSampleOK = false;
    if (oldText === word && output !== word) t.paired.tokensLost++;
    if (oldText !== word && output === word) t.paired.tokensGained++;
    if (/[가-힣][a-z]{1,2}(?![A-Za-z])/.test(word)) {
      t.shortLowerAfterKorean.total++;
      if (output === word) t.shortLowerAfterKorean.ok++;
    }
    // A fixed gold subset of common particles. No actual gold boundary is supplied to the engine.
    if (/^[A-Za-z]+(?:은|는|이|가|을|를|에|에서|의|와|과|도|로|으로|만)$/.test(word)) {
      t.commonParticles.total++;
      if (output === word) t.commonParticles.ok++;
    }
    if (/^[A-Za-z]+(?:급|키)(?:은|는|이|가|을|를|의|에서|로|으로|도|만)?$/.test(word)) {
      t.gradeOrKey.total++;
      if (output === word) t.gradeOrKey.ok++;
    }
    const group = /[a-z]/i.test(word) && /[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(word) ? "mixed" : lang(word[0]);
    t.tokens[group].total++;
    if (word === output) {
      t.tokens[group].ok++;
    } else {
      sampleOK = false;
      const pair = word + " → " + output;
      t.errors.set(pair, (t.errors.get(pair) ?? 0) + 1);
    }
    // Align the predicted split in *physical keys*. A switch in the middle of a
    // gold syllable counts as a false positive, even when the next syllable is Korean.
    let keyIndex = 0;
    let inside = false;
    for (const ch of word) {
      const gold = lang(ch);
      for (const _key of encode(ch)) {
        const start = result.englishStart ?? 0;
        const mode = keyIndex >= start && keyIndex < start + result.englishKeys ? "en" : "ko";
        keyIndex++;
        if (previousGold !== undefined) {
          const actualSwitch = previousMode !== mode;
          if (previousGold !== gold) {
            const boundary = inside ? t.joined : t.separated;
            boundary.total++;
            if (inside && gold === "en") t.joinedToEnglish.total++;
            t.switches[gold].total++;
            if (actualSwitch && mode === gold) {
              boundary.ok++;
              if (inside && gold === "en") t.joinedToEnglish.ok++;
              t.switches[gold].ok++;
            }
          }
          if (actualSwitch) t.predicted++;
        }
        previousMode = mode;
        previousGold = gold;
        inside = true;
      }
    }
  }
  t.samples.total++;
  if (sampleOK) t.samples.ok++;
  if (sampleOK && !oldSampleOK) t.paired.samplesGained++;
  if (!sampleOK && oldSampleOK) t.paired.samplesLost++;
}

const count = () => ({ ok: 0, total: 0 });
for (const line of fs.readFileSync(0, "utf8").trim().split("\n")) {
  const sample = JSON.parse(line);
  if (!totals.has(sample.source)) totals.set(sample.source, {
    paired: { tokensGained: 0, tokensLost: 0, samplesGained: 0, samplesLost: 0 },
    gradeOrKey: count(), commonParticles: count(), shortLowerAfterKorean: count(), samples: count(), tokens: { en: count(), ko: count(), mixed: count() },
    switches: { en: count(), ko: count() }, joined: count(), joinedToEnglish: count(), separated: count(), predicted: 0, errors: new Map(),
    digest: crypto.createHash("sha256"),
  });
  const t = totals.get(sample.source);
  t.digest.update(sample.text + "\n");
  score(t, sample);
}
for (const [source, t] of totals) {
  console.log(JSON.stringify({ source, ...t, digest: t.digest.digest("hex"),
    errors: [...t.errors].sort((a, b) => b[1] - a[1]).slice(0, 16) }, null, 2));
}
