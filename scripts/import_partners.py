"""Import every partner from the owner's partner data file into the website's data.

    .venv\\Scripts\\python.exe scripts/import_partners.py --from <partner data file>

Writes src/data/partners.json. The file is generated: never edit it by hand. Our own reading of a partner's passive is kept apart,
in src/data/partners/<slug>.ts, so re-importing never overwrites it. Run it again after a game update and review the git diff.

The data file (kept outside the repo, like the card and equipment data files) lists each released partner with its name, class,
rarity, the Attack, Defense and Health it adds to the stats screen (level 60, every ascension), and its passive: a name and two
parts, each at the five passive levels, as the game words them. A partner is keyed by its name on the site (saved builds and
switches use it), so a name the site had that is gone stops the import.

Plain stat lines become effects here (owner, 2026-12-02): a line of a part that reads "Increase the assigned Combatant's <stats>
by N%." at every level, where each stat is Attack, Defense, Health, Damage Amount, Heal Amount or Shield Gain Amount. Attack,
Defense and Damage Amount are written to `auto` with their five values (src/data/partners.ts makes the effects); the others change
no damage. Every other line is counted in `unread`: it needs reading by hand (src/data/partners/<slug>.ts).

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
PLAIN = re.compile(r"Increase the assigned Combatant's (.+) by (\d+(?:\.\d+)?)%\.?")
# What a plain line's stat does: an effect id and kind, or None (changes no damage)
COUNTED = {"Attack": ("atk", "Attack"), "Defense": ("def", "Defense"), "Damage Amount": ("dmg", "Damage Amount")}
NO_DAMAGE = {"Health", "Heal Amount", "Shield Gain Amount"}


def write_atomic(path, data):
    """Write to a temporary file, then rename it: a stopped import never leaves half a file."""
    tmp = path.with_name(path.name + ".tmp")
    tmp.write_bytes(data)
    tmp.replace(path)


def slug(name):
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


def stats_of(line):
    """The stats a plain line names ("Attack, Health, and Damage Amount"), or None if it isn't a plain line."""
    m = PLAIN.fullmatch(line.strip())
    if not m:
        return None, None
    names = [s.strip() for s in re.split(r",\s*(?:and\s+)?|\s+and\s+", m.group(1)) if s.strip()]
    if not names or any(n not in COUNTED and n not in NO_DAMAGE for n in names):
        return None, None
    return names, m.group(2)


def read_part(texts):
    """(auto effects, unread line count) of one passive part, given its text at levels 1-5."""
    lines = [t.split("\n") for t in texts]
    if len({len(x) for x in lines}) != 1:
        return [], max(len(x) for x in lines)
    auto, unread = [], 0
    for i in range(len(lines[0])):
        read = [stats_of(level[i]) for level in lines]
        names = read[0][0]
        if names is None or any(r[0] != names for r in read):
            unread += 1
            continue
        for n in names:
            if n in COUNTED:
                eid, label = COUNTED[n]
                auto.append({"id": eid, "name": label, "values": [f"{r[1]}%" for r in read]})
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
    print(f"{len(partners)} partners ({read} read in full by the plain-line rule), {written} icons written")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--from", dest="source", required=True, help="the partner data file (its icons in partner-icons/ next to it)")
    args = ap.parse_args()
    sys.stdout.reconfigure(errors="backslashreplace")
    build(args.source)
