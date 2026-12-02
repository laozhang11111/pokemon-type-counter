import { useEffect } from "react";
import guide from "./data/restricted-sparring.json";
import "./guides.css";
const BASE = import.meta.env.BASE_URL;
export const RESTRICTED_GUIDE_URL = `${BASE}guides/restricted-sparring/`;
export function GuidesLanding() {
  return (
    <section className="guides-landing" aria-label="攻略目录">
      <div className="guides-kicker">对战与通关</div>
      <h2>攻略</h2>
      <p>选一篇攻略，照着表格准备队伍。</p>
      <a
        className="guide-entry"
        href={RESTRICTED_GUIDE_URL}
        target="_blank"
        rel="noreferrer"
      >
        <div className="guide-entry-mark" aria-hidden="true">
          18
        </div>
        <div>
          <span className="guide-dlc-tag">剑／盾 · DLC</span>
          <h3>剑盾「制约比试」</h3>
          <p>18 属性队伍推荐 · 技能、道具与出场顺序</p>
        </div>
        <span className="guide-entry-arrow" aria-hidden="true">
          ↗
        </span>
      </a>
    </section>
  );
}
export function RestrictedSparringGuide() {
  useEffect(() => {
    document.title = "剑盾「制约比试」｜18 属性队伍推荐";
  }, []);
  return (
    <main
      className="sparring-guide"
      aria-label="剑盾制约比试攻略"
      id="guide-top"
    >
      <header className="sparring-hero">
        <a className="guide-back" href={`${BASE}?tab=guides`}>
          ← 攻略目录
        </a>
        <div className="guides-kicker">剑／盾 · 铠之孤岛</div>
        <h1>{guide.title}</h1>
        <p>18 属性五连胜参考队</p>
        <div className="guide-summary">
          <span>18 种属性</span>
          <span>每队 3 只</span>
          <span>1 号位首发</span>
        </div>
        <div className="guide-rules">
          <p>
            <b>准备</b>完成铠之孤岛剧情后，在马师傅武馆参加；建议宝可梦至少 50
            级，并尽量提升招式 PP。
          </p>
          <p>
            <b>限制</b>每队 3
            只必须共享挑战属性，同队种类、携带道具不能重复；每战可极巨化一次。
          </p>
          <p>
            <b>续航</b>战后不会自动恢复 HP、PP 或消耗道具，一轮只有 2
            次整队回复机会。
          </p>
        </div>
      </header>
      <nav className="guide-type-nav" aria-label="制约比试属性导航">
        {guide.teams.map((team) => (
          <a href={`#sparring-${team.type}`} key={team.type}>
            <img src={`${BASE}assets/types/${team.type}.svg`} alt="" />
            {team.label}
          </a>
        ))}
      </nav>
      <p className="guide-order-note">
        按 1 → 2 → 3
        排列默认出场顺序；对手属性不利时及时换入后排。队伍包含可通过 DLC、交换或
        HOME 准备的宝可梦。
      </p>
      {guide.teams.map((team, index) => (
        <section
          className="guide-team"
          id={`sparring-${team.type}`}
          key={team.type}
          aria-labelledby={`sparring-heading-${team.type}`}
        >
          <header>
            <div className="guide-team-title">
              <span className="guide-chapter">
                {String(index + 1).padStart(2, "0")}
              </span>
              <img src={`${BASE}assets/types/${team.type}.svg`} alt="" />
              <h2 id={`sparring-heading-${team.type}`}>{team.label}属性队伍</h2>
            </div>
            <a href="#guide-top" aria-label="返回攻略顶部">
              ↑
            </a>
          </header>
          <p className="guide-team-plan">{team.plan}</p>
          <div
            className="guide-table-scroll"
            role="region"
            tabIndex={0}
            aria-label={`${team.label}属性队伍推荐表`}
          >
            <table className="guide-team-table">
              <thead>
                <tr>
                  <th scope="col">顺序</th>
                  <th scope="col">宝可梦</th>
                  <th scope="col">携带技能</th>
                  <th scope="col">携带道具</th>
                </tr>
              </thead>
              <tbody>
                {team.pokemon.map((pokemon) => (
                  <tr key={pokemon.key}>
                    <td>
                      <b className="guide-order">{pokemon.order}</b>
                      <span className="guide-role">{pokemon.role}</span>
                    </td>
                    <th scope="row">
                      <div className="guide-pokemon-name">
                        <img
                          src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${pokemon.id}.png`}
                          alt=""
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.hidden = true;
                          }}
                        />
                        <strong>{pokemon.name}</strong>
                      </div>
                      <div className="guide-build-meta">
                        {pokemon.ability} · {pokemon.nature}
                      </div>
                      <div className="guide-evs">{pokemon.evs}</div>
                    </th>
                    <td>
                      <ul className="guide-moves">
                        {pokemon.moves.map((move) => (
                          <li key={move.name}>
                            <span title={move.effect}>{move.nameZh}</span>
                          </li>
                        ))}
                      </ul>
                    </td>
                    <td>
                      <strong className="guide-item-name">
                        {pokemon.item}
                      </strong>
                      <p className="guide-item-effect">{pokemon.itemEffect}</p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
      <footer className="guide-footer">
        先以每个属性五连胜为目标。首发通常优先使用极巨化；关键 PP
        不足、宝可梦倒下或异常状态影响后续时再安排整队回复。树果等消耗道具需要回复或结束挑战后才会补回。
      </footer>
    </main>
  );
}
