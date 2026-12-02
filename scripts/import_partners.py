"""Import every partner from the owner's partner data file into the website's data.

    .venv\\Scripts\\python.exe scripts/import_partners.py --from <partner data file>

Writes src/data/partners.json. The file is generated: never edit it by hand. Our own reading of a partner's passive is kept apart,
in src/data/partners/<slug>.ts, so re-importing never overwrites it. Run it again after a game update and review the git diff.

The data file (kept outside the repo, like the card and equipment data files) lists each released partner with its name, class,
rarity, the Attack, Defense and Health it adds to the stats screen (level 60, every ascension), and its passive: a name and two
parts, each at the five passive levels, as the game words them. A partner is keyed by its name on the site (saved builds and
switches use it), so a name the site had that is gone stops the import.

Lines with no condition become effects here (owner, 2026-12-02), when a line reads the same way at all five levels: plain stat
lines ("Increase the assigned Combatant's <stats> by N%.", each stat Attack, Defense, Health, Damage Amount, Heal Amount or Shield
Gain Amount; only Attack, Defense and Damage Amount change damage), and the lines in PATTERNS / WHOLE below: a buff to a group of the
assigned Combatant's cards, or against Ravaged / Vulnerable targets (the site checks those per play). They are written to `auto` with
their five values (src/data/partners.ts makes the effects). Every other line is counted in `unread`: it needs reading by hand
(src/data/partners/<slug>.ts).

Each partner's icon is read from the partner-icons folder next to the data file (<slug>.webp, 120x120) and copied into
public/partners/. Everything is read and checked before anything is written.
"""
import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

OUT = ROOT / "src" / "data" / "partners.json"
ICONS = ROOT / "public" / "partners"
CLASSES = ("Striker", "Psionic", "Hunter", "Controller", "Ranger", "Vanguard")
RARITIES = ("R", "SR", "SSR")
LEVELS = 5
NUM = r"\d+(?:\.\d+)?"
PLAIN = re.compile(rf"Increase the assigned Combatant's (.+) by ({NUM})%\.?")
# What a plain line's stat does: the effect, or None (changes no damage). "Damage Amount" has no '+': Multiplicative (owner's rule).
COUNTED = {"Attack": {"id": "atk", "name": "Attack", "stat": "ATK%"}, "Defense": {"id": "def", "name": "Defense", "stat": "DEF%"},
           "Damage Amount": {"id": "dmg", "name": "Damage Amount", "appliesTo": "ALL"}}
NO_DAMAGE = {"Health", "Heal Amount", "Shield Gain Amount"}

# Lines aimed at a group of the assigned Combatant's cards (owner, 2026-12-02: "number 1", the lines with no condition the calculator
# can't check by itself). t is one of TARGETS (the game's words -> the site's "Applies to"); n the value. A pattern's `plus` says the
# text has "+", so the buff is Additive, else Multiplicative (owner's rule). Lines naming whose cards they are only by "the assigned
# Combatant" are read; one that doesn't say (Tina's "Order Attribute Extra Attacks") is left for reading by hand.
TARGETS = {
    "Attack Cards": "Attack", "Extra Attacks": "Extra Attack", "Bullet cards": "Bullet", "Pulverize cards": "Pulverize",
    "Retain cards": "Retain", "Celestial cards": "Celestial", "Instinct Cards": "Instinct",
    "1-Cost or lower Attack Cards": "Attack & 0-cost/1-cost", "2-Cost or higher Attack Cards": "Attack & 2+ cost",
    # "base" cost: the site has the card's cost in the build (its Ego / Potential version), never a cost changed in battle
    "base 2-Cost or higher Attack Cards": "Attack & 2+ cost",
}
TGT = "(?P<t>" + "|".join(re.escape(t) for t in sorted(TARGETS, key=len, reverse=True)) + ")"
N = f"(?P<n>{NUM})"
OWN = "the assigned Combatant"
PATTERNS = [
    # (regex with groups t = target and n = value, id prefix, name prefix, plus, extra fields)
    (rf"Increase Damage Amount of {OWN}'s {TGT} by {N}%\.", "dmg", "Damage Amount", False, {}),
    (rf"\+{N}% Damage Amount to {TGT} of {OWN}\.", "dmg", "Damage Amount", True, {}),
    (rf"\+{N}% Damage Amount to {TGT} dealt by {OWN}\.", "dmg", "Damage Amount", True, {}),
    (rf"Increase Damage, Shield Gain, and Heal Amounts of {OWN}'s {TGT} by {N}%\.", "dmg", "Damage Amount", False, {}),
    (rf"Increase Defense-Based Damage Amount of {OWN}'s {TGT} by {N}%\.", "def-dmg", "Defense-Based Damage Amount", False, {"def": True}),
    (rf"\+{N}% Defense-Based Damage Amount to {OWN}'s {TGT}\.", "def-dmg", "Defense-Based Damage Amount", True, {"def": True}),
    (rf"\+{N}% Defense-Based Damage and Shield Gain Amounts to {OWN}'s {TGT}\.?", "def-dmg", "Defense-Based Damage Amount", True, {"def": True}),
    (rf"\+{N}% Defense-Based Damage Amount to {OWN}'s {TGT} against targets in a Vulnerable state\.", "def-dmg",
     "Defense-Based Damage Amount", True, {"def": True, "vsVulnerable": True}),
    (rf"Increase Damage Amount of {OWN}'s {TGT} by {N}% when used against targets in a Ravage state\.", "dmg",
     "Damage Amount", False, {"condition": "Ravaged only"}),
    (rf"\+{N}% Critical Chance to {TGT} of {OWN}\.", "crit", "Critical Chance", True, {"type": "Crit Chance"}),
    (rf"\+{N}% Critical Chance to {OWN}'s {TGT}\.", "crit", "Critical Chance", True, {"type": "Crit Chance"}),
]
PATTERNS = [(re.compile(rx), *rest) for rx, *rest in PATTERNS]
# Whole lines with no card group. Marianne's id 'ravaged' was read by hand first: the same id keeps saved switches.
WHOLE = [
    (re.compile(rf"Increase Damage Amount dealt by {OWN} to targets in a Ravage state by {N}%\."), False,
     {"id": "ravaged", "name": "Damage Amount to targets in a Ravage state", "appliesTo": "ALL", "condition": "Ravaged only"}),
    (re.compile(rf"\+{N}% Damage Amount dealt by {OWN} to targets in a Ravage state\."), True,
     {"id": "ravaged", "name": "Damage Amount to targets in a Ravage state", "appliesTo": "ALL", "condition": "Ravaged only"}),
    (re.compile(rf"Increase Attack of {OWN} by {N}%\."), False, {"id": "atk", "name": "Attack", "stat": "ATK%"}),
]


def write_atomic(path, data):
    """Write to a temporary file, then rename it: a stopped import never leaves half a file."""
    tmp = path.with_name(path.name + ".tmp")
    tmp.write_bytes(data)
    tmp.replace(path)


def slug(name):
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


def read_line(line):
    """What a line gives: (effects without their values, its value), or (None, None) if it needs reading by hand. Effects [] = it
    changes no damage ("Increase the assigned Combatant's Health by 8%.")."""
    line = line.strip()
    m = PLAIN.fullmatch(line)
    if m:
        names = [s.strip() for s in re.split(r",\s*(?:and\s+)?|\s+and\s+", m.group(1)) if s.strip()]
        if not names or any(n not in COUNTED and n not in NO_DAMAGE for n in names):
            return None, None
        return [dict(COUNTED[n]) for n in names if n in COUNTED], f"{m.group(2)}%"
    for rx, plus, effect in WHOLE:
        m = rx.fullmatch(line)
        if m:
            return [dict(effect)], f"{'+' if plus else ''}{m['n']}%"
    for rx, prefix, name, plus, extra in PATTERNS:
        m = rx.fullmatch(line)
        if not m:
            continue
        t, extra = m["t"], dict(extra)
        applies = ("Defense-Based & " if extra.pop("def", False) else "") + TARGETS[t]
        eid, label = f"{prefix}-{slug(t)}", f"{name} of {t}"
        if extra.get("condition") == "Ravaged only":
            eid, label = eid + "-ravaged", label + " against targets in a Ravage state"
        if extra.get("vsVulnerable"):
            eid, label = eid + "-vulnerable", label + " against targets in a Vulnerable state"
        return [{"id": eid, "name": label, "appliesTo": applies, **extra}], f"{'+' if plus else ''}{m['n']}%"
    return None, None


def read_part(texts):
    """(auto effects, unread line count) of one passive part, given its text at levels 1-5. A line is read only when every level reads
    the same way (the same effects, the same sign)."""
    lines = [t.split("\n") for t in texts]
    if len({len(x) for x in lines}) != 1:
        return [], max(len(x) for x in lines)
    auto, unread = [], 0
    for i in range(len(lines[0])):
        read = [read_line(level[i]) for level in lines]
        effects = read[0][0]
        if effects is None or any(r[0] != effects or r[1].startswith("+") != read[0][1].startswith("+") for r in read):
            unread += 1
            continue
        for e in effects:
            auto.append({**e, "values": [r[1] for r in read]})
    return auto, unread


def read_partners(raw):
    """(partners sorted by name, what's wrong with the list)."""
    partners, bad = [], []
    for e in raw:
        label = e.get("name")
        try:
            p = {"name": e["name"].strip(), "class": e["class"], "rarity": e["rarity"],
                 "stats": {k: e["stats"][k] for k in ("atk", "def", "hp")},
                 "passive": {"name": e["passive"]["name"].strip(), "parts": [[t.strip() for t in part] for part in e["passive"]["parts"]]}}
        except (KeyError, AttributeError, TypeError) as err:
            bad.append(f"{label}: can't read {type(err).__name__} {err}")
            continue
        if not p["name"] or not re.fullmatch(r"[A-Za-z][A-Za-z .'-]*", p["name"]):
            bad.append(f"{label}: the name {p['name']!r} isn't a plain name")
        if p["class"] not in CLASSES:
            bad.append(f"{label}: unknown class {p['class']}")
        if p["rarity"] not in RARITIES:
            bad.append(f"{label}: unknown rarity {p['rarity']}")
        if any(not isinstance(v, (int, float)) or v < 0 for v in p["stats"].values()):
            bad.append(f"{label}: stats {p['stats']} aren't numbers")
        parts = p["passive"]["parts"]
        if not p["passive"]["name"] or len(parts) != 2 or any(len(part) != LEVELS for part in parts):
            bad.append(f"{label}: the passive needs a name and 2 parts of {LEVELS} levels")
        elif any(not t or re.search(r"[#^$<>@{}]", t) for part in parts for t in part):
            bad.append(f"{label}: a passive text is empty or has something left unfilled")
        else:
            auto, unread = [], 0
            for part in parts:
                a, u = read_part(part)
                auto += a
                unread += u
            ids = [a["id"] for a in auto]
            if len(ids) != len(set(ids)):
                bad.append(f"{label}: two plain lines give the same effect ({', '.join(ids)}): read it by hand")
            p["auto"], p["unread"] = auto, unread
        partners.append(p)
    seen = set()
    for p in partners:
        if slug(p["name"]) in seen:
            bad.append(f"two partners share the name {p['name']}")
        seen.add(slug(p["name"]))
    return sorted(partners, key=lambda p: p["name"]), bad


def plan_icons(partners, folder):
    """The icons for public/partners/, without writing them: {file name: picture}. Points each partner's `image` there."""
    files, missing = {}, []
    for p in partners:
        src = folder / f"{slug(p['name'])}.webp"
        if not src.is_file() or src.stat().st_size == 0:
            missing.append(p["name"])
            continue
        files[src.name] = src.read_bytes()
        p["image"] = f"partners/{src.name}"
    if missing:
        raise SystemExit(f"Nothing written: no icon in {folder} for " + ", ".join(missing))
    return files


def write_icons(files):
    """Write the icons that changed and delete the ones no partner uses any more."""
    ICONS.mkdir(parents=True, exist_ok=True)
    written = 0
    for name, data in files.items():
        dest = ICONS / name
        if not dest.exists() or dest.read_bytes() != data:
            write_atomic(dest, data)
            written += 1
    for old in ICONS.iterdir():
        if old.name not in files:
            old.unlink()
    return written


def changes(old, partners):
    """What a re-import changes that our readings and saves depend on: names (saved builds point at them), class (class-limited
    effects), the passive text (our readings were made from it) and what is read automatically."""
    before = {p["name"]: p for p in old}
    after = {p["name"]: p for p in partners}
    out = [f"{n} is new: a {after[n]['rarity']} {after[n]['class']}" for n in after if n not in before]
    for n in before.keys() & after.keys():
        a, b = before[n], after[n]
        for field in ("class", "rarity", "stats", "passive", "auto"):
            if a.get(field) != b.get(field):
                out.append(f"{n}: {field} changed" + (" (compare src/data/partners/ for it)" if field == "passive" else ""))
    return sorted(out)


def build(source):
    source = Path(source)
    data = json.loads(source.read_text(encoding="utf-8").replace("’", "'").replace("‘", "'").replace("​", ""))
    partners, bad = read_partners(data.get("partners") or [])
    old = json.loads(OUT.read_text(encoding="utf-8"))["partners"] if OUT.exists() else []
    gone = sorted({p["name"] for p in old} - {p["name"] for p in partners})
    if gone:
        bad.append(f"partners the site has are missing from the file: {', '.join(gone)} (saved builds point at them)")
    if not partners or len(partners) < len(old) / 2:
        bad.append(f"{len(partners)} partners (had {len(old)})")
    if bad:
        raise SystemExit("Nothing written:\n  " + "\n  ".join(bad))
    files = plan_icons(partners, source.parent / "partner-icons")
    for line in changes(old, partners) if old else ():
        print(f"CHANGED {line}")
    written = write_icons(files)
    write_atomic(OUT, (json.dumps({"partners": partners}, indent=1, ensure_ascii=False) + "\n").encode("utf-8"))
    read = sum(1 for p in partners if p["unread"] == 0)
    print(f"{len(partners)} partners ({read} read in full automatically), {written} icons written")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--from", dest="source", required=True, help="the partner data file (its icons in partner-icons/ next to it)")
    args = ap.parse_args()
    sys.stdout.reconfigure(errors="backslashreplace")
    build(args.source)
