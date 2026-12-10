# Nebula for Hugo

Nebula 是一个以「发现」为首页的 Hugo 主题，基于 [Hugo Solitude](https://github.com/everfu/hugo-solitude) 定制。它把商店风格的发现页放到首页，把原来的博客文章列表移动到 `/store/`，并保留 Solitude 的文章、分类、标签、侧栏、评论、搜索等完整能力。

- 演示站点：<https://newsqualychen.github.io/>
- 主题仓库：<https://github.com/newsqualychen/hugo-nebula>

> Nebula 是 Hugo Solitude 的衍生主题，遵循 Apache-2.0 许可，并保留原作者 everfu 的版权与来源信息。

## 与 Solitude 的主要区别

- 首页改为商店式发现页：轮播、热门类别、随机推荐、标签排行榜、分类横幅。
- 原博客首页移动到 `/store/`，带横幅轮播、分类条、文章列表、侧栏与分页。
- 配置命名空间由 `params.solitude` 改为 `params.nebula`。
- 内部 CSS / TypeScript 命名统一为 `nebula`（CSS 层、类名、`window.Nebula`、`data-nebula-*` 等）。
- 分类横幅支持在文章 front matter 中用 `store_banner` 指定图片 URL。

## 环境要求

- Hugo v0.164.0 或更高版本
- Git（使用 submodule 安装时需要）

## 安装

在 Hugo 站点根目录执行：

```bash
git submodule add https://github.com/newsqualychen/hugo-nebula.git themes/nebula
```

或者直接复制到 `themes/nebula`。

在站点配置中启用主题：

```yaml
theme: nebula

outputs:
  home: [HTML, RSS, Search, Links]
  section: [HTML, RSS]
  taxonomy: [HTML, RSS]
  term: [HTML, RSS]

params:
  nebula:
    search:
      enable: true
      type: local
```

主题配置统一放在 `params.nebula` 下，完整配置项可参考 `hugo.yaml` 以及上游 [Solitude 文档](https://github.com/everfu/hugo-solitude)。

## 首页与发现页

- `/`：发现页，使用 `layouts/home.html` 和 `layouts/_partials/pages/store.html`。
- `/store/`：原博客首页，使用 `layouts/store/section.html`。在内容目录中创建 `content/store/_index.md` 即可启用：

```yaml
---
title: 发现
type: store
comment: false
---
```

## 发现页说明

发现页会自动读取站点内容，无需手动维护列表：

- 顶部轮播：置顶 / 推荐文章。
- 热门类别：按分类文章数生成。
- 可能会喜欢：随机 5 篇文章。
- 热门排行：最新有更新且文章数大于 3 的 3 个标签，每个标签展示 3 篇文章。
- 分类区块：每个分类一张横幅 + 最多 5 篇文章。

分类横幅默认取该分类最新文章的封面；也可以在文章 front matter 中覆盖：

```yaml
store_banner: /images/banner/my-category.jpg
```

分类与标签图标放在：

```text
assets/images/category-icons/
assets/images/tag-icons/
```

文件名与分类 / 标签名一致，找不到时回退到默认图标。

## 许可

Apache-2.0。原始主题 [Hugo Solitude](https://github.com/everfu/hugo-solitude) © everfu；Nebula 的定制部分 © squaly。
