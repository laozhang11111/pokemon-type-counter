"""Displayable, version-specific effects for the battle lookup generator."""
import re

PARALYSIS = {
    "sv": "速度减半，每次行动有 25% 的概率因麻痹无法行动。",
    "swsh": "速度减半，每次行动有 25% 的概率因麻痹无法行动。",
    "champions": "速度减半，每次行动有 12.5% 的概率因麻痹无法行动。",
}
SLEEP = {
    "sv": "通常无法行动 1–3 回合，从睡着后的第 2 至第 4 个行动回合等概率醒来。",
    "swsh": "通常无法行动 1–3 回合，从睡着后的第 2 至第 4 个行动回合等概率醒来。",
    "champions": "第 1 个行动回合一定睡着。第 2 个行动回合有 1/3 概率醒来，第 3 个行动回合一定醒来。",
}
FREEZE = {
    "sv": "通常每回合有 20% 的概率自然解冻。部分招式可提前解冻。",
    "swsh": "通常每回合有 20% 的概率自然解冻。部分招式可提前解冻。",
    "champions": "通常每回合有 25% 的概率自然解冻，第 3 回合必定解冻。",
}

STATS = {"atk": "攻击", "def": "防御", "spa": "特攻", "spd": "特防", "spe": "速度",
         "accuracy": "命中率", "evasion": "闪避率"}
STATUS = {"brn": "灼伤", "par": "麻痹", "psn": "中毒", "tox": "剧毒", "slp": "睡眠", "frz": "冰冻"}
TYPE_IMMUNITIES = {"normal": "幽灵属性", "fighting": "幽灵属性", "ghost": "普通属性",
                   "electric": "地面属性", "ground": "飞行属性", "poison": "钢属性",
                   "dragon": "妖精属性", "psychic": "恶属性"}
TYPE_NAMES = dict(zip(
    "normal fire water electric grass ice fighting poison ground flying psychic bug rock ghost dragon dark steel fairy".split(),
    "普通 火 水 电 草 冰 格斗 毒 地面 飞行 超能力 虫 岩石 幽灵 龙 恶 钢 妖精".split(),
))
CATEGORIES = {"physical": "物理", "special": "特殊", "status": "变化"}
ABILITY_IMMUNITIES = {
    "fire": {"flashfire": "引火", "wellbakedbody": "焦香之躯"},
    "water": {"waterabsorb": "储水", "stormdrain": "引水", "dryskin": "干燥皮肤"},
    "electric": {"voltabsorb": "蓄电", "lightningrod": "避雷针", "motordrive": "电气引擎"},
    "grass": {"sapsipper": "食草"},
    "ground": {"levitate": "飘浮", "eartheater": "食土"},
}
MAINLINE_8_ABILITIES = {"wellbakedbody", "eartheater"}

# Stable rules with nuances that can't be inferred from numeric fields alone.
ABILITY_RULES = {
    "intimidate": {
        "生效方式": "出场时使对手的攻击降低 1 级，双打时作用于两名相邻对手。",
        "免疫与例外": "替身，以及精神力、迟钝、我行我素、胆量等可免疫威吓。可防止攻击下降的效果也能挡住威吓。",
    },
    "static": {"生效方式": "被接触类招式命中时，有 30% 的概率使攻击者陷入麻痹。"},
    "speedboost": {"生效方式": "回合结束时速度提高 1 级。通常换上场的当回合不发动。"},
    "defiant": {"生效方式": "因对手的效果降低能力时，攻击提高 2 级。"},
    "competitive": {"生效方式": "因对手的效果降低能力时，特攻提高 2 级。"},
    "moxie": {"生效方式": "用攻击招式击倒宝可梦后，自己的攻击提高 1 级。"},
    "stamina": {"生效方式": "每次被攻击招式命中时，防御提高 1 级。连续攻击可多次触发。"},
    "waterabsorb": {"生效方式": "受到水属性招式时免疫该招式，回复最大 HP 的 1/4。"},
    "voltabsorb": {"生效方式": "受到电属性招式时免疫该招式，回复最大 HP 的 1/4。"},
    "flashfire": {"生效方式": "免疫火属性招式。受到火属性招式触发后，自己的火属性招式威力变为 1.5 倍。"},
    "stormdrain": {"生效方式": "吸引可被引导的单体水属性招式。受到水属性招式时免疫，并使自己的特攻提高 1 级。"},
    "lightningrod": {"生效方式": "吸引可被引导的单体电属性招式。受到电属性招式时免疫，并使自己的特攻提高 1 级。"},
    "motordrive": {"生效方式": "受到电属性招式时免疫，并使自己的速度提高 1 级。"},
    "sapsipper": {"生效方式": "受到草属性招式时免疫，并使自己的攻击提高 1 级。"},
    "wellbakedbody": {"生效方式": "受到火属性招式时免疫，并使自己的防御提高 2 级。"},
    "eartheater": {"生效方式": "受到地面属性招式时免疫，回复最大 HP 的 1/4。"},
    "magicbounce": {"生效方式": "反弹部分针对自己或己方的变化招式，例如挑衅、剧毒、寄生种子和撒菱。"},
    "bulletproof": {"生效方式": "免疫球和弹类招式，例如暗影球、气合弹和种子机关枪。"},
    "soundproof": {"生效方式": "免疫针对自身的声音类招式，例如巨声、虫鸣和灭亡之歌。"},
    "levitate": {"生效方式": "免疫通常的地面属性攻击，不受撒菱、毒菱和黏黏网影响。重力或使其落地的效果会改变这一点。"},
}
ABILITY_VARIANTS = {
    "healer": {
        "swsh": "回合结束时，有 30% 的概率治愈相邻同伴的异常状态。",
        "sv": "回合结束时，有 30% 的概率治愈相邻同伴的异常状态。",
        "champions": "回合结束时，有 50% 的概率治愈相邻同伴的异常状态。",
    },
    "unseenfist": {
        "swsh": "使用接触类招式时，可以穿过守住类招式并造成全额伤害。极巨防壁例外。",
        "sv": "使用接触类招式时，可以穿过守住类招式并造成全额伤害。",
        "champions": "接触类招式可穿过守住类招式，但只造成正常伤害的 25%。",
    },
    "toxicboost": {
        "swsh": "自身中毒或剧毒时，物理招式威力变为 1.5 倍。",
        "sv": "自身中毒或剧毒时，物理招式威力变为 1.5 倍。",
        "champions": "自身中毒或剧毒时，物理招式威力变为 2 倍。",
    },
    "intrepidsword": {
        "swsh": "每次出场时，攻击提高 1 级。",
        "sv": "每场战斗首次出场时，攻击提高 1 级。再次换入不会触发。",
    },
    "dauntlessshield": {
        "swsh": "每次出场时，防御提高 1 级。",
        "sv": "每场战斗首次出场时，防御提高 1 级。再次换入不会触发。",
    },
    "snowwarning": {
        "swsh": "出场时制造 5 回合冰雹，冰冷岩石延长至 8 回合。通常每回合扣除非冰属性宝可梦最大 HP 的 1/16。",
        "sv": "出场时制造 5 回合雪天，冰冷岩石延长至 8 回合。雪天不造成天气伤害，冰属性宝可梦的防御变为 1.5 倍。",
        "champions": "出场时制造 5 回合雪天。雪天不造成天气伤害，冰属性宝可梦的防御变为 1.5 倍。",
    },
}
for ability in ("protean", "libero"):
    ABILITY_VARIANTS[ability] = {
        "swsh": "在每次使用招式前，变为该招式的单一属性。",
        "sv": "在使用招式前，变为该招式的单一属性。每次上场只能触发 1 次。",
        "champions": "在使用招式前，变为该招式的单一属性。每次上场只能触发 1 次。",
    }

MOVE_RULES = {
    "tailwind": "己方场上宝可梦的速度变为 2 倍，持续 4 回合（含使用回合）。换上场的同伴同样受益。",
    "trickroom": "持续 5 回合（含使用回合）。在相同优先度内，通常由速度较慢者先行动。效果期间再次使用会提前结束。",
    "protect": "本回合挡住大部分针对自己的招式。连续成功使用守住类招式时，下一次成功率通常变为前一次的 1/3。佯攻等招式可突破保护。",
    "encore": "使目标接下来 3 回合只能选用上一次使用的招式。目标换下后解除。",
    "fakeout": "命中后有 100% 的概率使目标畏缩。",
    "firstimpression": "造成虫属性物理伤害。",
    "spore": "命中后使目标陷入睡眠。",
    "yawn": "使目标瞌睡。如果目标可以陷入睡眠，下一回合结束时会睡着。换下可解除瞌睡。",
    "followme": "本回合将对手可被引导的单体招式引到自己身上。不能引导全体招式。",
    "ragepowder": "本回合将对手可被引导的单体招式引到自己身上。草属性、防尘等免疫粉末的攻击者不受引导。",
    "pollenpuff": "对敌人造成虫属性特殊伤害。对同伴使用时不造成伤害，回复其最大 HP 的一半。",
    "clearsmog": "命中并造成伤害后，把目标的能力等级变化归零。",
    "haze": "将场上所有宝可梦的能力等级变化归零。",
    "taunt": "让目标在接下来的 3 回合内无法使用变化招式。目标换下后解除。",
    "substitute": "消耗最大 HP 的 1/4 制造替身，替身可吸收伤害并阻挡部分针对本体的招式。HP 不足时失败。",
    "growth": "攻击与特攻各提高 1 级。大晴天时改为各提高 2 级。",
    "bellydrum": "消耗最大 HP 的一半，将自己的攻击等级直接设为 +6。当前 HP 不足以支付时失败。",
}
MOVE_DAMAGE = {
    "superfang": "扣除目标当前 HP 的一半，向下取整，至少 1 点。",
    "naturesmadness": "扣除目标当前 HP 的一半，向下取整，至少 1 点。",
    "ruination": "扣除目标当前 HP 的一半，向下取整，至少 1 点。",
    "endeavor": "将目标的当前 HP 降至与使用者相同。如果目标 HP 不高于使用者，招式失败。",
    "foulplay": "伤害计算使用目标的攻击能力值和攻击等级。",
    "bodypress": "伤害计算使用自己的防御能力值和防御等级。",
    "psyshock": "使用自己的特攻和目标的防御计算伤害。",
    "psystrike": "使用自己的特攻和目标的防御计算伤害。",
    "secretsword": "使用自己的特攻和目标的防御计算伤害。",
    "electroball": "自己相对目标越快，威力越高。速度比低于 1 倍为 40，达到 1、2、3、4 倍时依次为 60、80、120、150。",
    "gyroball": "自己相对目标越慢，威力越高。威力为 1 + ⌊25 × 目标速度 ÷ 自己速度⌋，上限 150。",
    "acrobatics": "没有携带道具时，威力由 55 变为 110。",
    "storedpower": "每有 1 级正向能力变化，威力增加 20。基础威力为 20，负向等级不扣除。",
    "weatherball": "通常威力 50。有对应天气时威力变为 100，并变为对应属性。",
}
CHAMPION_EFFECT_FALLBACK = {"spore", "fakeout", "firstimpression", "tailwind", "trickroom", "protect", "growth", "bellydrum"}
SHARED_SECONDARIES = {"thunderbolt", "flamethrower", "icebeam", "shadowball",
                      "scald", "electroweb", "snarl", "swordsdance", "closecombat", "scaryface"}


CHAMPION_VARIANTS = {
    "rockslide": "有 20% 的概率使每个命中的目标畏缩。",
    "ironhead": "有 20% 的概率使目标畏缩。",
    "moonblast": "有 10% 的概率使目标的特攻降低 1 级。",
    "makeitrain": "命中后使自己的特攻降低 2 级。",
    "toxicthread": "使目标中毒，并使其速度降低 2 级。",
    "freezedry": "对水属性造成效果绝佳的伤害，不会令目标冰冻。",
    "direclaw": "有 30% 的概率追加异常状态，中毒、麻痹、睡眠各占 10%。",
}
EXTRA_RULES = {
    "saltcure": {
        "sv": "盐腌状态每回合扣除最大 HP 的 1/8。对水或钢属性改为 1/4。换下后解除。",
        "champions": "盐腌状态每回合扣除最大 HP 的 1/16。对水或钢属性改为 1/8。换下后解除。",
    },
    "ragefist": {
        "sv": "基础威力为 50，自身每受到一次攻击，威力增加 50，上限 350。换下后保留计数。",
        "champions": "基础威力为 50，自身每受到一次攻击，威力增加 50，上限 350。换下会重置计数。",
    },
    "milkdrink": {
        "sv": "回复自身最大 HP 的一半。",
        "champions": "可对自己或相邻同伴使用，回复目标最大 HP 的一半。",
    },
}

def compact(text):
    text = re.sub(r"(?<=[\u3400-\u9fff])\s+(?=[\u3400-\u9fff，。])", "", text)
    return re.sub(r"\s*(\d+)\s*阶", r" \1 级", text)


def stat_effect(boosts):
    groups = {}
    for key, stages in boosts.items():
        if key in STATS and stages:
            groups.setdefault(stages, []).append(STATS[key])
    return "，".join(
        "、".join(names) + ("各" if len(names) > 1 else "") +
        ("提高" if stages > 0 else "降低") + f" {abs(stages)} 级"
        for stages, names in groups.items()
    )


def mainline_effects(move):
    parts = []
    for effect, default_target in ((move, "自己" if move.get("target") == "self" else "目标"),
                                   *((secondary, "目标") for secondary in move.get("secondaries") or [])):
        effects = []
        for details, target in ((effect, default_target), (effect.get("self") or {}, "自己")):
            boosts = stat_effect(details.get("boosts") or {})
            status = STATUS.get(details.get("status"))
            volatile = {"flinch": "畏缩", "confusion": "混乱"}.get(details.get("volatileStatus"))
            if boosts:
                effects.append(f"使{target}的{boosts}")
            if status or volatile:
                effects.append(f"使{target}{'陷入' if volatile != '畏缩' else ''}{status or volatile}")
        if effects:
            chance = effect.get("chance")
            prefix = f"有 {chance}% 的概率" if chance is not None else ""
            parts.append(prefix + "，并".join(effects) + "。")
    return "".join(parts)


def ratio(pair):
    top, bottom = pair
    return f"{top}%" if bottom == 100 else f"{top}/{bottom}"


def ability_facts(key, game, detailed):
    if key in ABILITY_VARIANTS and game in ABILITY_VARIANTS[key]:
        return {"生效方式": ABILITY_VARIANTS[key][game]}
    if key in ABILITY_RULES:
        facts = ABILITY_RULES[key].copy()
        if key == "intimidate":
            facts["双打结算"] = (
                "两名对手的结果相同时同时结算。有唱反调等效果导致结果不同时分别结算。"
                if game == "champions" else "分别对两名对手结算。"
            )
        if key == "static":
            facts["陷入麻痹后"] = PARALYSIS[game]
        if key == "flashfire":
            facts["换下与变身"] = (
                "换下后增益解除。超级进化后仍可保留触发的火属性增益。"
                if game == "champions" else "换下后增益解除。"
            )
        return facts
    if game != "champions" and detailed:
        return {"生效方式": detailed.replace("；", "。")}
    return {}


def move_facts(key, game, record, move, flags, champion_roster):
    facts = {}
    category = record.get("category")
    type_id = record.get("type")
    if category in CATEGORIES and type_id in TYPE_NAMES:
        facts["招式属性"] = f"{TYPE_NAMES[type_id]} · {CATEGORIES[category]}"
    power = record.get("power")
    if power and not move.get("ohko"):
        facts["基础威力"] = str(power)
    accuracy = record.get("accuracy")
    if accuracy is not None:
        facts["命中率"] = "通常不进行命中判定" if accuracy is True or accuracy == 101 else f"{accuracy}%"
    if record.get("priority") is not None:
        facts["优先度"] = f'{record["priority"]:+d}'
    if record.get("pp"):
        facts["基础 PP"] = str(record["pp"])
    if game != "champions":
        targets = {
            "self": "自己", "normal": "一名相邻宝可梦", "adjacentFoe": "一名相邻对手",
            "adjacentAlly": "一名相邻同伴", "adjacentAllyOrSelf": "自己或一名相邻同伴",
            "allAdjacentFoes": "所有相邻对手", "allAdjacent": "所有其他相邻宝可梦（含同伴）",
            "allySide": "己方场地", "foeSide": "对方场地",
        }
        if move.get("target") in targets:
            facts["作用目标"] = targets[move["target"]]
    else:
        targets = {
            "self": "自己",
            "all_opponents": "所有相邻对手", "all_other": "所有其他相邻宝可梦（含同伴）",
        }
        if record.get("target") in targets:
            facts["作用目标"] = targets[record["target"]]

    if key in MOVE_DAMAGE and game != "champions":
        facts["伤害规则"] = MOVE_DAMAGE[key]
    elif game == "champions" and key in {"seismictoss", "nightshade"}:
        facts["伤害规则"] = "固定扣除目标 50 HP。"
    elif move.get("damage") == "level" and game != "champions":
        facts["伤害规则"] = "固定伤害，数值等于使用者的等级。"
    elif isinstance(move.get("damage"), int) and game != "champions":
        facts["伤害规则"] = f'固定扣除目标 {move["damage"]} HP。'
    elif move.get("ohko") and game != "champions":
        facts["伤害规则"] = "成功命中会使目标直接陷入濒死。实际命中条件见招式说明。"

    if game == "champions" and key in CHAMPION_VARIANTS:
        facts["生效方式"] = CHAMPION_VARIANTS[key]
    elif key in MOVE_RULES and (game != "champions" or key in CHAMPION_EFFECT_FALLBACK):
        facts["生效方式"] = MOVE_RULES[key]
    elif game != "champions" or key in SHARED_SECONDARIES:
        effect = mainline_effects(move)
        if effect:
            facts["生效方式"] = effect

    if key in EXTRA_RULES and game in EXTRA_RULES[key]:
        facts["生效方式"] = EXTRA_RULES[key][game]
    if key in {"fakeout", "firstimpression"}:
        facts["使用条件"] = (
            "仅在刚上场后的首个行动回合可选。之后若被再来一次等效果强制使用，会改为挣扎。"
            if game == "champions" else "仅在刚上场后的首个行动回合能成功。之后仍可选择，但招式会失败。"
        )

    if game == "champions":
        groups = {
            "par": {"thunderwave", "glare", "stunspore", "nuzzle", "thunderbolt", "thunder", "discharge",
                    "spark", "thunderpunch", "lick", "bodyslam", "forcepalm", "direclaw"},
            "slp": {"spore", "sleeppowder", "hypnosis", "sing", "lovelykiss", "darkvoid", "yawn", "direclaw"},
            "frz": {"icebeam", "blizzard", "icepunch", "powdersnow"},
        }
        statuses = {status for status, keys in groups.items() if key in keys}
    else:
        statuses = {effect.get("status") for effect in (move, *(move.get("secondaries") or []))}
        if key == "freezedry":
            facts["生效方式"] = "对水属性造成效果绝佳的伤害，并有 10% 的概率使目标冰冻。"
    if "par" in statuses:
        facts["陷入麻痹后"] = PARALYSIS[game]
    if "slp" in statuses or key == "yawn":
        facts["陷入睡眠后"] = SLEEP[game]
    if "frz" in statuses:
        facts["陷入冰冻后"] = FREEZE[game]

    if game != "champions":
        if move.get("willCrit"):
            facts["击中要害"] = "通常必定击中要害。战斗盔甲等可阻止要害的效果例外。"
        elif move.get("critRatio", 1) > 1:
            facts["击中要害"] = f'招式的要害等级提高 {move["critRatio"] - 1} 级。'
        if move.get("multihit"):
            hits = move["multihit"]
            facts["连击次数"] = "–".join(map(str, hits)) if isinstance(hits, list) else str(hits)
        if move.get("drain"):
            facts["吸取回复"] = f'回复造成伤害的 {ratio(move["drain"])}。'
        if move.get("recoil"):
            facts["反作用力"] = f'通常受到所造成伤害的 {ratio(move["recoil"])}。'
        if move.get("heal") and key not in EXTRA_RULES:
            facts["回复量"] = f'回复目标最大 HP 的 {ratio(move["heal"])}。'

    immunities = []
    ignore = move.get("ignoreImmunity") and key != "futuresight"
    if (category in {"physical", "special"} or key == "thunderwave") and type_id != "stellar":
        if key not in {"struggle", "thousandarrows"} and (
            not ignore or isinstance(ignore, dict) and not ignore.get(type_id.title())
        ):
            target = TYPE_IMMUNITIES.get(type_id)
            if target:
                immunities.append(target)
        for ability, name in ABILITY_IMMUNITIES.get(type_id, {}).items():
            if game == "champions" and ability not in champion_roster["abilities"]:
                continue
            if game == "swsh" and ability in MAINLINE_8_ABILITIES:
                continue
            if key not in {"thousandarrows", "struggle"}:
                immunities.append(f"{name}特性")
    if "powder" in flags:
        immunities += ["草属性", "防尘特性"]
        if game != "champions" or "safetygoggles" in champion_roster["items"]:
            immunities += ["防尘护目镜"]
    if "sound" in flags:
        immunities += ["隔音特性"]
    if "bullet" in flags:
        immunities += ["防弹特性"]
    if key in {"spore", "sleeppowder", "hypnosis", "sing", "lovelykiss", "darkvoid", "yawn"}:
        for ability, name in (("insomnia", "不眠"), ("vitalspirit", "干劲"), ("sweetveil", "甜幕")):
            if game != "champions" or ability in champion_roster["abilities"]:
                immunities.append(f"{name}特性防止睡眠")
        immunities.append("电气场地或薄雾场地可防止着地目标入睡")
    if key in {"fakeout", "rockslide", "ironhead", "airslash"}:
        immunities.append("精神力特性免疫畏缩")
    if key == "fakeout":
        immunities.append("精神场地可挡住对着地对手的先制攻击")
    if key in {"thunderwave", "nuzzle", "glare", "stunspore"}:
        immunities += ["电属性免疫麻痹"]
    if key == "willowisp":
        immunities += ["火属性免疫灼伤"]
        for ability, name in (("waterveil", "水幕"), ("waterbubble", "水泡")):
            if game != "champions" or ability in champion_roster["abilities"]:
                immunities.append(f"{name}特性")
    if key in {"toxic", "poisongas", "poisonpowder"}:
        immunities += ["毒、钢属性通常免疫中毒（腐蚀特性等有例外）"]
    if immunities:
        facts["常见免疫"] = "、".join(immunities) + "。"
    return facts
