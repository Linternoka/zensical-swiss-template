#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""校验上下页只在同一顶层栏目内跳。

用法：tools/check-pagenav.py
遍历 nav 里每一页的构建产物，解析 .site-pagenav 的链接，解析成绝对路径后
检查目标与当前页是否同一顶层栏目；跨栏目就报错。
"""
from __future__ import annotations

import os
import posixpath
import re
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent
SITE = Path(os.environ.get("SITE_DIR") or ROOT / "site")
MK = ROOT / "mkdocs.yml"

LINK_RE = re.compile(r'<a class="pagenav-link[^"]*" href="([^"]+)"')


class Loader(yaml.SafeLoader):
    """mkdocs.yml 里有 !!python/object/apply: 标签，safe_load 会报错。"""


Loader.add_multi_constructor("tag:yaml.org,2002:python/", lambda _l, _s, _n: None)


def url_for(file_path: str) -> str:
    p = file_path[:-3] if file_path.endswith(".md") else file_path
    if p == "index":
        return "/"
    if p.endswith("/index"):
        return "/" + p[: -len("/index")] + "/"
    return "/" + p + "/"


def walk(items, out) -> None:
    for item in items:
        if isinstance(item, str):
            out.append(item)
            continue
        if not isinstance(item, dict):
            continue
        for _key, value in item.items():
            if isinstance(value, str):
                out.append(value)
            elif isinstance(value, list):
                walk(value, out)


def top(url: str) -> str:
    parts = [p for p in url.strip("/").split("/") if p]
    return parts[0] if parts else ""


def main() -> int:
    config = yaml.load(MK.read_text(encoding="utf-8"), Loader=Loader) or {}
    files: list[str] = []
    walk(config.get("nav") or [], files)

    bad, checked = [], 0
    for file_path in files:
        url = url_for(file_path)
        rel = url.strip("/")
        html_path = SITE / "index.html" if not rel else SITE / rel / "index.html"
        if not html_path.exists():
            bad.append((url, "页面不存在", ""))
            continue
        text = html_path.read_text(encoding="utf-8")
        for href in LINK_RE.findall(text):
            target = posixpath.normpath(posixpath.join(url, href)) + "/"
            if not target.startswith("/"):
                target = "/" + target
            checked += 1
            if top(target) != top(url):
                bad.append((url, target, "跨栏目"))
        if "md-footer__inner" in text:
            bad.append((url, "", "引擎上下页没被替换"))

    for url, target, why in bad:
        print(f"✗ {why}: {url} -> {target}")
    print(f"检查 {len(files)} 页、{checked} 个链接，问题 {len(bad)} 条")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
