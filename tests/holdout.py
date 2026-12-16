"""Emit the held-out quarter of four public corpora as JSONL.

Usage: python3 tests/holdout.py <data-dir> [--desktop <LC_MESSAGES directory>]
See docs/quality-2026-12-16.ko.md for source URLs. No network access.
"""
import argparse
import gettext
import hashlib
import html
import json
from pathlib import Path
import re
import unicodedata

DIGESTS = {
    "nsmc-test.txt": "8ac9f64052f11dbf6ae0acb5e038f03d90a76f0eda7820cfb3a92d02edfcebda",
    "ynat.json": "608c7cab523aea7c3bab25c5dd4adba2458d4cae77322c523617ed3c4712433b",
    "korquad.json": "25ffeb51e6c51ec02c071b60a10188e10005c144110f0d876b26079d80a35bdf",
    "ewt.conllu": "3fb78e2b55482c8ee00caa653af436c88c9e5bc9a73ce26e4ae3ddc79d2b7e7b",
}


def normalized(text):
    return re.sub("[^가-힣ㄱ-ㅣa-z0-9]", "", unicodedata.normalize("NFC", text).lower())


def public_rows(directory):
    files = {}
    for name, digest in DIGESTS.items():
        data = (directory / name).read_bytes()
        if hashlib.sha256(data).hexdigest() != digest:
            raise ValueError(f"Unexpected file: {name}")
        files[name] = data.decode("utf-8")
    for line in files["nsmc-test.txt"].splitlines()[1:]:
        if line.count("\t") == 2:
            yield "reviews", line.split("\t")[1]
    for item in json.loads(files["ynat.json"]):
        yield "news", item["title"]
    for section in json.loads(files["korquad.json"])["data"]:
        for paragraph in section["paragraphs"]:
            for question in paragraph["qas"]:
                yield "qa", question["question"]
    for text in re.findall("^# text = (.+)$", files["ewt.conllu"], re.M):
        yield "english", text


def desktop_rows(directory):
    # Optional local stress test. Contents depend on the installed translations.
    for path in sorted(directory.glob("*.mo")):
        with path.open("rb") as stream:
            translations = gettext.GNUTranslations(stream)
        for value in translations._catalog.values():
            text = " ".join(value.split())
            if (10 <= len(text) <= 100 and re.search("[a-zA-Z]{2}", text)
                    and re.search("[가-힣]", text) and not re.search(r"[<>%{}\\_]", text)):
                yield text


def held_out(directory, desktop):
    fixed = Path(__file__).with_name("data")
    seen = {normalized(line) for path in fixed.glob("*.txt")
            for line in path.read_text(encoding="utf-8").splitlines()}
    for source, original in public_rows(directory):
        text = " ".join(html.unescape(original).split())
        key = normalized(text)
        if key in seen or not key or len(text) > 500:
            continue
        if source == "english":
            if not re.fullmatch("[ -~]+", text):
                continue
        elif not re.search("[가-힣]", text):
            continue
        elif re.search("[A-Za-z]", text):
            source += "-mixed"
        seen.add(key)  # Exclude development data from later sources as well.
        if hashlib.sha256(key.encode()).digest()[0] < 64:
            yield source, text
    if desktop:
        for text in desktop_rows(desktop):
            key = normalized(text)
            if key not in seen:
                seen.add(key)
                yield "desktop", text


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("data", type=Path)
    parser.add_argument("--desktop", type=Path)
    args = parser.parse_args()
    for group, sentence in held_out(args.data, args.desktop):
        print(json.dumps({"group": group, "text": sentence}, ensure_ascii=False))
