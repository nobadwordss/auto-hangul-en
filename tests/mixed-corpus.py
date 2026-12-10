"""Emit distinct published mixed-script samples, before running the IME."""
import argparse
import csv
import json
import re
import xml.etree.ElementTree as ET
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument("ratings_test", type=Path)
parser.add_argument("--help-dir", type=Path, default=Path("/usr/share/help/ko/gnome-help"))
args = parser.parse_args()
seen = set()


def emit(source, reference, original):
    text = " ".join(original.split())
    if not re.search(r"[가-힣]", text) or not re.search(r"[A-Za-z]", text):
        return
    if (source, text) not in seen:
        seen.add((source, text))
        print(json.dumps(dict(source=source, ref=reference, text=text), ensure_ascii=False))


with args.ratings_test.open(encoding="utf-8") as ratings:
    for row in csv.DictReader(ratings, delimiter="\t", quoting=csv.QUOTE_NONE):
        emit("NSMC", row["id"], row["document"])

pages = sorted(args.help_dir.glob("*.page"))
if not pages:
    raise FileNotFoundError(args.help_dir)
ns = "{http://projectmallard.org/1.0/}"
for page in pages:
    root = ET.parse(page).getroot()
    # Exclude translator credits and metadata, retain inline visible labels.
    for info in root.findall(ns + "info"):
        root.remove(info)
    for i, paragraph in enumerate(root.iter(ns + "p")):
        text = " ".join("".join(paragraph.itertext()).split())
        for j, sentence in enumerate(re.split(r"(?<=[.!?。])\s+", text)):
            emit("GNOME", f"{page.stem}/{i}/{j}", sentence)
