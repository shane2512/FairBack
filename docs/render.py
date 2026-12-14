# /// script
# requires-python = ">=3.11"
# dependencies = ["numpy", "pillow", "skia-python", "fonttools", "brotli"]
# ///
"""Run uv run docs/render.py after npm ci. All artwork is composed locally."""

from io import BytesIO
from pathlib import Path

import numpy as np
import skia as s
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from PIL import Image

docs = Path(__file__).resolve().parent
dest = docs / "images"
root = docs.parent
font_path = (
    root
    / "node_modules/@fontsource-variable/inter-tight/files/inter-tight-latin-wght-normal.woff2"
)


def face(weight):
    f = TTFont(font_path)
    instantiateVariableFont(f, {"wght": weight}, inplace=True)
    f.flavor = None
    data = BytesIO()
    f.save(data)
    return s.Typeface.MakeFromData(s.Data.MakeWithCopy(data.getvalue()))


bold, regular = face(670), face(480)
ink = 0xFF0C1621
sun = 0xFFF6F092
sky = 0xFFA5BDD8
cream = 0xFFF9FAF6
blue = 0xFF536C89
paper = 0xFFE4E7D9
slate = 0xFF1C3045
R = s.Rect.MakeXYWH
surface = s.Surface(3840, 2160)
g = surface.getCanvas()
g.scale(2, 2)
sample = s.SamplingOptions(s.FilterMode.kLinear)


def paint(col, a=1, w=0):
    p = s.Paint(Color=col, AntiAlias=True)
    p.setAlphaf(a)
    if w:
        p.setStyle(s.Paint.kStroke_Style)
        p.setStrokeWidth(w)
        p.setStrokeCap(s.Paint.kRound_Cap)
        p.setStrokeJoin(s.Paint.kRound_Join)
    return p


def box(x, y, w, h, r, col, a=1, line=0):
    g.drawRoundRect(R(x, y, w, h), r, r, paint(col, a, line))


def line(x, y, X, Y, col, w=2, a=1):
    g.drawLine(x, y, X, Y, paint(col, a, w))


def dot(x, y, r, col, a=1, w=0):
    g.drawCircle(x, y, r, paint(col, a, w))


def text(st, x, y, size, col=cream, weight=bold, align=0, tracking=None):
    ft = s.Font(weight, size)
    ft.setSubpixel(True)
    ft.setHinting(s.FontHinting.kNone)
    ft.setEdging(s.Font.Edging.kAntiAlias)
    gap = (
        tracking
        if tracking is not None
        else (-0.037 if weight == bold else -0.014) * size
    )
    widths = [ft.measureText(ch) + gap for ch in st]
    width = sum(widths) - gap
    u = x - width * align
    assert 0 <= u and u + width <= 1920, (st, u, width)
    for ch, w in zip(st, widths):
        g.drawString(ch, u, y, ft, paint(col))
        u += w


def mark(x, y, r, col):
    g.save()
    g.translate(x, y)
    g.scale(r / 18, r / 18)
    dot(0, 0, 18, col, 1, 2.7)
    p = s.Path()
    p.moveTo(-1, -10)
    p.lineTo(-8, -3)
    p.lineTo(-1, 4)
    p.moveTo(-8, -3)
    p.lineTo(3, -3)
    p.cubicTo(11, -3, 11, 9, 3, 9)
    p.lineTo(0, 9)
    g.drawPath(p, paint(col, 1, 2.7))
    g.restore()


def brand(x, y, k, col):
    mark(x, y, 31 * k, sun if col == cream else ink)
    text("FairBack", x + 48 * k, y + 21 * k, 61 * k, col)


def image(file, x, y, w):
    pic = s.Image.MakeFromEncoded(s.Data.MakeFromFileName(str(file)))
    g.drawImageRect(pic, R(x, y, w, w * pic.height() / pic.width()), sample)


def symbol(name, x, y, w):
    image(docs / "logos" / (name + ".png"), x - w / 2, y - w / 2, w)


def save(name):
    pixels = surface.makeImageSnapshot().toarray(
        colorType=s.ColorType.kRGBA_8888_ColorType
    )
    im = (
        Image.fromarray(pixels)
        .convert("RGB")
        .resize((1920, 1080), Image.Resampling.LANCZOS)
    )
    im.save(dest / (name + ".png"), optimize=True)


def waves(y, amp, col):
    x = np.arange(-40, 1980, 9, dtype="f")
    u = x / 1920
    for j in range(27):
        b = j / 26
        yy = y + amp * (
            np.sin(u * 6.4 + 1.28 + b * 2.7) * (0.48 + 0.6 * b)
            + 0.34 * np.sin(u * 10 - 0.7 + b * 3)
            + b * 1.45
        )
        path = s.Path()
        path.addPoly(list(zip(x.tolist(), yy.tolist())), False)
        g.drawPath(path, paint(col, 0.24, 1.5))


def heading(tag, title, col):
    brand(115, 90, 0.86, col)
    text(tag, 1826, 102, 30, col, regular, 1, 3.5)
    text(title, 84, 268, 112, col)


def rule(x, y, X, Y, col):
    line(x, y, X, Y, col, 5)
    for d in [-1, 1]:
        line(X - 16, Y + 16 * d, X, Y, col, 5)


def poster():
    g.clear(ink)
    waves(837, 144, sky)
    brand(148, 144, 1.3, cream)
    # The cutout keeps the cashier and shopper in the same frame.
    x, y, r = 1458, 527, 395
    for i in range(3):
        dot(x, y, r + 29 + i * 38, sky, 0.27, 2)
    for j in range(120):
        t = j * np.pi / 60
        d = r + 29
        length = 18 if j % 5 == 0 else 7
        line(
            x + d * np.cos(t),
            y + d * np.sin(t),
            x + (d + length) * np.cos(t),
            y + (d + length) * np.sin(t),
            sky,
            2,
            0.65,
        )
    dot(x, y, r, paper)
    g.save()
    path = s.Path()
    path.addCircle(x, y, r)
    g.clipPath(path, True)
    dot(1611, 433, 260, sun)
    image(root / "public/shop.webp", 308, 169, 2070)
    g.restore()
    text("Paid in crypto,", 94, 418, 134)
    text("returned fairly.", 94, 560, 134, sun)
    text("Compare both refunds before you sign.", 101, 669, 46, sky, regular)
    for i, (name, label) in enumerate([("sol", "Same tokens"), ("usdc", "Same value")]):
        x = 102 + i * 438
        box(x, 749, 408, 114, 57, cream)
        symbol(name, x + 65, 806, 70 if i == 0 else 60)
        text(label, x + 121, 821, 43, ink)
    text("SOLANA DEVNET", 106, 994, 28, sky, regular, 0, 3)
    dot(392, 983, 4, sun)
    text("Price data by CoinGecko", 434, 994, 32, cream, regular)
    save("poster")


def flow():
    g.clear(cream)
    heading("USER FLOW", "From payment to refund.", ink)
    # Both choices lead back to a single wallet approval.
    for y in [457, 819]:
        for a, b in [(627, 761), (1119, 1293)]:
            p = s.Path()
            p.moveTo(a, 632 if a == 627 else y)
            p.cubicTo(
                a + 75,
                632 if a == 627 else y,
                b - 75,
                y if a == 627 else 632,
                b,
                y if a == 627 else 632,
            )
            g.drawPath(p, paint(blue, 1, 5))
        rule(761, y, 789, y, blue)
    rule(1293, 632, 1321, 632, blue)
    for x in [91, 1333]:
        box(x, 344, 496, 575, 41, ink)
        line(x + 44, 618, x + 450, 618, sky, 2, 0.4)
    line(587, 632, 627, 632, blue, 5)
    for i, (title, body) in enumerate(
        [
            ("Connect", ["Use the shop wallet", "that received the SOL."]),
            ("Verify", ["Paste the signature.", "Check who paid and when."]),
            ("Sign", ["Review the amount and", "fees in your wallet."]),
            ("Share", ["Send the receipt with", "both Explorer links."]),
        ]
    ):
        x = 134 if i < 2 else 1376
        y = 429 + 276 * (i % 2)
        dot(x + 36, y, 35, sun)
        text(str([1, 2, 4, 5][i]), x + 36, y + 14, 39, ink, bold, 0.5)
        text(title, x + 96, y + 20, 61)
        for j, st in enumerate(body):
            text(st, x, y + 101 + 48 * j, 37, cream, regular)
    for j, (label, asset, desc) in enumerate(
        [
            ("Same value", "USDC", "Original INR value"),
            ("Same tokens", "SOL", "Original SOL amount"),
        ]
    ):
        y = 336 + 362 * j
        box(801, y, 318, 242, 34, [sun, sky][j])
        text(label, 960, y + 58, 40, ink, bold, 0.5)
        text(asset, 960, y + 151, 86, ink, bold, 0.5)
        text(desc, 960, y + 208, 29, ink, regular, 0.5)
    dot(846, 638, 30, ink)
    text("3", 846, 650, 34, sun, bold, 0.5)
    text("Choose one", 893, 652, 41, ink)
    text(
        "The refund always goes back to the original payer.",
        960,
        1020,
        43,
        ink,
        regular,
        0.5,
    )
    save("user-flow")


def stack():
    g.clear(ink)
    heading("TECH STACK", "What powers FairBack", cream)
    groups = [
        (
            "Payments",
            "and pricing",
            [
                ("sol", "Solana", "Devnet ledger"),
                ("cg-doc", "CoinGecko", "Market prices"),
                ("usdc", "USDC", "INR equivalent"),
            ],
        ),
        (
            "App and",
            "runtime",
            [
                ("nextjs-icon", "Next.js", "App Router"),
                ("react", "React", "Wallet UI"),
                ("nodejs-icon", "Node.js", "Server runtime"),
            ],
        ),
        (
            "Language",
            "and styling",
            [
                ("typescript", "TypeScript", "Shared types"),
                ("tailwindcss-icon", "Tailwind CSS", "Interface styles"),
            ],
        ),
    ]
    for i, (label, second, items) in enumerate(groups):
        y = 354 + 223 * i
        fill = [sun, sky, paper][i]
        box(89, y, 1742, 201, 34, cream)
        box(89, y, 369, 201, 34, fill)
        box(414, y, 44, 201, 0, fill)
        text(label, 130, y + 92, 46, ink)
        text(second, 130, y + 143, 46, ink)
        w = 1373 / len(items)
        for j, (name, tech, role) in enumerate(items):
            x = 458 + w * j
            if j:
                line(x, y + 42, x, y + 159, blue, 2, 0.3)
            symbol(
                name,
                x + 91,
                y + 100,
                91 if name in ["cg-doc", "usdc", "typescript"] else 111,
            )
            text(tech, x + 175, y + 95, 47, ink)
            text(role, x + 175, y + 145, 35, blue, regular)
    save("tech-stack")


if __name__ == "__main__":
    poster()
    flow()
    stack()
