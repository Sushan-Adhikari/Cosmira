"""Cuts each planet out of its photo: a square around the disc, for the page and for the 3D view.

    python tools/pictures.py FOLDER    # with sun.img, mercury.img and so on, listed in public/media/credits.json
"""
import pathlib
import sys

import numpy as np
from PIL import Image

OUT = pathlib.Path(__file__).resolve().parent.parent / "public/media"
for name in ("sun", "mercury", "venus", "earth", "mars", "jupiter", "saturn", "uranus", "neptune", "comet"):
    photo = Image.open(pathlib.Path(sys.argv[1]) / f"{name}.img").convert("RGB")
    if name not in ("comet", "saturn"):
        bright = np.asarray(photo.convert("L")) > 24
        rows, columns = np.flatnonzero(bright.mean(1) > 0.02), np.flatnonzero(bright.mean(0) > 0.02)
        left, right, top, bottom = columns[0], columns[-1], rows[0], rows[-1]
        half, x, y = max(right - left, bottom - top) / 2, (left + right) / 2, (top + bottom) / 2
        photo = photo.crop([round(v) for v in (x - half, y - half, x + half, y + half)])
    photo.thumbnail((560, 560), Image.LANCZOS)
    photo.save(OUT / f"{name}.webp", quality=80)
    small = photo.copy()
    small.thumbnail((180, 180), Image.LANCZOS)
    small.save(OUT / "planets" / f"{name}.webp", quality=80)
