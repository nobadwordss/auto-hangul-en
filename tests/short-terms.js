"use strict";

// Targeted developer vocabulary, not an independent estimate of prose accuracy.
// Usage: node tests/short-terms.js [old-engine.js] [--errors]
const path = require("node:path");
const { encode } = require("./replay-keys");
const engine = process.argv.slice(2).find(arg => !arg.startsWith("--"));
const { TypingSession } = require(engine ? path.resolve(engine) : "../dubeolsik");

const terms = (
  "ai llm gpt chatgpt openai claude codex gemini llama rag mcp nlp ocr tts stt gpu cpu npu tpu cuda " +
  "api sdk cli ide gui tui ui ux ime xim gtk qt kde gnome linux ibus wayland git github gitlab gmail " +
  "npm pnpm node python pip rust js ts jsx html css sql json yaml xml csv http https url ssh tcp " +
  "udp ftp rpc smtp ssl vpn usb ssd hdd ram pdf svg png jpg webp gif rpm deb flatpak docker aws"
).split(" ");
const groups = {
  terms,
  particles: terms.flatMap(t => ["의", "도", "에서", "보다", "까지"].map(end => t + end)),
  mixed: ["gmail을", "gmail이", "gmail만", "gmail입니다", "Gmail에선", "gpt가", "gpt는", "gpt를", "gpt로", "gpt한테", "gpt에게", "gpt입니다", "gpt모델",
    "gpt버전", "chatgpt에게", "api가", "api를", "ai는", "llm은", "mcp를", "gpu로",
    "npm으로", "git을", "kde에서는", "qt로", "gtk를", "gitlab에서는", "json을", "pdf를"],
  korean: "헷갈려 헷갈립니다 헷갈린다 헷갈리다 헷갈리지 헷갈리는 헷갈렸어 헤매다 헤어지다 헤어지는 헤어진 헤엄 그 이를 유 운 눈 신 체 울 층 루 해 하다".split(" "),
};

for (const [group, examples] of Object.entries(groups)) {
  let preview = 0, commit = 0;
  for (const word of examples) {
    const session = new TypingSession();
    let shown;
    for (const key of Array.from(word, encode).join("")) shown = session.press(key).text;
    const result = session.press("space").commit;
    if (shown === word) preview++;
    if (result === word) commit++;
    // go / 해 has the same keystrokes. Check the documented English default.
    const expected = word === "해" ? "go" : word;
    if (!engine && (shown !== expected || result !== expected)) {
      console.error("Unexpected reading", word, shown, result);
      process.exitCode = 1;
    } else if (process.argv.includes("--errors") && (shown !== word || result !== word)) {
      console.log(word, shown, result);
    }
  }
  console.log(group, { total: examples.length, preview, commit });
}
