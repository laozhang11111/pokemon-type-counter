import { useState } from "react";
import "./capture-table.css";
export type CaptureRow = {
  name: string;
  id?: string;
  tags?: string[];
  probabilities: string[];
  levels: string[];
  methods: string[];
  weathers: string[];
  notes?: string[];
  details: string[];
  sprite?: string;
  key?: string | null;
};
export const WEATHER_STYLE: Record<
  string,
  { icon: string; color: string; bg: string }
> = {
  所有天气: { icon: "∞", color: "#697582", bg: "#eef0f4" },
  晴天: { icon: "☀", color: "#a56712", bg: "#fff3d7" },
  阴天: { icon: "☁", color: "#607489", bg: "#edf1f5" },
  雨天: { icon: "☂", color: "#317cb1", bg: "#e9f4fe" },
  暴风雨: { icon: "ϟ", color: "#6857ad", bg: "#f0edfe" },
  烈日: { icon: "☀", color: "#cc6634", bg: "#fff0e5" },
  雪天: { icon: "❄", color: "#3886a5", bg: "#e6f8fc" },
  暴风雪: { icon: "❅", color: "#5877b5", bg: "#eaf0fe" },
  沙尘暴: { icon: "≋", color: "#a08035", bg: "#f8f0dc" },
  大雾: { icon: "☰", color: "#5f8a7c", bg: "#eaf4ef" },
  摇树: { icon: "♣", color: "#498252", bg: "#eaf5e8" },
  钓鱼: { icon: "⌁", color: "#1f8c92", bg: "#e5f5f5" },
};
export function WeatherBadge({
  weather,
  onClick,
}: {
  weather: string;
  onClick?: () => void;
}) {
  const style = WEATHER_STYLE[weather];
  const inner = (
    <>
      <span aria-hidden="true">{style?.icon ?? "·"}</span>
      {weather === "所有天气" ? "通用天气" : weather}
    </>
  );
  const css = {
    color: style?.color ?? "#807355",
    background: style?.bg ?? "#f4f0e6",
  };
  return onClick ? (
    <button className="capture-weather" style={css} onClick={onClick}>
      {inner}
    </button>
  ) : (
    <span className="capture-weather" style={css}>
      {inner}
    </span>
  );
}
export default function CaptureTable({
  rows,
  identity = "地点",
  onSelect,
  onWeather,
  showNotes = false,
  showHint = true,
}: {
  rows: CaptureRow[];
  identity?: string;
  onSelect?: (row: CaptureRow) => void;
  onWeather?: (weather: string) => void;
  showNotes?: boolean;
  showHint?: boolean;
}) {
  const [expanded, setExpanded] = useState<string | null>(null);
  return (
    <>
      <div
        className="capture-table-scroll"
        tabIndex={0}
        role="region"
        aria-label={`${identity}捕捉记录表，可左右滑动`}
      >
        <table className="capture-table">
          <thead>
            <tr>
              <th>{identity}</th>
              <th>概率{identity === "宝可梦" ? " ↑" : ""}</th>
              <th>等级范围</th>
              <th>明雷 / 暗雷</th>
              <th>天气 / 方式</th>
              {showNotes && <th>任务 / 条件</th>}
            </tr>
          </thead>
          <tbody>
            {!rows.length && <tr><td colSpan={showNotes ? 6 : 5}>暂无获取记录</td></tr>}
            {rows.map((row) => (
              <CaptureTableRows
                key={row.id ?? row.name}
                row={row}
                expanded={expanded === (row.id ?? row.name)}
                onExpand={() =>
                  setExpanded(expanded === (row.id ?? row.name) ? null : (row.id ?? row.name))
                }
                onSelect={onSelect}
                onWeather={onWeather}
                showNotes={showNotes}
              />
            ))}
          </tbody>
        </table>
      </div>
      {showHint && <p className="capture-table-hint">
        表格可左右滑动。每行汇总不重复的值；概率、等级与天气的对应关系可点“条件明细”查看。
      </p>}
    </>
  );
}
function CaptureTableRows({
  row,
  expanded,
  onExpand,
  onSelect,
  onWeather,
  showNotes,
}: {
  row: CaptureRow;
  expanded: boolean;
  onExpand: () => void;
  onSelect?: (row: CaptureRow) => void;
  onWeather?: (weather: string) => void;
  showNotes: boolean;
}) {
  return (
    <>
      <tr>
        <td className="capture-identity">
          {onSelect ? (
            <button
              className="capture-pokemon"
              onClick={() => onSelect(row)}
              disabled={!row.key}
              title={row.key ? "打开宝可梦介绍" : "该名称尚未匹配图鉴"}
            >
              {row.sprite && <img src={row.sprite} alt="" loading="lazy" />}
              <strong>{row.name}</strong>
            </button>
          ) : (
            <strong>{row.name}</strong>
          )}
          {row.tags?.map((tag) => <span className="capture-location-tag" key={tag}>{tag}</span>)}
          <button
            className="capture-detail-button"
            aria-expanded={expanded}
            onClick={onExpand}
          >
            条件明细 {expanded ? "−" : "+"}
          </button>
        </td>
        <td className="capture-rates" title={row.details.join("\n")}>
          {row.probabilities.length ? row.probabilities.join("、") : "未收录"}
        </td>
        <td title={row.details.join("\n")}>
          {row.levels.length
            ? row.levels.map((l) => `Lv. ${l}`).join("、")
            : "未收录"}
        </td>
        <td>
          <div className="capture-methods">
            {row.methods.map((m, i) => (
              <span key={m}>
                {i > 0 && <span className="capture-delimiter">、</span>}
                <span
                  className={`capture-method ${m === "明雷" ? "visible" : m === "暗雷" ? "hidden-enc" : ""}`}
                >
                  {m}
                </span>
              </span>
            ))}
          </div>
        </td>
        <td>
          <div className="capture-weather-values">
            {!row.weathers.length && <span>未标注 / 非天气限制</span>}
            {row.weathers.map((w) => (
              <WeatherBadge
                key={w}
                weather={w}
                onClick={onWeather ? () => onWeather(w) : undefined}
              />
            ))}
          </div>
        </td>
        {showNotes && <td>{row.notes?.length ? row.notes.join("；") : "—"}</td>}
      </tr>
      {expanded && (
        <tr className="capture-detail-row">
          <td colSpan={showNotes ? 6 : 5}>
            <ul>
              {Array.from(new Set(row.details)).map((d, i) => (
                <li key={i}>{d}</li>
              ))}
            </ul>
          </td>
        </tr>
      )}
    </>
  );
}
