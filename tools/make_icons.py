"""Generate toolbar icons for the extension (no binary assets to edit by hand)."""

import os

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ICONS = os.path.join(ROOT, "icons")
os.makedirs(ICONS, exist_ok=True)


def make(size: int) -> None:
    scale = 4
    canvas = size * scale
    image = Image.new("RGBA", (canvas, canvas), (0, 0, 0, 0))

    draw = ImageDraw.Draw(image)
    for y in range(canvas):
        t = y / canvas
        color = (
            int(124 + (230 - 124) * t),
            int(92 + (70 - 92) * t),
            255,
            255,
        )
        draw.line((0, y, canvas, y), fill=color)

    mask = Image.new("L", (canvas, canvas), 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        (0, 0, canvas - 1, canvas - 1),
        radius=int(canvas * 0.23),
        fill=255,
    )
    image.putalpha(mask)

    draw = ImageDraw.Draw(image)
    stroke = max(2, int(canvas * 0.055))
    center = canvas // 2
    draw.line(
        (center, int(canvas * 0.22), center, int(canvas * 0.62)),
        fill="white",
        width=stroke,
    )
    draw.polygon(
        [
            (center - int(canvas * 0.11), int(canvas * 0.50)),
            (center + int(canvas * 0.11), int(canvas * 0.50)),
            (center, int(canvas * 0.70)),
        ],
        fill="white",
    )
    draw.line(
        (int(canvas * 0.28), int(canvas * 0.79), int(canvas * 0.72), int(canvas * 0.79)),
        fill="white",
        width=stroke,
    )

    image.resize((size, size), Image.Resampling.LANCZOS).save(
        os.path.join(ICONS, f"icon{size}.png")
    )


for icon_size in (16, 48, 128):
    make(icon_size)

print("Icons written to", ICONS)
