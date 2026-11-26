# 快速开始

## 需要什么

- Python 3.10 或更高
- 能装 pip 包（引擎从 PyPI 取）
- bash：Linux、macOS、Windows 的 Git Bash 都行（`rebuild.sh` 是 bash 脚本）
- 一块能放静态文件的地方：任意 Web 服务器、对象存储、GitHub Pages 都够，不需要 Node，也不需要数据库

## 三条命令

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
./rebuild.sh
```

Windows 的 Git Bash 里把第二条换成 `.venv/Scripts/pip install -r requirements.txt`，
`rebuild.sh` 自己会认两种虚拟环境目录。

构建成功的输出长这样，最后一行带时间戳：

```text
Build started
...
No issues found
pagenav: 导航内 9 页，改写 9 处上下页
head-icons: 9 页补齐，1 页跳过
ok 2026-11-26 14:30:12 -> site/
```

## 看效果

产物在 `site/`，是纯静态文件，直接起一个本地服务器就能看：

```bash
python3 -m http.server -d site 8000
```

浏览器打开 `http://127.0.0.1:8000/`。别用 `file://` 直接双击 —— 那样 `assets/` 里的绝对路径会断，
站点搜索也取不到索引。

## 构建脚本做了什么

`rebuild.sh` 按顺序做四件事，任何一步失败就停下，旧的 `site/` 保持原样：

1. 把 `mkdocs.yml` 复制成 `.mkdocs.build.yml`，把产物目录改到 `site.new`。
2. 调引擎构建到 `site.new`。
3. 跑后处理：`tools/build-pagenav.py` 重排每页的上下页，`tools/build-head-icons.py` 补 iOS 图标声明。
4. 把旧的 `site/` 挪开，`site.new` 改名成 `site/`，删掉旧的。

为什么要绕这一圈：直接构建进 `site/` 的话，构建中途报错会留下一个半成品站点，
正好被访问到就是白屏或 404。先建到 `site.new`、成功后再整体换名，访问方永远只看到完整的一版。

## 部署

把 `site/` 整个拷到 Web 根目录就行。nginx 的最小配置：

```nginx
server {
    listen 80;
    server_name example.com;
    root /srv/example/site;
    index index.html;

    location / {
        try_files $uri $uri/ $uri/index.html =404;
    }

    # 带 ?v= 的静态资源可以长缓存，其余每次校验
    location ~* ^/assets/.*\.(svg|png|woff2)$ {
        expires 30d;
        add_header Cache-Control "public";
    }
}
```

`try_files` 那一行的 `$uri/index.html` 不能省：这个引擎默认输出目录式网址
（`guide/start/` 而不是 `guide/start.html`），少了它深一层的页面会 404。

## 常见报错

| 报错 | 原因 |
| --- | --- |
| `No module named zensical` | 虚拟环境没建，或者 `rebuild.sh` 跑在系统 python 上 |
| `Permission denied: ./rebuild.sh` | 文件没有执行位：`chmod +x rebuild.sh` |
| 构建成功但页面没变化 | `mkdocs.yml` 里的 `?v=` 没改，浏览器还在用旧 CSS |
| 导航里有页面但打开是 404 | `nav:` 里的路径和实际文件名不一致，注意大小写 |
