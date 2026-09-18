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
