"""Editable architectural assemblies for the fictional library. Metres, Blender Z up.
The exported front is toward -Z in Babylon. Collision is intentionally separate.
"""
from pathlib import Path
import random
import sys
import bpy
from prepare import export

OUT=Path(sys.argv[-1])

def linear(h):
    srgb=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4 for c in srgb)

def mat(name,hex,rough=.64,metal=0,alpha=1):
    m=bpy.data.materials.new(name);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*linear(hex),1)
    p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
    p.inputs['Alpha'].default_value=alpha
    return m

def extrude(name,section,y0,y1,surface,bevel=.012):
    n=len(section)
    coords=[(x,y,z) for y in (y0,y1) for x,z in section]
    faces=[tuple(range(n)),tuple(range(n*2-1,n-1,-1))]+[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]
    m=bpy.data.meshes.new(name);m.from_pydata(coords,[],faces);m.update()
    o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o)
    m.materials.append(surface)
    uv=m.uv_layers.new(name='Metre UV')
    for p in m.polygons:
        for i in p.loop_indices:
            x,y,z=m.vertices[m.loops[i].vertex_index].co
            uv.data[i].uv=((y if abs(p.normal.x)>.6 else x)/2.1,(y if abs(p.normal.z)>.6 else z)/2.1)
    if bevel:
        bpy.context.view_layer.objects.active=o
        b=o.modifiers.new('machined edge','BEVEL');b.width=bevel;b.segments=2;b.affect='EDGES'
        bpy.ops.object.modifier_apply(modifier=b.name)
        w=o.modifiers.new('weighted corner normals','WEIGHTED_NORMAL');w.keep_sharp=True
        bpy.ops.object.modifier_apply(modifier=w.name)
    return o

def slab(name,x,z,w,h,y0,y1,m,b=.012):
    return extrude(name,[(x-w/2,z-h/2),(x+w/2,z-h/2),(x+w/2,z+h/2),(x-w/2,z+h/2)],y0,y1,m,b)

def join_materials():
    bpy.ops.object.select_all(action='DESELECT')
    for material in bpy.data.materials:
        objs=[o for o in bpy.context.scene.objects if o.type=='MESH' and o.data.materials[0]==material]
        if not objs: continue
        for o in objs:o.select_set(True)
        bpy.context.view_layer.objects.active=objs[0];bpy.ops.object.join();objs[0].name=material.name
        bpy.ops.object.select_all(action='DESELECT')

def front():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    plaster=mat('facade.plaster','e9decb')
    stone=mat('facade.stone','b5a180')
    dark=mat('facade.anodised','323d3b',.43,.6)
    trim=mat('facade.terracotta','935139',.78)
    seal=mat('facade.gasket','202827',.8)
    glass=mat('facade.glass','8bad9e',.17,.08,.33)
    # Retain the two existing simulation wall proxies, including the asymmetric opening.
    # The glTF loader flips X in this scene. These are Blender-space widths.
    for side in [-1,1]:
        before=set(bpy.context.scene.objects)
        x=side*5.03
        slab('tile dado',x,.36,6.25,.72,-.225,.237,trim)
        slab('infill below the window',x,.90,6.25,.36,-.225,.225,plaster)
        slab('cast top spandrel',x,3.42,6.25,.82,-.225,.225,plaster)
        for dx,w in [(-2.87,.51),(2.87,.51)]:
            slab('load-bearing masonry pier',x+dx,1.98,w,1.82,-.225,.225,plaster,.021)
        slab('dripstone cill',x,1.057,5.36,.11,-.231,.365,stone,.019)
        slab('precast shade lip',x,2.965,5.45,.12,-.036,.348,stone,.018)
        # Stepped reveal, two frame profiles, rubber perimeter and individual panes.
        for dx in [-2.6,2.6]:
            slab('reveal jamb',x+dx,1.985,.105,1.81,-.226,.229,stone)
        for z in [1.15,2.84]:
            slab('sash frame',x,z,5.18,.088,-.118,.024,dark,.004)
        for n in range(7):
            xx=x-2.56+n*(5.12/6)
            slab('anodised mullion',xx,1.99,.058,1.74,-.118,.025,dark,.006)
            if n<6:
                xx+=5.12/12
                slab('seal bottom',xx,1.197,.8,.018,-.068,.002,seal,.002)
                slab('seal upper',xx,2.792,.8,.018,-.068,.002,seal,.002)
                slab('laminated lite',xx,1.993,.794,1.61,-.053,-.04,glass,0)
        slab('operable upper transom',x,2.55,5.10,.045,-.123,.036,dark,.004)
        for n in [1,4]:
            xx=x-2.56+n*(5.12/6)+.53
            slab('latch plate',xx,2.48,.038,.072,-.031,.063,dark,.004)
        # Doorway surround and perforated maintenance trim beyond the outer sash.
        slab('entrance jamb',side*1.84,1.71,.22,3.42,-.29,.34,stone,.023)
        for n in range(6):
            xx=side*(7.78+n*.075)
            slab('warm clay vertical relief',xx,.42,.043,.83,.237,.255,stone,.004)
        old_min,old_max=(-8.165,-1.73) if side<0 else (1.73,8.165)
        new_min,new_max=(-8.25,-2.25) if side<0 else (3.0,8.2)
        factor=(new_max-new_min)/(old_max-old_min)
        for obj in set(bpy.context.scene.objects)-before:
            for v in obj.data.vertices:v.co.x=new_min+(v.co.x-old_min)*factor
            obj.data.update()
    slab('continuous cast fascia',0,3.65,16.55,.34,-.23,.31,plaster,.02)
    slab('entry sign back plate',0,3.23,6.58,.49,.17,.31,dark,.019)
    slab('vestibule header',.375,3.50,5.46,.22,-.235,.34,stone,.023)
    join_materials()
    export(OUT/'library-front.glb')


def vertex_tint_collection(objects,shared):
    for obj in objects:
        source=obj.data.materials[0].node_tree.nodes.get('Principled BSDF')
        tint=tuple(source.inputs['Base Color'].default_value)
        color=obj.data.color_attributes.new(name='Book palette',type='BYTE_COLOR',domain='CORNER')
        for entry in color.data:entry.color=tint
        obj.data.materials.clear()
        obj.data.materials.append(shared)
    tree=shared.node_tree
    attr=tree.nodes.new('ShaderNodeVertexColor');attr.layer_name='Book palette'
    tree.links.new(attr.outputs['Color'],tree.nodes.get('Principled BSDF').inputs['Base Color'])


def collection():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    wood=mat('bookcase.oak','926133',.48)
    wood_edge=mat('bookcase.end-grain','ba905c',.55)
    backing=mat('bookcase.inside','735239',.7)
    paper=mat('bookcase.paper','d1be94',.84)
    ink=mat('bookcase.foil','d1a46d',.7,.15)
    colors=[mat('bookcase.book.'+str(i),c,.74) for i,c in enumerate(['4a624b','ad784e','2d4852','793d30','c69647','595067'])]
    r=random.Random(41)
    # The opening front faces +Y in Blender; the back of the shelf is negative Y.
    slab('oak facing',0,.98,2.59,1.89,-.20,-.11,backing,.018)
    for x in [-1.31,0,1.31]: slab('oak full height stile',x,.97,.09,1.93,-.19,.23,wood,.017)
    for i in range(5):
        z=.09+i*.449
        slab('shelf',0,z,2.69,.055,-.181,.225,wood,.012)
        slab('solid oak edge',0,z,2.69,.041,.225,.25,wood_edge,.007)
        if i==4:continue
        for side in [-1,1]:
            x=side*.645-.54
            for j in range(10):
                w=r.uniform(.048,.116);h=r.uniform(.18,.36);d=r.uniform(.10,.20)
                if j in (3,8) and r.random()<.65:
                    x+=r.uniform(.036,.14);continue
                if x+w/2>=side*.645+.55:break
                m=colors[r.randrange(len(colors))]; b=z+.028+h/2
                front=.085+r.uniform(-.017,.023)
                slab('folded hard cover spine',x,b,w,h,front-.028,front,m,.004)
                slab('loose bound pages',x,b,max(.025,w-.012),h-.018,front-d,front-.02,paper,0)
                if j%2==0:
                    for v in [.23,.30]:slab('foil rule',x,b+h*v,w*.53,.007,front,front+.0025,ink,0)
                x+=w+r.uniform(.008,.026)
    book_materials={paper,ink,*colors}
    books=[o for o in bpy.context.scene.objects if o.type=='MESH' and o.data.materials[0] in book_materials]
    case=[o for o in bpy.context.scene.objects if o.type=='MESH' and o not in books]
    vertex_tint_collection(books,mat('bookcase.bound-volumes','ffffff',.74))
    vertex_tint_collection(case,mat('bookcase.joinery','ffffff',.51))
    join_materials()
    export(OUT/'library-bookcase.glb')

front()
collection()