#!/usr/bin/env python3
"""Build the scroll film: seven uncut clips joined on matching light.

Not shipped with the site. Needs ffmpeg, numpy and Pillow. Source videos are only read, never changed.

  python3 tools/build-film-seq.py /path/to/uploads

Clips, in order and uncut (the varieties clip keeps its box reveal; the ripe-dates clip keeps its last close-up):
  1 grove (V1) - 2 ripe dates (V2) - 3 varieties and box (V3, all 8 s) - 4 port (V6) - 5 aircraft (V8)
  6 trade map (V7) - 7 showroom (V9)

Writes site/media/film/c<N>/{d,m}.mp4 (1280x720 / 540x960, H.264, no audio, a keyframe every 6 frames and no
B-frames so scroll scrubbing seeks instantly), c<N>/{d,m}/poster.webp (first frame) and site/js/film-scenes.js.

Joins: almost every clip has the sun or a strong light in it. For each clip the brightest point of its first
and last frame is measured (heavily blurred luminance, so it finds the sun or the glow, not a sparkle), for
both the desktop and the phone version. js/film.js zooms the outgoing clip into its last light and the next clip
out of its first light, aligned on the same spot of the screen, so the shots pass through one continuous light.
"""
import glob, importlib.util, json, os, subprocess, sys
import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
spec = importlib.util.spec_from_file_location("bf", os.path.join(HERE, "build-film.py"))
bf = importlib.util.module_from_spec(spec); spec.loader.exec_module(bf)
F = bf.FULL
OUT = os.path.join(ROOT, "site", "media", "film")

CLIPS = [
    dict(src="631365808", denoise=True, mob=[(0, .30, F), (1, .52, F)]),                                     # V1 grove
    dict(src="249736313", mob=[(0, .33, F), (.5, .44, F), (1, .50, F)]),                                     # V2 ripe dates
    dict(src="1019528829", mob=[(0, .19, F), (.074, .19, F), (.173, .49, F), (.239, .49, F), (.338, .80, F),  # V3 varieties, box
                                (.41, .80, F), (.66, .51, .62), (1, .51, .64)]),
    dict(src="120743632", mob=[(0, .63, .58), (1, .66, .58)]),                                               # V6 port
    dict(src="359546227", mob=[(0, .72, .50), (.35, .62, .56), (.6, .52, .72), (1, .50, .95)]),             # V8 aircraft
    dict(src="178085318", mob=[(0, .62, F), (1, .66, F)]),                                                   # V7 trade map
    dict(src="692531346", mob=[(0, .48, .62), (1, .50, .62)]),                                               # V9 showroom
]
CAPTIONS = [[0], [1], [2, 3], [4], [5], [6], [7]]  # caption lines shown over each clip (clip 3 carries two)


def enc(crf, out):
    return ["-an", "-c:v", "libx264", "-preset", "slow", "-crf", str(crf), "-profile:v", "high", "-pix_fmt", "yuv420p",
            "-g", "6", "-keyint_min", "6", "-sc_threshold", "0", "-bf", "0", "-movflags", "+faststart", "-y", out]


def light(img):
    """Brightest region of a frame as (x, y) fractions."""
    g = img.convert("L").resize((160, 90), Image.BILINEAR).filter(ImageFilter.GaussianBlur(7))
    a = np.asarray(g, np.float32)
    y, x = np.unravel_index(int(a.argmax()), a.shape)
    return [round(x / 159, 3), round(y / 89, 3)]


def frames(path, w, h, last=False):
    args = ["ffmpeg", "-v", "error"] + (["-sseof", "-0.06"] if last else []) + ["-i", path, "-frames:v", "1",
                                                                                 "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
    buf = subprocess.run(args, capture_output=True, check=True).stdout
    return Image.frombytes("RGB", (w, h), buf[: w * h * 3])


def main(src_dir):
    files = {}
    for p in sorted(glob.glob(os.path.join(src_dir, "*.mp4"))):
        files.setdefault(os.path.basename(p).split("_")[0], p)
    meta = []
    tot = {"d": 0, "m": 0}
    for i, c in enumerate(CLIPS):
        src = files[c["src"]]
        d = os.path.join(OUT, "c%d" % (i + 1))
        for sub in ("d", "m"):
            os.makedirs(os.path.join(d, sub), exist_ok=True)
        vf = ["-vf", "hqdn3d=1.5:1.5:4:4"] if c.get("denoise") else []
        crf_d, crf_m = (26, 27) if c.get("denoise") else (24, 25)
        dv, mv = os.path.join(d, "d.mp4"), os.path.join(d, "m.mp4")
        subprocess.run(["ffmpeg", "-v", "error", "-i", src] + vf + enc(crf_d, dv), check=True)
        dec = subprocess.Popen(["ffmpeg", "-v", "error", "-i", src] + vf + ["-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                               stdout=subprocess.PIPE)
        e = subprocess.Popen(["ffmpeg", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "540x960", "-r", "24", "-i", "-"] +
                             enc(crf_m, mv), stdin=subprocess.PIPE)
        n, fsz = 192, 1280 * 720 * 3
        for k in range(n):
            buf = dec.stdout.read(fsz)
            if len(buf) < fsz:
                break
            cx, w = bf.window(c["mob"], k / (n - 1))
            e.stdin.write(bf.phone(Image.frombytes("RGB", (1280, 720), buf), cx, w).tobytes())
        dec.stdout.close(); dec.wait(); e.stdin.close(); e.wait()
        row = {"id": i + 1, "caps": CAPTIONS[i]}
        for sub, path, size in (("d", dv, (1280, 720)), ("m", mv, (540, 960))):
            f0, f1 = frames(path, *size), frames(path, *size, last=True)
            f0.save(os.path.join(d, sub, "poster.webp"), "WEBP", quality=72, method=6)
            row[sub] = {"in": light(f0), "out": light(f1)}
        dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", dv],
                                   capture_output=True, text=True).stdout.strip() or 8)
        row["dur"] = round(dur, 3)
        meta.append(row)
        tot["d"] += os.path.getsize(dv); tot["m"] += os.path.getsize(mv)
        print(row, os.path.getsize(dv) // 1024, "KB d", os.path.getsize(mv) // 1024, "KB m", flush=True)
    with open(os.path.join(ROOT, "site", "js", "film-scenes.js"), "w") as fh:
        fh.write("/* Generated by tools/build-film-seq.py. Clips c1..c7; caps = caption lines per clip;\n"
                 "   in / out = brightest point (x, y fractions) of the first / last frame, desktop (d) and phone (m). */\n")
        fh.write("window.GPD_SCENES = " + json.dumps(meta) + ";\n")
    print("total desktop %.1f MB, phone %.1f MB" % (tot["d"] / 1048576, tot["m"] / 1048576))


if __name__ == "__main__":
    main(sys.argv[1])
