"""Import every character, their cards, Potentials and Manifest Ego levels into the website's presets.

    .venv\\Scripts\\python.exe scripts/import_cards.py --from <card data file> [--only slug]

Reads the owner's card data file (kept outside the repo; path given with --from) and writes src/data/kits/<slug>.json
(one file per character) and _meta.json. These files are generated: never edit them by hand. Our own additions (buffs,
notes, corrections) go in src/data/characters/<slug>.ts, keyed by the card ids here, so re-importing never overwrites them.
Run it again after a game update and review the git diff.

Card ids name the card's place in the kit, so they stay the same across updates:
  start1-4            starting cards            unique1-4        unique cards
  <card>-ep1..5       its epiphanies            ego-skill        the Ego skill
  created1..          cards other cards create  card1..          special created cards
  <card>-plus, -plus2 the card's related cards (Shadow of the Moon+, Shard:Light, Archetype cards)
A card's Potential-node and Manifest Ego versions are folded into the card: `nodeCard` / `egoCard` hold the numbers they
change, and the text shows both with tokens ({P3-1:new|old}, {E3:new|old}; src/engine/cardText.ts). Damage, Shield and
Heal %s are tokens ({70%}, {F40%} for Fixed) so the site shows them raised by the build's potentials.
A card with no hit of its own whose damage comes from a status only it applies (Ice Fragment IV) takes that status's hit,
with no card upgrade on it (upgrade: null) and the trigger in plain words in its notes.
Card art: a card whose picture isn't in public/cards/<slug>/ yet takes it from the `art/<slug>/` folder next to the card data
file (owner, 2026-12-01); pictures already on the site are never replaced.

Everything is read and checked before anything is written: a character whose cards, Potentials or Ego levels come back empty
or under half of before stops the import with nothing written. Files are written whole (a temporary file, then renamed).
"""
import argparse
import datetime
import difflib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "src" / "data" / "kits"
ART = ROOT / "public" / "cards"
# Set by build(): the card data file's art folder, and the pictures to copy from it (site path -> source)
ART_FROM = None
NEW_ART = {}
TARGETS = {"Single-target": "Single", "AoE": "All", "Random-target": "Random"}
# The tag line at the top of the in-game text leaves these out
HIDDEN_TAGS = {"Basic", "Rhythm Card"}
# Tags the site names otherwise: 'Rhythm Card', since a 'Rhythm' tag would match the card named Rhythm (characters/tenebria.ts)
TAG_NAMES = {"Rhythm Cards": "Rhythm Card"}


def tag_name(t, by_id):
    """The tag as the site names it. A tag spelled like one of the character's cards gets ' Card' (Veronica's 'Ballista' tag ->
    'Ballista Card'): "Applies to" matches a card name or a tag, so the plain Ballista card and every Ballista card stay apart."""
    t = TAG_NAMES.get(t, t)
    return f"{t} Card" if any(t.lower() == c["name"].lower() for c in by_id.values()) else t


def write_atomic(path, data):
    """Write to a temporary file, then rename it: a stopped import never leaves half a file."""
    tmp = path.with_name(path.name + ".tmp")
    tmp.write_bytes(data)
    tmp.replace(path)


def site_id(eid):
    """'chizuru/start4/ep1' -> 'start4-ep1'."""
    return eid.split("/", 1)[1].replace("/", "-")


def folded(eid):
    """The card a version folds into ('x/start1/node' -> 'x/start1', 'x/ego-skill/ego/plus1' -> 'x/ego-skill/plus1'), or None."""
    parts = eid.split("/")
    if "node" not in parts[2:] and "ego" not in parts[2:]:
        return None
    return "/".join(p for i, p in enumerate(parts) if i < 2 or p not in ("node", "ego"))


def tag_line(tags):
    shown = [t for t in tags if TAG_NAMES.get(t, t) not in HIDDEN_TAGS]  # the game's own words
    return f"[{' / '.join(shown)}]" if shown else ""


def full_text(c):
    """The card text with its tag line, as the game shows it, with % tokens."""
    return "\n".join(x for x in (tag_line(c["tags"]), c["marked"].replace("​", "")) if x)


WORD = re.compile(r"\{[^{}]*\}|\w+(?:[’'.]\w+)*%?|\s+|.")


def token(key, now, was):
    return f"{{{key}:{now}|{was}}}" if was else f"{{{key}:{now}}}"


def diff_line(old, new, key):
    """One line with its changes as {key:new|old} tokens, word by word."""
    a, b = WORD.findall(old), WORD.findall(new)
    sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
    if sm.ratio() < 0.4:
        return token(key, new, old)
    ops = []
    for op in sm.get_opcodes():
        # A change, a space or a lone symbol, then a change: one token reads better than two
        if op[0] != "equal" and len(ops) >= 2 and ops[-1][0] == "equal" and ops[-2][0] != "equal" and all(
                t in (" ", "/", ",", ".", "(", ")") for t in a[ops[-1][1]:ops[-1][2]]):
            ops.pop()
            prev = ops.pop()
            op = ("replace", prev[1], op[2], prev[3], op[4])
        ops.append(op)
    return "".join("".join(a[i1:i2]) if tag == "equal" else token(key, "".join(b[j1:j2]), "".join(a[i1:i2]))
                   for tag, i1, i2, j1, j2 in ops)


def diff_text(old, new, key):
    """`old` with the changes to `new` as {key:new|old} tokens (shown from that Ego level, or while that node is on). A line only
    one side has is a token of its own, so the site drops it whole when it's off."""
    a, b = old.split("\n"), new.split("\n")
    out = []
    for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if tag == "equal":
            out += a[i1:i2]
        else:
            out += diff_lines(a[i1:i2], b[j1:j2], key)
    return "\n".join(out)


def diff_lines(old, new, key):
    """Changed lines: each old line pairs with the next new line like it (changed word by word); the rest are added or removed."""
    out, j = [], 0
    for x in old:
        like = next((k for k in range(j, len(new))
                     if difflib.SequenceMatcher(None, WORD.findall(x), WORD.findall(new[k]), autojunk=False).ratio() >= 0.5), None)
        if like is None:
            out.append(token(key, "", x))
            continue
        out += [token(key, y, "") for y in new[j:like]]
        out.append(diff_line(x, new[like], key))
        j = like + 1
    return out + [token(key, y, "") for y in new[j:]]


def status_hit(c):
    """A card with no hit of its own whose damage comes from a status it applies (Ice Fragment: "At the end of the turn,
    200% Damage"): that status's first hit, when it is the card's own (no other card applies the status), the card's owner
    deals it and its % is a plain number. None otherwise."""
    if c["damage"]:
        return None
    return next((s for s in c.get("statusDamage", []) if not s["shared"] and s["byOwner"] and s["pct"]
                 and (s.get("valueRule") or "per stack of").startswith("per stack of") and "hitsRule" not in s), None)


def status_note(s):
    """The status hit in plain words for the card's notes."""
    where = f"through {s['status']}" if s["status"] else "through a status it applies"
    when = s.get("when")
    when = f" {when[:1].lower()}{when[1:]}" if when else ""
    extra = []
    if s["perStack"] and (s.get("stacks") or 0) > 1:
        extra.append(f"{s['stacks']} stacks × {s['pct']}%")
    if s.get("valueRule"):
        extra.append(f"{s['pct']}% {s['valueRule']}")
    extra.append("not raised by the card upgrade")
    return f"Deals its damage {where}{when} ({'; '.join(extra)})"


def first_damage(c):
    """(pct as a fraction, hits, scaling, kind, targets) from the card's first damage effect, else its status hit."""
    s = status_hit(c)
    if s:
        pct = s["pct"] * (s["stacks"] if s["perStack"] and s.get("stacks") else 1)
        kind = s.get("kind")
        scaling = "Fixed" if kind == "Fixed" else s["scaling"]
        return round(pct / 100, 4), s["hits"], scaling, kind if kind == "Extra Attack" else None, TARGETS.get(s["targets"])
    if not c["damage"]:
        return 0, 0, "ATK", None, None
    d = c["damage"][0]
    pct, hits = d["pct"], d["hits"]
    if not pct:
        m = re.search(r"\{F?(\d+(?:\.\d+)?)%\}", c["marked"])
        pct = float(m.group(1)) if m else 0
    kind = d.get("kind")
    scaling = "Fixed" if kind == "Fixed" else d["scaling"]
    return round(pct / 100, 4), hits, scaling, kind if kind == "Extra Attack" else None, TARGETS.get(d["targets"])


def category(eid):
    parts = eid.split("/")[1:]
    if any(p.startswith("plus") for p in parts) or re.fullmatch(r"(created|card)\d+", parts[0]):
        return "Generated Card"
    if parts[0] == "ego-skill":
        return "Ego Skill"
    if len(parts) > 1 and parts[1].startswith("ep"):
        return "Epiphany Card"
    return "Starting Card" if parts[0].startswith("start") else "Unique Card"


def card_tags(c, cat, by_id):
    """The card's tags as the site lists them: Ego skills get 'Ego Skill', X-cost cards 'X-cost', Basic cards their Basic type."""
    tags = [tag_name(t, by_id) for t in c["tags"]]
    if cat == "Ego Skill":
        tags.append("Ego Skill")
    elif c["cost"] == -1:
        tags.append("X-cost")
    if "Basic" in tags:
        tags.insert(tags.index("Basic") + 1, "Basic Attack" if c["type"] == "Attack" else "Basic Skill")
    return ", ".join(dict.fromkeys(tags))


def card_cost(c, cat):
    """None for Ego skills and X-cost cards."""
    return None if cat == "Ego Skill" or c["cost"] == -1 else c["cost"]


def card_entry(c, ch, by_id):
    eid = c["id"]
    cat = category(eid)
    parts = eid.split("/")
    root = by_id.get("/".join(parts[:2]))
    base = root["name"] if cat in ("Epiphany Card",) and root else c["name"]
    # The card's own type (owner, 2026-12-01): a damaging Ego skill is an Attack card, so Attack Card buffs reach it
    card_type = c["type"]
    tags = card_tags(c, cat, by_id)
    cost = card_cost(c, cat)
    notes = []
    if cat == "Unique Card" and c["rarity"] == "Purple" and f"{eid}/ep1" not in by_id:
        notes.append("Mythic card: no epiphanies")
    pct, hits, scaling, kind, targets = first_damage(c)
    if pct and not hits:
        hits = 1
        notes.append("Hits depend on the play: set the hits on each play")
    if "Piercing Damage" in c["marked"]:
        notes.append("Piercing Damage: ignores enemy shields (not modeled), otherwise normal damage")
    entry = {
        "id": site_id(eid),
        "base": base,
        # An epiphany named like its card gets its number (Karmic Flames I); one with a name of its own keeps it (Hew (Ironclad))
        "name": c.get("epiphanyName") if cat == "Epiphany Card" and root and c["name"] == root["name"] else c["name"],
        "category": cat,
        "rarity": c["rarity"],
        "cardType": card_type,
        "cost": cost,
        "element": ch["element"],
        "tags": tags,
        "scaling": scaling,
        "pct": pct,
        "hits": hits,
        "weaknessApplies": "Weakness Attack" in tags,
        "text": full_text(c),
    }
    if kind:
        entry["kind"] = kind
    if targets and pct:
        entry["targets"] = targets
    status = status_hit(c)
    if status:
        entry["upgrade"] = None  # a status's hit is not raised by the Basic / Signature Card Upgrade (owner's tests)
        notes.append(status_note(status))
    if c["art"]:
        name = Path(ch["slug"]) / f"{c['art']}.webp"
        if not (ART / name).exists() and ART_FROM and (ART_FROM / name).exists():
            NEW_ART[ART / name] = ART_FROM / name
        if (ART / name).exists() or (ART / name) in NEW_ART:
            entry["image"] = f"cards/{ch['slug']}/{c['art']}.webp"
    if notes:
        entry["notes"] = ". ".join(notes)
    return entry


def fold(entry, base_card, version, key, by_id, checks, name):
    """Adds a node or Ego-level version to its card: the numbers it changes and its text as tokens."""
    pct, hits, *_ = first_damage(version)
    bpct, bhits, *_ = first_damage(base_card)
    change = {}
    if pct != bpct:
        change["pct"] = pct
    if hits != bhits:
        change["hits"] = hits
    # The version's Cost and tags (owner, 2026-12-01: modelled, so Cost- and tag-matched buffs see them)
    cat = entry["category"]
    cost = card_cost(version, cat)
    if cost != entry["cost"]:
        change["cost"] = cost
    tags = card_tags(version, cat, by_id)
    added = [t for t in tags.split(", ") if t and t not in entry["tags"].split(", ")]
    removed = [t for t in entry["tags"].split(", ") if t and t not in tags.split(", ")]
    level = key[1:]
    if key[0] == "P" and added and not removed:
        # Tags a node only adds go on top of the card's others (an Ego version's too)
        entry.setdefault("nodeTags", {})[level] = ", ".join(added)
    elif added or removed:
        change["tags"] = tags
    if change:
        entry.setdefault("nodeCard" if key[0] == "P" else "egoCard", {})[level] = change
    if full_text(version) != full_text(base_card):
        entry["text"] = diff_text(entry["text"], full_text(version), key)


def read_character(ch, checks):
    by_id = {c["id"]: c for c in ch["cards"]}
    cards = [c for c in ch["cards"] if not re.fullmatch(r"extra\d*", c["id"].split("/")[1])]
    nodes = [c.get("node") for c in cards if c.get("node")]
    entries = {}
    for c in cards:
        if not folded(c["id"]):
            entries[c["id"]] = card_entry(c, ch, by_id)
        own = [s for s in c.get("statusDamage", []) if not s["shared"]]
        if not c["damage"] and own and not status_hit(c):
            s = own[0]
            why = f"dealt by the {s['attacker']}" if not s["byOwner"] else f"its % is {s.get('valueRule') or s.get('hitsRule')}"
            checks.append(f"{ch['name']}'s {c.get('epiphanyName') or c['name']}: its damage comes from a status, {why}; left at 0")
    for c in cards:
        target = folded(c["id"])
        if not target:
            continue
        name = f"{ch['name']}'s {c['name']}"
        if target not in entries:
            checks.append(f"{name}: a version of a card that isn't there ({site_id(target)}); left out")
            continue
        if "/node" in c["id"]:
            node = c.get("node") or (max(set(nodes), key=nodes.count) if nodes else None)
            if not node:
                checks.append(f"{name}: a Potential version without its node; left out")
                continue
            key = f"P{node}"
        else:
            # Without its own level: the first Ego level whose text names this card, else the level of the version it
            # sits under (Effulgent Release under Effulgent Compression: E1 names it, E2 changes Compression)
            level = c.get("egoLevel") or next(
                (m["level"] for m in sorted(ch.get("manifestEgo", []), key=lambda m: m["level"]) if c["name"] in m.get("text", "")),
                by_id.get(re.sub(r"/ego(/.*)?$", "/ego", c["id"]), {}).get("egoLevel"))
            if not level:
                checks.append(f"{name}: a Manifest Ego version without its level; left out")
                continue
            key = f"E{level}"
        fold(entries[target], by_id[target], c, key, by_id, checks, name)
    for e in entries.values():
        if e.get("nodeCard") and e.get("egoCard"):
            checks.append(f"{ch['name']}'s {e['name']}: changed by both a Potential node and an Ego level; check its text")
    # A second copy of a card (the starting deck's two Moonslash) is the same card: a deck picks it twice
    seen = set()
    for eid, e in list(entries.items()):
        same = json.dumps({k: v for k, v in e.items() if k != "id"}, sort_keys=True)
        if same in seen:
            del entries[eid]
        seen.add(same)
    return {
        "name": ch["name"],
        "slug": ch["slug"],
        "element": ch["element"],
        "class": ch["class"],
        "rarity": ch["rarity"],
        "cards": list(entries.values()),
        "potentials": [{k: p[k] for k in ("node", "name", "text") if k in p} for p in ch["potentials"]],
        "manifestEgo": [{k: e[k] for k in ("level", "name", "text") if k in e} for e in ch["manifestEgo"]],
    }


def changes(old, doc):
    """What a re-import changes that our additions and saves depend on: card ids (saved decks and characters/<slug>.ts point at them),
    numbers, tags and wording (an override in characters/<slug>.ts hides a change), Potential nodes and Manifest Ego levels."""
    before = {c["id"]: c for c in old["cards"]}
    after = {c["id"]: c for c in doc["cards"]}
    out = [f"card {i} ({before[i]['name']}) is gone: saved decks and our additions may point at it" for i in before if i not in after]
    out += [f"card {i} ({after[i]['name']}) is new" for i in after if i not in before]
    for i in before.keys() & after.keys():
        a, b = before[i], after[i]
        if a["name"] != b["name"]:
            out.append(f"card {i} was {a['name']}, now {b['name']}")
        for field in ("pct", "hits", "cost", "tags", "scaling", "cardType", "element", "category", "nodeCard", "egoCard"):
            if a.get(field) != b.get(field):
                out.append(f"card {i} ({b['name']}): {field} {a.get(field)} -> {b.get(field)}")
        if a.get("text") != b.get("text"):
            out.append(f"card {i} ({b['name']}): its text changed (compare its `text` in characters/<slug>.ts)")
    for key, id_key, label in (("potentials", "node", "Potential "), ("manifestEgo", "level", "Manifest Ego E")):
        was = {p[id_key]: p for p in old.get(key, [])}
        now = {p[id_key]: p for p in doc[key]}
        for k in was.keys() | now.keys():
            if k not in now:
                out.append(f"{label}{k} ({was[k]['name']}) is gone")
            elif k not in was:
                out.append(f"{label}{k} ({now[k]['name']}) is new")
            elif was[k] != now[k]:
                out.append(f"{label}{k} ({now[k]['name']}): its wording changed")
    return sorted(out)


def problems(old, doc):
    """Why not to write a character: cards, Potentials or Ego levels came back empty or under half of before (a broken file, not a game update)."""
    out = []
    for key, label in (("cards", "cards"), ("potentials", "Potential nodes"), ("manifestEgo", "Manifest Ego levels")):
        n, was = len(doc[key]), len(old.get(key, [])) if old else 0
        if n == 0 or n < was / 2:
            out.append(f"{n} {label} (had {was})")
    return out


def build(source, only=None):
    global ART_FROM
    ART_FROM = Path(source).resolve().parent / "art"
    # Straight apostrophes, as typed in the character files' names and texts ("Kyrken's Aegis")
    data = json.loads(Path(source).read_text(encoding="utf-8").replace("’", "'").replace("‘", "'"))
    characters = sorted(data["characters"], key=lambda c: c["slug"])
    if only:
        characters = [c for c in characters if c["slug"] == only]
        if not characters:
            raise SystemExit(f"{only} is not in the card data file. Nothing imported")
    read, refused, checks = [], [], []
    for ch in characters:
        doc = read_character(ch, checks)
        path = OUT / f"{ch['slug']}.json"
        old = json.loads(path.read_text(encoding="utf-8")) if path.exists() else None
        bad = problems(old, doc)
        if bad:
            refused.append(f"{ch['name']}: {', '.join(bad)}")
        read.append((ch, path, old, doc))
    if refused:
        raise SystemExit("Nothing written: these came back incomplete (check the card data file):\n  " + "\n  ".join(refused))
    OUT.mkdir(parents=True, exist_ok=True)
    for dest, src in sorted(NEW_ART.items()):
        dest.parent.mkdir(parents=True, exist_ok=True)
        write_atomic(dest, src.read_bytes())
    if NEW_ART:
        print(f"{len(NEW_ART)} new card pictures added to public/cards")
    written = set()
    for ch, path, old, doc in read:
        if old:
            for line in changes(old, doc):
                print(f"CHANGED {ch['name']}: {line}")
        no_art = sum(1 for c in doc["cards"] if "image" not in c)
        write_atomic(path, (json.dumps(doc, indent=1, ensure_ascii=False) + "\n").encode("utf-8"))
        written.add(path.name)
        print(f"{ch['name']:12} {len(doc['cards']):3} cards, {len(doc['potentials'])} potentials, {len(doc['manifestEgo'])} ego levels"
              + (f", {no_art} without art" if no_art else ""))
    for line in checks:
        print(f"CHECK {line}")
    # A character missing from the file is never deleted: saves, additions and tests may depend on it
    kept = [old.name for old in OUT.glob("*.json") if old.name not in written and old.name != "_meta.json"]
    for name in () if only else kept:
        print(f"WARNING: {name} is not in the card data file: kept as it was. Delete it by hand if it's really gone")
    imported = datetime.date.today().isoformat()
    if only and (OUT / "_meta.json").exists():
        imported = json.loads((OUT / "_meta.json").read_text(encoding="utf-8"))["imported"]
    meta = {"imported": imported, "characters": len(written) + len(kept)}
    write_atomic(OUT / "_meta.json", (json.dumps(meta, indent=1) + "\n").encode("utf-8"))


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--from", dest="source", required=True, help="the card data file")
    ap.add_argument("--only", metavar="SLUG", help="import just this character, leaving the others as they are")
    args = ap.parse_args()
    # Card names have characters a piped Windows console can't encode (Diana's "、"): a print must not stop the import halfway
    sys.stdout.reconfigure(errors="backslashreplace")
    build(args.source, args.only)
