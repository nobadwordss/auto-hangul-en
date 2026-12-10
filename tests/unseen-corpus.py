"""Freeze a specified group of mixed-text sources before measuring a model."""
import argparse
from collections import Counter
import csv
import html
import json
from pathlib import Path
import re
import sys
import unicodedata
import xml.etree.ElementTree as ET

parser = argparse.ArgumentParser()
groups = parser.add_mutually_exclusive_group(required=True)
groups.add_argument("--first", type=Path, nargs=3, metavar=("NLI", "STS", "RATINGS"))
groups.add_argument("--final", type=Path, nargs=2, metavar=("NEWS", "SHOPPING"))
parser.add_argument("--exclude", type=Path, required=True, nargs="+")
parser.add_argument("--manuals", type=Path, default=Path("/usr/share/help/ko"))
args = parser.parse_args()


def key(text):
    return "".join(c for c in unicodedata.normalize("NFKC", text).casefold() if c.isalnum())


previous = {key(json.loads(row)["text"]) for path in args.exclude for row in path.read_text().splitlines()}
seen = set()
counts = Counter()


def emit(source, ref, text):
    text = " ".join(unicodedata.normalize("NFC", html.unescape(text)).split())
    if not re.search("[가-힣]", text) or not re.search("[a-zA-Z]", text):
        return
    normalized = key(text)
    if normalized in previous or normalized in seen:
        counts["previous" if normalized in previous else "duplicate"] += 1
        return
    seen.add(normalized)
    counts[source] += 1
    print(json.dumps(dict(source=source, ref=ref, text=text), ensure_ascii=False))


if args.final:
    news, shopping = args.final
    for item in json.loads(news.read_text()):
        emit("KLUE news train", item["guid"], item["title"])
    with shopping.open() as stream:
        for i, line in enumerate(stream, 1):
            rating, review = line.rstrip("\n").split("\t", 1)
            emit("Shopping reviews", str(i), review)
    print(json.dumps(counts), file=sys.stderr)
    sys.exit()

nli, sts, reviews = args.first
for source, path, fields in [("KLUE NLI", nli, ("premise", "hypothesis")),
                             ("KLUE STS", sts, ("sentence1", "sentence2"))]:
    for item in json.loads(path.read_text()):
        for field in fields:
            emit(source, f"{item['guid']}/{field}", item[field])

ns = "{http://projectmallard.org/1.0/}"
manuals = [p for p in sorted(args.manuals.glob("*/*.page"))
           if p.parent.name not in {"gnome-help", "fdl", "gpl", "lgpl"}]
if not manuals:
    raise FileNotFoundError(args.manuals)
for page in manuals:
    root = ET.parse(page).getroot()
    for parent in root.iter():
        for metadata in parent.findall(ns + "info"):
            parent.remove(metadata)
    for i, para in enumerate(root.iter(ns + "p")):
        text = " ".join("".join(para.itertext()).split())
        for j, sentence in enumerate(re.split(r"(?<=[.!?。])\s+", text)):
            emit("Fedora manuals", f"{page.parent.name}/{page.name}/{i}/{j}", sentence)
with reviews.open() as ratings:
    for row in csv.DictReader(ratings, delimiter="\t", quoting=csv.QUOTE_NONE):
        emit("NSMC train", row["id"], row["document"])
print(json.dumps(counts), file=sys.stderr)
