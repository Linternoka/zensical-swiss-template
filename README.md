# 瑞士栅格 · 中文文档站模板

一套静态文档站模板：纯黑白、瑞士式栅格，标题无衬线、正文衬线，深浅色各一套。
构建产物是纯静态文件，不需要 Node，不需要数据库，拷到任何 Web 根目录就能跑。

![首页（浅色）](preview/home-light.png)
![文章页（深色）](preview/page-dark.png)

## 特点

- **纸墨两层**：内容区是「纸」，纸下面是「桌」，卡片是同一张纸上的方块，靠底色分层，不靠描边。
- **两种字声**：思源黑体管标题与界面，思源宋体管正文，字体自托管，不发外网请求。
- **章节编号列**：`##` 标题开头的编号自动拆到正文左侧，正文标题只剩文字。
- **左下角读数**：进度百分比、剩余字数、回到顶部与跳转末尾。
- **站内搜索**：自建一层，键盘上下选、回车跳转，替掉引擎里那个点了没反应的按钮。
- **首页栅格**：错位卡片布局，行尾缺口由脚本逐格补位，不会连成一片斜线。
- **logo 动效**：三张纸与一支箭头，各自沿法线方向做缓慢错位。

## 快速开始

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
./rebuild.sh
```

`rebuild.sh` 先构建到 `site.new`，全部成功后整体换成 `site/`；构建失败时旧产物原样保留。
预览：

```bash
python3 -m http.server -d site 8000
```

浏览器打开 `http://127.0.0.1:8000/`。要 bash：Linux、macOS、Windows 的 Git Bash 都行。
> **装不上 zensical 时**：这包发布得新，部分镜像还没同步，清华源实测会对 pip 直接返回 403。换阿里云源即可 —— `pip install -r requirements.txt -i https://mirrors.aliyun.com/pypi/simple/`。

## 目录

```text
mkdocs.yml            引擎配置：站名、导航、扩展、静态资源清单
rebuild.sh            一键构建（原子切换产物目录）
requirements.txt      构建依赖
docs/
  index.md            首页（手写栅格）
  guide/              指南：快速开始、写内容、配色与字体
  demo/               示例：排版与组件、页面机制
  stylesheets/        swiss.css（设计层）、extra.css（兼容层）
  javascripts/        页面机制脚本 + 三个第三方打包文件
  assets/             logo、图标、字体子集、纸张纹理
tools/
  build-pagenav.py    构建后重排每页上下页，只在同一栏目内跳
  build-head-icons.py 补 iOS 图标声明
  check-pagenav.py    校验上下页没有跨栏目
  logo-gen.py         logo 生成器（改常量重生成整套图标）
```

## 改内容

改了 CSS / JS 之后，把 `mkdocs.yml` 里带 `?v=` 的地址日期往上加一天再构建，
否则浏览器还在用缓存里的旧文件。其余约定见 `docs/guide/write.md`。

## 依赖

| 组件 | 版本 | 用途 |
| --- | --- | --- |
| Python | 3.10+ | 构建与脚本 |
| Zensical | 0.0.74 | 静态站点引擎 |
| Mermaid / MathJax / GLightbox | 随仓 | 图表、公式、图片放大，全部自托管 |
| Pillow | 可选 | 只有重跑 `tools/logo-gen.py` 生成位图图标时需要 |

## 许可

本仓自己的代码、样式、文案、图标按 MIT 发布，见 `LICENSE`。
第三方组件与素材按各自许可使用，清单与版本号见 `NOTICE`。
