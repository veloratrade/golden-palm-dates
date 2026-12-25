import numpy as np, pygltflib, io, sys
from PIL import Image, ImageOps, ImageFilter
d=np.load('single.npz'); P,N,UV,F=d['P'],d['N'],d['UV'],d['F']
def png(path):
    buf=io.BytesIO(); Image.open(path).convert('L').save(buf,'PNG'); return buf.getvalue()
tex=png('detail.png'); hgt=png('height.png')
def b(x): return x.tobytes()
parts=[b(P),b(N),b(UV),b(F.astype(np.uint32)),tex,hgt]
offs=[];blob=b''
for p in parts:
    while len(blob)%4: blob+=b'\0'
    offs.append(len(blob)); blob+=p
G=pygltflib.GLTF2(asset=pygltflib.Asset(generator='gp-date-cut'))
G.buffers=[pygltflib.Buffer(byteLength=len(blob))]
G.bufferViews=[pygltflib.BufferView(buffer=0,byteOffset=o,byteLength=len(p),target=t) for o,p,t in zip(offs,parts,[34962,34962,34962,34963,None,None])]
G.accessors=[pygltflib.Accessor(bufferView=0,componentType=5126,count=len(P),type='VEC3',min=P.min(0).tolist(),max=P.max(0).tolist()),
 pygltflib.Accessor(bufferView=1,componentType=5126,count=len(P),type='VEC3'),
 pygltflib.Accessor(bufferView=2,componentType=5126,count=len(P),type='VEC2'),
 pygltflib.Accessor(bufferView=3,componentType=5125,count=F.size,type='SCALAR')]
G.images=[pygltflib.Image(bufferView=4,mimeType='image/png'),pygltflib.Image(bufferView=5,mimeType='image/png')]
G.samplers=[pygltflib.Sampler()]; G.textures=[pygltflib.Texture(source=0,sampler=0),pygltflib.Texture(source=1,sampler=0)]
G.materials=[pygltflib.Material(name='date',pbrMetallicRoughness=pygltflib.PbrMetallicRoughness(baseColorTexture=pygltflib.TextureInfo(index=0),metallicFactor=0,roughnessFactor=0.5),occlusionTexture=pygltflib.OcclusionTextureInfo(index=1))]
G.meshes=[pygltflib.Mesh(name='date',primitives=[pygltflib.Primitive(attributes=pygltflib.Attributes(POSITION=0,NORMAL=1,TEXCOORD_0=2),indices=3,material=0)])]
G.nodes=[pygltflib.Node(name='date',mesh=0)]; G.scenes=[pygltflib.Scene(nodes=[0])]; G.scene=0
G.set_binary_blob(blob); G.save('single_raw.glb'); print(len(P),len(F))
