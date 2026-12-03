# 排版与组件

这一页的每个小节就是一处可直接抄的写法。标题前带了编号，你可以顺便看看正文左侧那列编号——
那是 `secnum.js` 从 `##` 标题开头拆出来的，正文里不写它也会出现。

## 1 标题与正文

正文用思源宋体，界面元素（导航、按钮、编号列、表格表头）用思源黑体。这是全站唯一的分工，
不做第三种字重之外的装饰。

一级标题只出现在页面顶部一次。`##` 是分节骨架，`###` 往下留在行内，不参与编号列——
三级标题也进编号列的话，那一列会被挤成一片。

### 三级标题长这样

段落里的强调有四种：**加粗**、*斜体*、==高亮==、~~删除~~，还有 H~2~O 这种下标和 x^2^ 这种上标。
行内代码用 `等宽` 标出来，命令与路径都这么写。

引用块：

> 设计上的一条底线：颜色只用来分层，不用来装饰。
> 一页里如果出现第二种颜色，先问它到底在区分什么。

带悬停说明的链接（鼠标停上去会出一个小气泡）：[示例站点](https://example.com "这是 title 属性的内容")。

## 2 列表

无序列表用于并列，三项以上才拆条：

- 版面：栅格、断点、间距
- 字体：衬线正文与无衬线界面
- 机制：编号列、上下页、搜索

有序列表用于步骤，一步一行：

1. 改 `docs/` 下的 Markdown
2. 改 `mkdocs.yml` 的 `nav:`
3. 跑 `./rebuild.sh`

嵌套一层可以，嵌套三层读者就开始跳行了：

- 构建
    - 引擎：Zensical
    - 后处理：`tools/*.py`
- 部署
    - 静态文件拷到 Web 根目录

## 3 表格

| 项目 | 值 | 说明 |
| --- | --- | --- |
| 纸色 | `#fcfcfb` | 内容区与卡片 |
| 桌面 | `#f1f1ed` | 纸下面那层 |
| 墨色 | `#0a0a0a` | 正文与 1px 线 |
| 分隔线 | `#cfcfc9` | 只在章节边界出现 |

表格的第一列左对齐，数值列右对齐，这是 `extra.css` 里定的，不用手写对齐标记。
列多的表格会压到版心内折行，不会横向顶出内容区。

## 4 代码

带行号、带复制按钮，长行自动横向滚动：

```python
def build_pages(nav, root):
    """把 nav 拍平成一串 (路径, 标题, 顶层栏目)。"""
    out = []
    for item in nav:
        if isinstance(item, str):
            out.append((item, root))
        elif isinstance(item, dict):
            for title, value in item.items():
                out.extend(build_pages(value, title))
    return out
```

命令与输出分开写，输出用 `text` 围栏，不要用 `bash`——不然会被当成可执行命令：

```bash
./rebuild.sh
```

```text
Build started
No issues found
ok 2026-11-26 14:30:12 -> site/
```

行内提到命令时只写命令本身：`./rebuild.sh`、`site.new`、`mkdocs.yml`。

## 5 提示框

四种语气，都用 `!!!` 开头：

!!! note "说明"

    补充信息，不影响主线阅读。

!!! tip "提示"

    省事的写法、容易忘的参数。

!!! warning "注意"

    会导致结果不对，但还救得回来。

!!! danger "危险"

    会丢数据、会覆盖别人的东西、收不回来。

还有一种摘要框，常放在页面开头列要点：

!!! abstract "本页要点"

    - 这页讲什么
    - 读者看完能做什么

## 6 折叠块

默认收起，点标题展开；`???+` 是默认展开：

??? note "点开看细节"

    折叠块适合放「不看也不影响读下去」的内容：完整报错、长配置、备选方案。

???+ tip "这个是默认展开的"

    首页那种先给结论、再展开细说的结构可以这么写。

## 7 标签页

同一件事的几种做法并排，不让读者滚来滚去：

=== "Linux / macOS"

    ```bash
    python3 -m venv .venv
    .venv/bin/pip install -r requirements.txt
    ./rebuild.sh
    ```

=== "Windows（Git Bash）"

    ```bash
    python3 -m venv .venv
    .venv/Scripts/pip install -r requirements.txt
    ./rebuild.sh
    ```

=== "只想预览"

    ```bash
    python3 -m http.server -d site 8000
    ```

标签页在打印时会全部展开，所以不要把「只该看一个」的内容放进去。

## 8 卡片与按钮

正文里的卡片网格，首页那套栅格的简化版：

<div class="grid cards" markdown>

-   **改文案**

    ---

    内容都在 `docs/` 下的 Markdown 里，改完重建即可。

-   **改配色**

    ---

    六个 CSS 变量，浅色一份深色一份，别在正文里写色值。

-   **改版面**

    ---

    栅格与断点在 `swiss.css`，先改桌面断点，再往下补。

-   **换标志**

    ---

    `tools/logo-gen.py` 重生成，或者直接替换 `docs/assets/` 里的 SVG。

</div>

按钮是给链接加一个类，主次靠实心与描边区分：

[快速开始](../guide/start.md){ .md-button .md-button--primary }
[看源码](https://github.com/){ .md-button }

## 9 数学

行内公式夹在正文里，\(E = mc^2\) 这种；块级公式单独占行：

$$
\bar{x} = \frac{1}{n}\sum_{i=1}^{n} x_i, \qquad
s^2 = \frac{1}{n-1}\sum_{i=1}^{n}(x_i - \bar{x})^2
$$

公式由 MathJax 在浏览器里现算，`mathjax.js` 只在页面出现公式时才去加载那个 2 MB 的包。

## 10 图表

流程图、时序图、状态图都行，写成围栏，构建时不动它，由浏览器渲染：

```mermaid
flowchart LR
  A["Markdown<br/>docs/"] --> B["构建<br/>rebuild.sh"]
  B --> C["静态文件<br/>site/"]
  C --> D["Web 服务器"]
  D --> E["读者"]
```

```mermaid
sequenceDiagram
  读者->>服务器: 请求 /guide/start/
  服务器->>读者: 200 index.html
  读者->>服务器: 请求 swiss.css?v=20261126
  服务器->>读者: 304 或 200（按缓存串判断）
```

图表的配色跟着深浅色走，切一次主题会重画一遍，不会留着一张浅色的图压在深色纸面上。

## 11 按键

键盘操作写成按键样式：按 ++ctrl+alt+t++ 开终端，按 ++esc++ 退出。

## 12 图片

图片放 `docs/assets/` 下，正文用相对路径，点开能放大：

```markdown
![说明](../assets/shot/home.png){ loading=lazy }
```

图片本身不放本页——模板仓库里没有截图库，留位置给你自己放。

## 13 悬停答案

练习答案默认收着，鼠标停在提示上才展开，打印的时候直接印出答案：

<div class="ans-toggle"><span class="ans-hint">答案，悬停显示</span><span class="ans-body"><strong>B</strong></span></div>

写法就是上面这一行 HTML：`ans-hint` 里放提示，`ans-body` 里放答案，外面那层 `ans-toggle` 负责切换。
