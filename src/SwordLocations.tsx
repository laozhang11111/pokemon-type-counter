import { useEffect, useMemo, useState } from "react";
import CaptureTable, { type CaptureRow, WEATHER_STYLE } from "./CaptureTable";
type SwordRow = {
  region: string;
  weather: string;
  mode: string;
  level: string;
  name: string;
  probability: string;
  rate: number;
  form: string;
};
type SwordData = {
  rows: SwordRow[];
  locations: string[];
  missing: string[];
  sprites: Record<string, { image: string; id: number }>;
  profileKeys: Record<string, string | null>;
};
export default function SwordLocations({
  onPokemon,
}: {
  onPokemon: (key: string) => void;
}) {
  const [data, setData] = useState<SwordData | null>(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [place, setPlace] = useState("");
  const [weather, setWeather] = useState("all");
  const [mode, setMode] = useState("all");
  useEffect(() => {
    const c = new AbortController();
    setError("");
    fetch(`${import.meta.env.BASE_URL}assets/sword-locations.json`, {
      signal: c.signal,
    })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then(setData)
      .catch((e) => {
        if (e.name !== "AbortError") setError("剑版地点资料加载失败，请重试。");
      });
    return () => c.abort();
  }, [retry]);
  const categories = useMemo(
    () =>
      data
        ? [
            {
              name: "旷野地带",
              icon: "♧",
              groups: [
                {
                  name: "牙牙湖",
                  places: [
                    "牙牙湖东岸",
                    "牙牙湖西岸",
                    "牙牙湖之眼",
                    "牙牙湖东岸（冲浪）",
                    "牙牙湖西岸（冲浪）",
                  ],
                },
                {
                  name: "美纳斯湖",
                  places: [
                    "美纳斯湖南岸",
                    "美纳斯湖北岸",
                    "美纳斯湖南岸（冲浪）",
                    "美纳斯湖北岸（冲浪）",
                  ],
                },
                {
                  name: "草原、森林与其他区域",
                  places: [
                    "煕丽草原",
                    "沐光森林",
                    "瞭望塔旧址",
                    "巨人凳岩",
                    "机擎河岸",
                    "桥间空地",
                    "巨石原野",
                    "沙尘洼地",
                    "巨人镜池",
                    "拳关丘陵",
                    "巨人帽岩",
                    "逆鳞湖",
                  ],
                },
              ],
            },
            {
              name: "道路",
              icon: "↝",
              groups: [
                {
                  name: "1～5号道路",
                  places: data.locations.filter((p) => /^[1-5]号道路/.test(p)),
                },
                {
                  name: "6～10号道路",
                  places: data.locations.filter((p) =>
                    /^(?:[6-9]|10)号道路/.test(p),
                  ),
                },
              ],
            },
            {
              name: "森林、矿山与城镇",
              icon: "⌂",
              groups: [
                {
                  name: "剧情区域",
                  places: ["伽勒尔矿山", "第二矿山", "机擎市郊外", "迷光森林"],
                },
              ],
            },
          ]
        : [],
    [data],
  );
  const base = useMemo(
    () => data?.rows.filter((r) => r.region === place) ?? [],
    [data, place],
  );
  const filtered = useMemo(
    () =>
      base.filter(
        (r) =>
          (weather === "all" ||
            r.weather === weather ||
            (r.weather === "所有天气" &&
              !["摇树", "钓鱼"].includes(weather))) &&
          (mode === "all" || r.mode === mode),
      ),
    [base, weather, mode],
  );
  const rows = useMemo(() => {
    const groups = new Map<string, SwordRow[]>();
    for (const r of filtered) {
      const g = groups.get(r.name) ?? [];
      g.push(r);
      groups.set(r.name, g);
    }
    return [...groups]
      .sort(
        (a, b) =>
          Math.min(...a[1].map((r) => r.rate)) -
            Math.min(...b[1].map((r) => r.rate)) ||
          a[0].localeCompare(b[0], "zh-CN"),
      )
      .map(
        ([name, items]): CaptureRow => ({
          name,
          key: data?.profileKeys[name],
          sprite: data?.sprites[name]?.image,
          probabilities: [...new Set(items.map((r) => r.rate))]
            .sort((a, b) => a - b)
            .map((v) => `${v}%`),
          levels: [...new Set(items.map((r) => r.level))].sort(
            (a, b) => parseInt(a) - parseInt(b),
          ),
          methods: ["明雷", "暗雷"].filter((m) =>
            items.some((r) => r.mode === m),
          ),
          weathers: Object.keys(WEATHER_STYLE).filter((w) =>
            items.some((r) => r.weather === w),
          ),
          details: items.map((r) =>
            [r.form, r.mode, r.weather, r.probability, "Lv. " + r.level]
              .filter(Boolean)
              .join(" · "),
          ),
        }),
      );
  }, [filtered, data]);
  if (error)
    return (
      <p className="dex-error" role="alert">
        {error}
        <button onClick={() => setRetry((x) => x + 1)}>重试</button>
      </p>
    );
  if (!data)
    return (
      <p role="status" className="dex-loading">
        正在加载剑版地点资料…
      </p>
    );
  return (
    <div className="sword-locations">
      <div className="sword-intro">
        <span className="sword-only">⚔ 剑版专用</span>
        <h2>按剑版地点查</h2>
        <p>
          选择地点，查看可以遇到的宝可梦。按当前条件下最低出现概率从低到高排列。
        </p>
        <small>
          {Object.keys(data.profileKeys).length} 种宝可梦 ·{" "}
          {data.rows.length.toLocaleString()} 条剑版记录 ·{" "}
          {data.locations.length} 个地点（含 2 个缺图地点）
        </small>
      </div>
      <section className="sword-place-section" aria-label="选择剑版捕捉地点">
        <h3>选择捕捉地点</h3>
        {categories.map((cat) => (
          <section className="sword-area-class" key={cat.name}>
            <h4>
              <span aria-hidden="true">{cat.icon}</span>
              {cat.name}
            </h4>
            {cat.groups.map((group) => (
              <div className="sword-location-group" key={group.name}>
                <h5>{group.name}</h5>
                <div>
                  {group.places.map((p) => (
                    <button
                      className="sword-place"
                      key={p}
                      aria-pressed={place === p}
                      onClick={() => {
                        setPlace(p);
                        setWeather("all");
                        setMode("all");
                      }}
                    >
                      {p}
                      {data.missing.includes(p) ? " · 缺图" : ""}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </section>
        ))}
      </section>
      <section className="sword-filters" aria-label="剑版捕捉条件筛选">
        <h3>天气与特殊方式</h3>
        <div
          className="sword-weather-tabs"
          role="group"
          aria-label="剑版天气筛选"
        >
          {["all", ...Object.keys(WEATHER_STYLE)].map((w) => {
            const common = base.some((r) => r.weather === "所有天气");
            const available =
              w === "all" ||
              !place ||
              base.some((r) => r.weather === w) ||
              (common && !["所有天气", "摇树", "钓鱼"].includes(w));
            const s = WEATHER_STYLE[w];
            return (
              <button
                key={w}
                disabled={!available}
                title={available ? "" : "此地点没有该条件的记录"}
                aria-pressed={weather === w}
                style={{
                  color: s?.color ?? "#746742",
                  background: s?.bg ?? "#f3eedc",
                }}
                onClick={() => setWeather(w)}
              >
                <span aria-hidden="true">{s?.icon ?? "◉"}</span>
                {w === "all" ? "全部天气" : w === "所有天气" ? "通用天气" : w}
              </button>
            );
          })}
        </div>
        <h3>遇敌方式</h3>
        <div
          className="sword-mode-tabs"
          role="group"
          aria-label="剑版遇敌方式筛选"
        >
          {["all", "明雷", "暗雷"].map((m) => (
            <button
              key={m}
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
            >
              {m === "all" ? "全部遇敌" : m}
            </button>
          ))}
        </div>
      </section>
      <section className="sword-results" aria-live="polite">
        {!place ? (
          <p className="dex-empty">
            先选择一个地点。所有地点已按一级、二级分类平铺显示。
          </p>
        ) : (
          <>
            <div className="sword-result-head">
              <h2>{place}</h2>
              <span>{rows.length} 种宝可梦</span>
            </div>
            {data.missing.includes(place) ? (
              <p className="dex-notice">
                原文此处图片导入失败，没有可转录的表格数据。
              </p>
            ) : rows.length ? (
              <>
                <CaptureTable
                  key={`${place}-${weather}-${mode}`}
                  rows={rows}
                  identity="宝可梦"
                  onSelect={(r) => {
                    if (r.key) onPokemon(r.key);
                  }}
                  onWeather={setWeather}
                />
                <p className="dex-caption">
                  已汇总全部 {filtered.length}{" "}
                  条匹配剑版记录。点宝可梦名字可查看介绍；点天气标签可筛选。各字段分别聚合，“条件明细”保留概率与等级对应关系。
                </p>
              </>
            ) : (
              <p className="dex-empty">
                当前天气或遇敌方式下没有记录，请切换条件。
              </p>
            )}
          </>
        )}
      </section>
      <footer className="dex-source-footer">
        <strong>来源与范围</strong>
        <p>
          迁自“整理知乎收藏攻略内容”的剑版攻略，只保留原表标记为剑版或双版本的记录，已排除盾版专属记录。范围为原文的伽勒尔本篇地点；不包含本页第三个
          tab 的 DLC 图鉴获取库。
        </p>
        <p>
          原文部分版本限定表述曾受评论质疑，本 tab
          忠实保留整理后的原文数据，不用其他数据改写；6号道路、9号道路（战竞湾）保留缺图提示。图像复用该攻略嵌入的
          PokéAPI 像素图。
        </p>
        <a
          href="https://www.zhihu.com/collection/777809256"
          target="_blank"
          rel="noreferrer"
        >
          查看原收藏夹 ↗
        </a>
      </footer>
    </div>
  );
}
