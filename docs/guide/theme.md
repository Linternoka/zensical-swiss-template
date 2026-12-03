# 配色与字体

## 颜色只有六个变量

纸、桌、墨、线、灰，加一个字体族，都定义在 `swiss.css` 开头，浅色一份、深色一份：

```css
body {
  --sw-sans: "Noto Sans SC", "Helvetica Neue", Helvetica, Arial, sans-serif;
  --sw-ink: #0a0a0a;      /* 正文与线 */
  --sw-paper: #fcfcfb;    /* 卡片与内容区的纸色 */
  --sw-desk: #f1f1ed;     /* 纸下面的桌面 */
  --sw-rule: #cfcfc9;     /* 分隔线 */
  --sw-mute: #6f6f69;     /* 次要文字 */
}
body[data-md-color-scheme="slate"] {
  --sw-ink: #f2f1ed;
  --sw-paper: #0b0b0b;
  --sw-desk: #050505;
  --sw-rule: #2a2a28;
  --sw-mute: #8a8880;
}
```

换配色只改这一块，别去正文里找色值——`swiss.css` 后半段还有十几处写死的浅色 / 深色例外（悬停、
首页卡片、页脚条），它们是有意为之的微调，改之前先确认那一处在管什么。

滚动条的四个颜色另在 `extra.css` 的 `--bw-scroll-*` 里，等宽字体在 `--bw-mono`。

!!! warning "深色不是自动反色"

    深色的纸比浅色更黑（`#0b0b0b` 对 `#fcfcfb`），桌面比纸更黑（`#050505`），
    这样纸和桌才有层次。把深色简单设成「浅色取反」会得到一片糊在一起的灰。

## 字体

四份 woff2，思源黑体（Noto Sans SC）400 / 700 给标题和界面，思源宋体（Noto Serif SC）400 / 700 给正文，
都在 `docs/assets/fonts/`，通过两份 CSS 里的 `@font-face` 引入：

| 字体 | 声明在 | 用在哪 |
| --- | --- | --- |
| Noto Sans SC | `swiss.css` | 标题、导航、按钮、编号列 |
| Noto Serif SC | `extra.css` | 正文段落、列表、表格文字 |

`mkdocs.yml` 里的 `font: false` 关掉了主题默认的 Google Fonts 请求，全站不发外网字体请求。

换字体时注意：仓库里这四份是**按站内实际出现的字子集化**过的，换一份完整字体直接放进来会从 2 MB 涨到 20 MB 以上。
用 fonttools 重新子集化，参考写法（先把站内用到的字收集成一个文本文件）：

```bash
pyftsubset 源字体.ttf --text-file=chars.txt --flavor=woff2 --layout-features='*' \
  --output-file=docs/assets/fonts/noto-serif-sc-400.woff2
```

字体许可要跟着走：思源系列是 SIL OFL 1.1，随仓带 `docs/assets/fonts/OFL.txt`，换别的字体时把这份一起换掉。

## logo

logo 不是画出来的图，是 `tools/logo-gen.py` 算出来的：三张纸沿法线叠开，箭头垂直于纸面穿过，
正交投影成 SVG。所以它只有一份几何定义，图标、深色版、PNG 都是同一份参数导出的。

```bash
python3 tools/logo-gen.py     # 需要 Pillow，只重生成位图时才装
```

脚本顶部的常量控制全部姿态，改一个数字整枚标志就跟着变：

| 常量 | 管什么 |
| --- | --- |
| `YAW` / `PITCH` / `ROLL` | 纸面的朝向与倾斜 |
| `LAYER_GAP` | 三张纸的间距，小尺寸下最容易糊的就是它 |
| `ARROW_SCALE` / `ARROW_SHIFT` | 箭头的粗细长短与位置 |
| `HIDDEN_OP` | 纸背那一截箭头的透明度 |

输出会覆盖 `docs/assets/` 下的 `logo-light.svg`、`logo-dark.svg`、`favicon.svg` 和三份位图图标。
换成自己的标志时，最简单的做法是直接替换这几个文件，尺寸保持一致（方图、留两成边），
`extra.css` 里只认 56px（顶栏）和 32px（抽屉侧栏）两个尺寸。

## 缓存串

`mkdocs.yml` 里有三行带 `?v=`：

```yaml
extra_css:
  - stylesheets/extra.css?v=20261204
  - stylesheets/swiss.css?v=20261204
extra_javascript:
  - javascripts/home-mark.js?v=20261203
```

改完 CSS / JS，把日期往上加一天再构建。这不是洁癖：地址不变的话浏览器会拿缓存里的旧文件，
改了半天看不到变化，还以为是样式没写对。这个坑踩过不止一次。

## 断点

主断点只有一个：`76.25em`（约 1220px），桌面三栏与「窄一档」在它两侧切换。
其余是补救用的单点——`extra.css` 里的 `60em`（收起右侧目录）、`44.98em`（手机），
`swiss.css` 里的 `1100px`、`760px`（首页卡片与编号列在小屏上的退让）。

改版面先在桌面断点里写，再往下补；反过来做会越补越乱。
新增断点前先确认现有那几条真的不够用——每多一个断点，以后每改一处都要多验证一遍。
