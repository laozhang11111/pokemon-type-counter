# 宝可梦双属性克制速查器

适配手机和电脑浏览器的宝可梦属性克制查询 H5。页面直接展示可用内容，不使用模拟手机外壳。可以输入中文名、完整拼音、拼音首字母、英文名或常见昵称，也可以手动选择 1–2 个防守属性；结果按 4×、2×、1×、½×/¼×、0× 分组展示。

搜索也支持单个拼音音节。例如输入 `gui`，会联想到耿鬼、鬼斯、鬼斯通、结草贵妇等名字中包含 `gui` 音的宝可梦。

## 本地开发

```bash
npm ci
npm run dev
```

## 检查与构建

```bash
npm run check:runtime
npm run build
npm run test:sites
```

生产构建输出到 `dist/client/`，站点 base path 为 `/pokemon-counter/`。

## 数据与图标

- 宝可梦名称、形态和属性数据保存在 `public/assets/pokemon-data.js`。
- 属性图标保存在 `public/assets/types/`。
