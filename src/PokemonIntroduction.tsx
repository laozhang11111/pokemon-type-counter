import { useEffect, useMemo, useRef, useState } from "react";
import { pinyin } from "pinyin-pro";
import "./introduction.css";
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
  return value == null ? "未公开采用率" : `${value.toFixed(1)}% 采用率`;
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
  if (!rows.length)
    return <Empty>该赛制没有公开{kind}数据，暂不生成推荐。</Empty>;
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
              : x.detail || "来源未提供额外效果说明。"}
          </p>
        </article>
      ))}
    </div>
  );
}
function EncounterList({ rows }: { rows: Encounter[] }) {
  const [filter, setFilter] = useState("");
  const displayed = rows.filter((x) =>
    normalize(x.place + x.region + x.method + x.condition).includes(
      normalize(filter),
    ),
  );
  const groups = new Map<string, Encounter[]>();
  for (const x of displayed) {
    const list = groups.get(x.place) ?? [];
    list.push(x);
    groups.set(x.place, list);
  }
  const unique = (a: string[]) => Array.from(new Set(a.filter(Boolean)));
  const tableRows = [...groups].map(
    ([name, items]): CaptureRow => ({
      name,
      probabilities: unique(
        items.flatMap((x) => [
          ...x.rates,
          ...x.weights.map((w) => "权重：" + w),
        ]),
      ),
      levels: unique(items.map((x) => x.levels ?? "")),
      methods: unique(
        items.map((x) =>
          x.method.startsWith("明雷")
            ? "明雷"
            : x.method.startsWith("暗雷")
              ? "暗雷"
              : x.method,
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
          .concat(items.flatMap((x) => x.times)),
      ),
      notes: unique(
        items.flatMap((x) => [
          x.condition,
          x.region,
          x.afterStoryLevel ? "完成归乡之路后等级：" + x.afterStoryLevel : "",
          x.stars ? x.stars + " 星" : "",
        ]),
      ),
      details: unique(
        items.map((x) =>
          [
            x.region,
            x.method,
            x.levels ? "Lv. " + x.levels : "等级未收录",
            ...x.rates,
            ...x.weights.map((w) => "生成数据：" + w),
            x.condition,
            ...x.times,
            x.stars ? x.stars + " 星" : "",
          ]
            .filter(Boolean)
            .join(" · "),
        ),
      ),
    }),
  );
  return (
    <>
      <label className="dex-location-filter">
        筛选地点 / 遭遇方式
        <input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="例如：逆鳞湖 / 暗雷 / 赠送"
        />
      </label>
      <p className="dex-caption">
        共 {tableRows.length} 个地点，汇总 {displayed.length} 条 / 全部{" "}
        {rows.length}{" "}
        条。地点名称保留来源中的具体子区域。生成权重不等于出现百分比。
      </p>
      {tableRows.length ? (
        <CaptureTable key={filter} rows={tableRows} showNotes />
      ) : (
        <Empty>没有匹配的地点。</Empty>
      )}
    </>
  );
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
  const [retry, setRetry] = useState(0);
  const [focused, setFocused] = useState(false);
  const [mode, setMode] = useState("single");
  const [version, setVersion] = useState("sword");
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
    setVersion("sword");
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
  const sectionsReady = !!data;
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
            onBlur={() => setFocused(false)}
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
                    {x.types.map((t) => (
                      <TypePill key={t} type={t} />
                    ))}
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
      {error ? (
        <div className="dex-error" role="alert">
          {error}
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
              <span>冠军配置统计</span>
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
              <p>
                {data.battle.season} · {data.battle.regulation} ·{" "}
                {new Date(data.battle.generatedAt).toLocaleDateString("zh-CN")}{" "}
                快照
              </p>
            </div>
            {data.parentStats && (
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
                  <p className="eyebrow">POKÉMON PROFILE</p>
                  <h2>{data.name}</h2>
                  <p className="dex-english">{data.key}</p>
                  <div className="dex-type-row">
                    {data.types.map((t) => (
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
              {data.stats ? (
                <div className="dex-stats">
                  {Object.entries(STAT_LABELS).map(([stat, label]) => {
                    const base = data.stats![stat];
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
                                {e.name}
                              </button>
                              <p>{e.condition}</p>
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
              <p className="dex-caption">
                全部普通特性与隐藏特性。采用率来自冠军
                {mode === "single" ? "单打" : "双打"}公开配置；未公开不等于 0%。
              </p>
              <div className="dex-choice-grid">
                {data.abilities.map((a) => {
                  const rate = m?.abilities?.find(
                    (x) => normalize(x.name) === normalize(a.name),
                  )?.percentage;
                  return (
                    <article className="dex-choice" key={a.name}>
                      <div className="dex-choice-title">
                        <h3>{a.nameZh}</h3>
                        <b>{percentage(rate)}</b>
                      </div>
                      <span className="dex-small-tag">{a.kind}</span>
                      <p>{a.detailZh || a.effectZh}</p>
                      {a.detailZh && a.effectZh && (
                        <p className="dex-caption">游戏说明：{a.effectZh}</p>
                      )}
                      {a.detail && (
                        <details>
                          <summary>详细机制（来源英文原文）</summary>
                          <p lang="en">{a.detail}</p>
                        </details>
                      )}
                    </article>
                  );
                })}
              </div>
              {!data.abilities.length && <Empty>该形态特性尚未匹配。</Empty>}
            </Section>
            <Section index={3}>
              <p className="dex-caption">
                按{mode === "single" ? "单打" : "双打"}
                道具采用率排序，展示来源公开的全部项目。
              </p>
              <ChoiceCards rows={m?.items ?? []} kind="道具" />
            </Section>
            <Section index={4}>
              <p className="dex-caption">
                按{mode === "single" ? "单打" : "双打"}
                招式采用率排序。威力不是实际伤害；PP
                沿用冠军站数据。要害率按无额外修正的通常规则展示。
              </p>
              <div className="dex-moves">
                {(m?.moves ?? []).map((x, i) => {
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
                    </article>
                  );
                })}
              </div>
              {!m?.moves?.length && (
                <Empty>该赛制没有公开招式配置，暂不生成推荐。</Empty>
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
              <p className="dex-caption">
                含 DLC 与 HOME
                支持范围；“有签证”不代表本版本能在野外捕获。名单核对日期：
                {data.sourceDate}。
              </p>
            </Section>
            <Section index={6}>
              <div
                className="dex-version-switch"
                role="group"
                aria-label="获取版本"
              >
                <button
                  aria-pressed={version === "sword"}
                  onClick={() => setVersion("sword")}
                >
                  剑版
                </button>
                <button
                  aria-pressed={version === "violet"}
                  onClick={() => setVersion("violet")}
                >
                  紫版
                </button>
              </div>
              <p className="dex-caption">
                严格按所选版本筛选，包含
                DLC。天气百分比是相应天气下的出现率；团体战星级比例属于对应巢穴池。活动数据不保证当前仍开放。
              </p>
              {data.visa[version] === false ? (
                <Empty>
                  这个版本不支持所选宝可梦 / 形态，无法在本版本获取。
                </Empty>
              ) : (
                <>
                  {data.encounters[version]?.length ? (
                    <EncounterList
                      key={`${key}-${version}`}
                      rows={data.encounters[version]}
                    />
                  ) : (
                    <Empty>
                      未收录直接捕获 /
                      赠送地点，可核对下方进化前成员或通过交换、HOME 传入。
                    </Empty>
                  )}
                  {data.relatives[version]?.length > 0 && (
                    <details className="dex-relatives">
                      <summary>
                        进化前成员的获取地点（{data.relatives[version].length}{" "}
                        个成员）
                      </summary>
                      {data.relatives[version].map((r) => (
                        <div key={r.name}>
                          <h3>{r.name}</h3>
                          <EncounterList rows={r.encounters} />
                        </div>
                      ))}
                    </details>
                  )}
                </>
              )}
              <a
                className="dex-source-link"
                href={data.source}
                target="_blank"
                rel="noreferrer"
              >
                查看图鉴与地点来源 ↗
              </a>
            </Section>
            <Section index={7}>
              <div className="dex-rank-grid">
                {["single", "double"].map((md) => (
                  <article key={md}>
                    <span>{md === "single" ? "单打" : "双打"} · 冠军</span>
                    <strong>
                      {data.modes[md]?.rank
                        ? `#${data.modes[md].rank}`
                        : "未公开排名"}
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
                      : `在这期快照中，${data.modes.single.rank < data.modes.double.rank ? "单打" : "双打"}榜单名次更靠前，可优先查看对应配置。`
                    : data.modes.single?.rank
                      ? "当前只有单打公开排名，可参考单打配置。"
                      : data.modes.double?.rank
                        ? "当前只有双打公开排名，可参考双打配置。"
                        : "没有冠军公开对战数据，暂不判断单打 / 双打适用性。"}
              </p>
              <p className="dex-caption">
                名次只反映各赛制中的使用情况；不等同于胜率或强度评分。镜像没有提供整体出场百分比，不能由排名反推。
              </p>
            </Section>
            <Section index={8}>
              <p className="dex-caption">
                冠军{mode === "single" ? "单打" : "双打"}
                性格采用率。性格、道具和招式是各自的分布，不表示一套同时采用的配置。
              </p>
              <div className="dex-choice-grid">
                {(m?.natures ?? []).map((x, i) => (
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
              {!m?.natures?.length && (
                <Empty>没有公开性格配置，暂不生成推荐。</Empty>
              )}
              {nature && (
                <button
                  className="dex-nature-reset"
                  onClick={() => setNature(null)}
                >
                  恢复中性性格基准
                </button>
              )}
            </Section>
            <footer className="dex-source-footer">
              <strong>数据来源</strong>
              <p>
                冠军配置复用
                <a
                  href="https://zhangduotian.site/champion/"
                  target="_blank"
                  rel="noreferrer"
                >
                  冠军战术图鉴
                </a>
                ，{data.battle.season} / {data.battle.regulation}，镜像时间{" "}
                {new Date(data.battle.generatedAt).toLocaleString("zh-CN")}
                。公开配置最多 10
                项，保留原始百分比，不对缺失项补零或重新归一化。
              </p>
              <p>
                基础图鉴、进化与获取地点：
                <a
                  href="https://pokedb.org/data-export/"
                  target="_blank"
                  rel="noreferrer"
                >
                  PokeDB
                </a>
                ；中文名称、要害等级、性别及精灵图：
                <a
                  href="https://github.com/PokeAPI/pokeapi"
                  target="_blank"
                  rel="noreferrer"
                >
                  PokéAPI
                </a>
                ；签证：
                <a
                  href="https://www.serebii.net/swordshield/unobtainable.shtml"
                  target="_blank"
                  rel="noreferrer"
                >
                  剑盾名单
                </a>
                、
                <a
                  href="https://www.serebii.net/scarletviolet/unobtainable.shtml"
                  target="_blank"
                  rel="noreferrer"
                >
                  朱紫名单
                </a>
                。缺失信息明确显示，不作为不可获取的证据。
              </p>
            </footer>
          </>
        )
      )}
    </div>
  );
}
