"""Print "language<TAB>word<TAB>Zipf frequency" for build-words.js.

Needs wordfreq==3.1.1. FrequencyWords' ko_50k.txt adds inflected Korean words,
which wordfreq splits into morphemes.
"""
import math
import re
import sys

from wordfreq import get_frequency_dict


def zipf(share):
    return math.log10(share) + 9


for word, share in get_frequency_dict("en").items():
    if re.fullmatch("[a-z]+", word):
        print("en", word, round(zipf(share), 2), sep="\t")

korean = {word: zipf(share) for word, share in get_frequency_dict("ko").items()}
with open(sys.argv[1]) as src:
    rows = [line.split() for line in src]
total = sum(int(count) for _, count in rows)
for word, count in rows:
    korean[word] = max(korean.get(word, 0), zipf(int(count) / total))
for word, value in korean.items():
    if re.fullmatch("[가-힣]+", word):
        print("ko", word, round(value, 2), sep="\t")
