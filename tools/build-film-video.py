#!/usr/bin/env python3
"""Encode the eight film scenes as short muted videos (replaces the WebP frame sequences for playback).

Not shipped with the site. Needs ffmpeg and Pillow. Source videos are only read, never changed.

  python3 tools/build-film-video.py /path/to/uploads

Writes site/media/film/sN/d.mp4 (1280x720, the full 16:9 frame) and site/media/film/sN/m.mp4
(540x960, the phone reframing from build-film.py: same keyframe windows, now at the full 24 fps),
H.264 High, no audio, faststart, a keyframe every 6 frames and no B-frames: the player scrubs these
with the scroll (currentTime), and a short GOP keeps every seek quick and sharp. The scroll-scrubbed frame sets played at
3-6 fps and blended neighbouring frames, which stuttered, ghosted moving subjects and softened detail;
the videos play at the source's own 24 fps.
Scene 1 (grove) gets a light denoise: its foliage texture shimmers from frame to frame in the source.
"""
import glob, importlib.util, os, subprocess, sys
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("bf", os.path.join(HERE, "build-film.py"))
bf = importlib.util.module_from_spec(spec); spec.loader.exec_module(bf)
OUT = bf.OUT
CRF_D, CRF_M = 24, 25
DENOISE = {0: "hqdn3d=1.5:1.5:4:4"}
CRF_OVERRIDE = {0: (26, 27)}  # the grove: foliage costs bits; a slightly higher CRF keeps it near the others


def enc_args(crf, out):
    return ["-an", "-c:v", "libx264", "-preset", "slow", "-crf", str(crf), "-profile:v", "high", "-pix_fmt", "yuv420p",
            "-g", "6", "-keyint_min", "6", "-sc_threshold", "0", "-bf", "0", "-movflags", "+faststart", "-y", out]


def main(src_dir):
    files = {os.path.basename(p).split("_")[0]: p for p in sorted(glob.glob(os.path.join(src_dir, "*.mp4")))}
    total = {"d": 0, "m": 0}
    only = set(int(x) for x in sys.argv[2:]) if len(sys.argv) > 2 else None
    for i, s in enumerate(bf.SCENES):
        if only and (i + 1) not in only:
            continue
        src = files[s["src"]]
        dur = s["t1"] - s["t0"]
        d = os.path.join(OUT, "s%d" % (i + 1))
        os.makedirs(d, exist_ok=True)
        crf_d, crf_m = CRF_OVERRIDE.get(i, (CRF_D, CRF_M))
        vf = DENOISE.get(i)
        # desktop: trim only (plus denoise where listed)
        cmd = ["ffmpeg", "-v", "error", "-ss", str(s["t0"]), "-t", str(dur), "-i", src]
        if vf:
            cmd += ["-vf", vf]
        subprocess.run(cmd + enc_args(crf_d, os.path.join(d, "d.mp4")), check=True)
        # phone: decode every frame, reframe with the scene's keyframe windows, pipe to the encoder
        dec = subprocess.Popen(["ffmpeg", "-v", "error", "-ss", str(s["t0"]), "-t", str(dur), "-i", src] +
                               (["-vf", vf] if vf else []) +
                               ["-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
        enc = subprocess.Popen(["ffmpeg", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "540x960", "-r", "24", "-i", "-"] +
                               enc_args(crf_m, os.path.join(d, "m.mp4")), stdin=subprocess.PIPE)
        n = int(round(dur * 24))
        fsz = 1280 * 720 * 3
        for k in range(n):
            buf = dec.stdout.read(fsz)
            if len(buf) < fsz:
                break
            img = Image.frombytes("RGB", (1280, 720), buf)
            cx, w = bf.window(s["mob"], k / max(1, n - 1))
            enc.stdin.write(bf.phone(img, cx, w).tobytes())
        dec.stdout.close(); dec.wait()
        enc.stdin.close(); enc.wait()
        sd, sm = os.path.getsize(os.path.join(d, "d.mp4")), os.path.getsize(os.path.join(d, "m.mp4"))
        total["d"] += sd; total["m"] += sm
        print({"scene": i + 1, "sec": dur, "dKB": sd // 1024, "mKB": sm // 1024}, flush=True)
    print("total desktop %.1f MB, phone %.1f MB" % (total["d"] / 1048576, total["m"] / 1048576))


if __name__ == "__main__":
    main(sys.argv[1])
