"""Bake Casual People CC BY 4.0 sources to one draw per rig.
Usage: uv run --no-project --python 3.11 --with bpy==4.5.3 --with pillow==11.3.0 python scripts/production-assets/crowd.py -- SOURCE_DIR OUT_DIR
"""
import json
import struct
import sys
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory

import bpy
from PIL import Image, ImageChops

BASES = ['man-with-backpack','woman-in-denim-jacket','man-in-shorts-and-cap','woman-in-dungarees','man-in-flannel-shirt','woman-in-tracksuit','man-in-polo-shirt','older-man-in-cardigan','woman-in-oversized-sweater','man-in-hoodie']
WARDROBE = ['stripe','jacket','tee_green','tee_red','flannel','track_purple','polo','cardigan','sweater','hoodie']
CELL=128
SIZE=CELL*4
PAD=3

def linear_to_byte(x):
    return max(0,min(255,round(255*(12.92*x if x <= .0031308 else 1.055*x**(1/2.4)-.055))))

def bake(src, dest, cloth):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    data=src.read_bytes()
    length=struct.unpack_from('<I',data,12)[0]
    glb=json.loads(data[20:20+length]); binary=data[28+length:]
    bpy.ops.import_scene.gltf(filepath=str(src))
    obj,=[o for o in bpy.context.scene.objects if o.type=='MESH' and o.find_armature()]
    atlas=Image.new('RGB',(SIZE,SIZE))
    slots={m['name']:i for i,m in enumerate(glb['materials'])}
    assert len(slots)<=16
    tint=[]
    for i,m in enumerate(glb['materials']):
        pbr=m['pbrMetallicRoughness']; f=pbr.get('baseColorFactor',[1,1,1,1]); tex=pbr.get('baseColorTexture')
        if tex:
            image=glb['images'][glb['textures'][tex['index']]['source']]
            view=glb['bufferViews'][image['bufferView']]; start=view.get('byteOffset',0)
            tile=Image.open(BytesIO(binary[start:start+view['byteLength']])).convert('RGB').resize((CELL-2*PAD,CELL-2*PAD),Image.Resampling.LANCZOS)
            tint_map=Image.new('RGB',tile.size,tuple(linear_to_byte(x) for x in f[:3]));tile=ImageChops.multiply(tile,tint_map)
        else:
            tile=Image.new('RGB',(CELL-2*PAD,CELL-2*PAD),tuple(linear_to_byte(x) for x in f[:3]))
        x,y=i%4*CELL,i//4*CELL
        atlas.paste(tile,(x+PAD,y+PAD))
        # Dilate the tile border so mip samples don't pick up neighbouring colors.
        n=tile.width
        atlas.paste(tile.crop((0,0,1,n)).resize((PAD,n)),(x,y+PAD))
        atlas.paste(tile.crop((n-1,0,n,n)).resize((PAD,n)),(x+CELL-PAD,y+PAD))
        top=atlas.crop((x,y+PAD,x+CELL,y+PAD+1)).resize((CELL,PAD));atlas.paste(top,(x,y))
        bottom=atlas.crop((x,y+CELL-PAD-1,x+CELL,y+CELL-PAD)).resize((CELL,PAD));atlas.paste(bottom,(x,y+CELL-PAD))
        if cloth in m['name'].lower() and not any(s in m['name'].lower() for s in ['button','white','seam','strap']):tint.append(i)
    uv=obj.data.uv_layers.active
    if uv is None:uv=obj.data.uv_layers.new(name='Crowd atlas')
    for face in obj.data.polygons:
        i=slots[obj.data.materials[face.material_index].name]
        tex=glb['materials'][i]['pbrMetallicRoughness'].get('baseColorTexture')
        for loop in face.loop_indices:
            u,v=uv.data[loop].uv if tex else (.5,.5)
            u=max(0,min(1,u));v=max(0,min(1,v))
            uv.data[loop].uv=((i%4*CELL+PAD+u*(CELL-2*PAD))/SIZE,1-(i//4*CELL+PAD+(1-v)*(CELL-2*PAD))/SIZE)
        face.material_index=0
    with TemporaryDirectory() as path:
        file=Path(path)/'crowd.png';atlas.save(file)
        image=bpy.data.images.load(str(file));image.pack()
        m=bpy.data.materials.new('Wardrobe atlas');m.use_nodes=True;m.use_backface_culling=False
        shader=m.node_tree.nodes.get('Principled BSDF');shader.inputs['Roughness'].default_value=.79
        node=m.node_tree.nodes.new('ShaderNodeTexImage');node.image=image
        m.node_tree.links.new(node.outputs['Color'],shader.inputs['Base Color'])
        obj.data.materials.clear();obj.data.materials.append(m)
        obj.data.calc_loop_triangles()
        bpy.context.view_layer.objects.active=obj
        modifier=obj.modifiers.new('crowd geometry budget','DECIMATE');modifier.ratio=min(1,9800/len(obj.data.loop_triangles));modifier.use_collapse_triangulate=True
        bpy.ops.object.modifier_apply(modifier=modifier.name)
        dest.parent.mkdir(parents=True,exist_ok=True)
        bpy.ops.object.select_all(action='DESELECT')
        obj.select_set(True);obj.find_armature().select_set(True)
        bpy.ops.export_scene.gltf(filepath=str(dest),export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='NLA_TRACKS',export_image_format='JPEG',export_jpeg_quality=91,export_tangents=False,export_leaf_bone=False)
    # Keep licensing inside the binary as well as in the published notice.
    raw=dest.read_bytes(); length=struct.unpack_from('<I',raw,12)[0]; j=json.loads(raw[20:20+length]); binary=raw[20+length:]
    j['asset']['copyright']=glb['asset']['copyright']+'; BUNK//BELL adaptation: atlased, resized and decimated.'
    j['asset']['extras']=glb['asset'].get('extras',{})
    j['materials'][0]['extras']={'tintTiles':tint}
    text=json.dumps(j,separators=(',',':')).encode();text+=b' '*((-len(text))%4)
    dest.write_bytes(struct.pack('<4sIIII',b'glTF',2,20+len(text)+len(binary),len(text),0x4e4f534a)+text+binary)
    return tint

if __name__=='__main__':
    src,out=map(Path,sys.argv[sys.argv.index('--')+1:])
    for index,(name,part) in enumerate(zip(BASES,WARDROBE)):
        tint=bake(src/f'{name}.glb',out/f'{name}.glb',part)
        print(f'ROSTER {index}: {name} accent tiles {tint}',flush=True)
