# 宝可梦双属性克制速查器

适配手机使用的宝可梦属性克制查询 H5。可以输入一个字联想宝可梦名称，也可以手动选择 1–2 个防守属性；结果按 4×、2×、1×、½×/¼×、0× 分组展示。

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

