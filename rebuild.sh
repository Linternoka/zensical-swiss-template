#!/usr/bin/env bash
# 重建站点：./rebuild.sh
# 先在 site.new 里构建，全部成功后再换成 site/；任何一步失败，旧产物原样保留。
# 需要 bash：Linux、macOS、Windows 的 Git Bash 都可以。
set -euo pipefail
cd "$(dirname "$0")"

NEW="site.new"
OLD="site.old"
CFG=".mkdocs.build.yml"

# 虚拟环境两种目录结构（类 Unix 与 Windows）都认
PY=".venv/bin/python"
[ -x "$PY" ] || PY=".venv/Scripts/python.exe"
ZENSICAL=".venv/bin/zensical"
[ -x "$ZENSICAL" ] || ZENSICAL=".venv/Scripts/zensical.exe"

cleanup() { rm -rf "$NEW" "$CFG"; }
trap cleanup EXIT

rm -rf "$NEW"
cp mkdocs.yml "$CFG"
"$PY" - "$NEW" <<'PYCODE'
import re
import sys

path = ".mkdocs.build.yml"
text = open(path, encoding="utf-8").read()
site_dir = sys.argv[1]
if re.search(r"^site_dir:", text, re.M):
    text = re.sub(r"^site_dir:.*$", "site_dir: " + site_dir, text, flags=re.M)
else:
    text = "site_dir: " + site_dir + "\n" + text
open(path, "w", encoding="utf-8").write(text)
PYCODE

echo "Build started"
if ! "$ZENSICAL" build -f "$CFG"; then
  echo "构建失败，site/ 保持原样，未切换" >&2
  exit 1
fi

SITE_DIR="$PWD/$NEW" "$PY" tools/build-pagenav.py
SITE_DIR="$PWD/$NEW" "$PY" tools/build-head-icons.py

rm -rf "$OLD"
if [ -d site ]; then mv site "$OLD"; fi
mv "$NEW" site
rm -rf "$OLD"
echo "ok $(date '+%F %T') -> site/"

# 产物是纯静态文件，拷到任何 Web 根目录就能用。本地预览：
#   python3 -m http.server -d site 8000
