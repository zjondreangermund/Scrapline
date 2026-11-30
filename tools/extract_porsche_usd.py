"""python3 tools/extract_porsche_usd.py source.usdz output_directory; requires usd-core."""
from pxr import Usd,UsdGeom,UsdShade,Gf
import json,zipfile,pathlib,sys
p=pathlib.Path(sys.argv[1]);folder=pathlib.Path(sys.argv[2]);folder.mkdir(exist_ok=True)
with zipfile.ZipFile(p) as z:z.extractall(folder)
s=Usd.Stage.Open(str(folder/'scene.usdc'));cache=UsdGeom.XformCache();mats={};meshes=[]
for prim in s.Traverse():
 if prim.IsA(UsdShade.Material):
  shader=UsdShade.Material(prim).ComputeSurfaceSource()[0];inputs={}
  if shader:
   for inp in shader.GetInputs():
    name=inp.GetBaseName();src=inp.GetConnectedSource();v=inp.Get()
    if src:
     f=UsdShade.Shader(src[0].GetPrim()).GetInput('file').Get()
     if f:inputs[name]={'texture':str(folder/f.path)}
    elif v is not None:inputs[name]=list(v) if isinstance(v,(Gf.Vec3f,Gf.Vec4f)) else v
  mats[str(prim.GetPath())]={'name':prim.GetName(),'inputs':inputs}
 if prim.IsA(UsdGeom.Mesh):
  mesh=UsdGeom.Mesh(prim);transform=cache.GetLocalToWorldTransform(prim);vs=[]
  for point in mesh.GetPointsAttr().Get():
   v=transform.Transform(Gf.Vec3d(point));vs.append([v[0],-v[2],v[1]])
  inds=list(mesh.GetFaceVertexIndicesAttr().Get());faces=[];k=0
  for n in mesh.GetFaceVertexCountsAttr().Get():faces.append(inds[k:k+n]);k+=n
  pv=UsdGeom.PrimvarsAPI(prim).GetPrimvar('st0');uv=pv.ComputeFlattened() if pv else None;bound=UsdShade.MaterialBindingAPI(prim).ComputeBoundMaterial()[0]
  meshes.append({'name':prim.GetName(),'vs':vs,'faces':faces,'uv':[list(v) for v in uv] if uv else [],'uvmode':str(pv.GetInterpolation()) if pv else '', 'material':str(bound.GetPath())})
(folder/'model.json').write_text(json.dumps({'materials':mats,'meshes':meshes}))
print('EXTRACTED',len(meshes),'meshes')
