set -e
G=node_modules/.bin/gltf-transform
python3 cut.py 0.12 45 >/dev/null && python3 bake.py >/dev/null && python3 export.py >/dev/null
$G weld single_raw.glb s1.glb >/dev/null && $G simplify s1.glb s2.glb --ratio ${RATIO:-0.65} --error 0.0008 >/dev/null && $G resize s2.glb s3.glb --width 1024 --height 1024 >/dev/null&& $G webp s3.glb s4.glb --quality 80 >/dev/null && $G meshopt s4.glb date-opt.glb --level medium >/dev/null; ls -l date-opt.glb
