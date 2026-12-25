Rebuilds media/models/date-single.glb from Mint's CC0 "Dried Date Fruit" (see media/models/CREDITS.md).
Needs python3 (numpy, pygltflib, pillow) and `npm i @gltf-transform/cli@4`. Put the downloaded dried-date-fruit.glb here as date.glb, extract its base colour to tex0.png (see bake.py), then `bash build.sh` → date-opt.glb.
cut.py: cuts the +X fruit out of the cluster, caps and smooths the cut, aligns the long axis to Y, length 1.
bake.py: greyscale colour detail + lengthwise wrinkle height (stored in the occlusion slot; the page uses it as bumpMap).
export.py: writes the raw GLB; build.sh: weld, simplify, resize 1024, WebP, meshopt.
