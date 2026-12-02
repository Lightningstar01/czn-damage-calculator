"""Import every equipment piece (weapons, armor, trinkets) from the owner's equipment data file into the website's data.

    .venv\\Scripts\\python.exe scripts/import_equipment.py --from <equipment data file>

Writes src/data/equipment-pieces.json. The file is generated: never edit it by hand. Our own additions are kept apart, keyed by the
piece ids here (equip-206), so re-importing never overwrites them: the Effects of the pieces that change damage
(src/data/equipmentEffects.ts) and where each piece is found (src/data/equipmentSources.ts). Run it again after a game update and
review the git diff.

The data file (kept outside the repo, like the card data file) lists each piece with its id, name, slot, rarity and its effect
text as the game shows it, including the "+" that marks additive buffs (owner's rule, docs/FORMULA.md). Each piece's icon is read
from the equipment-icons folder next to it (<id>.webp, 120x120; owner, 2026-12-02) and copied into public/equipment/; its `image`
points there.

Everything is read and checked before anything is written: an empty list, one under half of before, a piece whose fields don't read,
an id the site had that is gone (saves and our Effects point at it) or a missing icon stops the import with nothing written.
"""
import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

OUT = ROOT / "src" / "data" / "equipment-pieces.json"
ICONS = ROOT / "public" / "equipment"
SLOTS = ("Weapon", "Armor", "Trinket")
RARITIES = ("Rare", "Legendary", "Mythic")
FIELDS = ("name", "slot", "rarity", "text")


def write_atomic(path, data):
    """Write to a temporary file, then rename it: a stopped import never leaves half a file."""
    tmp = path.with_name(path.name + ".tmp")
    tmp.write_bytes(data)
    tmp.replace(path)


def number(p):
    return int(p["id"].rsplit("-", 1)[1])


def read_pieces(raw):
    """(pieces sorted by their number, what's wrong with the list)."""
    pieces, bad = [], []
    for e in raw:
        label = f"{e.get('id')} ({e.get('name')})"
        try:
            p = {"id": e["id"], "name": e["name"].strip(), "slot": e["slot"], "rarity": e["rarity"], "text": e["text"].strip()}
            if not re.fullmatch(r"equip-\d+", p["id"]):
                raise ValueError(f"the id {p['id']!r} isn't equip-<number>")
        except (KeyError, ValueError, AttributeError, TypeError) as err:
            bad.append(f"{label}: can't read {type(err).__name__} {err}")
            continue
        if not p["name"]:
            bad.append(f"{label}: no name")
        if p["slot"] not in SLOTS:
            bad.append(f"{label}: unknown slot {p['slot']}")
        if p["rarity"] not in RARITIES:
            bad.append(f"{label}: unknown rarity {p['rarity']}")
        if not p["text"] or re.search(r"[#^$<>@{}]", p["text"]):
            bad.append(f"{label}: its text is empty or has something left unfilled: {p['text']!r}")
        pieces.append(p)
    for key in ("id", "name"):
        seen = set()
        for p in pieces:
            if p[key] in seen:
                bad.append(f"two pieces share the {key} {p[key]}")
            seen.add(p[key])
    return sorted(pieces, key=number), bad


def plan_icons(pieces, folder):
    """The icons for public/equipment/, without writing them: {file name: picture}. Points each piece's `image` there."""
    files, missing = {}, []
    for p in pieces:
        src = folder / f"{p['id']}.webp"
        if not src.is_file() or src.stat().st_size == 0:
            missing.append(f"{p['id']} ({p['name']})")
            continue
        files[src.name] = src.read_bytes()
        p["image"] = f"equipment/{src.name}"
    if missing:
        raise SystemExit(f"Nothing written: no icon in {folder} for " + ", ".join(missing))
    return files


def write_icons(files):
    """Write the icons that changed and delete the ones no piece uses any more."""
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


def changes(old, pieces):
    """What a re-import changes that our additions and saves depend on: piece ids (saved builds, our Effects and sources point at
    them), names, slot, rarity (the flat stat) and wording (our Effects were read from the old text)."""
    before = {p["id"]: p for p in old}
    after = {p["id"]: p for p in pieces}
    out = [f"{i} ({after[i]['name']}) is new: a {after[i]['rarity']} {after[i]['slot']}: {after[i]['text']}" for i in after if i not in before]
    for i in before.keys() & after.keys():
        a, b = before[i], after[i]
        if a["name"] != b["name"]:
            out.append(f"{i} was {a['name']}, now {b['name']}: check it is the same piece")
        for field in FIELDS[1:]:
            if a.get(field) != b.get(field):
                was, now = (json.dumps(x.get(field), ensure_ascii=False) for x in (a, b))
                out.append(f"{i} ({b['name']}): {field} {was} -> {now}" + (" (compare our Effects for it)" if field == "text" else ""))
    return sorted(out)


def build(source):
    source = Path(source)
    # Curly quotes as the site writes them; zero-width spaces (one in the game's text) would only trip searches
    data = json.loads(source.read_text(encoding="utf-8").replace("’", "'").replace("‘", "'").replace("​", ""))
    pieces, bad = read_pieces(data.get("pieces") or [])
    old = json.loads(OUT.read_text(encoding="utf-8"))["pieces"] if OUT.exists() else []
    gone = sorted({p["id"] for p in old} - {p["id"] for p in pieces}, key=lambda i: int(i.rsplit("-", 1)[1]))
    if gone:
        bad.append(f"pieces the site has are missing from the file: {', '.join(gone)} (saved builds and our additions point at them)")
    for slot in SLOTS:
        n, was = (sum(1 for p in ps if p["slot"] == slot) for ps in (pieces, old))
        if n == 0 or n < was / 2:
            bad.append(f"{n} {slot} pieces (had {was})")
    if bad:
        raise SystemExit("Nothing written:\n  " + "\n  ".join(bad))
    files = plan_icons(pieces, source.parent / "equipment-icons")
    for line in changes(old, pieces) if old else ():
        print(f"CHANGED {line}")
    written = write_icons(files)
    write_atomic(OUT, (json.dumps({"pieces": pieces}, indent=1, ensure_ascii=False) + "\n").encode("utf-8"))
    for slot in SLOTS:
        of_slot = [p for p in pieces if p["slot"] == slot]
        by_rarity = ", ".join(f"{sum(1 for p in of_slot if p['rarity'] == r)} {r}" for r in RARITIES)
        print(f"{slot:8} {len(of_slot):3} ({by_rarity})")
    print(f"{len(pieces)} pieces, {written} icons written")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--from", dest="source", required=True, help="the equipment data file (its icons in equipment-icons/ next to it)")
    args = ap.parse_args()
    # Names may have characters a piped Windows console can't encode: a print must not stop the import halfway
    sys.stdout.reconfigure(errors="backslashreplace")
    build(args.source)
