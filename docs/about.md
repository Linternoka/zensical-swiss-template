# 关于本模板

!!! abstract "本页要点"

    - 这是一套静态文档站模板：纯黑白、瑞士式栅格，中文排版按衬线正文调过。
    - 引擎是 Zensical，读 `mkdocs.yml`，产物是纯静态文件。
    - 代码与样式 MIT，第三方组件与素材各有各的许可，见文末。

## 目录结构

| 路径 | 内容 |
| --- | --- |
| `docs/` | 内容：Markdown 正文、图片、字体、纹理、CSS、JS |
| `docs/index.md` | 首页，手写的栅格结构，不自动生成 |
| `docs/guide/` | 指南四页 |
| `docs/demo/` | 组件与机制示例三页 |
| `docs/stylesheets/` | `swiss.css`（设计层）、`extra.css`（兼容层）、GLightbox 样式 |
| `docs/javascripts/` | 页面机制脚本，外加 Mermaid、MathJax、GLightbox 三个打包文件 |
| `docs/assets/` | logo、图标、字体子集、纸张纹理 |
| `tools/` | 构建后处理与 logo 生成器 |
| `mkdocs.yml` | 引擎配置 |
| `rebuild.sh` | 一键构建，原子切换产物目录 |

## 这套设计的几条约束

看 `swiss.css` 之前先知道这几条，不然会觉得有些规则莫名其妙：

- **只用黑色和白色**，中间所有层次靠透明度与纸色区分。灰是纸的白度，不是加了灰度的墨。
- **线只用 1px**，只出现在章节边界，不围着每个块画框。卡片靠底色区分，不靠描边。
- **标题无衬线、正文衬线**，两种字声，没有第三种装饰字体。
- **间距是节奏，不是留白**。同一层级的间距用同一组数值（17px、26px、56px 这类），不用百分比碰运气。
- **动效只做缓慢位移**，周期在 4 秒上下，不用弹跳与缩放，不拦截任何滚动。

## 把它变成自己的站

1. 改 `mkdocs.yml` 的 `site_name`、`site_url`、`site_description` 和整个 `nav:`。
2. 删掉 `docs/guide/`、`docs/demo/`、`docs/about.md`，换成自己的内容；
   首页 `docs/index.md` 保留那层 `<div class="home">` 结构，卡片文案自己写。
3. 换 `docs/assets/` 里的 logo 与图标，或者改 `tools/logo-gen.py` 的常量重生成。
4. 改 `swiss.css` 开头那六个颜色变量，配上你要的纸色与墨色。
5. 重新构建，把 `site/` 拷到 Web 根目录。

前四步里的第三、四步可以跳过——不改也能用，就是长着别人的样子。

## 许可

本仓自己的代码、样式、文案、图标按 **MIT** 发布，详见 `LICENSE`。

随仓分发的第三方组件与素材不适用 MIT，按各自许可使用：

| 组件 | 许可 |
| --- | --- |
| Zensical | MIT |
| Mermaid | MIT |
| MathJax | Apache-2.0 |
| GLightbox | MIT |
| Noto Sans CJK SC / Noto Serif SC | SIL OFL 1.1（全文见 `docs/assets/fonts/OFL.txt`） |
| 纸张纹理 `paper.png`、`natural-paper.png` | CC BY 3.0，来自 [Transparent Textures](https://www.transparenttextures.com/) |

完整清单与版本号见仓根的 `NOTICE`。

## 未核实的部分

- 手机端逐页没核对过，以桌面浏览器为主要阅读环境。
- 滚动条在 Firefox 上是标准属性版本，视觉比 Chrome 素一档。
- 打印样式只做了「标签页全部展开」和去阴影，没做分页控制。
