# 宝可梦介绍数据

新增 tab 使用 `src/PokemonIntroduction.tsx`、`src/introduction.css`，原有属性计算保持在 `src/Prototype.tsx`。

## 复用项目

- 本地：`/Users/zhangduotian/Documents/Codex/2026-09-18/bao/outputs/pokemon-champions-h5`
- GitHub：https://github.com/laozhang11111/pokemon-champions-h5
- 线上：https://zhangduotian.site/champion/
- 配置快照：2026-09-22，M6 / M-C；Battle Data 镜像，不表示 2026-10-13 的实时战绩。
- 逐赛制保留公开排名及道具、招式、特性、性格的原始百分比。统计分类独立，最多10项；无数据不补零，不做归一化。
- shared `forms` 数组不是排名归属：使用 battle row 的唯一 id 匹配，显式处理 Indeedee-F、Basculegion-F、Lycanroc 三种形态。
- Mega及战斗姿态的配置属于本体物种整体，页面明确标注统计范围。

## 基础图鉴和获取地点

PokeDB 提供可用于非商业项目的结构化导出：https://pokedb.org/data-export/ 。2026-10-13 通过 Chrome 核对公开下载链接后导入。

引用表：`pokemon_forms`, `ndex_names`, `national_pokedexes`, `evolutions`, `encounters`, `locations`, `location_areas`, `encounter_methods`, `abilities`。进化图保留阶段与分支，不虚构亲缘连线。前置成员获取限定同分支，避免洗翠狃拉和普通狃拉的捕获地点交叉。

PokéAPI 的官方开源数据：https://github.com/PokeAPI/pokeapi/tree/master/data/v2/csv 。用于物种/形态键、中文特性名称、性别、详细机制和招式要害等级。中文效果同时复用 Champions 专用数据发行包：https://github.com/pmwl0128/pokemon_champion_agent/releases/tag/data-latest 。像素图使用 PokéAPI sprites。

- 剑只读取 `version_identifiers` 包含 `sword` 的记录；紫只读取包含 `violet` 的记录。
- 天气出现率、团体战星级率、生成权重、成群率分开显示；空值不是0。
- 所有匹配获取记录保留，不做 Top N 截断。地点细节和暂未翻译的来源文字保留英文，避免丢失定位或任务条件。
- 历史活动不视为当前可用。等级未收录显示空状态；无直接获取地点可展开进化前成员。
- 签证依据 Chrome 核对的 Serebii 不可用名单（含 DLC）及已确认形态。特殊形态证据不足标为待核实，不因物种有签证自动宣称该形态支持。
- 剑盾：https://www.serebii.net/swordshield/unobtainable.shtml
- 朱紫：https://www.serebii.net/scarletviolet/unobtainable.shtml

## 构建与刷新

生产资源为 `public/assets/introduction/index.json` 及逐形态 JSON，共1194条。额外保留与本体属性相同的幽尾玄鱼雌性形态。仅选中介绍 tab 后加载目录与选定形态，不额外加载到现有查询流程。

生成器：`scripts/build-introduction-data.py`。使用下载缓存目录参数 `--sources`、冠军站目录 `--champion` 和 Champions 发行包 `projection/dex` 参数 `--projection`。下载脚本为 `scripts/introduction/download-sources.py`；签证核对快照为 `scripts/introduction/visa.json`。源码数据缓存不进入 Git；生成后的公开 JSON 是可追溯的发布快照。

50级主系列能力值：31 IV、0 EV、中性性格，可应用选中性格修正；不把六项种族值直接显示成50级实值，也不声称这是冠军最常用配点。

要害率采用第7世代起的通常基准：0级=1/24，1级=1/8，2级=1/2，3级以上=100%；特性、道具、招式额外修正与免疫可能改变结果。变化招式与一击必杀不套用普通要害率。冠军未公开要害率，页面不将计算基准标成冠军实测统计。

获取地点过滤来源明确标注不可捕获的剧情出现记录，避免把遭遇位置误报成可捕获途径。

## 第四个 tab：按剑版地点查

- 引用对话：`整理知乎收藏攻略内容`，`01a1349e-fabd-7901-b5f3-c3d1d899e589`。已读取其最新说明，按最终表格列样式迁移，不使用已被用户否定的卡片布局或分类 Tab。
- 本地来源：`/Users/zhangduotian/Documents/Codex/2026-10-13/https-www-zhihu-com-collection-777809256/work/sword-data.json`，图像来自同目录的 `sprite-data.json`。
- 1930 条剑版 / 双版本记录、264 种宝可梦、40 个地点条目；排除盾版专属记录。保留 6号道路、9号道路（战竞湾）的缺图状态。
- 导入脚本：`scripts/import-sword-guide.py --source <上述对话目录>`；公开资源：`public/assets/sword-locations.json`，其中保存原数据哈希。
- 原文旧资料的值与版本限定争议保留，不与第三个 tab 的 PokeDB 数据拼接或覆盖。
- 地点按一级区域、二级子区域平铺；天气 / 特殊方式 / 明雷暗雷筛选。每种宝可梦一行，按筛选后的最低出现概率升序，完整展示全部匹配项。
- 第三个 tab 第7节采用同样的独立字段列与逐地点聚合样式，另外保留任务条件列；“条件明细”可点击展开各条记录的对应关系，手机不用悬停也能核对。

## 冠军缺失项的历史 PVP 补充

保持所有原始 introduction JSON 不变。新增 `assets/pvp/<key>.json` 只在对应单/双打缺少招式或道具时使用，招式和道具各自保留冠军优先级。历史数据不补充冠军能力推荐、性格、排名，也不跨形态继承。按精确标准名称匹配，少量明确的雄性默认形态别名单独维护。

统计使用 Smogon 2025-01 chaos 的原版世代规则：朱紫 BSS G、VGC G 优先，其次各世代 OU / Doubles OU；补充格式与 SHA256 记录在 `scripts/introduction/pvp-manifest.json`。每只宝可梦至少 30 条原始使用记录，保留选定格式所有已识别且正计数的道具/招式，不截断 Top N。采用率以招式/道具计数除以该宝可梦特性计数总和，未按招式总和归一化。不同赛制、世代均不合并。

`pvp-catalog.json` 为按世代去重的中文说明和数值；数值来自 `@pkmn/dex@0.11.0`，中文名称及基础效果来自 PokeAPI 与既有冠军投影。中文 flavor text 只选择正统回合制版本组，排除传说系列的“瞌睡”等不同机制。机制详情由对应世代目标、接触、粉末、声音、防守等结构化字段以及重点招式说明组成。

生成步骤：下载 manifest 内各个 chaos 文件到忽略目录，另存 PokeAPI `move_flavor_text.csv` 为 `move-prose.csv`、`item_flavor_text.csv` 为 `item-flavor.csv`、`items.csv` 为 `items-csv.csv`。在临时 runtime 目录安装 `@pkmn/dex@0.11.0`，运行 `node scripts/introduction/export-pvp-dex.mjs RUNTIME_DIR PVP_CACHE/dex.json`，再执行 `python3 scripts/build-pvp-supplement.py --sources DEX_SOURCE_CACHE --pvp PVP_CACHE --projection CHAMPION_PROJECTION`。运行时不调用第三方服务。
