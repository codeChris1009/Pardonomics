"""Rule-based labels for turkey names, applied to years the pipeline adds by itself.

Years before automation keep their hand labels. The word lists were written by reading those
labels, so agreement with them shows the rules are consistent, not that they generalize; a new
year whose names fit no list lands in "other" / "none" rather than a guess.
"""

from __future__ import annotations

from typing import Final

FOOD: Final = frozenset(
    [
        "apple",
        "biscuits",
        "blossom",
        "bread",
        "butter",
        "caramel",
        "carrots",
        "casserole",
        "cheese",
        "chip",
        "chocolate",
        "cider",
        "cob",
        "cobbler",
        "corn",
        "cornbread",
        "cranberry",
        "drumstick",
        "gravy",
        "jelly",
        "mac",
        "marshmallow",
        "mashed",
        "nutmeg",
        "peach",
        "peanut",
        "peas",
        "pecan",
        "pepper",
        "pie",
        "popcorn",
        "potato",
        "potatoes",
        "pumpkin",
        "roll",
        "salt",
        "sauce",
        "stuffing",
        "sweet",
        "tater",
        "tot",
        "wishbone",
        "yam",
    ]
)
"""Thanksgiving dishes and ingredients."""
PATRIOTIC: Final = frozenset(
    [
        "abe",
        "america",
        "bell",
        "courage",
        "eagle",
        "flower",
        "freedom",
        "glory",
        "honest",
        "hope",
        "independence",
        "justice",
        "liberty",
        "may",
        "peace",
        "stars",
        "stripes",
        "union",
        "unity",
    ]
)
"""American civic symbols; "may" and "flower" pair as Mayflower."""
TURKEY: Final = frozenset(["feathers", "gobble", "gobbler", "strut", "waddle", "wattle"])
"""Words about the bird itself, labeled "other" but a shared theme."""
GIVEN_NAMES: Final = frozenset(
    [
        "andy",
        "betty",
        "bob",
        "carl",
        "charlie",
        "dan",
        "frank",
        "george",
        "harry",
        "jack",
        "jake",
        "jerry",
        "jim",
        "joe",
        "katie",
        "lily",
        "lucy",
        "max",
        "mike",
        "molly",
        "sam",
        "sue",
        "ted",
        "tom",
        "tommy",
        "woody",
        "zack",
    ]
)
"""Common given names for the early single-name years."""
PHRASES: Final = frozenset(
    frozenset(pair)
    for pair in (
        ("apple", "cider"),
        ("biscuits", "gravy"),
        ("bread", "butter"),
        ("mac", "cheese"),
        ("chocolate", "chip"),
        ("corn", "cob"),
        ("cranberry", "sauce"),
        ("honest", "abe"),
        ("liberty", "bell"),
        ("may", "flower"),
        ("peanut butter", "jelly"),
        ("peach", "blossom"),
        ("peas", "carrots"),
        ("pumpkin", "pie"),
        ("popcorn", "caramel"),
        ("salt", "pepper"),
        ("stars", "stripes"),
        ("sweet", "potato"),
        ("tater", "tot"),
    )
)
"""Pairs that form a set phrase in either order."""
RHYME_SUFFIX = 3
"""Trailing letters two names must share to count as a rhyme."""


def _key(name: str) -> str:
    return name.strip().lower()


def _category(name: str) -> str:
    words = set(_key(name).split())
    for label, vocab in (("food", FOOD), ("patriotic", PATRIOTIC), ("turkey", TURKEY)):
        if words & vocab:
            return label
    return "human" if words & GIVEN_NAMES else "other"


def name_theme(pardoned: str) -> str:
    if not pardoned.strip():
        return "unnamed"
    category = _category(pardoned)
    return "other" if category == "turkey" else category


def pair_style(pardoned: str, alternate: str) -> str:
    if not alternate.strip():
        return "single"
    a, b = _key(pardoned), _key(alternate)
    if frozenset({a, b}) in PHRASES:
        return "phrase"
    if a != b and len(a) > RHYME_SUFFIX and a[-RHYME_SUFFIX:] == b[-RHYME_SUFFIX:]:
        return "rhyme"
    if a[0] == b[0]:
        return "alliteration"
    shared = _category(pardoned)
    if shared in ("food", "patriotic", "turkey") and shared == _category(alternate):
        return "theme"
    return "none"
