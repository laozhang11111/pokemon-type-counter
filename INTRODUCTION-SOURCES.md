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

## 朱紫、剑盾优先的正传 PVP 与属性校验

按用户指定顺序选择：朱／紫 → 剑／盾 → 宝可梦冠军。基础属性、六项种族值与普通/隐藏特性槽按对应世代的合法形态读取；朱紫与剑盾均不支持且无冠军记录的物种，基础资料保留历史正传图鉴。原始 introduction JSON 与冠军排名仍保留，校验结果通过 `pvp-catalog.json` 的 profiles 显示层应用。加载完成前不展示未经校验的旧属性。

单/双打分别选取对应世代的完整分布。朱紫 BSS G、VGC G 优先，同世代 OU / Doubles OU / Ubers 补充，其次剑盾 OU / Doubles OU，最后回退冠军；保持精确形态及显式默认形态别名。仅真实使用记录至少30条的统计进入推荐；无样本时不编造配招。采用率除以该宝可梦特性计数总和，不按招式总和重新归一化，不截断 Top N，不混合不同赛制。使用这些分布的能力推荐率与性格也遵从相同来源，但不填充或替换冠军出场排名。

Smogon 2025-01 各格式原始地址和 SHA256 在 `scripts/introduction/pvp-manifest.json`。按需加载 `assets/pvp/<key>.json`；`pvp-catalog.json` 存放分世代元数据及中文机制说明。数值来自 `@pkmn/dex@0.11.0`；中文名称/基础效果来自 PokeAPI 与既有投影。中文 flavor text 排除传说系列机制。针对重点招式补充粉末免疫、引导、治疗、守住等机制；所有招式详情默认折叠。

`pvp-audit.json` 对全国图鉴1–1025号及所有1385个物种/形态逐项记录基本资料和单/双打招式、道具来源及记录数。检查发现并修正显示层中的穿山王/阿罗拉穿山王种族值错配，以及土地云灵兽形态速度300的错误；原始值一同保留在检查记录中。

复现：下载 manifest 内 chaos 文件到临时 PVP_CACHE。将 PokeAPI `move_flavor_text.csv` 存为 `move-prose.csv`、`item_flavor_text.csv` 存为 `item-flavor.csv`、`items.csv` 存为 `items-csv.csv`。临时 runtime 安装 `@pkmn/dex@0.11.0`，运行 `node scripts/introduction/export-pvp-dex.mjs RUNTIME_DIR PVP_CACHE/dex.json public/assets/introduction/index.json`，再运行 `python3 scripts/build-pvp-supplement.py --sources DEX_SOURCE_CACHE --pvp PVP_CACHE --projection CHAMPION_PROJECTION`。运行时不调用第三方服务。

## 独立形态目录

新增191个可核验条目（含洗翠/帕底亚形态、超极巨化、三只家庭一家鼠、阿尔宙斯/银伴战兽不同属性等），全国编号仍为1025种，总目录1385个独立键。来源为缓存PokeAPI的独立Pokemon ID以及有明确属性差异的形态；名称由pokemon_form_names中文名称补充。新条目与旧条目各自保存属性、能力、配招和获取记录。超级形态原先标记parentStats的本体汇总配置不再进入推荐及排名显示。

复现：读取 `scripts/introduction/catalogue-extra.json`，运行 `scripts/build-introduction-data.py` 时增加 `--extra` 与临时 `--output`，再用 `scripts/build-extra-form-records.py --sources DEX_SOURCE_CACHE --generated TEMP_OUTPUT` 合并新增条目，并重新导出分世代Dex及生成PVP校验资料。新增条目的种族值以精确PokeAPI Pokemon ID读取，避免原始投影形态重名错配。

## 特性和招式反查

- 朱紫和剑盾的招式习得、等级、学习器编号、分世代特性位和游戏说明来自 [PokeAPI CSV](https://github.com/PokeAPI/pokeapi/tree/b5b860c21d16c158c53cf5a26bc576fac17ea1e9/data/v2/csv)，对应版本组 25、20（含扩展内容）。宝可梦范围按 PokéPC 的该版本可用资料筛选，包含可传入的宝可梦。
- 宝冠军以 [PokéPC Dataset 8.4.1](https://github.com/pokepc/dataset) 的 roster、招式表、特性位覆盖及简中效果为主，缺直接招式表时按 PokeAPI 版本组 32 的确切形态、或超级进化及外观形态的对应本体查训练招式。属于游戏资料快照，随赛季变化。超级米立龙的下垂和伸展形态缺可核实的独立训练表，暂不补值。
- 苍响和藏玛然特的战斗替换招式依据 [巨兽斩](https://bulbapedia.bulbagarden.net/wiki/Behemoth_Blade_(move)) 和 [巨兽弹](https://bulbapedia.bulbagarden.net/wiki/Behemoth_Bash_(move)) 补充。招式反查以直接习得及已记录的形态替换为主，未展开写生、模仿或挥指等通用机制。
- 更新方式：准备上述 PokeAPI 提交的 `data/v2/csv` 和 `npm pack @pokepc/dataset@8.4.1` 解压所得的 `package/data`，执行 `python3 scripts/build-battle-lookup.py <CSV目录> <PokéPC data目录> <dex.json>`。生成的 `public/assets/battle-lookup/` 随站点发布。PokéPC 的 MIT 许可见 [数据许可](public/assets/battle-lookup-license.txt)。

### 对战机制与版本差异

- 朱紫和剑盾的威力、命中率、优先度、PP、能力等级变化与追加效果来自 `@pkmn/dex@0.11.0` 的第九与第八世代招式数据。执行 `node scripts/introduction/export-pvp-dex.mjs <含该依赖的目录> <dex.json>`，把 `dex.json` 作为反查生成器的第三个参数。
- 宝冠军的招式参数使用 PokéPC 的版本覆盖。差异说明另对照 [宝冠军对战改动](https://bulbapedia.bulbagarden.net/wiki/Pok%C3%A9mon_Champions#Changes_from_Scarlet_and_Violet_and_Generation_VIII)、[宝冠军异常状态](https://www.serebii.net/pokemonchampions/statusconditions.shtml)、[宝冠军可用招式](https://www.serebii.net/pokemonchampions/moves.shtml) 和 [朱紫特性改动](https://www.serebii.net/scarletviolet/updatedabilities.shtml)。同一机制的游戏内说明措辞不同，页面仍只对照已核实的数值和规则变化。
- 基础威力为招式参数，实际掉血受宝可梦能力、属性相克和对战条件影响。固定伤害和部分特殊伤害公式单独说明。免疫列覆盖常见属性、特性和道具；特殊局面仍需结合场地、招式和双方特性判断。
