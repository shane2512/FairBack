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


def face(weight, path=font_path):
    f = TTFont(path)
    instantiateVariableFont(f, {"wght": weight}, inplace=True)
    f.flavor = None
    data = BytesIO()
    f.save(data)
    return s.Typeface.MakeFromData(s.Data.MakeWithCopy(data.getvalue()))


bold, regular = face(670), face(480)
rupee = face(670, str(font_path).replace("-latin-", "-latin-ext-"))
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
    currency = s.Font(rupee, size)
    fonts = [currency if ch == "₹" else ft for ch in st]
    widths = [font.measureText(ch) + gap for font, ch in zip(fonts, st)]
    width = sum(widths) - gap
    u = x - width * align
    assert 0 <= u and u + width <= 1920, (st, u, width)
    for ch, w, font in zip(st, widths, fonts):
        g.drawString(ch, u, y, font, paint(col))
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


def ticket(x, y, w, h, split, fill, bg):
    box(x, y, w, h, 30, fill)
    for side in (x, x + w):
        dot(side, y + split, 13, bg)
    for i in range(26, w - 28, 19):
        line(x + i, y + split, x + i + 9, y + split, ink, 2, 0.48)


def poster():
    g.clear(ink)
    waves(1050, 98, sky)
    brand(139, 113, 1.22, cream)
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
    text("Paid in crypto,", 88, 336, 136)
    text("returned fairly.", 88, 475, 136, sun)
    text("Example: You paid ₹1,000. SOL falls 30%.", 98, 586, 46, cream, regular)
    for i, (name, label, amount, fill) in enumerate([
        ("sol", "Same tokens", "₹700", sky),
        ("usdc", "Same value", "₹1,000", sun),
    ]):
        x = 98 + i * 449
        ticket(x, 644, 420, 244, 91, fill, ink)
        dot(x + 60, 690, 32, cream)
        symbol(name, x + 60, 690, 52 if i == 0 else 47)
        text(label, x + 115, 705, 43, ink)
        text(amount, x + 210, 846, 97, ink, bold, 0.5)
    text("SOLANA DEVNET", 100, 996, 29, sky, regular, 0, 3)
    dot(403, 985, 5, sun)
    text("Price data by CoinGecko", 436, 996, 33, cream, regular)
    save("poster")


def flow():
    g.clear(cream)
    heading("USER FLOW", "From payment to refund.", ink)
    # The two routes start and end at the same junctions.
    for y in (452, 817):
        for a, b, start, end in [(576, 701, 634, y), (1182, 1344, y, 634)]:
            p = s.Path()
            p.moveTo(a, start)
            p.cubicTo(a + 80, start, b - 80, end, b, end)
            g.drawPath(p, paint(blue, 1, 5))
        rule(701, y, 722, y, blue)
    rule(1344, 634, 1365, 634, blue)
    for x in (90, 1380):
        box(x, 340, 450, 588, 36, ink)
        line(x + 36, 634, x + 414, 634, sky, 2, 0.4)
        dot(x + 225, 634, 32, slate)
        line(x + 225, 619, x + 225, 649, sun, 4)
        for d in (-12, 12):
            line(x + 225 + d, 637, x + 225, 649, sun, 4)
    line(540, 634, 576, 634, blue, 5)
    for i, (title, first, second) in enumerate([
        ("Connect", "Use the wallet that", "received the SOL."),
        ("Verify", "Paste the signature.", "Check who paid."),
        ("Sign", "Review the amount", "and network fees."),
        ("Share", "Send the receipt with", "both Explorer links."),
    ]):
        x = 126 if i < 2 else 1416
        y = 424 + 310 * (i % 2)
        dot(x + 35, y, 35, sun)
        text(str([1, 2, 4, 5][i]), x + 35, y + 14, 39, ink, bold, 0.5)
        text(title, x + 92, y + 20, 59)
        text(first, x, y + 99, 39, cream, regular)
        text(second, x, y + 150, 39, cream, regular)
    for i, (label, asset, logo, desc) in enumerate([
        ("Same value", "USDC", "usdc", "Original INR value"),
        ("Same tokens", "SOL", "sol", "Original SOL amount"),
    ]):
        y = 328 + 365 * i
        ticket(738, y, 444, 248, 84, [sun, sky][i], cream)
        text(label, 960, y + 58, 45, ink, bold, 0.5)
        x = 838 + 30 * i
        dot(x, y + 145, 41, cream)
        symbol(logo, x, y + 145, 63 + 9 * i)
        text(asset, x + 61, y + 171, 73, ink)
        text(desc, 960, y + 225, 35, ink, regular, 0.5)
    dot(830, 634, 34, ink)
    text("3", 830, 648, 39, sun, bold, 0.5)
    text("Choose one", 888, 650, 45, ink)
    mark(508, 1008, 24, ink)
    text("The refund goes to the original payer.", 556, 1024, 46, ink)
    save("user-flow")


def stack():
    g.clear(ink)
    waves(264, 75, blue)
    heading("TECH STACK", "What powers FairBack", cream)
    for i, (name, tech, role, fill) in enumerate([
        ("sol", "Solana", "Devnet transactions", sky),
        ("cg-doc", "CoinGecko", "Past and current prices", sun),
        ("usdc", "USDC", "Original value refunds", paper),
    ]):
        x = 90 + 586 * i
        ticket(x, 350, 568, 286, 172, fill, ink)
        dot(x + 95, 436, 61, cream)
        symbol(name, x + 95, 436, 105 if i == 0 else 91)
        text(tech, x + 185, 458, 66, ink)
        text(role, x + 284, 593, 41, ink, regular, 0.5)
    box(90, 662, 1740, 340, 32, cream)
    for i, (name, tech, role) in enumerate([
        ("nextjs-icon", "Next.js", "App Router"),
        ("react", "React", "Wallet UI"),
        ("nodejs-icon", "Node.js", "Server runtime"),
        ("typescript", "TypeScript", "Shared types"),
        ("tailwindcss-icon", "Tailwind CSS", "Interface styles"),
    ]):
        x = 264 + 348 * i
        if i:
            line(x - 174, 714, x - 174, 950, blue, 2, 0.3)
        symbol(name, x, 771, 107 if i == 3 else 127)
        text(tech, x, 898, 48, ink, bold, 0.5)
        text(role, x, 951, 36, blue, regular, 0.5)
    save("tech-stack")


if __name__ == "__main__":
    poster()
    flow()
    stack()
