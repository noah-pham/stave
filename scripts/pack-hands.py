import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SHOTS = Path(sys.argv[1])
SHEET = Path(__file__).parent.parent / "src/components/piano/stage/hands.avif"
CELL = (400, 338)
GRIPS = ("1", "2", "3", "4", "5", "chord")


def shot(name):
    return np.asarray(Image.open(SHOTS / f"{name}.png").convert("RGB")).astype(float) / 255


def blurred(values, radius):
    image = Image.fromarray(np.round(np.clip(values, 0, 1) * 255).astype("u1"))
    return np.asarray(image.filter(ImageFilter.GaussianBlur(radius))) / 255


def playing_hand(solid):
    mask = Image.fromarray(np.where(solid > 0.05, 255, 0).astype("u1")).copy()
    row = solid.shape[0] // 2
    ImageDraw.floodfill(mask, (int(np.median(np.flatnonzero(solid[row] > 0.9))), row), 128)
    return np.asarray(mask) == 128


def cut_out(hand, grip):
    played, black, white, piano = (shot(f"{hand}-{grip}-{kind}") for kind in ("hand", "black", "white", "piano"))
    height = played.shape[0]
    solid = 1 - (white - black).mean(axis=2) / 0.86
    solid = np.clip((solid - 0.06) / 0.88, 0, 1)
    solid *= playing_hand(solid)

    clear = solid < 0.02
    bright = piano.mean(axis=2) > 0.35
    known = (clear & bright).astype(float)
    shade = np.clip(played.mean(axis=2) / np.maximum(piano.mean(axis=2), 0.01), 0, 1)
    light = np.ones_like(shade)
    for radius in (20, 5):
        near = blurred(known, radius)
        light = np.where(near > 0.05, blurred(np.where(known, shade, 0), radius) / np.maximum(near, 0.05), light)
    light = np.clip(light / 0.88, 0, 1)
    keys_end = height * 0.37
    light = 1 - (1 - light) * np.clip((keys_end + 8 - np.arange(height)) / 40, 0, 1)[:, None]

    alpha = 1 - (1 - solid) * light
    colour = played - ((1 - solid) * light)[..., None] * piano
    colour = np.where(solid[..., None] > 0.02, colour / np.maximum(alpha, 0.01)[..., None], 0)
    pixels = np.dstack([np.clip(colour, 0, 1), alpha])
    premultiplied = pixels.copy()
    premultiplied[..., :3] *= alpha[..., None]
    small = [
        np.asarray(Image.fromarray(premultiplied[..., i].astype("f4")).resize(CELL, Image.LANCZOS)) for i in range(4)
    ]
    small = np.clip(np.dstack(small), 0, 1)
    small[..., :3] = np.clip(small[..., :3] / np.maximum(small[..., 3:], 0.01), 0, 1)
    return Image.fromarray(np.round(small * 255).astype("u1"), "RGBA")


sheet = Image.new("RGBA", (CELL[0] * len(GRIPS), CELL[1] * 2))
for row, hand in enumerate(("rh", "lh")):
    for column, grip in enumerate(GRIPS):
        sheet.paste(cut_out(hand, grip), (column * CELL[0], row * CELL[1]))
sheet.save(SHEET, quality=45, speed=0)
