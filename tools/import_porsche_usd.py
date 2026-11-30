"""Blender -b --python tools/import_porsche_usd.py -- extracted_directory output.glb."""
import bpy,json,pathlib,sys
args=sys.argv[sys.argv.index('--')+1:];bpy.ops.wm.read_factory_settings(use_empty=True)
d=json.loads((pathlib.Path(args[0])/'model.json').read_text());materials={}
for key,src in d['materials'].items():
 mat=bpy.data.materials.new(src['name']);mat.use_nodes=True;bsdf=mat.node_tree.nodes.get('Principled BSDF');nodes=mat.node_tree.nodes;links=mat.node_tree.links
 for name,socket in [('diffuseColor','Base Color'),('metallic','Metallic'),('roughness','Roughness'),('opacity','Alpha')]:
  value=src['inputs'].get(name)
  if isinstance(value,dict):
   tex=nodes.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(value['texture'],check_existing=True)
   if name!='diffuseColor':tex.image.colorspace_settings.name='Non-Color'
   links.new(tex.outputs['Color'],bsdf.inputs[socket])
  elif value is not None:bsdf.inputs[socket].default_value=tuple(value)+(1,) if isinstance(value,list) else value
 if 'glass' in src['name']:bsdf.inputs['Alpha'].default_value=.28;bsdf.inputs['Roughness'].default_value=.1;mat.surface_render_method='DITHERED'
 materials[key]=mat
for src in d['meshes']:
 if src['material'].endswith('/coat'):continue
 mesh=bpy.data.meshes.new(src['name']);mesh.from_pydata(src['vs'],[],src['faces']);mesh.materials.append(materials[src['material']]);mesh.update()
 if src['uv']:
  uv=mesh.uv_layers.new(name='UVMap')
  for loop in mesh.loops:uv.data[loop.index].uv=src['uv'][loop.index if src['uvmode']=='faceVarying' else loop.vertex_index]
 for p in mesh.polygons:p.use_smooth=True
 obj=bpy.data.objects.new(src['name'],mesh);bpy.context.collection.objects.link(obj)
bpy.ops.export_scene.gltf(filepath=args[1],export_format='GLB',export_image_format='AUTO')
