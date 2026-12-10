"""Freeze distinct review bodies or KLUE sentences, without auxiliary labels."""
import argparse
import csv
import hashlib
import html
import json
from pathlib import Path
import re
import unicodedata

parser = argparse.ArgumentParser()
sources = parser.add_mutually_exclusive_group(required=True)
sources.add_argument("--reviews", type=Path, nargs="+")
sources.add_argument("--sts", type=Path)
parser.add_argument("--exclude", nargs="+", required=True, type=Path)
parser.add_argument("--language", choices=("mixed", "korean", "both"), default="both")
parser.add_argument("--out", required=True, type=Path)
args = parser.parse_args()


def key(text):
    return "".join(c for c in unicodedata.normalize("NFKC", text).casefold() if c.isalnum())


def source_text():
    if args.reviews:
        for path in args.reviews:
            with path.open(encoding="utf-8-sig") as src:
                for row in csv.DictReader(src):
                    yield row["리뷰내용"]
    else:
        for row in json.loads(args.sts.read_text()):
            yield row["sentence1"]
            yield row["sentence2"]


prior = {key(json.loads(row)["text"]) for p in args.exclude for row in p.read_text().splitlines()}
seen = set()
overlap = duplicates = count = 0
with args.out.open("w") as dst:
    for original in source_text():
        text = " ".join(unicodedata.normalize("NFC", html.unescape(original)).split())
        language = "mixed" if re.search("[A-Za-z]", text) else "korean"
        if not re.search("[가-힣]", text) or args.language not in ("both", language):
            continue
        k = key(text)
        if k in prior:
            overlap += 1
        elif k in seen:
            duplicates += 1
        else:
            seen.add(k)
            count += 1
            print(json.dumps({"text": text}, ensure_ascii=False), file=dst)
print(count, overlap, duplicates, hashlib.sha256(args.out.read_bytes()).hexdigest())
