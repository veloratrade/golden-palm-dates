#!/usr/bin/env python3
"""Build the multi-scene scroll film from the uploaded scene clips.

Not shipped with the site. Needs ffmpeg and Pillow. Source videos are only read, never changed.

  python3 tools/build-film.py /path/to/uploads

Writes, for every scene N (1..8):
  site/media/film/sN/d/001.webp ...   desktop, 1280x720, full 16:9 frame (nothing cropped)
  site/media/film/sN/m/001.webp ...   phone, 540x960, 9:16 reframed per scene (see MOBILE below)
  site/media/film/sN/{d,m}/poster.webp, blur-in.webp, blur-out.webp
and site/js/film-scenes.js (scene list read by js/film.js).

Phone reframing: each scene has keyframes (u, cx, w): at scene progress u the crop window is centred
at cx (fraction of the source width) and is w of the source width wide. w = 0.3164 is a full-bleed 9:16 crop
(405 of 1280 px). A wider window keeps a wide subject whole (ship, box, plane): it is placed in the upper
part of the 9:16 frame over a blurred, darkened copy of the same frame, with feathered edges.
"""
import glob, json, os, subprocess, sys, tempfile
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "site", "media", "film")
FULL = 405 / 1280  # full-bleed 9:16 window

# id prefix of the uploaded file, trim in seconds, frames per second (desktop, phone), phone keyframes
SCENES = [
    dict(src="631365808", t0=0.0, t1=8.0, fps=(4, 4), soft=0.6, mob=[(0, .30, FULL), (1, .52, FULL)]),               # V1 grove
    dict(src="249736313", t0=0.0, t1=8.0, fps=(6, 6), mob=[(0, .33, FULL), (.5, .44, FULL), (1, .50, FULL)]),  # V2 ripe dates
    dict(src="1019528829", t0=0.0, t1=3.3, fps=(6, 12),                                                     # V3 varieties (before the dissolve)
         mob=[(0, .19, FULL), (.18, .19, FULL), (.42, .49, FULL), (.58, .49, FULL), (.82, .80, FULL), (1, .80, FULL)]),
    dict(src="1019528829", t0=5.3, t1=8.0, fps=(6, 6), mob=[(0, .51, .62), (1, .51, .64)]),                # V3 box (after the dissolve)
    dict(src="120743632", t0=0.0, t1=8.0, fps=(3, 3), mob=[(0, .63, .58), (1, .66, .58)]),                 # V6 port
    dict(src="359546227", t0=0.0, t1=8.0, fps=(5, 6),                                                      # V8 aircraft
         mob=[(0, .72, .50), (.35, .62, .56), (.6, .52, .72), (1, .50, .95)]),
    dict(src="178085318", t0=0.0, t1=8.0, fps=(4, 4), soft=0.6, mob=[(0, .62, FULL), (1, .66, FULL)]),                # V7 trade map
    dict(src="692531346", t0=0.0, t1=8.0, fps=(3, 3), mob=[(0, .48, .62), (1, .50, .62)]),                 # V9 showroom
]
Q_D, Q_M = 60, 66


def ease(t):
    return t * t * (3 - 2 * t)


def window(kfs, u):
    for (u0, c0, w0), (u1, c1, w1) in zip(kfs, kfs[1:]):
        if u <= u1:
            t = 0 if u1 == u0 else ease((u - u0) / (u1 - u0))
            return c0 + (c1 - c0) * t, w0 + (w1 - w0) * t
    return kfs[-1][1], kfs[-1][2]


def phone(img, cx, w):
    W, H = img.size
    ww = max(FULL * W, w * W)
    x0 = min(max(cx * W - ww / 2, 0), W - ww)
    if ww <= FULL * W + 0.5:
        return img.crop((round(x0), 0, round(x0 + ww), H)).resize((540, 960), Image.LANCZOS)
    # background: full-bleed crop around the subject, blurred and darkened
    bx = min(max(cx * W - FULL * W / 2, 0), W - FULL * W)
    bg = img.crop((round(bx), 0, round(bx + FULL * W), H)).resize((540, 960), Image.BILINEAR)
    bg = bg.filter(ImageFilter.GaussianBlur(26))
    bg = Image.blend(bg, Image.new("RGB", bg.size, (38, 24, 14)), 0.38)
    fh = round(540 * H / ww)
    fg = img.crop((round(x0), 0, round(x0 + ww), H)).resize((540, fh), Image.LANCZOS)
    mask = Image.new("L", (540, fh), 255)
    d = ImageDraw.Draw(mask)
    f = 28
    for i in range(f):
        a = round(255 * (i + 1) / (f + 1))
        d.line([(0, i), (539, i)], fill=a)
        d.line([(0, fh - 1 - i), (539, fh - 1 - i)], fill=a)
    y = round((960 - fh) * 0.36)  # above centre: the caption sits at the bottom on phones
    bg.paste(fg, (0, y), mask)
    return bg


def main(src_dir):
    files = {os.path.basename(p).split("_")[0]: p for p in sorted(glob.glob(os.path.join(src_dir, "*.mp4")))}
    manifest = []
    for k, s in enumerate(SCENES, 1):
        src = files[s["src"]]
        dur = s["t1"] - s["t0"]
        with tempfile.TemporaryDirectory() as tmp:
            subprocess.run(["ffmpeg", "-v", "error", "-ss", str(s["t0"]), "-t", str(dur), "-i", src, "-an",
                            "-vf", "fps=24", os.path.join(tmp, "%04d.png")], check=True)
            raw = sorted(glob.glob(os.path.join(tmp, "*.png")))
            entry = {"id": k, "dur": round(dur, 2)}
            for kind, fps in (("d", s["fps"][0]), ("m", s["fps"][1])):
                out = os.path.join(OUT, f"s{k}", kind)
                os.makedirs(out, exist_ok=True)
                for old in glob.glob(os.path.join(out, "*.webp")):
                    os.remove(old)
                n = max(2, round(dur * fps))
                picks = [raw[min(len(raw) - 1, round(i * (len(raw) - 1) / (n - 1)))] for i in range(n)]
                size = 0
                made = []
                for i, p in enumerate(picks):
                    im = Image.open(p).convert("RGB")
                    if s.get("soft"):  # very fine foliage / starfield texture: a light pre-blur halves the file size
                        im = im.filter(ImageFilter.GaussianBlur(s["soft"]))
                    if kind == "d":
                        im = im.resize((1280, 720), Image.LANCZOS) if im.size != (1280, 720) else im
                        q = Q_D
                    else:
                        cx, w = window(s["mob"], i / (n - 1))
                        im = phone(im, cx, w)
                        q = Q_M
                    fn = os.path.join(out, f"{i + 1:03d}.webp")
                    im.save(fn, "WEBP", quality=q, method=6)
                    size += os.path.getsize(fn)
                    made.append(im)
                r = 14 if kind == "d" else 8
                made[0].filter(ImageFilter.GaussianBlur(r)).save(os.path.join(out, "blur-in.webp"), "WEBP", quality=50, method=6)
                made[-1].filter(ImageFilter.GaussianBlur(r)).save(os.path.join(out, "blur-out.webp"), "WEBP", quality=50, method=6)
                made[n // 2].save(os.path.join(out, "poster.webp"), "WEBP", quality=q + 6, method=6)
                entry[kind] = n
                entry[kind + "KB"] = round(size / 1024)
            manifest.append(entry)
            print(entry, flush=True)
    js = os.path.join(ROOT, "site", "js", "film-scenes.js")
    with open(js, "w") as fh:
        fh.write("/* Generated by tools/build-film.py. Frame counts per scene: d = desktop 1280x720, m = phone 540x960. */\n")
        fh.write("window.GPD_SCENES = " + json.dumps([{x: e[x] for x in ("id", "dur", "d", "m")} for e in manifest]) + ";\n")
    tot_d = sum(e["dKB"] for e in manifest)
    tot_m = sum(e["mKB"] for e in manifest)
    print(f"total frames: desktop {tot_d / 1024:.1f} MB, phone {tot_m / 1024:.1f} MB")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "/workspace/files/uploads")
