import { useEffect, useMemo, useState } from "react";
import { pinyin } from "pinyin-pro";
import "./battle-lookup.css";

const GAMES = [
  { id: "sv", name: "朱紫" },
  { id: "swsh", name: "剑盾" },
  { id: "champions", name: "宝冠军" },
] as const;
type Game = typeof GAMES[number]["id"];
type Entry = { id: string; name: string; en: string; games: Game[] };
type Details = {
  descriptions: Partial<Record<Game, string>>;
  facts?: Partial<Record<Game, Record<string, string>>>;
  pokemon: Partial<Record<Game, [key: string, method: string][]>>;
};
type Lookup = {
  catalog: Entry[];
  pokemon: Record<string, [dex: number, name: string]>;
};

const PAGE_SIZE = 24;

function normalize(value: string) {
  return value.normalize("NFKC").toLowerCase().replace(/[\s_\-·'’]+/g, "");
}

function BattleMechanics({ detail, game }: { detail: Details; game: Game }) {
  const labels = new Map<string, Map<string, string[]>>();
  const coveredGames = GAMES.filter(({ id }) => detail.facts?.[id]);
  for (const { id, name } of coveredGames) {
    for (const [label, value] of Object.entries(detail.facts?.[id] ?? {})) {
      const groups = labels.get(label) ?? new Map<string, string[]>();
      groups.set(value, [...(groups.get(value) ?? []), name]);
      labels.set(label, groups);
    }
  }
  const same = [...labels].filter(([, values]) => values.size === 1);
  const different = [...labels].filter(([, values]) => values.size > 1);
  const description = detail.descriptions[game];
  const hasEffect = detail.facts?.[game]?.["生效方式"];
  return (
    <div className="battle-mechanics">
      {same.length > 0 && (
        <dl className="battle-facts" aria-label="已核实的对战机制">
          {same.map(([label, groups]) => {
            const [[value, names]] = [...groups];
            return <div key={label}>
              <dt>{label}{names.length < GAMES.length && <small>{names.join("／")}</small>}</dt>
              <dd>{value}</dd>
            </div>;
          })}
        </dl>
      )}
      {different.length > 0 && (
        <section className="battle-differences" aria-label="版本差异">
          <h4>版本差异</h4>
          <dl className="battle-facts">
            {different.map(([label, groups]) => <div key={label}>
              <dt>{label}</dt>
              {[...groups].map(([value, names]) => <dd key={value}>
                <strong>{names.join("／")}</strong> {value}
              </dd>)}
            </div>)}
          </dl>
        </section>
      )}
      {description && (hasEffect
        ? <details className="battle-original"><summary>游戏内说明</summary><p>{description}</p></details>
        : <p className="battle-description">{description}</p>)}
      {!description && !labels.size && <p className="battle-description">这个版本暂无效果说明。</p>}
    </div>
  );
}

export default function BattleLookup() {
  const [data, setData] = useState<Lookup>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("");
  const [entry, setEntry] = useState<Entry>();
  const [detailFailed, setDetailFailed] = useState(false);
  const [detailAttempt, setDetailAttempt] = useState(0);
  const [bucketData, setBucketData] = useState<Record<string, Record<string, Details>>>({});
  const bucket = entry?.id.slice(0, 3).replace(":", "-");
  const cachedDetails = bucket ? bucketData[bucket] : undefined;
  const [game, setGame] = useState<Game>("sv");
  const [pokemonQuery, setPokemonQuery] = useState("");
  const [limit, setLimit] = useState(PAGE_SIZE);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${import.meta.env.BASE_URL}assets/battle-lookup/index.json`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Lookup data unavailable");
        return response.json() as Promise<Lookup>;
      })
      .then(setData)
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [attempt]);

  useEffect(() => {
    if (!bucket || cachedDetails) return;
    const controller = new AbortController();
    fetch(`${import.meta.env.BASE_URL}assets/battle-lookup/${bucket}.json`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Lookup details unavailable");
        return response.json() as Promise<Record<string, Details>>;
      })
      .then((value) => {
        if (!controller.signal.aborted) setBucketData((previous) => ({ ...previous, [bucket]: value }));
      })
      .catch(() => {
        if (!controller.signal.aborted) setDetailFailed(true);
      });
    return () => controller.abort();
  }, [bucket, cachedDetails, detailAttempt]);

  const searchable = useMemo(() => data?.catalog.map((item) => ({
    item,
    terms: [
      item.name,
      item.en,
      pinyin(item.name, { toneType: "none" }),
      pinyin(item.name, { pattern: "first", toneType: "none" }),
    ].map(normalize),
  })) ?? [], [data]);
  const needle = normalize(query);
  const matches = useMemo(() => {
    const candidates = searchable.filter(({ item, terms }) =>
      (!kind || item.id.startsWith(kind)) && (!needle || terms.some((term) => term.includes(needle)))
    );
    return candidates.sort((a, b) => Number(b.terms.includes(needle)) - Number(a.terms.includes(needle))
      || a.item.name.localeCompare(b.item.name, "zh-Hans"));
  }, [kind, needle, searchable]);

  const detail = entry && cachedDetails?.[entry.id];
  const rows = detail?.pokemon[game] ?? [];
  const pokemonNeedle = normalize(pokemonQuery);
  const filtered = rows.filter(([key]) => {
    const [dex, name] = data!.pokemon[key];
    return !pokemonNeedle || normalize(name).includes(pokemonNeedle) ||
      normalize(key).includes(pokemonNeedle) || String(dex) === pokemonNeedle ||
      String(dex).padStart(4, "0") === pokemonNeedle;
  });

  function select(item: Entry) {
    setEntry(item);
    setDetailFailed(false);
    setDetailAttempt(0);
    setQuery(item.name);
    if (!item.games.includes(game)) {
      setGame(GAMES.find((version) => item.games.includes(version.id))!.id);
    }
    setPokemonQuery("");
    setLimit(PAGE_SIZE);
  }

  return (
    <section className="battle-lookup" aria-labelledby="battle-lookup-title">
      <div className="battle-card">
        <h2 id="battle-lookup-title">特型和技能介绍</h2>
        <form className="battle-search" onSubmit={(event) => {
          event.preventDefault();
          if (matches[0]) select(matches[0].item);
        }}>
          <label>
            搜索特性或招式
            <input value={query} disabled={!data} placeholder="例如：静电、十万伏特" autoComplete="off" onChange={(event) => {
              setQuery(event.target.value);
              setEntry(undefined);
            }} />
          </label>
          <label>
            类别
            <select value={kind} disabled={!data} onChange={(event) => {
              setKind(event.target.value);
              setEntry(undefined);
              setQuery("");
            }}>
              <option value="">全部</option>
              <option value="a:">特性</option>
              <option value="m:">招式</option>
            </select>
          </label>
        </form>
        {failed ? <p role="status">查询资料加载失败。 <button type="button" onClick={() => {
          setFailed(false);
          setAttempt(attempt + 1);
        }}>重试</button></p> : !data ? <p role="status">正在加载查询资料…</p> : !entry && (
          <>
            {!needle && !kind ? (
              <div className="battle-suggestions">
                {["a:static", "a:intimidate", "m:thunderbolt", "m:protect"].map((id) => {
                  const item = data.catalog.find((candidate) => candidate.id === id);
                  return item && <button key={id} type="button" onClick={() => select(item)}>{item.name}</button>;
                })}
              </div>
            ) : matches.length ? (
              <ul className="battle-matches" aria-label="匹配结果">
                {matches.map(({ item }) => (
                  <li key={item.id}><button type="button" onClick={() => select(item)}>
                    <strong>{item.name}</strong> <span>{item.id.startsWith("m:") ? "招式" : "特性"} · {item.en}</span>
                  </button></li>
                ))}
              </ul>
            ) : <p role="status">没有匹配的特性或招式。</p>}
          </>
        )}
      </div>

      {entry && !detail && (
        <div className="battle-card" role="status">
          {detailFailed ? <>详情加载失败。 <button type="button" onClick={() => {
            setDetailFailed(false);
            setDetailAttempt(detailAttempt + 1);
          }}>重试</button></> : "正在加载详情…"}
        </div>
      )}

      {entry && detail && (
        <div className="battle-card">
          <h3>{entry.name} <small>{entry.en}</small></h3>
          <div className="battle-versions" role="group" aria-label="选择游戏">
            {GAMES.map((version) => (
              <button key={version.id} type="button" aria-pressed={game === version.id} onClick={() => {
                setGame(version.id);
                setLimit(PAGE_SIZE);
              }}>{version.name}</button>
            ))}
          </div>
          <BattleMechanics key={game} detail={detail} game={game} />
          <h4>{entry.id.startsWith("m:") ? "可学会的宝可梦" : "拥有该特性的宝可梦"} · {rows.length}</h4>
          {rows.length ? (
            <>
              <p className="battle-note">{entry.id.startsWith("a:")
                ? "特性没有学习等级。"
                : game === "champions"
                  ? "在对战训练中选择招式，无需升级解锁。"
                  : "等级仅适用于升级习得。学习器、教学和遗传等方式按原资料显示。"}</p>
              <label className="battle-pokemon-filter">筛选宝可梦
                <input value={pokemonQuery} placeholder="输入名称或全国图鉴编号" onChange={(event) => {
                  setPokemonQuery(event.target.value);
                  setLimit(PAGE_SIZE);
                }} />
              </label>
              {filtered.length ? (
                <>
                  <table className="battle-results">
                    <thead><tr><th scope="col">宝可梦</th><th scope="col">
                      {entry.id.startsWith("m:") ? "等级 / 学习方式" : "特性类型"}
                    </th></tr></thead>
                    <tbody>{filtered.slice(0, limit).map(([key, method]) => {
                      const [dex, name] = data!.pokemon[key];
                      return <tr key={key}><td><small>#{String(dex).padStart(4, "0")}</small> {name}</td><td>{method}</td></tr>;
                    })}</tbody>
                  </table>
                  {limit < filtered.length && <button className="battle-more" type="button"
                    onClick={() => setLimit(limit + PAGE_SIZE)}>显示更多（{limit} / {filtered.length}）</button>}
                </>
              ) : <p role="status">没有匹配的宝可梦。</p>}
            </>
          ) : <p role="status">这个版本暂无符合条件的宝可梦记录。</p>}
        </div>
      )}
    </section>
  );
}
