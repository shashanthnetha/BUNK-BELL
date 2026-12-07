import { AnimationGroup } from '@babylonjs/core/Animations/animationGroup.js';
import { Quaternion } from '@babylonjs/core/Maths/math.vector.js';
import type { Scene } from '@babylonjs/core/scene.js';

export type CrowdGesture='talk'|'phone'|'look'|'question'|'carry'|'snack';
// All ten rigs use the same local joint axes. Keep the source pelvis and leg
// tracks; these are restrained upper-body variants, not independent locomotion.
export function crowdMotion(base:AnimationGroup,name:string,mode:CrowdGesture,scene:Scene){
  const group=new AnimationGroup(name,scene);
  for(const track of base.targetedAnimations){
    const bone=String(track.target.name).split('::').at(-1);
    const a=track.animation;
    if(a.targetProperty!=='rotationQuaternion'||!bone||!['Chest','Head','UpperArm_R','LowerArm_R','UpperArm_L','LowerArm_L'].includes(bone)){
      group.addTargetedAnimation(a,track.target);continue;
    }
    const animation=a.clone();
    const keys=a.getKeys(),start=keys[0].frame,span=Math.max(1,keys.at(-1)!.frame-start);
    animation.setKeys(keys.map(key=>{
      const phase=(key.frame-start)/span*Math.PI*2;
      const wave=Math.sin(phase), lift=.5-.5*Math.cos(phase);
      let yaw=0,pitch=0,roll=0;
      if(mode==='look'){
        if(bone==='Head')yaw=.32*wave;
        if(bone==='Chest')yaw=.10*wave;
      }else if(mode==='phone'){
        if(bone==='Head')pitch=.28;
        if(bone==='UpperArm_R')pitch=-.34;
        if(bone==='LowerArm_R'){pitch=-.92;roll=.22;}
      }else if(mode==='snack'){
        const bite=Math.pow(lift,2);
        if(bone==='Head')pitch=.12*bite;
        if(bone==='UpperArm_R')pitch=-.23-.24*bite;
        if(bone==='LowerArm_R'){pitch=-.59-.55*bite;roll=.16;}
      }else if(mode==='talk'||mode==='question'){
        const strong=mode==='question';
        if(bone==='Head')pitch=(strong?.12:.09)*wave;
        if(bone==='UpperArm_R')pitch=-(strong?.44:.24)*(.65+.35*lift);
        if(bone==='LowerArm_R'){pitch=-(strong?.76:.52)*(.55+.45*lift);roll=.20*wave;}
      }else if(mode==='carry'){
        if(bone.startsWith('UpperArm'))pitch=-.28;
        if(bone.startsWith('LowerArm'))pitch=-.84;
      }
      return {...key,value:(key.value as Quaternion).multiply(Quaternion.RotationYawPitchRoll(yaw,pitch,roll))};
    }));
    group.addTargetedAnimation(animation,track.target);
  }
  return group;
}
