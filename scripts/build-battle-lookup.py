"""Build the reverse move and ability index from pinned PokeAPI CSVs and PokéPC data."""
import argparse
import csv
import json
import re
from collections import Counter, defaultdict
from pathlib import Path

from battle_mechanics import ability_facts, compact, move_facts

POKEAPI_REV = "b5b860c21d16c158c53cf5a26bc576fac17ea1e9"
POKEPC_VERSION = "8.4.1"
ROOT = Path(__file__).resolve().parents[1]
VERSIONS = {"sv": ("25", 9, {"sv-s", "sv-v"}),
            "swsh": ("20", 8, {"swsh-sw", "swsh-sh"})}
SLOTS = ("ability1", "ability2", "abilityHidden")
METHODS = {
    "2": "蛋招式", "3": "招式教学", "4": "招式学习器／招式记录",
    "6": "电气球遗传", "10": "形态变化", "12": "对战训练", "13": "回忆招式",
}


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def write(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, separators=(",", ":")) + "\n",
                    encoding="utf-8")


def csv_rows(directory, name):
    with (directory / f"{name}.csv").open(encoding="utf-8", newline="") as file:
        yield from csv.DictReader(file)


def record_id(record):
    return str(record.get("pokeApiId", ""))


def overrides(base, mod):
    result = {**base, **mod}
    for key in result.pop("$unset", []):
        result.pop(key, None)
    return result


def pokemon_id(species):
    return species.get("refs", {}).get("pkApiId")


def build(api, pc, dex):
    champions = pc / "mods/champions"
    roster = read(champions / "roster.json")
    dex_moves = {
        game: {row["id"]: row for row in read_dex["moves"] if row.get("exists")}
        for game, read_dex in (("swsh", dex["8"]), ("sv", dex["9"]))
    }
    ability_details = {
        re.sub(r"[^a-z0-9]", "", name.lower()): text
        for name, text in read(ROOT / "scripts/introduction/ability-details-zh.json").items()
    }
    champ_move_mods = {row["id"]: row for row in read(champions / "moves.json")}
    records = {path.stem: read(path) for path in sorted((pc / "pokemon").glob("*.json"))}
    pokemon_text = read(pc / "i18n/chs/pokemon.json")
    pokemon_en = read(pc / "i18n/eng/pokemon.json")
    pokemon = {}

    names = {}
    api_ids = {}
    entries = {}
    for kind in ("moves", "abilities"):
        entries[kind] = {row["id"]: row for row in read(pc / f"{kind}.json")}
        names[kind] = {record_id(row): key for key, row in entries[kind].items() if record_id(row)}
        for row in csv_rows(api, kind):
            key = re.sub(r"[^a-z0-9]", "", row["identifier"])
            if key in entries[kind]:
                names[kind].setdefault(row["id"], key)
        api_ids[kind] = {key: aid for aid, key in names[kind].items()}
    learnsets = defaultdict(list)
    for row in csv_rows(api, "pokemon_moves"):
        if row["version_group_id"] in {"20", "25", "32"}:
            learnsets[row["version_group_id"], row["pokemon_id"]].append(row)
    items = {row["id"]: row["identifier"] for row in csv_rows(api, "items")}
    machines = defaultdict(set)
    for row in csv_rows(api, "machines"):
        item = items[row["item_id"]]
        if row["version_group_id"] in {"20", "25"} and item[:2] in {"tm", "tr"}:
            machines[row["version_group_id"], row["move_id"]].add(item.upper())
    slots = defaultdict(dict)
    past = defaultdict(list)
    for row in csv_rows(api, "pokemon_abilities"):
        slots[row["pokemon_id"]][int(row["slot"])] = row["ability_id"]
    for row in csv_rows(api, "pokemon_abilities_past"):
        if int(row["generation_id"]) >= 8:
            past[row["pokemon_id"]].append(row)
    descriptions = {}
    for kind in entries:
        filename = "move_flavor_text" if kind == "moves" else "ability_flavor_text"
        for row in csv_rows(api, filename):
            if row["language_id"] in {"9", "12"} and row["version_group_id"] in {"20", "25", "32"}:
                field = "move_id" if kind == "moves" else "ability_id"
                descriptions[kind, row[field], row["version_group_id"], row["language_id"]] = " ".join(row["flavor_text"].split())

    relations = defaultdict(lambda: defaultdict(lambda: defaultdict(set)))

    def add(kind, entry, game, key, label):
        if not entry:
            return
        if entry not in entries[kind]:
            raise ValueError(f"Unknown {kind} id: {entry}")
        relations[kind, entry][game][key].add(label)

    def add_csv_moves(group, source, game, key):
        for row in learnsets[group, source]:
            entry = names["moves"].get(row["move_id"])
            method = row["pokemon_move_method_id"]
            if method == "1":
                level = int(row["level"])
                label = f"Lv. {level}" if level else "进化时"
            elif method == "4":
                numbers = machines[group, row["move_id"]]
                if numbers:
                    for number in sorted(numbers):
                        label = "招式记录" if number.startswith("TR") else "招式学习器"
                        add("moves", entry, game, key, f"{label} {number}")
                    continue
                label = "招式学习器" if game == "sv" else METHODS[method]
            else:
                label = METHODS[method]
            add("moves", entry, game, key, label)

    for key, species in records.items():
        source = pokemon_id(species)
        for game, (group, generation, game_ids) in VERSIONS.items():
            available = set(species["storableIn"]) | set(species["obtainableIn"])
            if not (available & game_ids or any(
                set(form.get("games") or ()) & game_ids for form in species.get("formMethods", [])
            )):
                continue
            add_csv_moves(group, source, game, key)
            if not learnsets[group, source] and (species["isGmax"] or species["isCosmeticForm"]):
                base = records.get(species.get("baseSpecies"), {})
                add_csv_moves(group, pokemon_id(base), game, key)

            if slots.get(source):
                current = slots[source].copy()
                # Each past record is valid through the stated generation.
                for row in sorted(past[source], key=lambda item: int(item["generation_id"]), reverse=True):
                    if int(row["generation_id"]) >= generation:
                        current[int(row["slot"])] = row["ability_id"]
                abilities = {i: names["abilities"].get(aid) for i, aid in current.items()}
            else:
                abilities = {i: species.get(slot) for i, slot in enumerate(SLOTS, 1)}
            for slot, ability in abilities.items():
                add("abilities", ability, game, key, "隐藏特性（梦特）" if slot == 3 else "普通特性")

    for game in VERSIONS:
        add("moves", "behemothblade", game, "zacian-crowned", "携带腐朽的剑，铁头在战斗中变为此招")
        add("moves", "behemothbash", game, "zamazenta-crowned", "携带腐朽的盾，铁头在战斗中变为此招")

    champ_records = {}
    for key in roster["pokemon"]:
        path = champions / "pokemon" / f"{key}.json"
        champ_records[key] = overrides(records[key], read(path)) if path.exists() else records[key]
    champ_moves = set(roster["moves"])
    unusable = {key for key, mod in champ_move_mods.items() if mod.get("usable") is False}
    champ_abilities = set(roster["abilities"])
    unverified = []

    def champion_moves(species):
        if "learnset" in species:
            return species["learnset"]
        return [names["moves"].get(row["move_id"]) for row in learnsets["32", pokemon_id(species)]]

    for key, species in champ_records.items():
        moves = champion_moves(species)
        # Mega and cosmetic forms can use their original form's trained moves.
        if not moves and (species["isMega"] or species["isCosmeticForm"] or species["isFemaleForm"]):
            for parent in species["baseForms"] or [species.get("baseSpecies")]:
                if parent in champ_records:
                    moves = champion_moves(champ_records[parent])
                    if moves:
                        break
        if not moves:
            unverified.append(key)
        for move in moves:
            if move in champ_moves and move not in unusable:
                add("moves", move, "champions", key, "对战训练")
        for slot in SLOTS:
            ability = species.get(slot)
            if ability in champ_abilities:
                label = ("战斗形态特性" if species["isBattleOnlyForm"] or species["isMega"]
                         else "隐藏特性位" if slot == "abilityHidden" else "普通特性位")
                add("abilities", ability, "champions", key, label)

    detail = {}
    catalog = []
    for kind, kind_entries in entries.items():
        chs = read(pc / f"i18n/chs/{kind}.json")
        eng = read(pc / f"i18n/eng/{kind}.json")
        champ_text = read(champions / f"i18n/chs/{kind}.json")
        champ_eng = read(champions / f"i18n/eng/{kind}.json")
        for entry, record in kind_entries.items():
            games = relations.get((kind, entry), {})
            aid = record_id(record) or api_ids[kind].get(entry)
            text = {}
            for game, group in (("sv", "25"), ("swsh", "20"), ("champions", "32")):
                # Prefer descriptions specific to the selected game.
                primary = champ_text.get(entry, {}).get("desc") if game == "champions" else None
                secondary = champ_eng.get(entry, {}).get("desc") if game == "champions" else None
                description = (primary or descriptions.get((kind, aid, group, "12"))
                               or secondary or descriptions.get((kind, aid, group, "9")))
                if not description and game == "sv":
                    description = {
                        "behemothblade": "变身为巨剑挥斩对手。苍响的剑之王形态会将铁头替换为这一招。",
                        "behemothbash": "用巨大的盾撞击对手。藏玛然特的盾之王形态会将铁头替换为这一招。",
                    }.get(entry)
                if game in games and not description:
                    description = chs.get(entry, {}).get("desc") or eng.get(entry, {}).get("desc")
                if description and game == "champions" and entry not in (
                    champ_moves - unusable if kind == "moves" else champ_abilities
                ):
                    description = None
                if description:
                    text[game] = compact(" ".join(description.split()))
            if not games and not text:
                continue
            identifier = ("m:" if kind == "moves" else "a:") + entry
            en = eng.get(entry, {}).get("name") or record.get("psName", entry)
            catalog.append({"id": identifier, "name": chs.get(entry, {}).get("name") or en,
                            "en": en, "games": list(dict.fromkeys([*text, *games]))})
            by_game = {}
            for game, rows in games.items():
                by_game[game] = []
                for key, labels in sorted(rows.items(), key=lambda row: (records[row[0]]["dexNum"], row[0])):
                    if key not in pokemon:
                        species = records[key]
                        zh = pokemon_text.get(key, {})
                        name = zh.get("name") or pokemon_en.get(key, {}).get("name", key)
                        if zh.get("formName") in {"雌性", "雄性"} and "(" not in name:
                            name += f"（{zh['formName']}）"
                        pokemon[key] = [species["dexNum"], name]
                    ordered = sorted(labels, key=lambda label: (0, int(label[4:])) if label.startswith("Lv. ") else (1, label))
                    by_game[game].append([key, " · ".join(ordered)])
            facts = {}
            for game in games:
                if kind == "abilities":
                    facts[game] = ability_facts(entry, game, ability_details.get(entry))
                else:
                    move = dex_moves.get(game, dex_moves["sv"]).get(entry, {})
                    if game == "champions":
                        battle_record = overrides(record, champ_move_mods.get(entry, {}))
                        flags = set(battle_record.get("classification", []))
                        flags |= {flag for source, flag in (("sound_based", "sound"), ("ball_bomb", "bullet"))
                                  if source in flags}
                    else:
                        battle_record = {
                            "type": move.get("type", "").lower(),
                            "category": move.get("category", "").lower(),
                            "power": move.get("basePower"), "accuracy": move.get("accuracy"),
                            "pp": move.get("pp"), "priority": move.get("priority"),
                        }
                        flags = set(move.get("flags", {}))
                    facts[game] = move_facts(entry, game, battle_record, move, flags, roster)
            detail[identifier] = {"descriptions": text, "facts": facts, "pokemon": by_game}

    output = ROOT / "public/assets/battle-lookup"
    output.mkdir(exist_ok=True)
    write(output / "index.json", {"catalog": catalog, "pokemon": pokemon})
    buckets = defaultdict(dict)
    for identifier, value in detail.items():
        buckets[identifier[:3].replace(":", "-")][identifier] = value
    for bucket, contents in buckets.items():
        # A line per entity makes updated records visible in Git diffs.
        rows = [json.dumps(key) + ":" + json.dumps(value, ensure_ascii=False, separators=(",", ":"))
                for key, value in contents.items()]
        (output / f"{bucket}.json").write_text("{\n" + ",\n".join(rows) + "\n}\n", encoding="utf-8")
    counts = Counter(game for entry in detail.values() for game in entry["pokemon"])
    print(f"{len(catalog)} entries, {len(pokemon)} Pokémon/forms, entries with Pokémon by game: {dict(counts)}")
    print(f"Champions roster records without a verified moveset: {', '.join(unverified) or 'none'}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pokeapi_csv", type=Path, help=f"PokeAPI data/v2/csv at {POKEAPI_REV}")
    parser.add_argument("pokepc_data", type=Path, help=f"Data directory of @pokepc/dataset@{POKEPC_VERSION}")
    parser.add_argument("dex_json", type=Path, help="Versioned moves exported by scripts/introduction/export-pvp-dex.mjs")
    args = parser.parse_args()
    build(args.pokeapi_csv, args.pokepc_data, read(args.dex_json))
