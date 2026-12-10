"""Select all mixed-script headlines/questions; exclude previously evaluated text."""
import argparse
from collections import Counter
import html
import json
from pathlib import Path
import re
import sys
import unicodedata

parser = argparse.ArgumentParser()
for name in ("ynat", "korquad", "previous_jsonl"):
    parser.add_argument(name, type=Path)
args = parser.parse_args()


def normalized_key(text):
    return "".join(ch for ch in unicodedata.normalize("NFKC", text).casefold() if ch.isalnum())


previous = {normalized_key(json.loads(line)["text"]) for line in args.previous_jsonl.read_text().splitlines()}
seen = set()
counts = {}


def emit(source, ref, text):
    count = counts.setdefault(source, Counter())
    count["source_rows"] += 1
    text = " ".join(unicodedata.normalize("NFC", html.unescape(text)).split())
    if not re.search("[A-Za-z]", text) or not re.search("[가-힣]", text):
        return
    key = normalized_key(text)
    if key in previous:
        count["previous_overlap"] += 1
    elif key in seen:
        count["duplicates"] += 1
    else:
        seen.add(key)
        count["evaluated"] += 1
        print(json.dumps(dict(source=source, ref=ref, text=text), ensure_ascii=False))


for row in json.loads(args.ynat.read_text()):
    emit("KLUE YNAT", row["guid"], row["title"])
for doc in json.loads(args.korquad.read_text())["data"]:
    for para in doc["paragraphs"]:
        for qa in para["qas"]:
            emit("KorQuAD", qa["id"], qa["question"])
print(json.dumps(counts), file=sys.stderr)
