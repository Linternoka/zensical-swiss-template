#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""构建后处理：给每个页面补 iOS / 非 SVG 浏览器的图标声明。

主题只输出一行 <link rel="icon" href=".../favicon.svg">，但：
  · iOS Safari 完全不读 SVG favicon，它只认 apple-touch-icon（180×180、不透明、
    不预圆角）。没有这一条时，用户「添加到主屏幕」拿到的是网页截图。
  · 一部分浏览器（老 Safari、部分 WebView）也不画 SVG。
所以在这行后面补一条 32px PNG 兜底和一条 apple-touch-icon。

相对前缀从已有那条 href 里推（深一层的页面是 ../），不用猜目录深度。
"""
import os
import re
import sys

SITE = os.environ.get("SITE_DIR") or "site"
ICON = re.compile(r'<link rel="icon" href="([^"]*)"[^>]*>')

changed = 0
skipped = 0
for root, _dirs, files in os.walk(SITE):
    for name in files:
        if not name.endswith(".html"):
            continue
        path = os.path.join(root, name)
        with open(path, encoding="utf-8") as f:
            html = f.read()
        if "apple-touch-icon" in html:
            skipped += 1
            continue
        m = ICON.search(html)
        if not m:
            skipped += 1
            continue
        href = m.group(1)
        prefix = href[: href.index("assets/")] if "assets/" in href else ""
        add = (
            '\n      <link rel="icon" href="%sassets/favicon-32.png" sizes="32x32" type="image/png">'
            '\n      <link rel="apple-touch-icon" href="%sassets/apple-touch-icon.png" sizes="180x180">'
        ) % (prefix, prefix)
        html = html[: m.end()] + add + html[m.end():]
        with open(path, "w", encoding="utf-8") as f:
            f.write(html)
        changed += 1

print("head-icons: %d 页补齐，%d 页跳过" % (changed, skipped))
