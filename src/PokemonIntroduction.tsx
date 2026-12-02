import { useEffect, useMemo, useRef, useState } from "react";
import { pinyin } from "pinyin-pro";
import "./introduction.css";
import translations from "./introduction-translations.zh.json";
import dlcLocations from "./dlc-locations.json";
const swordDlcPlaces = new Set(dlcLocations);
function isDlcEncounter(encounter: Encounter) {
  return (
    swordDlcPlaces.has(encounter.place.split(" (")[0]) ||
    ["铠之孤岛", "王冠雪原", "北上乡", "蓝莓学园生态巨蛋"].includes(
      encounter.region,
    ) ||
    encounter.place.startsWith("第零区 Underdepths")
  );
}
const translateIntro = (text: string) =>
  (translations as Record<string, string>)[text] ?? text;
import CaptureTable, { type CaptureRow } from "./CaptureTable";

type Entry = {
  key: string;
  id: number;
  dex: number;
  name: string;
  types: string[];
};
type Choice = {
  name: string;
  nameZh: string;
  percentage?: number;
  effectZh?: string;
  detail?: string;
  detailZh?: string;
  detailsZh?: string[];
  kind?: string;
  statUp?: string;
  statDown?: string;
  type?: string;
  category?: string;
  power?: number;
  accuracy?: number;
  pp?: number;
  priority?: number;
  critStage?: number | null;
  critNote?: string | null;
  hits?: Array<string | null>;
};
type PvpMode = {
  label: string;
  month: string;
  moves: Array<{ ref: string; percentage: number }>;
  items: Array<{ ref: string; percentage: number }>;
  abilities?: Choice[];
  natures?: Choice[];
};
type PvpData = Record<string, PvpMode>;
type PvpCatalog = {
  choices: Record<string, Choice>;
  available: string[];
  profiles: Record<
    string,
    {
      source: string;
      types: string[];
      stats: Record<string, number> | null;
      abilities?: Choice[];
    }
  >;
};
let supplementCatalog: Promise<PvpCatalog> | undefined;
const pvpCache = new Map<string, PvpData>();
const choiceId = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "");
function loadSupplementCatalog() {
  return (supplementCatalog ??= fetch(
    `${import.meta.env.BASE_URL}assets/pvp-catalog.json`,
  )
    .then((r) => {
      if (!r.ok) throw Error("recommendations");
      return r.json();
    })
    .catch((e) => {
      supplementCatalog = undefined;
      throw e;
    }));
}
function AbilityKind({ kind = "普通特性" }: { kind?: string }) {
  const hidden = kind.includes("梦特") || kind.includes("隐藏");
  return (
    <span
      className={`dex-small-tag dex-ability-kind ${hidden ? "is-hidden" : "is-normal"}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        width="16"
        height="16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      >
        {hidden ? (
          <>
            <path d="M19 15a8 8 0 0 1-10-10 8 8 0 1 0 10 10Z" />
            <path d="m17 3 1 3 3 1-3 1-1 3-1-3-3-1 3-1Z" />
          </>
        ) : (
          <>
            <path d="m12 2 8 4v6c0 5-8 10-8 10S4 17 4 12V6Z" />
            <path d="m8 12 3 3 5-6" />
          </>
        )}
      </svg>
      {kind}
    </span>
  );
}
function MoveDetails({ move, metadata }: { move: Choice; metadata?: Choice }) {
  const lines = (move.detailsZh ?? metadata?.detailsZh ?? []).map((line) =>
    line.startsWith("招式优先度为") && move.priority != null
      ? `招式优先度为 ${move.priority > 0 ? "+" : ""}${move.priority}，在相同优先度内通常再比较速度。`
      : line,
  );
  const effect =
    move.effectZh && move.effectZh !== "--"
      ? move.effectZh
      : "按招式威力造成伤害。";
  return (
    <details className="dex-move-details">
      <summary>详细介绍</summary>
      {Array.from(new Set([effect, ...lines])).map((line) => (
        <p key={line}>{line}</p>
      ))}
    </details>
  );
}
type Encounter = {
  place: string;
  region: string;
  method: string;
  levels: string | null;
  rates: string[];
  weights: string[];
  condition: string;
  times: string[];
  afterStoryLevel?: string;
  stars?: string;
  source: string;
};
type Evolution = {
  key: string | null;
  name: string;
  stage: number;
  branch: number;
  condition: string;
  form: string;
  id: number;
};
type Mode = {
  rank: number | null;
  abilities: Choice[];
  items: Choice[];
  moves: Choice[];
  natures: Choice[];
};
type RecordData = Entry & {
  form: string | null;
  stats: Record<string, number> | null;
  male: number | null;
  sexNote?: string | null;
  genderless: boolean;
  abilities: Choice[];
  evolution: Evolution[];
  evolutionNote?: string;
  visa: Record<string, boolean | null>;
  encounters: Record<string, Encounter[]>;
  relatives: Record<
    string,
    Array<{ name: string; key: string | null; encounters: Encounter[] }>
  >;
  modes: Record<string, Mode>;
  parentStats: boolean;
  battleName: string | null;
  battle: { generatedAt: string; season: string; regulation: string };
  sourceDate: string;
  source: string;
  formWarning: string | null;
};
const BASE = `${import.meta.env.BASE_URL}assets/introduction/`;
const CACHE = new Map<string, RecordData>();
const SECTIONS = [
  "基础信息",
  "性别比例",
  "特性 / 梦特",
  "推荐道具",
  "推荐招式",
  "版本签证",
  "获取地点",
  "单打 / 双打",
  "推荐性格",
];
const STAT_LABELS: Record<string, string> = {
  hp: "HP",
  atk: "攻击",
  def: "防御",
  spa: "特攻",
  spd: "特防",
  spe: "速度",
};
const TYPE_ZH: Record<string, string> = {
  normal: "普通",
  fire: "火",
  water: "水",
  electric: "电",
  grass: "草",
  ice: "冰",
  fighting: "格斗",
  poison: "毒",
  ground: "地面",
  flying: "飞行",
  psychic: "超能力",
  bug: "虫",
  rock: "岩石",
  ghost: "幽灵",
  dragon: "龙",
  dark: "恶",
  steel: "钢",
  fairy: "妖精",
};
const CATEGORY: Record<string, string> = {
  Physical: "物理 · 攻击",
  Special: "特殊 · 特攻",
  Status: "变化",
};
const ALIASES: Record<string, string> = {
  老喷: "喷火龙",
  皮神: "皮卡丘",
  地龙: "烈咬陆鲨",
  肥大: "快龙",
  火猫: "炽焰咆哮虎",
  老班: "班基拉斯",
  土猫: "土地云",
  忍蛙: "甲贺忍蛙",
  蒜头王八: "妙蛙花",
};
function normalize(s: string) {
  return s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}
function percentage(value: number | undefined) {
  return value == null ? "暂无采用率" : `${value.toFixed(1)}% 采用率`;
}
function TypePill({ type }: { type: string }) {
  return (
    <span className={`dex-type dex-type-${type.toLowerCase()}`}>
      <img
        src={`${import.meta.env.BASE_URL}assets/types/${type.toLowerCase()}.svg`}
        alt=""
      />
      {TYPE_ZH[type.toLowerCase()] ?? type}
    </span>
  );
}
function Section({
  index,
  children,
}: {
  index: number;
  children: React.ReactNode;
}) {
  return (
    <section
      className="dex-section"
      id={`dex-${index + 1}`}
      aria-labelledby={`dex-heading-${index + 1}`}
    >
      <header className="dex-section-head">
        <span>{String(index + 1).padStart(2, "0")}</span>
        <h2 id={`dex-heading-${index + 1}`}>{SECTIONS[index]}</h2>
        <a href="#dex-top" aria-label="返回介绍顶部">
          ↑
        </a>
      </header>
      {children}
    </section>
  );
}
function Empty({ children }: { children: React.ReactNode }) {
  return <p className="dex-empty">{children}</p>;
}
function ChoiceCards({ rows, kind }: { rows: Choice[]; kind: string }) {
  if (!rows.length) return <Empty>暂无{kind}推荐。</Empty>;
  return (
    <div className="dex-choice-grid">
      {rows.map((x, i) => (
        <article className="dex-choice" key={x.name}>
          <div className="dex-choice-title">
            <h3>
              <small>{String(i + 1).padStart(2, "0")}</small>
              {x.nameZh || x.name}
            </h3>
            <b>{percentage(x.percentage)}</b>
          </div>
          <p>
            {x.effectZh && x.effectZh !== "--"
              ? x.effectZh
              : x.detail || "暂无额外效果。"}
          </p>
        </article>
      ))}
    </div>
  );
}
function EncounterList({ rows }: { rows: Encounter[] }) {
  const groups = new Map<string, Encounter[]>();
  for (const x of rows) {
    const list = groups.get(x.place) ?? [];
    list.push(x);
    groups.set(x.place, list);
  }
  const unique = (a: string[]) => Array.from(new Set(a.filter(Boolean)));
  const tableRows = [...groups].map(([name, items]): CaptureRow => ({
    id: name,
    name: translateIntro(name),
    tags: items.some(isDlcEncounter) ? ["DLC"] : [],
    probabilities: unique(
      items.flatMap((x) => [
        ...x.rates.map(translateIntro),
        ...x.weights.map((w) => "权重：" + translateIntro(w)),
      ]),
    ),
    levels: unique(items.map((x) => x.levels ?? "")),
    methods: unique(
      items.map((x) =>
        x.method.startsWith("明雷")
          ? "明雷"
          : x.method.startsWith("暗雷")
            ? "暗雷"
            : translateIntro(x.method),
      ),
    ),
    weathers: unique(
      items
        .flatMap((x) =>
          x.rates
            .filter((r) =>
              /晴天|阴天|雨天|雷雨|下雪|暴风雪|日照强烈|沙尘暴|雾天/.test(r),
            )
            .map((r) => r.split("：")[0]),
        )
        .concat(items.flatMap((x) => x.times.map(translateIntro))),
    ),
    notes: unique(
      items.flatMap((x) => [
        translateIntro(x.condition),
        translateIntro(x.region),
        x.afterStoryLevel ? "完成归乡之路后等级：" + x.afterStoryLevel : "",
        x.stars ? x.stars + " 星" : "",
      ]),
    ),
    details: unique(
      items.map((x) =>
        [
          translateIntro(x.region),
          translateIntro(x.method),
          x.levels ? "Lv. " + x.levels : "等级未收录",
          ...x.rates.map(translateIntro),
          ...x.weights.map((w) => "生成数据：" + translateIntro(w)),
          translateIntro(x.condition),
          ...x.times.map(translateIntro),
          x.stars ? x.stars + " 星" : "",
        ]
          .filter(Boolean)
          .join(" · "),
      ),
    ),
  }));
  return <CaptureTable rows={tableRows} showNotes showHint={false} />;
}

export default function PokemonIntroduction({
  initialKey = "charizard",
}: {
  initialKey?: string;
}) {
  const [catalog, setCatalog] = useState<Entry[]>([]);
  const [query, setQuery] = useState("喷火龙");
  const [key, setKey] = useState(initialKey);
  const [data, setData] = useState<RecordData | null>(null);
  const [error, setError] = useState("");
  const [pvpCatalog, setPvpCatalog] = useState<PvpCatalog | null>(null);
  const [pvp, setPvp] = useState<{ key: string; data: PvpData } | null>(null);
  const [pvpStatus, setPvpStatus] = useState("loading");
  const [retry, setRetry] = useState(0);
  const [focused, setFocused] = useState(false);
  const [mode, setMode] = useState("single");
  const [nature, setNature] = useState<Choice | null>(null);
  const [active, setActive] = useState(0);
  const searchRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    setKey(initialKey);
  }, [initialKey]);
  useEffect(() => {
    const control = new AbortController();
    fetch(BASE + "index.json", { signal: control.signal })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((d) => setCatalog(d.pokemon))
      .catch((e) => {
        if (e.name !== "AbortError") setError("图鉴目录加载失败，请重试。");
      });
    return () => control.abort();
  }, [retry]);
  useEffect(() => {
    let stopped = false;
    const control = new AbortController();
    setError("");
    setData(null);
    setNature(null);
    if (CACHE.has(key)) {
      setData(CACHE.get(key)!);
      setQuery(CACHE.get(key)!.name);
      return;
    }
    fetch(BASE + encodeURIComponent(key) + ".json", { signal: control.signal })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((d) => {
        CACHE.set(key, d);
        if (!stopped) {
          setData(d);
          setQuery(d.name);
        }
      })
      .catch((e) => {
        if (e.name !== "AbortError" && !stopped)
          setError("这只宝可梦的资料暂时加载失败，请重试。");
      });
    return () => {
      stopped = true;
      control.abort();
    };
  }, [key, retry]);
  useEffect(() => {
    if (!data) return;
    let stopped = false;
    setPvpStatus("loading");
    loadSupplementCatalog()
      .then(async (bundle) => {
        if (stopped) return;
        setPvpCatalog(bundle);
        let extra: PvpData = {};
        if (bundle.available.includes(data.key)) {
          if (pvpCache.has(data.key)) extra = pvpCache.get(data.key)!;
          else {
            const response = await fetch(
              `${import.meta.env.BASE_URL}assets/pvp/${encodeURIComponent(data.key)}.json`,
            );
            if (!response.ok) throw Error("recommendations");
            extra = await response.json();
            pvpCache.set(data.key, extra);
          }
        }
        if (!stopped) {
          setPvp({ key: data.key, data: extra });
          setPvpStatus("ready");
        }
      })
      .catch(() => {
        if (!stopped) setPvpStatus("error");
      });
    return () => {
      stopped = true;
    };
  }, [data, retry]);
  const indexed = useMemo(
    () =>
      catalog.map((x) => {
        const py = pinyin(x.name, { toneType: "none", type: "array" });
        return {
          item: x,
          terms: [
            normalize(x.name),
            normalize(x.key),
            normalize(py.join("")),
            normalize(py.map((s) => s[0]).join("")),
            ...py.map(normalize),
            String(x.dex),
          ],
        };
      }),
    [catalog],
  );
  const matches = useMemo(() => {
    const q = normalize(ALIASES[query] ?? query);
    if (!q) return catalog;
    return indexed
      .map((x) => ({
        ...x,
        score: x.terms.includes(q)
          ? 0
          : x.terms.some((t) => t.startsWith(q))
            ? 1
            : x.terms.some((t) => t.includes(q))
              ? 2
              : 99,
      }))
      .filter((x) => x.score < 99)
      .sort((a, b) => a.score - b.score || a.item.id - b.item.id)
      .map((x) => x.item);
  }, [catalog, indexed, query]);
  const choose = (x: Entry) => {
    setKey(x.key);
    setQuery(x.name);
    setFocused(false);
    setActive(0);
  };
  const m = data?.modes[mode];
  const historical = pvp?.key === data?.key ? pvp?.data[mode] : undefined;
  const resolveChoices = (
    rows: Array<{ ref: string; percentage: number }> = [],
  ) =>
    rows.flatMap((row) => {
      const value = pvpCatalog?.choices[row.ref];
      return value ? [{ ...value, percentage: row.percentage }] : [];
    });
  const mainlineMoves = resolveChoices(historical?.moves);
  const recommendedMoves = mainlineMoves.length
    ? mainlineMoves
    : (m?.moves ?? []);
  const mainlineItems = resolveChoices(historical?.items);
  const recommendedItems = mainlineItems.length
    ? mainlineItems
    : (m?.items ?? []);
  const profile = pvpCatalog?.profiles[data?.key ?? ""];
  const displayTypes = profile?.types ?? data?.types ?? [];
  const displayStats = profile?.stats ?? data?.stats;
  const displayAbilities = profile?.abilities ?? data?.abilities ?? [];
  const recommendationAbilities = historical?.abilities?.length
    ? historical.abilities
    : m?.abilities;
  const recommendedNatures = historical?.natures?.length
    ? historical.natures
    : (m?.natures ?? []);
  const historicalTag = historical ? (
    <span className="dex-history-tag">
      {historical.label} · {historical.month}
    </span>
  ) : null;
  const recommendationEmpty =
    pvpStatus === "loading"
      ? "正在加载推荐…"
      : pvpStatus === "error"
        ? "推荐加载失败"
        : "暂无招式推荐。";
  const sectionsReady = !!data && !!pvpCatalog;
  return (
    <div className="pokemon-introduction" id="dex-top">
      <div className="dex-search-section">
        <div className="section-heading">
          <div>
            <h2>认识一只宝可梦</h2>
            <p>搜索名称、拼音、首字母、昵称或图鉴编号，点选查看</p>
          </div>
          <span className="dex-catalog-count">
            {catalog.length || "…"} 个物种 / 形态
          </span>
        </div>
        <div className="search-box-wrap">
          <span className="search-icon" aria-hidden="true" />
          <input
            ref={searchRef}
            className="pokemon-search"
            aria-label="搜索介绍宝可梦"
            role="combobox"
            aria-expanded={focused}
            aria-controls="dex-suggestions"
            aria-activedescendant={
              focused && matches[active] ? `dex-option-${active}` : undefined
            }
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setFocused(true);
              setActive(0);
            }}
            onFocus={() => {
              setFocused(true);
              searchRef.current?.select();
            }}
            onBlur={() => {
              // Match the opponent search: mobile WebViews may blur before click.
              window.setTimeout(() => setFocused(false), 120);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") setFocused(false);
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setFocused(true);
                setActive((a) => Math.min(a + 1, matches.length - 1));
              }
              if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((a) => Math.max(0, a - 1));
              }
              if (e.key === "Enter" && matches[active]) {
                e.preventDefault();
                choose(matches[active]);
              }
            }}
            placeholder="例如：喷火龙 / penhuolong / 老喷"
            autoComplete="off"
          />
          <button
            className="clear-search"
            aria-label="清空介绍搜索"
            onClick={() => {
              setQuery("");
              setFocused(true);
              searchRef.current?.focus();
            }}
          >
            ×
          </button>
          {focused && (
            <div
              className="suggestion-panel dex-suggestions"
              id="dex-suggestions"
              role="listbox"
              aria-label="介绍宝可梦搜索结果"
            >
              {matches.map((x, i) => (
                <button
                  id={`dex-option-${i}`}
                  type="button"
                  role="option"
                  aria-selected={i === active}
                  className={`suggestion-item ${i === active ? "is-keyboard-active" : ""}`}
                  key={x.key}
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => choose(x)}
                >
                  <span>
                    {x.name}
                    <small>#{String(x.dex).padStart(4, "0")}</small>
                  </span>
                  <span className="suggestion-types">
                    {(pvpCatalog?.profiles[x.key]?.types ?? x.types).map(
                      (t) => (
                        <TypePill key={t} type={t} />
                      ),
                    )}
                  </span>
                </button>
              ))}
              {!matches.length && (
                <Empty>没有匹配结果，试试中文名称或编号。</Empty>
              )}
            </div>
          )}
        </div>
      </div>
      {error || (pvpStatus === "error" && !pvpCatalog) ? (
        <div className="dex-error" role="alert">
          {error || "资料加载失败，请重试。"}
          <button onClick={() => setRetry((r) => r + 1)}>重试</button>
        </div>
      ) : !sectionsReady ? (
        <p className="dex-loading" role="status">
          正在加载宝可梦资料…
        </p>
      ) : (
        data && (
          <>
            <nav className="dex-anchor-nav" aria-label="宝可梦介绍章节导航">
              {SECTIONS.map((s, i) => (
                <a key={s} href={`#dex-${i + 1}`}>
                  <small>{i + 1}</small>
                  {s}
                </a>
              ))}
            </nav>
            <div className="dex-statistics-mode">
              <span>对战推荐</span>
              <div role="group" aria-label="介绍统计赛制">
                <button
                  aria-pressed={mode === "single"}
                  onClick={() => setMode("single")}
                >
                  单打
                </button>
                <button
                  aria-pressed={mode === "double"}
                  onClick={() => setMode("double")}
                >
                  双打
                </button>
              </div>
            </div>
            {data.parentStats && !historical && (
              <p className="dex-notice">
                当前形态的配置比例属于{data.battleName}
                本体物种整体；不是该形态的独立采用率或排名。
              </p>
            )}
            <Section index={0}>
              <div className="dex-hero">
                <div className="dex-sprite-stage">
                  <img
                    src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${data.id}.png`}
                    alt={`${data.name}像素贴图`}
                    onError={(e) => {
                      e.currentTarget.hidden = true;
                    }}
                  />
                  <span>#{String(data.dex).padStart(4, "0")}</span>
                </div>
                <div>
                  <p className="eyebrow">宝可梦图鉴</p>
                  <h2>{data.name}</h2>
                  <div className="dex-type-row">
                    {displayTypes.map((t) => (
                      <TypePill key={t} type={t} />
                    ))}
                  </div>
                </div>
              </div>
              {data.formWarning && <Empty>{data.formWarning}</Empty>}
              <h3 className="dex-subtitle">50 级能力值</h3>
              <p className="dex-caption">
                计算基准：等级 50、个体值 31、努力值 0；
                {nature ? `${nature.nameZh}性格` : "中性性格"}
                。实际培养数值会随性格和配点变化，不是伤害计算。
              </p>
              {displayStats ? (
                <div className="dex-stats">
                  {Object.entries(STAT_LABELS).map(([stat, label]) => {
                    const base = displayStats![stat];
                    const factor =
                      nature?.statUp === label
                        ? 1.1
                        : nature?.statDown === label
                          ? 0.9
                          : 1;
                    const value =
                      stat === "hp"
                        ? base === 1
                          ? 1
                          : Math.floor((2 * base + 31) * 0.5) + 60
                        : Math.floor(
                            (Math.floor((2 * base + 31) * 0.5) + 5) * factor,
                          );
                    return (
                      <div key={stat}>
                        <span>{label}</span>
                        <strong>{value}</strong>
                        <small>种族值 {base}</small>
                        <i
                          style={{
                            width: `${Math.min((base / 180) * 100, 100)}%`,
                          }}
                        />
                      </div>
                    );
                  })}
                </div>
              ) : (
                <Empty>该形态的能力值暂无可靠数据。</Empty>
              )}
              <h3 className="dex-subtitle">进化链与条件</h3>
              {data.evolution.length ? (
                <div className="dex-evolution">
                  {Array.from(new Set(data.evolution.map((e) => e.stage))).map(
                    (stage) => (
                      <div className="dex-evolution-stage" key={stage}>
                        <span>第 {stage} 阶段</span>
                        {data.evolution
                          .filter((e) => e.stage === stage)
                          .map((e) => (
                            <article
                              className={
                                e.form === data.form ? "is-current" : ""
                              }
                              key={e.form}
                            >
                              <button
                                disabled={!e.key}
                                onClick={() => {
                                  const x = catalog.find(
                                    (x) => x.key === e.key,
                                  );
                                  if (x) choose(x);
                                }}
                              >
                                {translateIntro(e.name)}
                              </button>
                              <p>{translateIntro(e.condition)}</p>
                            </article>
                          ))}
                      </div>
                    ),
                  )}
                </div>
              ) : (
                <Empty>没有收录进一步进化链。</Empty>
              )}
              {data.evolutionNote && (
                <p className="dex-caption">{data.evolutionNote}</p>
              )}
              <p className="dex-caption">
                同阶段卡片表示进化分支；特殊条件可能因游戏版本不同而变化。
              </p>
            </Section>
            <Section index={1}>
              {data.genderless ? (
                <div className="dex-gender-neutral">无性别</div>
              ) : data.male != null ? (
                <>
                  <div className="dex-gender-labels">
                    <strong>♀ 雌性 {100 - data.male}%</strong>
                    <strong>♂ 雄性 {data.male}%</strong>
                  </div>
                  <div className="dex-gender-bar">
                    <span style={{ width: `${100 - data.male}%` }} />
                    <span style={{ width: `${data.male}%` }} />
                  </div>
                  <p className="dex-caption">
                    野生个体的物种性别比例；特定赠送或剧情个体可能另有规则。
                    {data.sexNote}
                  </p>
                </>
              ) : (
                <Empty>性别比例尚未收录。</Empty>
              )}
            </Section>
            <Section index={2}>
              {historical?.abilities?.length ? historicalTag : null}
              <div className="dex-choice-grid">
                {displayAbilities.map((a) => {
                  const rate = recommendationAbilities?.find(
                    (x) => normalize(x.name) === normalize(a.name),
                  )?.percentage;
                  return (
                    <article className="dex-choice" key={a.name}>
                      <div className="dex-choice-title">
                        <h3>{a.nameZh}</h3>
                        <b>{percentage(rate)}</b>
                      </div>
                      <AbilityKind kind={a.kind} />
                      <p>{a.detailZh || a.effectZh}</p>
                      {a.detail && (
                        <details>
                          <summary>详细介绍</summary>
                          <p lang="zh-CN">{translateIntro(a.detail)}</p>
                        </details>
                      )}
                    </article>
                  );
                })}
              </div>
              {!displayAbilities.length && <Empty>该形态特性尚未匹配。</Empty>}
            </Section>
            <Section index={3}>
              {mainlineItems.length > 0 && historicalTag}
              {recommendedItems.length ? (
                <ChoiceCards rows={recommendedItems} kind="道具" />
              ) : (
                <Empty>
                  {pvpStatus === "loading" ? "正在加载推荐…" : "暂无道具推荐。"}
                </Empty>
              )}
            </Section>
            <Section index={4}>
              {mainlineMoves.length > 0 && historicalTag}

              <div className="dex-moves">
                {recommendedMoves.map((x, i) => {
                  const status = x.category === "Status";
                  const crit = status
                    ? "不适用"
                    : (x.critNote ??
                      (x.critStage == null
                        ? "未收录"
                        : ["约 4.17%", "12.5%", "50%", "100%"][
                            Math.min(x.critStage, 3)
                          ]));
                  return (
                    <article className="dex-move" key={x.name}>
                      <div className="dex-choice-title">
                        <h3>
                          <small>{i + 1}</small>
                          {x.nameZh || x.name}
                        </h3>
                        <b>{percentage(x.percentage)}</b>
                      </div>
                      <div className="dex-type-row">
                        {x.type && <TypePill type={x.type} />}
                        <span className="dex-small-tag">
                          {CATEGORY[x.category ?? ""] ?? "类型未收录"}
                        </span>
                      </div>
                      <p>
                        {x.effectZh && x.effectZh !== "--"
                          ? x.effectZh
                          : "造成伤害，无额外效果说明。"}
                      </p>
                      <dl className="dex-move-metrics">
                        <div>
                          <dt>威力</dt>
                          <dd>{status ? "—" : (x.power ?? "变化 / 未收录")}</dd>
                        </div>
                        <div>
                          <dt>PP</dt>
                          <dd>{x.pp ?? "未收录"}</dd>
                        </div>
                        <div>
                          <dt>命中</dt>
                          <dd>
                            {x.accuracy == null
                              ? "—（无通常命中数值）"
                              : `${x.accuracy}%`}
                          </dd>
                        </div>
                        <div>
                          <dt>优先度</dt>
                          <dd>
                            {x.priority == null
                              ? "未收录"
                              : x.priority > 0
                                ? `+${x.priority}`
                                : x.priority}
                          </dd>
                        </div>
                        <div>
                          <dt>要害率</dt>
                          <dd>{crit}</dd>
                        </div>
                        {x.hits?.[0] && (
                          <div>
                            <dt>攻击次数</dt>
                            <dd>
                              {x.hits[0]}
                              {x.hits[1] !== x.hits[0] ? `–${x.hits[1]}` : ""}
                            </dd>
                          </div>
                        )}
                      </dl>
                      <MoveDetails
                        move={x}
                        metadata={
                          pvpCatalog?.choices[`9:move:${choiceId(x.name)}`]
                        }
                      />
                    </article>
                  );
                })}
              </div>
              {!recommendedMoves.length && <Empty>{recommendationEmpty}</Empty>}
              {pvpStatus === "error" && (
                <button
                  className="dex-nature-button"
                  onClick={() => setRetry((n) => n + 1)}
                >
                  重试推荐
                </button>
              )}
            </Section>
            <Section index={5}>
              <div className="dex-visa-grid">
                {["sword", "violet"].map((v) => (
                  <article
                    className={`dex-visa ${data.visa[v] === false ? "is-unavailable" : ""}`}
                    key={v}
                  >
                    <span>
                      {v === "sword" ? "宝可梦 剑 / 盾" : "宝可梦 朱 / 紫"}
                    </span>
                    <strong>
                      {data.visa[v] === true
                        ? "有签证"
                        : data.visa[v] === false
                          ? "无签证"
                          : "该形态待核实"}
                    </strong>
                    <p>
                      {data.visa[v] === true
                        ? "支持该物种 / 已确认形态；是否能直接捕获请看获取地点。"
                        : data.visa[v] === false
                          ? "该物种或所选形态不支持传入这个版本。"
                          : "物种支持情况与特殊形态支持需分开核对。"}
                    </p>
                  </article>
                ))}
              </div>
            </Section>
            <Section index={6}>
              {(["sword", "violet"] as const).map((v) => (
                <div key={v} className="dex-capture-version">
                  <h3>{v === "sword" ? "剑版" : "紫版"}</h3>
                  <EncounterList rows={data.encounters[v] ?? []} />
                  {(data.relatives[v] ?? []).map((r) => (
                    <div key={r.name}>
                      <h4>{translateIntro(r.name)}（进化前）</h4>
                      <EncounterList rows={r.encounters} />
                    </div>
                  ))}
                </div>
              ))}
            </Section>
            <Section index={7}>
              <div className="dex-rank-grid">
                {["single", "double"].map((md) => (
                  <article key={md}>
                    <span>{md === "single" ? "单打" : "双打"} · 冠军</span>
                    <strong>
                      {data.modes[md]?.rank
                        ? `#${data.modes[md].rank}`
                        : "暂无排名"}
                    </strong>
                    <p>游戏内使用排名</p>
                  </article>
                ))}
              </div>
              <p className="dex-fit">
                {data.parentStats
                  ? "此处是本体物种整体排名，不能用于判断该形态独立的适用赛制。"
                  : data.modes.single?.rank && data.modes.double?.rank
                    ? data.modes.single.rank === data.modes.double.rank
                      ? "两个赛制排名相同，可分别参考对应配置。"
                      : `${data.modes.single.rank < data.modes.double.rank ? "单打" : "双打"}榜单名次更靠前，可优先查看对应配置。`
                    : data.modes.single?.rank
                      ? "当前只有单打排名，可参考单打配置。"
                      : data.modes.double?.rank
                        ? "当前只有双打排名，可参考双打配置。"
                        : "暂无单打 / 双打排名。"}
              </p>
            </Section>
            <Section index={8}>
              {historical?.natures?.length ? historicalTag : null}
              <div className="dex-choice-grid">
                {recommendedNatures.map((x, i) => (
                  <article className="dex-choice" key={x.name}>
                    <div className="dex-choice-title">
                      <h3>
                        <small>{i + 1}</small>
                        {x.nameZh}
                      </h3>
                      <b>{percentage(x.percentage)}</b>
                    </div>
                    <p>
                      {x.statUp
                        ? `${x.statUp} ×1.1 · ${x.statDown} ×0.9`
                        : "能力值不增不减"}
                    </p>
                    <button
                      className="dex-nature-button"
                      aria-pressed={nature?.name === x.name}
                      onClick={() => setNature(x)}
                    >
                      {nature?.name === x.name
                        ? "已应用到 50 级能力值"
                        : "应用到 50 级能力值"}
                    </button>
                  </article>
                ))}
              </div>
              {!recommendedNatures.length && <Empty>暂无性格推荐。</Empty>}
              {nature && (
                <button
                  className="dex-nature-reset"
                  onClick={() => setNature(null)}
                >
                  恢复中性性格基准
                </button>
              )}
            </Section>
          </>
        )
      )}
    </div>
  );
}
