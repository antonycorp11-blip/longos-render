import { THREE, scene, V } from './base.js';

// A pintura é o cenário inteiro; os detalhes da alavanca vêm da própria arte.
export const PLACA = {
  poco: { img: 'teste_poco.jpg', camY: 1.05, plateY: 1.48, plateZ: -3.5, escala: 6.35 },
  corredor30: { img: 'fundo_corredor30.jpg', camY: 1.05, plateY: 1.48, plateZ: -3.5, escala: 6.35 },
  porta1: { img: 'fundo_porta1.jpg', camY: 1.12, plateY: 1.48, plateZ: -3.5, escala: 6.35 },
  oficina: { img: 'fundo_oficina.jpg', camY: 1.05, plateY: 1.48, plateZ: -3.5, escala: 6.35 },
  escada: { img: 'fundo_escada.jpg', camY: 1.05, plateY: 1.48, plateZ: -3.5, escala: 6.35 },
  deposito: { img: 'fundo_deposito.jpg', camY: 1.05, plateY: 1.48, plateZ: -3.5, escala: 6.35 },
  estufa: { img: 'fundo_estufa.jpg', camY: 1.05, plateY: 1.48, plateZ: -3.5, escala: 6.35 },
  estufa_porta: { img: 'fundo_estufa_porta.jpg', camY: 1.05, plateY: 1.48, plateZ: -3.5, escala: 6.35 },
  corredor30_escuro: { img: 'fundo_corredor30_escuro.jpg', camY: 1.05, plateY: 1.48, plateZ: -3.5, escala: 6.35 },
  quarto: { img: 'fundo_quarto.jpg', camY: 1.05, plateY: 1.48, plateZ: -3.5, escala: 6.35 },
  fundo_poco: { img: 'fundo_fundo_poco.jpg', camY: 1.05, plateY: 1.48, plateZ: -3.5, escala: 6.35 },
  arquivo: { img: 'fundo_arquivo.jpg', camY: 1.05, plateY: 1.48, plateZ: -3.5, escala: 6.35 },
  conselho: { img: 'fundo_conselho.jpg', camY: 1.05, plateY: 1.48, plateZ: -3.5, escala: 6.35 },
  refeitorio: { img: 'fundo_refeitorio.jpg', camY: 1.05, plateY: 1.48, plateZ: -3.5, escala: 6.35 },
  capsulas: { img: 'fundo_capsulas.jpg', camY: 1.05, plateY: 1.48, plateZ: -3.5, escala: 6.35 },
};
window.PLACA = PLACA;
const loader = new THREE.TextureLoader();
const fallback = new THREE.MeshBasicMaterial({ color: '#101b20', side: THREE.DoubleSide, toneMapped: false });
const plates = {};
const fitted = new Map();
let look = 'normal';
const pending = [];
function corrigirNumerosPoco(tex){
  const img=tex.image,c=document.createElement('canvas');c.width=img.width;c.height=img.height;
  const g=c.getContext('2d');g.drawImage(img,0,0);
  // Cobre os quatro números antigos com concreto da parede vizinha.
  const areas=[
    [103,345,143,190,256,345],
    [520,440,150,160,365,440],
    [972,435,151,165,810,435],
    [1462,345,160,190,1120,345],
  ];
  for(const [x,y,w,h,sx,sy] of areas){
    g.save();g.beginPath();g.moveTo(x+8,y);g.lineTo(x+w-7,y+5);g.lineTo(x+w,y+h-12);g.lineTo(x+6,y+h);g.closePath();g.clip();
    g.drawImage(img,sx,sy,w,h,x,y,w,h);
    g.fillStyle='rgba(42,45,38,.17)';g.fillRect(x,y,w,h);g.restore();
  }
  // Estêncil gasto: falhas são apagadas só da camada das letras.
  const st=document.createElement('canvas');st.width=c.width;st.height=c.height;
  const s=st.getContext('2d');s.font='900 142px Impact, Arial Black, sans-serif';s.textAlign='center';s.textBaseline='middle';s.fillStyle='rgba(188,175,137,.68)';
  [[174,446,'31'],[595,530,'32'],[1048,528,'33']].forEach(([x,y,n])=>s.fillText(n,x,y));
  s.globalCompositeOperation='destination-out';
  for(let j=0;j<300;j++){const x=90+(j*113)%1050,y=360+(j*71)%240;s.fillStyle=`rgba(0,0,0,${.35+(j%4)*.15})`;s.fillRect(x,y,2+j%8,1+j%3);}
  g.drawImage(st,0,0);tex.image=c;tex.needsUpdate=true;
}
for (const [name, cfg] of Object.entries(PLACA)) {
  const material = fallback.clone();
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(cfg.escala * 16 / 9, cfg.escala), material);
  plate.position.set(0, cfg.plateY, cfg.plateZ);
  plate.visible = false;
  plate.renderOrder = -10;
  scene.add(plate);
  plates[name] = plate;
  pending.push(new Promise(resolve => loader.load('./arte/' + cfg.img, tex => {
    tex.colorSpace = THREE.SRGBColorSpace;
    if(name==='fundo_poco')corrigirNumerosPoco(tex);
    material.map = tex;
    material.color.set('#ffffff');
    material.needsUpdate = true;
    resolve();
  }, undefined, () => { material.map = null; material.color.set('#101b20'); material.needsUpdate = true; resolve(); })));
}
export const fundosProntos = Promise.all(pending);
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(20, 12), new THREE.ShadowMaterial({ opacity: .35, depthWrite: false }));
shadow.rotation.x = -Math.PI / 2;
shadow.position.y = -.018;
shadow.receiveShadow = true;
scene.add(shadow);
export const props = {};
const lamp=new THREE.PointLight('#ffcf80',1.2,6);lamp.position.set(-.8,2.6,1.5);scene.add(lamp);
const cold=new THREE.PointLight('#8ac6e8',0,6);cold.position.set(.8,2.5,1.2);scene.add(cold);
const grow=new THREE.PointLight('#b28bf0',0,7);grow.position.set(-1,2.6,1.2);scene.add(grow);
const rim=new THREE.DirectionalLight('#b7d6dd',.45);rim.position.set(3,4,-2);scene.add(rim);
export function setLook(value='normal'){look=value;}
// Intersecta os quatro raios do frustum com a pintura. A escala é decidida
// uma vez por plano; a placa acompanha apenas o ponto atingido pelo eixo.
export function fitPlate(name,c,plan,measure=c){
  const p=plates[name];if(!p)return;
  const z=PLACA[name].plateZ,forward=c.look.clone().sub(c.pos).normalize();
  if(forward.z>=-.01)return;
  const axis=c.pos.clone().addScaledVector(forward,(z-c.pos.z)/forward.z);
  let scale=fitted.get(plan);
  if(scale===undefined){
    const mf=measure.look.clone().sub(measure.pos).normalize();
    const ma=measure.pos.clone().addScaledVector(mf,(z-measure.pos.z)/mf.z);
    const mr=mf.clone().cross(new THREE.Vector3(0,1,0)).normalize();
    const mu=mr.clone().cross(mf).normalize();
    const mv=Math.tan(measure.fov*Math.PI/360),mh=mv*16/9;
    let dx=0,dy=0;
    for(const sx of [-1,1])for(const sy of [-1,1]){
      const ray=mf.clone().addScaledVector(mr,sx*mh).addScaledVector(mu,sy*mv);
      const hit=measure.pos.clone().addScaledVector(ray,(z-measure.pos.z)/ray.z);
      dx=Math.max(dx,Math.abs(hit.x-ma.x));dy=Math.max(dy,Math.abs(hit.y-ma.y));
    }
    scale=Math.max(PLACA[name].escala,2*dy,2*dx*9/16)*1.05;
    fitted.set(plan,scale);
  }
  p.scale.set(scale/PLACA[name].escala,scale/PLACA[name].escala,1);
  const [anchorX,anchorY]=c.plateAnchor||[.5,.5];
  p.position.set(axis.x-(anchorX-.5)*scale*16/9,axis.y+(anchorY-.5)*scale,z);
}
// Converte uma coordenada da arte (0–1) para o plano pintado já enquadrado.
export function platePoint(name,x,y,forward=0){
  const p=plates[name],h=PLACA[name].escala*p.scale.y,w=h*16/9;
  return V(p.position.x+(x-.5)*w,p.position.y+(.5-y)*h,p.position.z+forward);
}
export function activate(name){
  for(const [k,p] of Object.entries(plates))p.visible=k===name;
  lamp.intensity=look==='noir'?0:['porta1','arquivo','conselho','capsulas','corredor30_escuro'].includes(name)?.12:1.2;
  cold.intensity=look==='noir'?0:['porta1','arquivo','conselho','capsulas','corredor30_escuro'].includes(name)?2.1:0;
  grow.intensity=look==='noir'?0:['estufa','estufa_porta'].includes(name)?1.7:0;
  if(plates.porta1)plates.porta1.material.color.set(look==='noir'?'#243039':'#ffffff');
  scene.fog=['poco','porta1','fundo_poco','capsulas'].includes(name)?new THREE.FogExp2(name==='poco'||name==='fundo_poco'?'#151e23':'#152831',.025):null;
}
export function fundo(name,u=0,mov=''){
  activate(name);
  return PLACA[name] || PLACA.poco;
}
export function speakerOn(){}
window.CENARIO_PROPS=props;
