"""Offline review flags adapted from the YAPPR transcription pilot."""

import argparse
import difflib
import json
from pathlib import Path
import unicodedata


def normalize(text):
    # Retain combining marks in Indic scripts.
    return "".join(ch for ch in unicodedata.normalize("NFC", text.casefold())
                   if unicodedata.category(ch)[0] in "LMN")


def review(expected, transcript):
    words = transcript["words"]
    duration = float(transcript["duration"])
    actual = " ".join(w["word"].strip() for w in words)
    score = difflib.SequenceMatcher(
        None, normalize(expected), normalize(actual), autojunk=False
    ).ratio()
    flags = []
    if not words:
        flags.append("No speech detected")
    else:
        if words[-1]["end"] >= duration - 0.2:
            flags.append("Check the final syllable for a cutoff")
        for prev, current in zip(words, words[1:]):
            if current["start"] - prev["end"] > 0.7:
                flags.append(f"Long pause after {prev['end']:.2f}s")
            token = normalize(current["word"])
            if token and token == normalize(prev["word"]):
                flags.append(f"Possible repeated word at {current['start']:.2f}s")
    if score < 0.65:
        flags.append("Low transcript agreement")
    return {"similarity": round(score, 3), "flags": flags,
            "status": "REVIEW_REQUIRED" if flags else "NO_FLAGS"}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("script", type=Path, help="Expected dialogue as UTF-8 text")
    parser.add_argument("transcript", type=Path, help="Timed words in JSON")
    args = parser.parse_args()
    result = review(args.script.read_text(encoding="utf-8"),
                    json.loads(args.transcript.read_text(encoding="utf-8")))
    print(json.dumps(result, indent=2))
    raise SystemExit(1 if result["flags"] else 0)
