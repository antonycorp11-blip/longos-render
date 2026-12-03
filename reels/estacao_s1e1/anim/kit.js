import { THREE,W,H,V,ctx,scene,camera,elenco,animar,rosto,boca,legenda,compor,clamp,ease } from './base.js';
const props={};function fundo(){}function speakerOn(){}
import * as cameraShots from './camera.js';
const insertos={imagem(){}};

export const CLIPS=['idle','walking','running','surprised','terrified','talking','waving','kneeling','sitting_talking','look_around','standing_arguing','sad_idle','crying','yelling'];
export let actors;
export const speeds={};
const light=new THREE.HemisphereLight('#b7c8bc','#1c2422',.3);scene.add(light);
const sun=new THREE.DirectionalLight('#ffd58a',.55);sun.position.set(-3,7,5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-7;sun.shadow.camera.right=7;sun.shadow.camera.top=6;sun.shadow.camera.bottom=-6;sun.shadow.normalBias=.02;scene.add(sun);
const rim=new THREE.DirectionalLight('#b8d9e9',.35);rim.position.set(4,5,-3);scene.add(rim);
const clamp01=x=>clamp(x,0,1);
function median(a){a.sort((x,y)=>x-y);return a[Math.floor(a.length/2)];}
export function measureSpeed(a,key){const action=a.actions[key];if(!action)return 0;const feet=['leftFoot','rightFoot'].map(n=>a.vrm.humanoid.getNormalizedBoneNode(n));if(feet.some(f=>!f))return 0;const clip=action.getClip(),count=Math.max(80,Math.ceil(clip.duration*120)),states=[];for(const ac of Object.values(a.actions))ac.stop();action.reset().play();for(let i=0;i<=count;i++){a.mixer.setTime(i*clip.duration/count);a.root.updateMatrixWorld(true);states.push(feet.map(f=>f.getWorldPosition(new THREE.Vector3())));}action.stop();a.mixer.update(0);const low=Math.min(...states.flat().map(p=>p.y)),out=[],dt=clip.duration/count;for(let i=1;i<=count;i++){const f=states[i][0].y<=states[i][1].y?0:1,p=states[i-1][f],q=states[i][f];if(Math.max(p.y,q.y)<=low+.04)out.push(-(q.z-p.z)/dt);}return out.length?Math.abs(median(out)):0;}
function measureSole(a){
  animar(a,'idle',0);a.vrm.update(0);a.root.updateMatrixWorld(true);
  const feet=['leftFoot','rightFoot'].map(n=>a.vrm.humanoid.getNormalizedBoneNode(n)).filter(Boolean);
  let sole=Infinity;
  const meshes=[];a.vrm.scene.traverse(o=>{if(o.isSkinnedMesh&&o.geometry?.attributes?.position)meshes.push(o);});
  for(const foot of feet){
    const fp=foot.getWorldPosition(V(0,0,0));let bottom=Infinity;
    for(const mesh of meshes){
      mesh.skeleton.update();const pos=mesh.geometry.attributes.position,world=V(0,0,0);
      for(let i=0;i<pos.count;i++){
        world.fromBufferAttribute(pos,i);mesh.applyBoneTransform(i,world).applyMatrix4(mesh.matrixWorld);
        if(Math.abs(world.x-fp.x)<.18&&Math.abs(world.z-fp.z)<.28&&world.y<fp.y+.04&&world.y>fp.y-.23)bottom=Math.min(bottom,world.y);
      }
    }
    if(Number.isFinite(bottom))sole=Math.min(sole,fp.y-bottom);
  }
  return Number.isFinite(sole)?clamp(sole,.025,.16):.08;
}
const uniformColors={antony:'#7d8380',bia:'#6f9a5c',luna:'#eef0ea'};
function uniform(a,name){
  const names=[],replacements=new Map();
  a.vrm.scene.traverse(o=>{if(!o.isMesh)return;
    const replace=m=>{
      if(!m||!/(Tops|Bottoms|Onepiece|Outer|Clothes|Cloth|Shoes)/i.test(m.name||'')||/Accessory_Tie/i.test(m.name||''))return m;
      if(!replacements.has(m)){
        const solid=new THREE.MeshToonMaterial({name:m.name,color:uniformColors[name],side:THREE.DoubleSide,transparent:false});
        replacements.set(m,solid);names.push(m.name);
      }
      return replacements.get(m);
    };
    o.material=Array.isArray(o.material)?o.material.map(replace):replace(o.material);
  });return names;
}
export async function initActors(){actors=await elenco(['antony','bia','luna'],CLIPS);const soles={},uniforms={};for(const [n,a] of Object.entries(actors)){a.name=n;a.sole=measureSole(a);soles[n]=a.sole;uniforms[n]=uniform(a,n);speeds[n]={walking:measureSpeed(a,'walking'),running:measureSpeed(a,'running')};if(!(speeds[n].walking>.05))throw Error('walking não medido: '+n);}window.ATORES=actors;window.VELOCIDADES=speeds;window.SOLA=soles;window.UNIFORMES=uniforms;return actors;}
export function reset(){for(const a of Object.values(actors))a.root.visible=false;for(const p of Object.values(props))p.visible=false;speakerOn(false);}
export function actorState(name,x,key='idle',phase=0,yaw=Math.PI/2,face={},z=.5,y=0){const a=actors[name];a.root.visible=true;a.root.position.set(x,0,z);const side=Math.sign(Math.sin(yaw))||1;a.root.rotation.set(0,side*Math.max(Math.abs(yaw),Math.PI/3),0);animar(a,key,phase);rosto(a,face);a.vrm.expressionManager?.setValue('blink',(phase+x)%3.7<.1?1:0);a.vrm.update(0);a.root.updateMatrixWorld(true);const names=key==='kneeling'||key==='sitting_talking'?['leftLowerLeg','rightLowerLeg','hips','leftFoot','rightFoot']:['leftFoot','rightFoot'];const nodes=names.map(n=>a.vrm.humanoid.getNormalizedBoneNode(n)).filter(Boolean);if(nodes.length){const low=Math.min(...nodes.map(f=>f.getWorldPosition(V(0,0,0)).y));if(Number.isFinite(low))a.root.position.y=y+(key==='kneeling'||key==='sitting_talking'?.05:a.sole)-low;}a.root.updateMatrixWorld(true);return a;}
export function move(name,x0,t0,t1,t,dir=1,rate=1,z=.5,y=0,key='walking'){const a=actors[name],dt=clamp(t-t0,0,t1-t0),v=speeds[name][key]*rate;return actorState(name,x0+dir*v*dt,t>=t0&&t<t1?key:'idle',dt*rate,dir>0?Math.PI/2:-Math.PI/2,{},z,y);}
export function reach(a,side,target){const h=a.vrm.humanoid,upper=h.getNormalizedBoneNode(side+'UpperArm'),lower=h.getNormalizedBoneNode(side+'LowerArm'),hand=h.getNormalizedBoneNode(side+'Hand');if(!upper||!lower||!hand)return;a.root.updateMatrixWorld(true);const sg=side==='left'?1:-1,bend=V(sg*.55,-1,-.3).applyQuaternion(a.root.getWorldQuaternion(new THREE.Quaternion()));const s=upper.getWorldPosition(V(0,0,0)),e=lower.getWorldPosition(V(0,0,0)),p=hand.getWorldPosition(V(0,0,0));const l1=s.distanceTo(e),l2=e.distanceTo(p),delta=target.clone().sub(s),d=clamp(delta.length(),.02,l1+l2-.005),axis=delta.normalize(),along=(l1*l1-l2*l2+d*d)/(2*d),normal=bend.addScaledVector(axis,-bend.dot(axis));if(normal.lengthSq()<1e-6)normal.set(0,1,0).addScaledVector(axis,-axis.y);normal.normalize();const elbow=s.clone().addScaledVector(axis,along).addScaledVector(normal,Math.sqrt(Math.max(0,l1*l1-along*along)));function turn(bone,from,to){const parentQ=bone.parent.getWorldQuaternion(new THREE.Quaternion()),worldQ=bone.getWorldQuaternion(new THREE.Quaternion()),change=new THREE.Quaternion().setFromUnitVectors(from.normalize(),to.normalize());bone.quaternion.copy(parentQ.invert().multiply(change).multiply(worldQ));a.root.updateMatrixWorld(true);}turn(upper,e.clone().sub(s),elbow.clone().sub(s));const newE=lower.getWorldPosition(V(0,0,0));turn(lower,hand.getWorldPosition(V(0,0,0)).sub(newE),target.clone().sub(newE));}
export function hand(a,side){a.root.updateMatrixWorld(true);return a.vrm.humanoid.getNormalizedBoneNode(side+'Hand').getWorldPosition(V(0,0,0));}
export function talk(name,t,x,yaw=Math.PI/2,key='talking',z=.5){return actorState(name,x,key,t,yaw,{boca:boca(name.toUpperCase(),t)},z);}
export function cam(x=0,kind='medium',y=.9){return cameraShots.lateral(x,kind,y);}
export { cameraShots, insertos };
export function render3D(set,c,u=0){fundo(set,u,'pan');compor(c,false,0);}
function text(s,x,y,size=64,color='#f4e9cf',align='center'){ctx.font=`900 ${size}px Arial Black,Arial,sans-serif`;ctx.textAlign=align;ctx.textBaseline='middle';ctx.lineJoin='round';ctx.lineWidth=Math.max(5,size*.11);ctx.strokeStyle='#263133';ctx.strokeText(s,x,y);ctx.fillStyle=color;ctx.fillText(s,x,y);}
export function title(s,sub=''){ctx.fillStyle='#1d292c';ctx.fillRect(0,0,W,H);ctx.fillStyle='#d8b467';ctx.fillRect(180,240,W-360,8);text(s,W/2,480,95);if(sub)text(sub,W/2,610,46,'#b4c5bc');}
export function label(s,x=W/2,y=115,size=58){text(s,x,y,size);}
export function chapter(cap,t,start){if(t>=start&&t<start+2.5){ctx.fillStyle='rgba(20,33,36,.9)';ctx.fillRect(0,0,W,145);text(cap,W/2,76,55,'#f1d399');}}
export function insert(kind,u=0){const art={section:'ins_corte_alto',poster:'ins_helena',rules:'ins_papel',chalk:'ins_lousa',note:'ins_papel',reply:'ins_papel',message:'ins_papel'};insertos.imagem(art[kind]||kind,u);}
export function clockFace(h,m){ctx.fillStyle='#e1d3ad';ctx.beginPath();ctx.arc(1460,330,235,0,7);ctx.fill();ctx.strokeStyle='#263133';ctx.lineWidth=17;ctx.stroke();text(`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`,1460,330,95,'#293536');}
export function hud(t){legenda(t,/Abrigo|caixa|comida|Conselho|T1|bilhete|Jorge|subam/i);}
export { props, clamp01, ease };
