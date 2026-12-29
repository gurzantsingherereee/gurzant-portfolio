#!/usr/bin/env python3
"""Inventory the checked-in AIR binary model/texture sources, not runtime VRAM.
Requires Pillow to read PNG/JPEG/WebP dimensions; use only local repository files.
"""
import collections
import gzip
import io
import json
from pathlib import Path
import struct
from PIL import Image

root = Path(__file__).resolve().parents[1] / "assets/drone"
rows = []

for file in sorted(root.rglob("*")):
    if not file.is_file() or not any(x in file.name for x in (".glb", ".hdr", ".webp", ".png", ".jpg", ".ktx2")):
        continue
    data = file.read_bytes()
    original = data
    if data[:2] == b"\x1f\x8b":
        data = gzip.decompress(data)
    info = {"path": file.relative_to(root).as_posix(), "stored_bytes": len(original), "raw_bytes": len(data)}
    if data[:4] == b"glTF":
        length = struct.unpack_from("<I", data, 12)[0]
        doc = json.loads(data[20:20+length])
        binary = data[20+length+8:]
        images = []
        for image in doc.get("images", []):
            view = doc["bufferViews"][image["bufferView"]]
            start = view.get("byteOffset", 0)
            payload = binary[start:start+view["byteLength"]]
            with Image.open(io.BytesIO(payload)) as bitmap:
                images.append({"format": image.get("mimeType"), "w": bitmap.width, "h": bitmap.height, "bytes": len(payload)})
        # Hypothetical single RGBA8 allocation for every authored image entry.
        # Actual texture object/sampler cloning, cache and GPU compression vary.
        rgba = sum(image["w"] * image["h"] * 4 for image in images)
        info.update(kind="glb", extensions=doc.get("extensionsRequired", []),
                    images=images, rgba8_image_bytes=rgba,
                    rgba8_mipped_estimate=round(rgba*4/3),
                    declared_buffer_bytes=sum(b["byteLength"] for b in doc.get("buffers", [])))
    elif file.suffix.lower() in (".webp", ".png", ".jpg", ".jpeg"):
        with Image.open(io.BytesIO(data)) as bitmap:
            rgba = bitmap.width*bitmap.height*4
            info.update(kind="image", w=bitmap.width, h=bitmap.height,
                        rgba8_image_bytes=rgba, rgba8_mipped_estimate=round(rgba*4/3))
    elif file.suffix.lower() == ".hdr":
        # Radiance RGBE header orientation/dimensions; runtime uses half/float
        # based on loader, not network RGBE size and not ordinary RGBA8.
        dim = next((line for line in data[:4096].splitlines() if line.startswith(b"-Y ") and b"+X " in line), None)
        if dim:
            _, height, _, width = dim.split()
            info.update(kind="hdri", w=int(width), h=int(height))
        else:
            info.update(kind="hdri", warning="unparsed resolution")
    else:
        info.update(kind="unknown")
    rows.append(info)
print(json.dumps(rows, indent=2))
