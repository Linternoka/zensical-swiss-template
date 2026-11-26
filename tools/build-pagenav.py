#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""构建后重排每页的「上一页 / 下一页」。

Zensical/MkDocs 把 nav 拍平后按顺序硬连：一个栏目的最后一页，下一页会跳到隔壁栏目
（「每日英语总览 → 下一页 = 教程说明」这种）。这里改成：只在同一个顶层栏目内前后走，
到栏目边界就停，跨栏目靠顶栏和侧栏。

用法（rebuild.sh 里调）：tools/build-pagenav.py
必须在 zensical build 之后跑（会改 site/ 下的 HTML）。
"""
from __future__ import annotations

import os
import posixpath
import re
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent
SITE = Path(os.environ.get("SITE_DIR") or ROOT / "site")
MK = ROOT / "mkdocs.yml"

NAV_RE = re.compile(r'<nav class="md-footer__inner[^"]*"[^>]*>.*?</nav>', re.S)


class Loader(yaml.SafeLoader):
    """mkdocs.yml 里有 !!python/object/apply:pymdownx.slugs.slugify 这类标签，
    safe_load 会直接报错；这里只取 nav，遇到 python 标签一律当空值。"""


Loader.add_multi_constructor("tag:yaml.org,2002:python/", lambda _l, _s, _n: None)


def load_config(path: Path) -> dict:
    return yaml.load(path.read_text(encoding="utf-8"), Loader=Loader) or {}


def escape(text: str) -> str:
    return (text.replace("&", "&amp;").replace("<", "&lt;")
            .replace(">", "&gt;").replace('"', "&quot;"))


def url_for(file_path: str) -> str:
    p = file_path[:-3] if file_path.endswith(".md") else file_path
    if p == "index":
        return "/"
    if p.endswith("/index"):
        return "/" + p[: -len("/index")] + "/"
    return "/" + p + "/"


def walk(items, tab, out) -> None:
    """把 nav 拍平成一串 (file, title, 顶层栏目名)。"""
    for item in items:
        if isinstance(item, str):                      # 裸路径写法：标题留空由页面自己定
            out.append((item, Path(item).stem, tab or item))
            continue
        if not isinstance(item, dict):
            continue
        for key, value in item.items():
            if isinstance(value, str):
                out.append((value, key, tab or key))
            elif isinstance(value, list):
                walk(value, tab or key, out)


def rel_url(from_url: str, to_url: str) -> str:
    rel = posixpath.relpath(to_url.rstrip("/") or "/", from_url.rstrip("/") or "/")
    if rel == ".":
        return "./"
    return rel + "/"


def build_map(entries) -> dict[str, tuple]:
    """按顶层栏目分组，给出每页的 (上一页, 下一页, 栏目名)。"""
    sections: dict[str, list[tuple[str, str]]] = {}
    for file_path, title, tab in entries:
        sections.setdefault(tab, []).append((file_path, title))
    out = {}
    for pages in sections.values():
        for i, (file_path, title) in enumerate(pages):
            out[url_for(file_path)] = (
                pages[i - 1] if i > 0 else None,
                pages[i + 1] if i + 1 < len(pages) else None,
                title,
            )
    return out


def render_nav(url: str, prev, nxt) -> str:
    if not prev and not nxt:      # 单页栏目：整条去掉，别留一条空框
        return ""
    parts = []
    if prev:
        parts.append(
            f'<a class="pagenav-link pagenav-prev" href="{rel_url(url, url_for(prev[0]))}" '
            f'title="上一页：{escape(prev[1])}">'
            f'<span class="pagenav-dir">← 上一页</span>'
            f'<span class="pagenav-title">{escape(prev[1])}</span></a>'
        )
    else:
        parts.append('<span class="pagenav-empty"></span>')
    if nxt:
        parts.append(
            f'<a class="pagenav-link pagenav-next" href="{rel_url(url, url_for(nxt[0]))}" '
            f'title="下一页：{escape(nxt[1])}">'
            f'<span class="pagenav-title">{escape(nxt[1])}</span>'
            f'<span class="pagenav-dir">下一页 →</span></a>'
        )
    return ('<nav class="site-pagenav md-grid" aria-label="页内导航">'
            + "".join(parts) + "</nav>")


def main() -> int:
    config = load_config(MK)
    entries: list[tuple[str, str, str]] = []
    walk(config.get("nav") or [], None, entries)
    nav_map = build_map(entries)

    rewritten = 0
    for url, (prev, nxt, _title) in nav_map.items():
        rel = url.strip("/")
        html_path = SITE / "index.html" if not rel else SITE / rel / "index.html"
        if not html_path.exists():
            continue
        text = html_path.read_text(encoding="utf-8")
        if not NAV_RE.search(text):
            continue
        text, count = NAV_RE.subn(render_nav(url, prev, nxt), text, count=1)
        html_path.write_text(text, encoding="utf-8")
        rewritten += count

    print(f"pagenav: 导航内 {len(nav_map)} 页，改写 {rewritten} 处上下页")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
