# 部署说明

- GitHub：`https://github.com/laozhang11111/pokemon-type-counter`
- 分支：`main`
- 线上地址：`https://zhangduotian.site/pokemon-counter/`
- 类型：纯前端 SPA
- 稳定目录：`/var/www/pokemon-counter`
- Release：`/var/www/pokemon-counter.release.<SHA>.<UTC时间>`
- 公开目录：Release 下的 `public/`

## 构建

```bash
npm ci
npm run check:runtime
npm run build
npm run test:sites
```

上传 `dist/client/` 中的内容作为公开文件。页面资源路径已配置为 `/pokemon-counter/`。

## 更新

从 GitHub `main` 的目标提交干净导出，在独立目录执行构建；将 `dist/client/` 放入新 release 的 `public/`，通过原子切换 `/var/www/pokemon-counter` 软链发布。切换前执行 `nginx -t`，切换后 reload Nginx 并验收首页、JS/CSS、宝可梦数据和属性图标。

## 回滚

把 `/var/www/pokemon-counter` 软链原子切回上一 release，执行 `nginx -t` 后 reload Nginx，再检查线上页面和现有兄弟路径。

本项目不使用服务器端运行服务、持久数据目录或 Secrets。

## 2026-10-13 新增图鉴与地点查询

- 第三个 tab：宝可梦介绍；独立搜索、9章锚点导航，数据逐形态按需加载。
- 第四个 tab：按剑版地点查；引用攻略中的1930条记录，独立保留旧资料来源和缺图边界。
- 数据、生成器与刷新方式见 `INTRODUCTION-SOURCES.md`。
- 原有两个属性查询的逻辑与选择状态保持。
- 验证：`npm run check:runtime`、`npm run build`、`npm run test:sites`、`npx playwright test tests/prototype.spec.ts tests/introduction.spec.ts tests/sword-locations.spec.ts`。
- 发布仍从 main 目标 SHA 的干净导出构建，上传完整 `dist/client/` 到新 release 的 `public/`，只原子切换 `/var/www/pokemon-counter`，保留上一 release 供回滚。

## 图鉴中文展示更新

进化条件、特性详细机制和获取地点使用独立的中文显示字典；原始图鉴与对战数据保留。获取地点按剑版、紫版直接平铺表格，去掉筛选与说明文案。第四个地点查询 tab 保持原有筛选功能。

## 获取地点 DLC 标签

第三个 tab 为扩展内容地点添加 `DLC` 标签，包含进化前成员的地点。剑版地点名单由缓存源的 `The Isle of Armor` / `The Crown Tundra` 区域分类导出；紫版按北上乡、蓝莓学园生态巨蛋及第零区深处识别。原始记录保持不变。

## 微信搜索点选兼容修复

图鉴搜索沿用“对手是谁”的失焦延迟关闭逻辑，避免微信 WebView 在点击候选前触发 blur 时移除候选项。覆盖 blur-before-click 及移动端触摸选择回归检查。

## 历史 PVP 推荐与招式说明

- 按朱／紫 → 剑／盾 → 冠军的顺序，按单打、双打分别读取 `public/assets/pvp/<key>.json`；仅缺少正传记录时回退冠军。历史版本、规则和日期使用简短标签标注。
- `pvp-catalog.json` 存放去重的分世代招式/道具元数据及中文说明；按需加载，并通过经核验的展示层覆盖基础属性/种族值/特性。原始来源记录与冠军排名保留。
- 原始统计地址、快照、校验和见 `scripts/introduction/pvp-manifest.json`；生成器为 `scripts/build-pvp-supplement.py`。
- 验证覆盖败露球菇单/双打推荐、普通/隐藏特性图标、默认折叠招式详情、冠军优先及原有三个查询视图。

## 全国图鉴完整检查

`pvp-audit.json` 包含1–1025号宝可梦及1385个物种/形态的来源、属性、六项种族值、特性及单/双打配招/道具检查结果；`tests/mainline-data.test.mjs` 验证编号全覆盖、数值边界、同世代引用及已知错配修正。朱紫、剑盾均不收录且无冠军基础记录的物种，基础属性继续使用历史正传图鉴，并单独记录来源。无有效对战样本时不生成配招。

## 独立形态更新

介绍目录1385条；每种形态独立搜索/详情、类型与种族值、特性、推荐与获取地点。没有独立配置/排名时不借用本体数据。部署前核对index实际条数与release introductionCount，保留全国编号1025全覆盖检查。

## 攻略tab与制约比试

第五tab“攻略”包含剑盾「制约比试」链接，独立SPA页面 `/pokemon-counter/guides/restricted-sparring/`，返回链接到`?tab=guides`。发布验收包含该深链接的直接打开/刷新、18个属性表、54个队伍位置、216个招式条目、移动端锚点及原查询状态保持。规则与配置验证说明位于`scripts/guides/RESTRICTED-SPARRING.md`。

## 特型和技能介绍

第六个标签页可用 `/pokemon-counter/?tab=battle` 直达。查询数据由 `dist/client/assets/battle-lookup/` 提供，打开标签页时加载索引，选择条目后加载详情。发布验收检查朱紫、剑盾和宝冠军的招式学习方式，以及特性反查。运行 `npx playwright test tests/battle-lookup.spec.ts` 可重复这两项检查。
