#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""logo 生成器

站的标志名在下面 SITE_NAME，生成时写进 SVG 的 aria-label。


标记是三维物体的正交投影，不是二维拼出来的形状。

世界坐标：X 右、Y 上、Z 朝观察者；屏幕取 (x, −y)。
平面的初始姿态是水平的（法线 +Y，张成 X 与 Z），整体施加

    R = Ry(yaw) · Rx(pitch) · Rz(roll)

三张纸沿法线负方向叠开，箭头沿法线正方向。所以「箭头垂直于平面」是构造出来
的——箭头方向就是法线投影到屏幕上的方向，跟平面的透视是同一套数。

    n = R·(0,1,0)
    N = (n_x, −n_y)          ← 屏幕上箭头该指的方向

当前参数下箭头偏离竖直约 16°。roll 越大，法线越接近竖直；yaw / pitch 决定
平面的透视形状。

输出（都在 docs/assets/）：
    logo-light.svg / logo-dark.svg / favicon.svg
    apple-touch-icon.png / favicon-32.png / favicon.ico

PNG / ICO 需要 Pillow；没装就只刷新 SVG。
"""
import argparse
import math
import os
import shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEFAULT_ASSETS = os.path.join(ROOT, "docs", "assets")

INK_LIGHT = "#0a0a0a"
INK_DARK = "#f2f2f2"
PAPER = "#fcfcfb"

INK_RGB = (10, 10, 10)
PAPER_RGB = (242, 242, 242)

# ---------- 三维姿态 ----------
YAW = 30.0
PITCH = 55.0
ROLL = 16.0
LAYER_GAP = 0.19           # 纸与纸之间沿法线的间距（0.105 太挤，叠不出层）
LAYER_OPS = (0.26, 0.58, 1.0)
HIDDEN_OP = 0.0            # 穿进平面那截默认不画，小尺寸下只剩一团脏点
SHAFT_EXTEND = 2.0         # detail 版把箭杆往纸背面延长几倍，伸出纸缘才看得见
HOLE_STROKE = 1.7          # 破口：箭头轮廓外这一圈是洞壁，纸被穿透后露出的厚度
ARROW_SHIFT = 1.30
ARROW_SCALE = 1.30         # 大图用的倍数
SMALL_SCALE = 1.16         # 小图（顶栏 / 抽屉）的箭头倍数
SMALL_GAP = 0.42           # 小图的层间距：48px 下 0.19 的三层只差 3.8px，糊成毛边

TWO_TONE = os.environ.get("LOGO_TWOTONE", "1") != "0"
ARROW_STROKE = 0.5         # 箭头同色描边，40px 下不糊

D = math.radians

def rx(a):
    c, s = math.cos(a), math.sin(a)
    return [[1, 0, 0], [0, c, -s], [0, s, c]]

def ry(a):
    c, s = math.cos(a), math.sin(a)
    return [[c, 0, s], [0, 1, 0], [-s, 0, c]]

def rz(a):
    c, s = math.cos(a), math.sin(a)
    return [[c, -s, 0], [s, c, 0], [0, 0, 1]]

def mm(A, B):
    return [[sum(A[i][k] * B[k][j] for k in range(3)) for j in range(3)] for i in range(3)]

def mv(M, v):
    return tuple(sum(M[i][k] * v[k] for k in range(3)) for i in range(3))

def project(p):
    return (p[0], -p[1])

def model(side=1.0, arrow_scale=None, arrow_shift=None, layer_gap=None):
    R = mm(mm(ry(D(YAW)), rx(D(PITCH))), rz(D(ROLL)))
    u, v, n = mv(R, (1, 0, 0)), mv(R, (0, 0, 1)), mv(R, (0, 1, 0))
    h = side / 2

    gap = LAYER_GAP if layer_gap is None else layer_gap
    sheets = []
    for k in (2, 1, 0):
        c = tuple(-n[i] * gap * k for i in range(3))
        sheets.append([project(tuple(c[i] + su * h * u[i] + sv * h * v[i] for i in range(3)))
                       for su, sv in ((-1, -1), (1, -1), (1, 1), (-1, 1))])

    N = project(n)
    L = math.hypot(*N) or 1.0
    nd = (N[0] / L, N[1] / L)        # 屏幕上的法线方向
    pd = (-nd[1], nd[0])

    def arrow(base, tip, half_shaft, half_head, head_len):
        span = math.hypot(tip[0] - base[0], tip[1] - base[1]) or 1.0
        hb = (tip[0] - (tip[0] - base[0]) / span * head_len,
              tip[1] - (tip[1] - base[1]) / span * head_len)
        return [
            (base[0] + pd[0] * half_shaft, base[1] + pd[1] * half_shaft),
            (hb[0] + pd[0] * half_shaft, hb[1] + pd[1] * half_shaft),
            (hb[0] + pd[0] * half_head, hb[1] + pd[1] * half_head),
            tip,
            (hb[0] - pd[0] * half_head, hb[1] - pd[1] * half_head),
            (hb[0] - pd[0] * half_shaft, hb[1] - pd[1] * half_shaft),
            (base[0] - pd[0] * half_shaft, base[1] - pd[1] * half_shaft),
        ]

    # 箭头不再从纸心穿出去，沿法线反方向挪一段，尖端落回纸面里，
    # 看起来像一枚压在纸上的光标，而不是扎穿纸面的针。
    sc = ARROW_SCALE if arrow_scale is None else arrow_scale
    sh = ARROW_SHIFT if arrow_shift is None else arrow_shift
    m = sc / ARROW_SCALE
    c0 = (-nd[0] * sh * L, -nd[1] * sh * L)
    up = arrow(c0,
               (c0[0] + nd[0] * L * 0.98 * sc, c0[1] + nd[1] * L * 0.98 * sc),
               0.062 * m, 0.212 * m, 0.36 * m)
    tail = (c0[0] - nd[0] * L * 0.42, c0[1] - nd[1] * L * 0.42)
    down = [(c0[0] + pd[0] * 0.038, c0[1] + pd[1] * 0.038),
            (tail[0] + pd[0] * 0.038, tail[1] + pd[1] * 0.038),
            (tail[0] - pd[0] * 0.038, tail[1] - pd[1] * 0.038),
            (c0[0] - pd[0] * 0.038, c0[1] - pd[1] * 0.038)]
    lean = math.degrees(math.atan2(nd[0], -nd[1]))
    return sheets, up, down, lean

def compose(size=24.0, pad=1.8, arrow_scale=None, arrow_shift=None, layer_gap=None):
    sheets, up, down, lean = model(1.0, arrow_scale, arrow_shift, layer_gap)
    pts = [p for q in sheets for p in q] + up
    minx = min(p[0] for p in pts)
    maxx = max(p[0] for p in pts)
    miny = min(p[1] for p in pts)
    maxy = max(p[1] for p in pts)
    w, h = maxx - minx, maxy - miny
    box = size - pad * 2
    s = box / max(w, h)
    ox = (size - w * s) / 2 - minx * s
    oy = (size - h * s) / 2 - miny * s

    def T(p):
        return (p[0] * s + ox, p[1] * s + oy)

    return ([([T(p) for p in q], op) for q, op in zip(sheets, LAYER_OPS)],
            [T(p) for p in up], [T(p) for p in down])

# ---------- 矢量 ----------
def d_of(pts):
    return "M" + " L".join("%.2f,%.2f" % (x, y) for x, y in pts) + " Z"

def stack_markup(layers, color):
    # 带 class 是给首页那个动态标志用的：页面脚本把 SVG 内联进来之后，
    # 只让 .mk-arrow 沿法线方向循环起落，纸层保持不动。
    return "\n".join('<path class="mk-sheet mk-s%d" d="%s" fill="%s" fill-opacity="%.2f"/>'
                     % (i + 1, d_of(pts), color, op)
                     for i, (pts, op) in enumerate(layers))

def extend_shaft(down, k=2.0):
    """把箭杆往纸的背面延长。

    down 的四个点是 [杆底+pd, 杆尾+pd, 杆尾−pd, 杆底−pd]。杆尾两点按 k 倍往外推，
    推出去的部分会伸出纸的轮廓，在纸缘外面露出来 —— 这是「箭从纸下面穿上来」
    唯一能被看见的地方：中间那段被不透明的纸层盖住了。
    """
    p0, p1, p2, p3 = down
    dx = (p1[0] - p0[0]) * k
    dy = (p1[1] - p0[1]) * k
    return [p0, (p1[0] + dx, p1[1] + dy), (p2[0] + dx, p2[1] + dy), p3]


def mark_body(stack, up, down, ink, page, clip_id, detail=False, wall=("#7d7d7d", "#2e2e2e")):
    """平面 + 向量。

    露在外面的那截是两色：落到平面轮廓里换用背景色，否则会和平面同色看不见。
    穿进平面里的那截半透明，压在平面上，像是透过来看见的。

    detail=True 时才画「穿进平面里的那截」——首页那枚放大到 187px 才看得见，
    40px 的顶栏标志上它只会糊成一个脏点。
    """
    clip = "".join('<path d="%s"/>' % d_of(pts) for pts, _op in stack)
    d_up = d_of(up)
    shaft = ''
    if detail:
        shaft = ('<path class="mk-arrow-shaft" d="%s" fill="%s"/>\n'
                 % (d_of(extend_shaft(down, SHAFT_EXTEND)), ink))
    # 洞壁不是一圈匀色描边（那看着像给箭头加了个灰框），
    # 沿法线方向从纸内到纸外做渐变：靠里那侧受光浅，靠外那侧压深。
    grad = ''
    if detail:
        grad = ('<linearGradient id="%s-wall" gradientUnits="userSpaceOnUse" '
                'x1="9.83" y1="19.70" x2="14.17" y2="4.30">'
                '<stop offset="0" stop-color="%s"/><stop offset="1" stop-color="%s"/>'
                '</linearGradient>' % (clip_id, wall[0], wall[1]))
    return (
        '<defs><clipPath id="%s">%s</clipPath>%s</defs>\n' % (clip_id, clip, grad)
        + shaft
        + stack_markup(stack, ink) + "\n"
        # 破口：箭头轮廓外面这一圈就是纸被打穿后露出的洞壁，
        # 它不参加动画 —— 洞是纸上的，纸不会跟着箭头跑。
        + ('<g clip-path="url(#%s)" class="mk-hole"><path d="%s" fill="none" stroke="%s" '
           'stroke-width="%.2f" stroke-linejoin="round"/></g>\n'
           % (clip_id, d_up, "url(#%s-wall)" % clip_id, HOLE_STROKE) if detail else '')
        + '<g class="mk-arrow"><path d="%s" fill="%s" stroke="%s" stroke-width="%.2f" '
          'stroke-linejoin="round"/></g>\n'
          % (d_up, ink, ink, ARROW_STROKE)
        # 纸面里那半截单独放在一层里：外层不参与动画，clip-path 才固定在纸面上，
        # 箭头动多少，白色区域就自动裁多少。要是把它塞进 .mk-arrow 一起动，
        # clip 会跟着变换，白色部分就整体跟着箭头跑了。
        + ('<g clip-path="url(#%s)"><path class="mk-arrow-body" d="%s" fill="%s" stroke="%s" '
           'stroke-width="%.2f" stroke-linejoin="round"/></g>'
           % (clip_id, d_up, page, page, ARROW_STROKE) if TWO_TONE else '')
    )

SITE_NAME = "示例站"


def mark_svg(ink, page, label=None, detail=False, wall=("#7d7d7d", "#2e2e2e"),
             arrow_scale=None, arrow_shift=None, single=False, layer_gap=None):
    label = label or SITE_NAME
    stack, up, down = compose(arrow_scale=arrow_scale, arrow_shift=arrow_shift, layer_gap=layer_gap)
    if single:
        # 保留最大那张纸，但把它的不透明度拉满 —— 它本来是最底层（0.26），
        # 直接留用会让整块变成浅灰。
        stack = [(stack[0][0], 1.0)]
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" role="img" '
            'aria-label="%s">\n%s\n</svg>\n'
            % (label, mark_body(stack, up, down, ink, page, "plane", detail, wall)))

def favicon_svg():
    """标签页图标：底块 + 单层平面 + 向量。颜色对调（底块墨色、平面纸色）。"""
    stack, up, down = compose()
    body = mark_body(stack[-1:], up, down, PAPER, INK_LIGHT, "plane")
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" role="img" '
            'aria-label="%s">\n'
            '<rect width="32" height="32" rx="6" fill="%s"/>\n'
            '<g transform="translate(5,5)">\n%s\n</g>\n</svg>\n' % (SITE_NAME, INK_LIGHT, body))

# ---------- 位图 ----------
def raster(size, ratio=0.62, ss=4, single=False, with_arrow=True):
    from PIL import Image, ImageDraw, ImageChops

    stack, up, down = compose()
    if single:
        # 保留最大那张纸，但把它的不透明度拉满 —— 它本来是最底层（0.26），
        # 直接留用会让整块变成浅灰。
        stack = [(stack[0][0], 1.0)]

    S = size * ss
    k = (S * ratio) / 24.0
    off = (S - S * ratio) / 2

    def place(pts):
        return [(p[0] * k + off, p[1] * k + off) for p in pts]

    img = Image.new("RGBA", (S, S), INK_RGB + (255,))

    def stamp(pts, rgb, alpha=1.0, mask=None, grow=0):
        layer = Image.new("RGBA", (S, S), (0, 0, 0, 0))
        ImageDraw.Draw(layer).polygon(place(pts), fill=rgb + (int(round(alpha * 255)),))
        if grow:
            from PIL import ImageFilter
            layer.putalpha(layer.getchannel("A").filter(ImageFilter.MaxFilter(grow * 2 + 1)))
        if mask is not None:
            layer.putalpha(ImageChops.multiply(layer.getchannel("A"), mask))
        return Image.alpha_composite(img, layer)

    for pts, op in stack:
        img = stamp(pts, PAPER_RGB, op)

    if not with_arrow:
        return img.resize((size, size), Image.LANCZOS)

    silhouette = Image.new("L", (S, S), 0)
    sd = ImageDraw.Draw(silhouette)
    for pts, _op in stack:
        sd.polygon(place(pts), fill=255)

    grow = max(1, int(round(ARROW_STROKE * k)))
    img = stamp(down, INK_RGB, HIDDEN_OP, mask=silhouette)
    img = stamp(up, PAPER_RGB, grow=grow)
    img = stamp(up, INK_RGB, 1.0, mask=silhouette, grow=grow)

    return img.resize((size, size), Image.LANCZOS)

# ---------- 落盘 ----------
def write_text(assets, name, text):
    p = os.path.join(assets, name)
    with open(p, "w", encoding="utf-8") as f:
        f.write(text)
    print("%-22s %5d B" % (name, len(text.encode("utf-8"))))

def write_icons(assets):
    try:
        from PIL import Image  # noqa: F401
    except ImportError:
        print("未装 Pillow，跳过 PNG / ICO")
        return

    def save(img, name):
        p = os.path.join(assets, name)
        img.save(p, optimize=True)
        print("%-22s %5d B" % (name, os.path.getsize(p)))

    save(raster(180, ratio=0.58).convert("RGB"), "apple-touch-icon.png")
    save(raster(32, ratio=0.76, single=True).convert("RGB"), "favicon-32.png")

    frames = [raster(48, ratio=0.76, single=True),
              raster(32, ratio=0.76, single=True),
              raster(16, ratio=0.8, single=True, with_arrow=False)]
    ico = os.path.join(assets, "favicon.ico")
    frames[0].save(ico, format="ICO", sizes=[(48, 48), (32, 32), (16, 16)])
    print("%-22s %5d B" % ("favicon.ico", os.path.getsize(ico)))

    if os.environ.get("LOGO_PREVIEW"):
        raster(16, ratio=0.8, single=True, with_arrow=False).save(os.path.join(assets, "favicon-16.png"))

def copy_root_icons(assets):
    """根路径那两份也要跟着换。

    iOS 会直连 /apple-touch-icon.png、浏览器会直连 /favicon.ico，不走 assets/。
    早先手工复制过一次，后来重生成忘了同步，根路径一直是旧图。
    """
    root = os.path.dirname(os.path.abspath(assets))
    for name in ("favicon.ico", "apple-touch-icon.png"):
        src = os.path.join(assets, name)
        if os.path.exists(src):
            shutil.copyfile(src, os.path.join(root, name))
            print("%-22s -> docs/%s" % (name, name))


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--assets", default=DEFAULT_ASSETS)
    args = ap.parse_args()
    os.makedirs(args.assets, exist_ok=True)

    _s, _u, _d, lean = model()
    print("法线偏离竖直 %.1f°" % lean)
    write_text(args.assets, "logo-light.svg", mark_svg(INK_LIGHT, PAPER))
    write_text(args.assets, "logo-dark.svg", mark_svg(INK_DARK, INK_LIGHT))

    write_text(args.assets, "favicon.svg", favicon_svg())
    write_icons(args.assets)
    copy_root_icons(args.assets)
