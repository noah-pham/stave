import gzip
import struct
import sys
from pathlib import Path

import numpy as np
from PIL import Image

POSTER = Path(__file__).parent.parent / "src/components/piano/stage/poster.webp"
STAGE_LIGHT = (1.04, 1.01, 0.97)

source, target = map(Path, sys.argv[1:3])
(target / "upright").mkdir(parents=True, exist_ok=True)


def read(data, kind, count, width, offset):
    return np.frombuffer(data, kind, count * width, offset).reshape(-1, width)


def pack(values):
    steps = np.diff(values, axis=0, prepend=np.zeros((1, values.shape[1]), values.dtype)).astype(values.dtype)
    planes = np.ascontiguousarray(steps.T).view("u1").reshape(-1, values.dtype.itemsize)
    return planes.T.tobytes()


def write(name, count, size, parts):
    packed = struct.pack("II", count, size) + b"".join(map(pack, parts))
    (target / name).write_bytes(gzip.compress(packed, 9, mtime=0))


def hand():
    data = gzip.open(source / "hand.dat").read()
    count, size = struct.unpack("II", data[:8])
    position = np.round(read(data, "f4", count, 3, 8) * 128).astype("i2")
    normal = np.round(read(data, "f4", count, 3, 8 + 12 * count) * 512).astype("i2")
    joint = read(data, "u1", count, 4, 8 + 24 * count)
    weight = np.round(read(data, "f4", count, 4, 8 + 28 * count) * 255).astype("u1")
    skin = read(data, "u1", count, 4, 8 + 44 * count)
    index = read(data, "u2", size, 1, 8 + 48 * count)
    joint = np.where(weight > 0, joint, 0).astype("u1")
    write("hand.mesh", count, size, (position, normal, index, joint, weight, skin))


def piano():
    data = gzip.open(source / "upright/piano.dat").read()
    count, size = struct.unpack("II", data[:8])
    position = np.ascontiguousarray(np.frombuffer(data, "i2", 3 * count, 8).reshape(3, -1).T)
    part = np.ascontiguousarray(np.frombuffer(data, "u1", 2 * count, 8 + 6 * count).reshape(2, -1).T)
    steps = read(data, "u4", size, 1, 8 + 8 * count)
    index = np.cumsum(steps, dtype="u4").reshape(-1, 1)
    write("upright/piano.mesh", count, size, (index, position, part))


def plate(name, width):
    return Image.open(source / f"upright/{name}.webp").convert("RGB").resize((width, width * 9 // 16), Image.LANCZOS)


def small_plate(name):
    plate(name, 2560).save(target / f"upright/{name}-2560.webp", quality=88, method=6)


def poster():
    colour = np.asarray(plate("intimate", 1600)) / 255
    colour = np.where(colour > 0.74, 1 - np.exp(-(colour - 0.74) * 3.3) * 0.26, colour)
    grey = colour.mean(axis=2, keepdims=True)
    colour = (grey + (colour - grey) * 0.3) * STAGE_LIGHT
    colour[: len(colour) // 2] = 0
    image = Image.fromarray(np.round(np.clip(colour, 0, 1) * 255).astype("u1"))
    image.save(POSTER, quality=72, method=6)


hand()
piano()
small_plate("intimate")
small_plate("intimate-open")
poster()
