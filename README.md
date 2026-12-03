# 瑞士栅格 · 中文文档站模板

一套静态文档站模板：纯黑白、瑞士式栅格，标题无衬线、正文衬线，深浅色各一套。构建产物是纯静态文件，不需要 Node，也不需要数据库，拷到任何 Web 根目录就能跑。

![首页（浅色）](preview/home-light.png)
![文章页（深色）](preview/page-dark.png)

## 特点

- 纸墨两层：内容区是纸，纸下面是桌，卡片靠底色分层，不靠描边
- 两种字声：思源黑体管标题和界面，思源宋体管正文，字体自托管，不发外网请求
- `##` 标题开头的章节编号自动拆到正文左侧
- 左下角有进度、剩余字数、回到顶部和跳转末尾
- 自建站内搜索，键盘上下选、回车跳转
- 首页错位卡片布局，行尾缺口由脚本逐格补位

## 快速开始

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
./rebuild.sh
```

`rebuild.sh` 先构建到 `site.new`，全部成功后才整体换成 `site/`，构建失败时旧产物原样保留。预览：

```bash
python3 -m http.server -d site 8000
```

浏览器打开 <http://127.0.0.1:8000/>。要 bash：Linux、macOS、Windows 的 Git Bash 都行。

装不上 zensical 时换阿里云源，清华源实测会对 pip 直接返回 403：

```bash
pip install -r requirements.txt -i https://mirrors.aliyun.com/pypi/simple/
```

## 在线演示

线上地址 <https://linternoka.github.io/zensical-swiss-template/>，要等仓库在 GitHub 上开启 Pages 之后才能访问。

部署由 `.github/workflows/pages.yml` 负责：推送到 `main` 时自动构建并发布，也可以在 Actions 页面手动触发。

## 目录

```text
mkdocs.yml            引擎配置：站名、导航、扩展、静态资源清单
rebuild.sh            一键构建，原子切换产物目录
docs/                 首页、指南、示例、样式与页面脚本
tools/                页码导航、图标声明、导航校验、logo 生成
```

## 改内容

改了 CSS 或 JS 之后，把 `mkdocs.yml` 里带 `?v=` 的地址日期往上加一天再构建，否则浏览器还在用缓存里的旧文件。其余约定见 `docs/guide/write.md`。

## 依赖

| 组件 | 版本 | 用途 |
| --- | --- | --- |
| Python | 3.10+ | 构建与脚本 |
| Zensical | 0.0.74 | 静态站点引擎 |
| Mermaid / MathJax / GLightbox | 随仓 | 图表、公式、图片放大，全部自托管 |
| Pillow | 可选 | 只有重跑 `tools/logo-gen.py` 生成位图图标时需要 |

本仓自己的代码、样式、文案、图标按 MIT 发布，第三方组件与素材按各自许可使用，清单与版本号见 [LICENSE](LICENSE) 与 [NOTICE](NOTICE)；第三方许可原文在 `LICENSES/` 与 `docs/assets/fonts/OFL.txt`。