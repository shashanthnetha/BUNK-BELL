"""Offline Blender 4.5 production prep. See docs/ASSET_PIPELINE.md for invocations."""
import argparse
from pathlib import Path
import sys
import bpy
from mathutils import Quaternion, Vector


def load(path):
    before = set(bpy.data.objects)
    if path.suffix.lower() == '.fbx':
        bpy.ops.import_scene.fbx(filepath=str(path))
    else:
        bpy.ops.import_scene.gltf(filepath=str(path))
    return set(bpy.data.objects) - before


def export(destination, animated=False):
    destination.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=str(destination), export_format='GLB',
        export_animations=animated, export_animation_mode='NLA_TRACKS',
        export_tangents=True, export_image_format='JPEG', export_jpeg_quality=89,
        export_extras=True, export_frame_range=False, export_leaf_bone=False)


def optimize(objects, goal, size, preserve_cards=False):
    meshes = [o for o in objects if o.type == 'MESH']
    def faces(o):
        o.data.calc_loop_triangles()
        return len(o.data.loop_triangles)
    estimates = {o:faces(o) for o in meshes}
    eligible = [o for o in meshes if not preserve_cards or 'lea' not in o.name.lower()]
    protected = sum(estimates[o] for o in meshes if o not in eligible)
    ratio = min(1, max(.015, (goal-protected)/max(1,sum(estimates[o] for o in eligible))))
    for o in eligible:
        if ratio>=1 or estimates[o]<24:
            continue
        bpy.context.view_layer.objects.active=o
        mod=o.modifiers.new('triangle budget (preserve UVs and skin groups)','DECIMATE')
        mod.ratio=ratio
        mod.use_collapse_triangulate=True
        bpy.ops.object.modifier_apply(modifier=mod.name)
    for image in bpy.data.images:
        w,h=image.size
        if max(w,h)>size:
            factor=size/max(w,h)
            image.scale(round(w*factor),round(h*factor))
            image.pack()
    print('Prepared triangles:',sum(faces(o) for o in meshes))


BONES = dict(Hips='pelvis', Spine='spine_01', Spine01='spine_02', Spine02='spine_03', neck='neck_01', Head='Head')
for side, suffix in [('Left','l'),('Right','r')]:
    for target, source in [('Shoulder','clavicle'),('Arm','upperarm'),('ForeArm','lowerarm'),('Hand','hand'),
                           ('UpLeg','thigh'),('Leg','calf'),('Foot','foot'),('ToeBase','ball')]:
        BONES[side+target]=source+'_'+suffix

CLIPS = {'idle':'Idle_Loop','walk':'Walk_Loop','jog':'Jog_Fwd_Loop','sprint':'Sprint_Loop',
         'crouch':'Crouch_Fwd_Loop','crouch-idle':'Crouch_Idle_Loop',
         'interact':'Interact','chat':'Idle_Talking_Loop','turn':'Walk_Loop'}


def bake_hero(args):
    scene=bpy.context.scene
    scene.render.fps=30
    dst_objects=load(args.source)
    dst,= [o for o in dst_objects if o.type=='ARMATURE']
    dst.animation_data_clear()
    dst.animation_data_create()
    optimize(dst_objects,args.triangles,args.texture)
    bpy.context.view_layer.update()
    # The naked vertex coordinates of an imported skin do not include its
    # inverse binds. Measure evaluated vertices in the neutral bind pose.
    # Keep the already-normalized source's feet origin and ground the
    # final clips after export, with the actual glTF inverse binds.
    bpy.context.view_layer.update()
    src_objects=load(args.motion)
    src,= [o for o in src_objects if o.type=='ARMATURE']
    motion={track.name:track.strips[0].action for track in src.animation_data.nla_tracks if len(track.strips)==1}
    if not set(CLIPS.values())<=set(motion):
        raise RuntimeError(f'Missing motion tracks: {set(CLIPS.values())-set(motion)}')
    src.animation_data.use_nla=False
    basis_src=src.matrix_world.to_quaternion()
    basis_dst=dst.matrix_world.to_quaternion()
    scale=dst.matrix_world.to_scale().z
    src_pelvis=src.data.bones['pelvis'].head_local
    src_rest={b.name:b.matrix_local.to_quaternion() for b in src.data.bones}
    dst_rest={b.name:b.matrix_local.to_quaternion() for b in dst.data.bones}
    # T-pose source versus A-pose target: align the arm segments while retaining target roll.
    # Other bones use bind-relative world motion, not a direct quaternion/name copy.
    offsets={}
    for dn,sn in BONES.items():
        d=dst.data.bones[dn]; s=src.data.bones[sn]
        world_d=basis_dst@dst_rest[dn]; world_s=basis_src@src_rest[sn]
        swing=Quaternion()
        if dn.endswith(('Arm','Hand')) and d.children and s.children:
            vd=basis_dst@(d.children[0].head_local-d.head_local)
            vs=basis_src@(s.children[0].head_local-s.head_local)
            if vd.length>0 and vs.length>0:
                swing=vd.rotation_difference(vs)
        offsets[dn]=world_s.inverted()@swing@world_d

    src_idle=motion['Idle_Loop']
    src.animation_data.action=src_idle
    if len(src_idle.slots): src.animation_data.action_slot=src_idle.slots[0]
    scene.frame_set(round(src_idle.frame_range[0]))
    idle_pose={n:p.matrix.to_quaternion() for n,p in src.pose.bones.items()}
    for alias,track in CLIPS.items():
        act=motion[track]
        src.animation_data.action=act
        if len(act.slots): src.animation_data.action_slot=act.slots[0]
        start,end=map(round,act.frame_range)
        duration=end-start
        pivot=alias=='turn'
        count=duration if not pivot else 18
        dst.animation_data.action=None
        for p in dst.pose.bones: p.matrix_basis.identity()
        for i in range(count+1):
            at=start+i if not pivot else start+round(duration*i/count)
            scene.frame_set(at)
            poses={n:p.matrix.to_quaternion() for n,p in src.pose.bones.items()}
            wanted={}
            turn_mix=min(1,i/5,(count-i)/5)*.68 if pivot else 1
            # Convert sampled armature-space orientation into each target joint's local delta.
            for p in dst.pose.bones:
                dn=p.name
                rest=dst_rest[dn]
                if p.parent:
                    parent_q=wanted[p.parent.name]; parent_bind=dst_rest[p.parent.name]
                else:
                    parent_q=parent_bind=Quaternion()
                base=parent_q@parent_bind.inverted()@rest
                if dn in BONES:
                    source_q=idle_pose[BONES[dn]].slerp(poses[BONES[dn]],turn_mix) if pivot else poses[BONES[dn]]
                    target_q=basis_dst.inverted()@basis_src@source_q@offsets[dn]
                    p.rotation_mode='QUATERNION'
                    p.rotation_quaternion=base.inverted()@target_q
                    wanted[dn]=target_q
                    p.keyframe_insert(data_path='rotation_quaternion',frame=i,group=dn)
                else:
                    wanted[dn]=base
            hip=dst.pose.bones['Hips']
            displacement=basis_src@(src.pose.bones['pelvis'].head-src_pelvis)
            # Keep physics responsible for X/Y; bake vertical step and crouch motion only.
            up_in_bind=dst_rest['Hips'].inverted()@basis_dst.inverted()@Vector((0,0,1))
            hip.location=up_in_bind*(displacement.z*.92/scale)
            hip.keyframe_insert(data_path='location',frame=i,group='Hips')
        out=dst.animation_data.action
        out.name=alias
        dst.animation_data.action=None
        nla=dst.animation_data.nla_tracks.new()
        nla.name=alias
        nla.strips.new(alias,0,out)
        nla.name=alias
        nla.mute=True
    for obj in src_objects: bpy.data.objects.remove(obj,do_unlink=True)
    for track in dst.animation_data.nla_tracks: track.mute=False
    scene.frame_set(0)
    print('Baked:', [t.name for t in dst.animation_data.nla_tracks])
    export(args.output,True)


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('source',type=Path)
    parser.add_argument('output',type=Path)
    parser.add_argument('--motion',type=Path)
    parser.add_argument('--triangles',type=int,default=18000)
    parser.add_argument('--texture',type=int,default=1024)
    parser.add_argument('--lod',type=Path)
    parser.add_argument('--lod-triangles',type=int,default=3500)
    parser.add_argument('--preserve-cards',action='store_true')
    args=parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else None)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if args.motion:
        bake_hero(args)
    else:
        asset=load(args.source)
        optimize(asset,args.triangles,args.texture,args.preserve_cards)
        export(args.output)
        if args.lod:
            optimize(asset,args.lod_triangles,args.texture,args.preserve_cards)
            export(args.lod)


if __name__=='__main__': main()
