import pygltflib, numpy as np
def load(path="date.glb"):
    g=pygltflib.GLTF2().load(path); blob=g.binary_blob(); p=g.meshes[0].primitives[0]
    def acc(i,dt,n):
        a=g.accessors[i]; bv=g.bufferViews[a.bufferView]; off=(bv.byteOffset or 0)+(a.byteOffset or 0)
        return np.frombuffer(blob,dtype=dt,count=a.count*n,offset=off).reshape(a.count,n) if n>1 else np.frombuffer(blob,dtype=dt,count=a.count,offset=off)
    P=acc(p.attributes.POSITION,np.float32,3); N=acc(p.attributes.NORMAL,np.float32,3); UV=acc(p.attributes.TEXCOORD_0,np.float32,2)
    I=acc(p.indices,np.uint32,1).reshape(-1,3)
    return P.copy(),N.copy(),UV.copy(),I.copy()
