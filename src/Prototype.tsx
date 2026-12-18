import { useEffect, useMemo, useState } from "react";
import { pinyin } from "pinyin-pro";
import PokemonIntroduction from "./PokemonIntroduction";
import BattleLookup from "./BattleLookup";
import SwordLocations from "./SwordLocations";
import { GuidesLanding, RestrictedSparringGuide } from "./Guides";

type TypeKey =
  | "normal"
  | "fire"
  | "water"
  | "electric"
  | "grass"
  | "ice"
  | "fighting"
  | "poison"
  | "ground"
  | "flying"
  | "psychic"
  | "bug"
  | "rock"
  | "ghost"
  | "dragon"
  | "dark"
  | "steel"
  | "fairy";

type Pokemon = {
  id: number;
  key: string;
  display: string;
  types: TypeKey[];
};

type EffectRow = {
  title: string;
  note: string;
  multiplier: number;
  className: string;
};

type SelectionSource = "search" | "type" | null;
type Perspective = "defense" | "offense" | "introduction" | "locations" | "guides" | "battle";

const TYPES: Array<{ key: TypeKey; label: string }> = [
  { key: "normal", label: "普通" },
  { key: "fire", label: "火" },
  { key: "water", label: "水" },
  { key: "electric", label: "电" },
  { key: "grass", label: "草" },
  { key: "ice", label: "冰" },
  { key: "fighting", label: "格斗" },
  { key: "poison", label: "毒" },
  { key: "ground", label: "地面" },
  { key: "flying", label: "飞行" },
  { key: "psychic", label: "超能力" },
  { key: "bug", label: "虫" },
  { key: "rock", label: "岩石" },
  { key: "ghost", label: "幽灵" },
  { key: "dragon", label: "龙" },
  { key: "dark", label: "恶" },
  { key: "steel", label: "钢" },
  { key: "fairy", label: "妖精" },
];

const TYPE_BY_KEY = Object.fromEntries(TYPES.map((type) => [type.key, type])) as Record<
  TypeKey,
  (typeof TYPES)[number]
>;

const MATCHUPS: Record<TypeKey, { strong: TypeKey[]; weak: TypeKey[]; zero: TypeKey[] }> = {
  normal: { strong: [], weak: ["rock", "steel"], zero: ["ghost"] },
  fire: { strong: ["grass", "ice", "bug", "steel"], weak: ["fire", "water", "rock", "dragon"], zero: [] },
  water: { strong: ["fire", "ground", "rock"], weak: ["water", "grass", "dragon"], zero: [] },
  electric: { strong: ["water", "flying"], weak: ["electric", "grass", "dragon"], zero: ["ground"] },
  grass: { strong: ["water", "ground", "rock"], weak: ["fire", "grass", "poison", "flying", "bug", "dragon", "steel"], zero: [] },
  ice: { strong: ["grass", "ground", "flying", "dragon"], weak: ["fire", "water", "ice", "steel"], zero: [] },
  fighting: { strong: ["normal", "ice", "rock", "dark", "steel"], weak: ["poison", "flying", "psychic", "bug", "fairy"], zero: ["ghost"] },
  poison: { strong: ["grass", "fairy"], weak: ["poison", "ground", "rock", "ghost"], zero: ["steel"] },
  ground: { strong: ["fire", "electric", "poison", "rock", "steel"], weak: ["grass", "bug"], zero: ["flying"] },
  flying: { strong: ["grass", "fighting", "bug"], weak: ["electric", "rock", "steel"], zero: [] },
  psychic: { strong: ["fighting", "poison"], weak: ["psychic", "steel"], zero: ["dark"] },
  bug: { strong: ["grass", "psychic", "dark"], weak: ["fire", "fighting", "poison", "flying", "ghost", "steel", "fairy"], zero: [] },
  rock: { strong: ["fire", "ice", "flying", "bug"], weak: ["fighting", "ground", "steel"], zero: [] },
  ghost: { strong: ["psychic", "ghost"], weak: ["dark"], zero: ["normal"] },
  dragon: { strong: ["dragon"], weak: ["steel"], zero: ["fairy"] },
  dark: { strong: ["psychic", "ghost"], weak: ["fighting", "dark", "fairy"], zero: [] },
  steel: { strong: ["ice", "rock", "fairy"], weak: ["fire", "water", "electric", "steel"], zero: [] },
  fairy: { strong: ["fighting", "dragon", "dark"], weak: ["fire", "poison", "steel"], zero: [] },
};

const EFFECT_ROWS: EffectRow[] = [
  { title: "最优选择", note: "4×伤害", multiplier: 4, className: "best" },
  { title: "有效选择", note: "2×伤害", multiplier: 2, className: "effective" },
  { title: "普通效果", note: "1×伤害", multiplier: 1, className: "normal" },
  { title: "不推荐", note: "½×或¼×", multiplier: 0.5, className: "poor" },
  { title: "完全无效", note: "0×伤害", multiplier: 0, className: "immune" },
];

const OFFENSE_EFFECT_ROWS: EffectRow[] = [
  { title: "效果绝佳", note: "2×伤害", multiplier: 2, className: "effective" },
  { title: "普通效果", note: "1×伤害", multiplier: 1, className: "normal" },
  { title: "效果不佳", note: "½×伤害", multiplier: 0.5, className: "poor" },
  { title: "完全无效", note: "0×伤害", multiplier: 0, className: "immune" },
];

const SEARCH_ALIASES: Record<string, string[]> = {
  妙蛙花: ["蒜头王八"],
  喷火龙: ["老喷"],
  水箭龟: ["水龟"],
  皮卡丘: ["皮神"],
  卡比兽: ["胖子"],
  快龙: ["肥大"],
  班基拉斯: ["老班", "沙暴班"],
  烈咬陆鲨: ["地龙"],
  路卡利欧: ["路狗"],
  甲贺忍蛙: ["忍蛙", "智蛙"],
  谢米: ["草刺猬"],
  达克莱伊: ["噩梦神"],
  阿尔宙斯: ["创世神", "羊驼"],
  土地云: ["土猫"],
  龙卷云: ["风神"],
  雷电云: ["雷神"],
  炽焰咆哮虎: ["火猫"],
  苍响: ["剑狗"],
  藏玛然特: ["盾狗"],
};

function normalizeSearchText(value: string) {
  return value.toLocaleLowerCase("zh-CN").replace(/[^\p{L}\p{N}]/gu, "");
}

function pinyinTerms(value: string) {
  const syllables = pinyin(value, { toneType: "none", type: "array" })
    .map((item) => normalizeSearchText(item))
    .filter(Boolean);
  return [syllables.join(""), syllables.map((item) => item[0]).join(""), ...syllables].filter(Boolean);
}

function pinyinSortKey(value: string) {
  return pinyin(value, { toneType: "none", type: "array" })
    .map((item) => normalizeSearchText(item))
    .filter(Boolean)
    .join("");
}

function searchTerms(item: Pokemon) {
  const aliases = Object.entries(SEARCH_ALIASES)
    .filter(([name]) => item.display === name || item.display.startsWith(`${name}（`))
    .flatMap(([, values]) => values);
  const terms = [
    normalizeSearchText(item.display),
    normalizeSearchText(item.key),
    ...pinyinTerms(item.display),
    ...aliases.flatMap((alias) => [normalizeSearchText(alias), ...pinyinTerms(alias)]),
  ];
  return [...new Set(terms.filter(Boolean))];
}

function typeIcon(type: TypeKey) {
  return `${import.meta.env.BASE_URL}assets/types/${type}.svg`;
}

function pokemonSprite(item: Pokemon) {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${item.id}.png`;
}

function pokemonValue(item: Pokemon) {
  return `${item.id}:${item.key}`;
}

function damageMultiplier(attack: TypeKey, defenders: TypeKey[]) {
  return defenders.reduce((value, defender) => {
    const rule = MATCHUPS[attack];
    if (rule.zero.includes(defender)) return 0;
    if (rule.strong.includes(defender)) return value * 2;
    if (rule.weak.includes(defender)) return value * 0.5;
    return value;
  }, 1);
}

function formatMultiplier(value: number) {
  if (value === 0.5) return "½×";
  if (value === 0.25) return "¼×";
  return `${value}×`;
}

function TypeBadge({ type, compact = false }: { type: TypeKey; compact?: boolean }) {
  return (
    <span className={`type-badge${compact ? " is-compact" : ""}`}>
      <img src={typeIcon(type)} alt="" draggable={false} />
      <span>{TYPE_BY_KEY[type].label}</span>
    </span>
  );
}

export default function Prototype() {
  return window.location.pathname.replace(/\/$/, "").endsWith("/guides/restricted-sparring")
    ? <RestrictedSparringGuide /> : <PokemonTool />;
}
function PokemonTool() {
  const [perspective, setPerspective] = useState<Perspective>(() => {
    const tab = new URLSearchParams(window.location.search).get("tab");
    return tab === "guides" || tab === "battle" ? tab : "defense";
  });
  const [visitedBattle, setVisitedBattle] = useState(perspective === "battle");
  const [profileKey, setProfileKey] = useState("charizard");
  const [visitedIntroduction, setVisitedIntroduction] = useState(false);
  const [visitedLocations, setVisitedLocations] = useState(false);
  const [selectedAttackType, setSelectedAttackType] = useState<TypeKey>("fire");
  const [pokemon, setPokemon] = useState<Pokemon[]>([]);
  const [query, setQuery] = useState("喷火龙");
  const [focused, setFocused] = useState(false);
  const [selectedPokemon, setSelectedPokemon] = useState<Pokemon | null>(null);
  const [selectionSource, setSelectionSource] = useState<SelectionSource>("search");
  const [selectedTypes, setSelectedTypes] = useState<TypeKey[]>(["fire", "flying"]);

  useEffect(() => {
    let cancelled = false;
    document.title = "宝可梦双属性克制速查器";

    fetch(`${import.meta.env.BASE_URL}assets/pokemon-data.js`)
      .then((response) => response.text())
      .then((text) => JSON.parse(text.replace(/^window\.POKEMON_DATA\s*=\s*/, "").replace(/;\s*$/, "")) as Pokemon[])
      .then((data) => {
        if (cancelled) return;
        setPokemon(data);
        const charizard = data.find((item) => item.display === "喷火龙" && item.types.join("/") === "fire/flying");
        if (charizard) setSelectedPokemon(charizard);
      })
      .catch(() => setPokemon([]));

    return () => {
      cancelled = true;
    };
  }, []);

  const searchIndex = useMemo(
    () => pokemon.map((item) => ({ item, terms: searchTerms(item) })),
    [pokemon],
  );

  const suggestions = useMemo(() => {
    const keyword = normalizeSearchText(query.trim());
    if (!keyword) return [];
    return searchIndex
      .map(({ item, terms }) => {
        const exact = terms.some((term) => term === keyword);
        const prefix = terms.some((term) => term.startsWith(keyword));
        const contains = terms.some((term) => term.includes(keyword));
        return { item, score: exact ? 0 : prefix ? 1 : contains ? 2 : 99 };
      })
      .filter((result) => result.score < 99)
      .sort((left, right) => left.score - right.score || left.item.display.length - right.item.display.length || left.item.id - right.item.id)
      .slice(0, 30);
  }, [query, searchIndex]);

  const defenseResults = useMemo(
    () =>
      TYPES.map((type, order) => ({
        ...type,
        order,
        multiplier: damageMultiplier(type.key, selectedTypes),
      })),
    [selectedTypes],
  );

  const offenseResults = useMemo(
    () => TYPES.map((type, order) => ({
        ...type,
        order,
        multiplier: damageMultiplier(selectedAttackType, [type.key]),
      })),
    [selectedAttackType],
  );

  const pokemonByPinyin = useMemo(
    () => [...pokemon].sort((left, right) =>
      pinyinSortKey(left.display).localeCompare(pinyinSortKey(right.display), "en") ||
      left.display.localeCompare(right.display, "zh-CN") ||
      left.id - right.id,
    ),
    [pokemon],
  );

  const matchingPokemon = useMemo(() => {
    if (selectionSource === "search" && selectedPokemon) return [selectedPokemon];
    return pokemonByPinyin.filter((item) => selectedTypes.every((type) => item.types.includes(type)));
  }, [pokemonByPinyin, selectedPokemon, selectedTypes, selectionSource]);

  const activePokemonName = selectedPokemon?.display ??
    (selectionSource === "search" && query.trim()
      ? query.trim()
      : perspective === "defense" ? "自定义对手" : "自定义我方");

  const choosePokemon = (item: Pokemon) => {
    setSelectedPokemon(item);
    setSelectedTypes(item.types.slice(0, 2));
    setQuery(item.display);
    setFocused(false);
    setSelectionSource("search");
  };

  const toggleType = (type: TypeKey) => {
    if (perspective === "offense") {
      setSelectedAttackType(type);
      return;
    }

    setFocused(false);
    setSelectedPokemon(null);
    setSelectionSource(null);
    setQuery("");
    setSelectedTypes((current) => {
      if (current.includes(type)) return current.length === 1 ? current : current.filter((item) => item !== type);
      if (current.length < 2) return [...current, type];
      return [current[1], type];
    });
  };

  return (
    <div className="site-page">
      <main className="pokemon-tool" aria-label="宝可梦双属性克制速查器">
        <header className="app-header">
          <div>
            <p className="eyebrow">对战工具</p>
            <h1>属性克制速查</h1>
          </div>
          <span className="generation-tag">18属性</span>
        </header>

        <section className="perspective-switch" aria-label="选择查询视角">
          <button
            type="button"
            className={perspective === "defense" ? "is-active" : ""}
            aria-pressed={perspective === "defense"}
            onClick={() => setPerspective("defense")}
          >
            <strong>对手是谁</strong>
            <span>看什么属性克制它</span>
          </button>
          <button
            type="button"
            className={perspective === "offense" ? "is-active" : ""}
            aria-pressed={perspective === "offense"}
            onClick={() => setPerspective("offense")}
          >
            <strong>我方是谁</strong>
            <span>看它能克制什么属性</span>
          </button>
          <button type="button" className={perspective === "introduction" ? "is-active" : ""} aria-pressed={perspective === "introduction"} onClick={() => { setVisitedIntroduction(true); setPerspective("introduction"); }}><strong>宝可梦介绍</strong><span>图鉴、获取与对战配置</span></button>
          <button type="button" className={perspective === "locations" ? "is-active" : ""} aria-pressed={perspective === "locations"} onClick={() => { setVisitedLocations(true); setPerspective("locations"); }}><strong>按剑版地点查</strong><span>天气、概率与捕捉地点</span></button>
          <button type="button" className={perspective === "guides" ? "is-active" : ""} aria-pressed={perspective === "guides"} onClick={() => setPerspective("guides")}><strong>攻略</strong><span>通关队伍与对战指南</span></button>
          <button type="button" className={perspective === "battle" ? "is-active" : ""} aria-pressed={perspective === "battle"} onClick={() => { setVisitedBattle(true); setPerspective("battle"); }}><strong>特型和技能介绍</strong><span>查特性、招式与学习等级</span></button>
        </section>

        <div hidden={perspective !== "battle"}>{visitedBattle && <BattleLookup />}</div>
        <div hidden={perspective !== "guides"}><GuidesLanding /></div>
        <div hidden={perspective !== "locations"}>{visitedLocations && <SwordLocations onPokemon={(key) => { setProfileKey(key); setVisitedIntroduction(true); setPerspective("introduction"); window.scrollTo({ top: 0 }); }} />}</div>
        <div hidden={perspective !== "introduction"}>{visitedIntroduction && <PokemonIntroduction initialKey={profileKey} />}</div>
        <div hidden={perspective === "introduction" || perspective === "locations" || perspective === "guides"}>
        {perspective === "defense" ? (
          <section className="search-section" aria-labelledby="search-title">
            <div className="section-heading">
              <div>
                <h2 id="search-title">对手是谁？</h2>
                <p>支持中文、拼音、首字母和常见昵称</p>
              </div>
            </div>

            <div className="search-box-wrap">
              <span className="search-icon" aria-hidden="true" />
              <input
                className="pokemon-search"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setSelectedPokemon(null);
                  setSelectionSource(null);
                }}
                onFocus={(event) => {
                  setFocused(true);
                  event.currentTarget.select();
                }}
                onBlur={() => {
                  window.setTimeout(() => {
                    setFocused(false);
                  }, 120);
                }}
                placeholder="如：耿鬼 / genggui / gg"
                autoComplete="off"
                aria-label="搜索宝可梦名称"
                data-testid="pokemon-search"
              />
              {query && (
                <button
                  className="clear-search"
                  type="button"
                  aria-label="清空搜索"
                  onClick={() => {
                    setQuery("");
                    setSelectedPokemon(null);
                    setSelectionSource(null);
                  }}
                >
                  ×
                </button>
              )}

              {focused && query.trim() && (
                <div className="suggestion-panel" role="listbox" aria-label="宝可梦联想结果">
                  {suggestions.length > 0 ? (
                    suggestions.map(({ item }) => (
                      <button
                        type="button"
                        className="suggestion-item"
                        key={`${item.id}-${item.key}`}
                        role="option"
                        onPointerDown={(event) => event.preventDefault()}
                        onClick={() => choosePokemon(item)}
                      >
                        <span className="suggestion-name">{item.display}</span>
                        <span className="suggestion-types">
                          {item.types.map((type) => (
                            <TypeBadge key={type} type={type} compact />
                          ))}
                        </span>
                      </button>
                    ))
                  ) : (
                    <p className="no-suggestion">没有匹配结果，可直接选择属性</p>
                  )}
                </div>
              )}
            </div>
          </section>
        ) : (
          <section className="section-heading offense-heading" aria-labelledby="move-type-title">
            <div>
              <h2 id="move-type-title">招式是什么属性？</h2>
              <p>单选一个招式属性，查看它能克制哪些属性</p>
            </div>
          </section>
        )}

        <div className="or-divider">
          <span>{perspective === "defense" ? "或者直接选 1–2 个属性" : "选择 1 个招式属性"}</span>
        </div>

        <section className="type-picker" aria-label={perspective === "defense" ? "选择对手属性" : "选择招式属性"}>
          {TYPES.map((type) => {
            const selected = perspective === "defense"
              ? selectedTypes.includes(type.key)
              : selectedAttackType === type.key;
            return (
              <button
                key={type.key}
                type="button"
                className={`type-option${selected ? " is-selected" : ""}`}
                aria-pressed={selected}
                onClick={() => toggleType(type.key)}
              >
                <img src={typeIcon(type.key)} alt="" draggable={false} />
                <span>{type.label}</span>
              </button>
            );
          })}
        </section>

        {perspective === "defense" ? (
          <section className="target-summary" aria-live="polite" data-testid="target-summary">
            <div className="target-overview">
              <div className="target-identity">
                <p className="summary-label">当前对手</p>
                <div className="target-name-row">
                  <strong>{activePokemonName}</strong>
                  {selectedPokemon && (
                    <img
                      className="pokemon-sprite"
                      src={pokemonSprite(selectedPokemon)}
                      alt={`${selectedPokemon.display}像素图`}
                      onError={(event) => { event.currentTarget.hidden = true; }}
                    />
                  )}
                </div>
              </div>
              <div className="summary-types">
                {selectedTypes.map((type) => <TypeBadge key={type} type={type} />)}
              </div>
            </div>
            <label className="opponent-picker">
              <span>{selectionSource === "search" ? (selectedPokemon ? "已由顶部搜索锁定" : "正在加载顶部搜索结果") : `选择符合属性的宝可梦（${matchingPokemon.length}）`}</span>
              <select
                value={selectedPokemon ? pokemonValue(selectedPokemon) : ""}
                disabled={selectionSource === "search" && !selectedPokemon}
                onChange={(event) => {
                  const item = matchingPokemon.find((candidate) => pokemonValue(candidate) === event.target.value) ?? null;
                  setSelectedPokemon(item);
                  setSelectionSource(item ? "type" : null);
                }}
                aria-label="选择符合当前属性的对手宝可梦"
                data-testid="opponent-picker"
              >
                {!selectedPokemon && <option value="">{selectionSource === "search" ? "正在加载…" : "请选择宝可梦"}</option>}
                {matchingPokemon.map((item) => (
                  <option key={pokemonValue(item)} value={pokemonValue(item)}>{item.display}</option>
                ))}
              </select>
            </label>
          </section>
        ) : (
          <section className="target-summary move-summary" aria-live="polite" data-testid="target-summary">
            <div className="target-overview">
              <div className="target-identity">
                <p className="summary-label">当前招式属性</p>
                <div className="target-name-row">
                  <strong>{TYPE_BY_KEY[selectedAttackType].label}属性招式</strong>
                </div>
              </div>
              <div className="summary-types">
                <TypeBadge type={selectedAttackType} />
              </div>
            </div>
          </section>
        )}

        <section className="effect-card" aria-label="克制结果" data-testid="effect-results">
          <div className="result-title-row">
            <div>
              <p className="eyebrow">{perspective === "defense" ? "推荐攻击属性" : "招式攻击效果"}</p>
              <h2>{perspective === "defense" ? "防守方克制结果" : `${TYPE_BY_KEY[selectedAttackType].label}属性招式克制结果`}</h2>
            </div>
            <span>{perspective === "defense" ? "攻击属性 → 当前属性" : "招式属性 → 防守属性"}</span>
          </div>

          {perspective === "defense" ? EFFECT_ROWS.map((row) => {
            const members = defenseResults.filter((item) =>
              row.multiplier === 0.5
                ? item.multiplier === 0.5 || item.multiplier === 0.25
                : item.multiplier === row.multiplier,
            );

            return <EffectResultRow key={row.title} row={row} members={members} />;
          }) : OFFENSE_EFFECT_ROWS.map((row) => (
            <EffectResultRow
              key={row.title}
              row={row}
              members={offenseResults.filter((item) => item.multiplier === row.multiplier)}
            />
          ))}
        </section>

        <p className="helper-note">
          {perspective === "defense"
            ? "双属性倍率会相乘：两个弱点叠加为 4×，弱点与抗性抵消为 1×。"
            : "属性相克由招式属性决定：效果绝佳为 2×，效果不佳为 ½×，无效为 0×。"}
        </p>
        </div>
      </main>
    </div>
  );
}

function EffectResultRow({
  row,
  members,
}: {
  row: EffectRow;
  members: Array<{ key: TypeKey; label: string; multiplier: number }>;
}) {
  return (
    <div className={`effect-row ${row.className}`}>
      <div className="effect-label">
        <strong>{row.title}</strong>
        <span>{row.note}</span>
      </div>
      <div className="effect-types">
        {members.length ? members.map((item) => (
          <span className="result-chip" key={item.key}>
            <img src={typeIcon(item.key)} alt="" draggable={false} />
            <span>{item.label}</span>
            <b>{formatMultiplier(item.multiplier)}</b>
          </span>
        )) : <span className="empty-row">—</span>}
      </div>
    </div>
  );
}
