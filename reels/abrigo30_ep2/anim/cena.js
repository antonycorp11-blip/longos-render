// O Abrigo 30, episódio 2: encenação determinística por índice de plano e progresso u.
import {THREE,V,W,H,ctx,scene,camera,compor,clamp,ease,boca,legenda} from './base.js';
import {initActors,actors,speeds,actorState,reach} from './kit.js';
import {configurarLuz,modoLuz,prepararAtores,sombrasAtores,corredor,salaControle,deposito,alojamento,escada,painel} from './motor3d.js';
import {PLACA,fundosProntos,fitPlate,activate} from './sets.js';
import * as I from './insertos.js';
const P=await (await fetch('./planos.json')).json();
window.DURACAO=P.at(-1).e;
configurarLuz({modo:'normal',nevoa:.012});
const built=await Promise.all([
  corredor({x:0,comprimento:7,portas:[5],seed:211,variacao:.7}),
  salaControle({x:45,comprimento:6,portas:[4],seed:241}),
  corredor({x:90,comprimento:6,portas:[4],seed:223,variacao:.6}),
  alojamento({x:135,comprimento:6,portas:[5],seed:229}),
  deposito({x:180,comprimento:6,portas:[4],seed:233}),
  escada({x:225,comprimento:5,portas:[3],seed:239})]);
const motor=Object.fromEntries(['capsulas','controle','circulacao','camas','maquina','saida'].map((n,i)=>[n,built[i]]));
await initActors(); prepararAtores(actors);
const contatos=sombrasAtores(actors);
await Promise.all([fundosProntos,I.insertosProntos]);
// Turno 1 usa a mesma Bia, com cabelo grisalho e macacão escuro; troca por corte.
const materias=[];
actors.bia.vrm.scene.traverse(o=>{if(!o.isMesh)return;for(const m of Array.isArray(o.material)?o.material:[o.material]){
  if(!m?.color)continue;const name=`${o.name} ${m.name}`;
  const hair=/hair|cabelo/i.test(name),uniform=/tops|bottoms|onepiece|outer|clothes|cloth|shoes/i.test(m.name||'');
  if(hair||uniform)materias.push({m,hair,original:m.color.clone()});
}});
const patch=(()=>{const cv=document.createElement('canvas');cv.width=256;cv.height=128;const g=cv.getContext('2d');
  g.fillStyle='#263139';g.fillRect(0,0,256,128);g.strokeStyle='#c1c4b7';g.lineWidth=8;g.strokeRect(8,8,240,112);
  g.fillStyle='#f0ebe0';g.font='900 76px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('T1',128,64);
  const m=new THREE.Mesh(new THREE.PlaneGeometry(.16,.08),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cv),side:THREE.DoubleSide,depthTest:false}));
  m.position.set(-.08,.03,.12);m.renderOrder=20;
  (actors.bia.vrm.humanoid.getNormalizedBoneNode('upperChest')||actors.bia.vrm.humanoid.getNormalizedBoneNode('chest')).add(m);return m;
})();
function bia1(on){for(const q of materias)q.m.color.copy(on?new THREE.Color(q.hair?'#abb0ad':'#343d45'):q.original);patch.visible=on;}
function texture(lines,color='#d9e8e5'){
  const c=document.createElement('canvas');c.width=1024;c.height=512;const g=c.getContext('2d');
  g.fillStyle='#12242d';g.fillRect(0,0,1024,512);g.strokeStyle='#69939a';g.lineWidth=14;g.strokeRect(14,14,996,484);
  g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';lines.forEach((s,i)=>{g.font=`900 ${Math.min(88,Math.floor(900/Math.max(8,s.length)))}px Arial`;g.fillText(s,512,170+i*115);});
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
const tex={buttons:texture(['AR','DESPERTAR'],'#ffdb9d'),capsule:texture(['ANTONY','TURNO 2'],'#a8e8ee'),vent:texture(['VENTILAÇÃO','EXTERNA']),sensor:texture(['SENSOR EXTERNO','ANALISANDO']),lock:texture(['TRAVA EXTERNA','ATIVA'],'#ffd086')};
function screen(parent,x,y,z,w,h,t){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide,depthWrite:false}));m.position.set(x,y,z);parent.add(m);return m;}
const back=-2.8, cx=motor.controle.opcoes.x;
screen(motor.controle.grupo,-1,1.34,back+1.1,1.45,.72,tex.buttons);
screen(motor.capsulas.grupo,1.7,1.7,-2.48,.85,.4,tex.capsule);
screen(motor.controle.grupo,2.8,1.3,back+.22,1.5,.72,tex.vent);
const monitor=screen(motor.controle.grupo,1.3,1.55,back+.27,2.2,1.1,tex.sensor);
const radio=await painel(motor.controle.grupo,3.3,1.15,back+.25,{cor:'#ecc772',escala:.55});
for(const [j,x] of [-1.32,-.68].entries()){const m=new THREE.Mesh(new THREE.CylinderGeometry(.085,.085,.035,24),new THREE.MeshBasicMaterial({color:j?'#5ed9a5':'#65a9de'}));m.rotation.x=Math.PI/2;m.position.set(x,1.20,back+1.17);motor.controle.grupo.add(m);}
const targets={buttons:V(cx-1,1.28,back+1.22),vent:V(cx+2.8,1.3,back+.24),radio:radio.alvo};
// Acessórios só existem nos planos que os pedem; a mão fecha nos dedos proximais.
const carried={};
function item(kind){const g=new THREE.Group(),basic=color=>new THREE.MeshStandardMaterial({color,roughness:.9,side:THREE.DoubleSide});
  if(kind==='tomato'){const fruit=new THREE.Mesh(new THREE.SphereGeometry(.045,12,8),basic('#a73f31'));fruit.scale.y=.75;g.add(fruit);
    const stem=new THREE.Mesh(new THREE.ConeGeometry(.023,.025,6),basic('#52683e'));stem.position.y=.036;g.add(stem);}
  if(kind==='leaf'){const leaf=new THREE.Mesh(new THREE.PlaneGeometry(.055,.095),basic('#ad9562'));leaf.rotation.z=.28;g.add(leaf);}
  if(kind==='card'){const card=new THREE.Mesh(new THREE.BoxGeometry(.10,.065,.004),basic('#e2e4d9'));g.add(card);}
  if(kind==='folder'){const folder=new THREE.Mesh(new THREE.BoxGeometry(.20,.015,.27),basic('#a8783d'));g.add(folder);}
  if(kind==='fabric'){const cloth=new THREE.Mesh(new THREE.PlaneGeometry(.31,.40),basic('#777c7a'));cloth.rotation.x=.35;g.add(cloth);}
  scene.add(g);g.visible=false;return g;
}
for(const k of ['tomato','leaf','card','folder','fabric'])carried[k]=item(k);
function hold(name,kind,u=0){const a=actors[name],g=carried[kind];if(!a?.root.visible)return;
  a.root.updateMatrixWorld(true);const h=a.vrm.humanoid.getNormalizedBoneNode('rightHand');if(!h)return;
  g.visible=true;g.position.copy(h.getWorldPosition(V(0,0,0))).add(V(0,.016,.035));g.rotation.copy(a.root.rotation);
  for(const finger of ['Index','Middle','Ring','Little','Thumb'])for(const part of ['Proximal','Intermediate']){
    const b=a.vrm.humanoid.getNormalizedBoneNode(`right${finger}${part}`);if(b)b.rotation.x+=finger==='Thumb'?.36:.65;
  }
  if(kind==='leaf'&&u>.25)g.position.add(V(0,(u-.25)*1.4,0));
}
const ray=new THREE.Raycaster(),probe=new THREE.PerspectiveCamera(35,W/H,.025,400);ray.camera=probe;
const bone=(a,n)=>(a.vrm.humanoid.getNormalizedBoneNode(n)||a.hb).getWorldPosition(V(0,0,0));
function limit(target,pos,set){if(!set)return pos;const v=pos.clone().sub(target),d=v.length();ray.set(target,v.normalize());ray.far=d;
  const hit=ray.intersectObject(set.grupo,true).find(h=>h.distance>.25&&h.object.visible&&!h.object.material?.transparent);
  return hit?target.clone().addScaledVector(v,Math.max(.42,hit.distance-.16)):pos;
}
// OSSOS: cabeça e quadril após actorState. Testa cabeça projetada e obstáculo em até 8 ângulos.
function enquadra(a,type='medio',opt={}){
  a.root.updateMatrixWorld(true);const h=bone(a,'head'),hip=bone(a,'hips');
  const forward=V(0,0,1).applyQuaternion(a.root.getWorldQuaternion(new THREE.Quaternion())).setY(0).normalize();
  const d={close:1.5,medio:3.1,americano:4.1,aberto:6.3,ombro:3.2,detalhe:1.3}[type]||3.1;
  const fov={close:31,medio:34,americano:36,aberto:38,ombro:34,detalhe:34}[type]||34;
  const look=h.clone().lerp(hip,type==='close'?.15:type==='aberto'?.65:.35);
  let best;for(let k=0;k<8;k++){
    const angle=((opt.side||1)*40+[0,15,-15,30,-30,45,-45,0][k])*Math.PI/180;
    const direction=forward.clone().applyAxisAngle(V(0,1,0),angle);
    let pos=h.clone().addScaledVector(direction,d*(k===7?.85:1));pos.y=h.y+(type==='aberto'?.12:.03);
    const bounded=limit(h,pos,opt.set),blocked=bounded.distanceTo(pos)>.04;pos=bounded;
    probe.position.copy(pos);probe.fov=fov;probe.updateProjectionMatrix();probe.lookAt(look);probe.updateMatrixWorld(true);
    const screen=h.clone().project(probe);best={pos,look:look.clone(),fov,sat:.98};
    if(screen.x>-.9&&screen.x<.9&&screen.y>-.2&&screen.y<.85&&!blocked)break;
  }
  if(opt.dolly!==undefined)best.pos.lerp(best.look,.13*ease(opt.dolly));
  return best;
}
function detalhe(point,set){const pos=limit(point,point.clone().add(V(.4,.12,1.9)),set);return{pos,look:point.clone(),fov:36,sat:.98};}
function at(t){let lo=0,hi=P.length-1;while(lo<hi){const m=(lo+hi+1)>>1;if(P[m].s<=t)lo=m;else hi=m-1;}return lo;}
function isPaint(i){return i===2||i>=18&&i<=29||i>=42&&i<=51||i>=63&&i<=73||[83,84,86,88,96].includes(i);}
function setting(i){if(isPaint(i))return i===2||i<=21||[83,84,86,88].includes(i)?'poco':i<=29||i===96?i===22?'estufa_porta':'estufa':i<=51?'refeitorio':i<=67?'arquivo':'conselho';
  if(i<=4||i>=74)return'controle';if(i<=16)return'capsulas';if([30,32,60].includes(i))return'circulacao';
  if([31,39,40].includes(i)||i>=52&&i<=59)return'camas';if(i>=33&&i<=38)return'maquina';if(i===61)return'saida';return'controle';}
const labels={5:'TRÊS DIAS ANTES',13:'ANTONY — TURNO 2',17:'DIA 21 · OXIGÊNIO: 72% · RAÇÃO: ZERO',29:'DIA 21 · OXIGÊNIO: 67% · RAÇÃO: ZERO',40:'ANTONY · ANO 39',41:'DIA 22 · OXIGÊNIO: 60% · RAÇÃO: ZERO',51:'DIA 22 · OXIGÊNIO: 52% · RAÇÃO: ZERO',55:'ANO 39 · CÓPIA A SOBE / CÓPIA B ACORDA',62:'DIA 22 · OXIGÊNIO: 44% · RAÇÃO: ZERO',65:'PROTOCOLO AURORA · OXIGÊNIO DESLIGADO',73:'DIA 23 · OXIGÊNIO: 33% · RAÇÃO: ZERO',75:'40 ANOS · PROTOCOLO AURORA ATIVO',82:'DIA 23 · OXIGÊNIO: 22% · RAÇÃO: ZERO',91:'DIA 24 · OXIGÊNIO: 11% · RAÇÃO: ZERO',97:'SENSOR EXTERNO — ANALISANDO',98:'AR EXTERNO: 100% RESPIRÁVEL · RADIAÇÃO: ZERO',101:'DIA 24 · OXIGÊNIO: 19% · RESERVA: 24 HORAS',105:'TRAVA EXTERNA ATIVA',110:'ABRIGOS 28 · 29 · 30 · 31',111:'O ABRIGO 30 — EPISÓDIO 3'};
const cards=new Set([5,17,29,41,51,62,73,82,91,101,112]);
const art={9:'ins_tomate',10:'ins_tomate',13:'ins_capsula',25:'ins_folha_lista',27:'ins_ficha_luz',38:'ins_pegada',40:'ins_etiqueta',42:'ins_refeitorio_cima',43:'ins_helena',45:'ins_batida',46:'ins_helena',55:'ins_folha_lista',64:'ins_papel',65:'ins_papel',71:'ins_ficha_luz',75:'ins_capsula',96:'fundo_estufa',98:'ins_capsula'};
const empty=new Set([0,5,17,19,24,29,33,41,42,43,45,46,51,61,62,67,69,73,74,75,80,82,91,97,98,101,103,107,109,110,112]);
const two=new Set([3,6,7,8,12,14,18,20,21,22,23,26,28,30,31,32,35,39,44,47,48,49,52,54,58,59,60,63,66,68,70,72,76,77,78,79,83,84,85,86,87,88,90,93,94,95,96,99,100,104,105,106,108,111]);
const motion={9:['bia','kneeling'],18:['luna','walking'],23:['bia','kneeling'],30:['antony','walking'],31:['antony','walking'],39:['antony','walking'],44:['bia','sitting_talking'],52:['bia','sitting_talking'],63:['luna','kneeling'],64:['luna','kneeling'],71:['luna','kneeling'],83:['bia','sitting_talking']};
function typeText(s,x=W/2,y=H/2,size=62,color='#f0e8d4'){ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`900 ${size}px Arial,sans-serif`;ctx.lineWidth=9;ctx.strokeStyle='#0b1820';ctx.strokeText(s,x,y,W*.92);ctx.fillStyle=color;ctx.fillText(s,x,y,W*.92);ctx.restore();}
function fullCard(s,dark=false){ctx.fillStyle=dark?'#030709':'rgba(10,25,31,.90)';ctx.fillRect(0,0,W,H);typeText(s,W/2,H/2,s.length>48?53:s.length>27?68:96);}
function showArt(name,u){const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').drawImage(ctx.canvas,0,0);I.imagem(name,u);const art=document.createElement('canvas');art.width=W;art.height=H;art.getContext('2d').drawImage(ctx.canvas,0,0);ctx.drawImage(c,0,0);ctx.save();ctx.shadowColor='#000';ctx.shadowBlur=28;ctx.fillStyle='#0a1c23';ctx.fillRect(52,260,710,510);ctx.drawImage(art,0,0,W,H,70,280,675,470);ctx.strokeStyle='#d8bd89';ctx.lineWidth=6;ctx.strokeRect(70,280,675,470);ctx.restore();}
function position(i,p,u,key,set){for(const a of Object.values(actors))a.root.visible=false;if(empty.has(i)||i===96&&u<.35)return null;
  const lower=isPaint(i);bia1(!lower);const names=lower?['bia','luna']:['antony','bia'];
  let who=p.sp==='ANTONY'?'antony':p.sp==='BIA'||p.sp==='BIA1'?'bia':p.sp==='LUNA'?'luna':null;
  if(!who)who=/Luna/i.test(p.plano)&&lower?'luna':/Bia/i.test(p.plano)?'bia':names[0];if(!names.includes(who))who=names[0];
  const duo=two.has(i),other=names.find(n=>n!==who),x0=lower||!set?0:set.opcoes.x;
  let z=lower?.55:.6;
  let x=x0+(duo?-.9:0),pose=motion[i]?.[0]===who?motion[i][1]:p.sp===who.toUpperCase()||who==='bia'&&p.sp==='BIA1'?'talking':'idle';
  if(pose==='walking'){const start=x0-2.5,dist=x-start,elapsed=Math.min(u*(p.e-p.s),dist/Math.max(.1,speeds[who].walking));x=start+elapsed*speeds[who].walking;if(elapsed>=dist/Math.max(.1,speeds[who].walking)-.01)pose='idle';}
  if([1,79,89,95,102].includes(i))x=i===95?x0+2.4:x0-1.0;
  if(i===85)x=x0+3.0;
  if([1,79,89,95,102].includes(i))z=-1.85;
  if(i===85)z=-2.05;
  const phase=p.s+u*(p.e-p.s),spoken=p.sp===who.toUpperCase()||who==='bia'&&p.sp==='BIA1';
  const a=actorState(who,x,pose,phase,duo?1.05:i%2?1.05:-1.05,{boca:spoken?boca(p.sp,phase):0,susto:[8,11,16,54,56,66,81,99,100,106,111].includes(i)?.3:0,triste:[21,47,48,53,57,58,70,86,87].includes(i)?.25:0},z);
  if(duo){const b=actorState(other,x0+1.05,motion[i]?.[0]===other?motion[i][1]:'idle',phase,-1.05,{boca:p.sp===other.toUpperCase()||other==='bia'&&p.sp==='BIA1'?boca(p.sp,phase):0,susto:[14,28,66,106].includes(i)?.18:0},z+.1);
    a.gaze.position.copy(bone(b,'head'));b.gaze.position.copy(bone(a,'head'));a.vrm.update(0);b.vrm.update(0);}
  return a;
}
function picture(i,key,paint,cam){for(const [n,s] of Object.entries(motor))s.visivel(n===key);
  if(paint){activate(paint);fitPlate(paint,cam,i);scene.fog=null;}
  else{activate('___none___');scene.fog=new THREE.FogExp2('#111d23',.012);}
  contatos.atualizar();compor(cam);
}
function details(i,u,a){if([1,79,89,95,102].includes(i)){typeText(i===95?'VENTILAÇÃO EXTERNA':i===102?'CAM-00':'AR                         DESPERTAR',W/2,H*.72,62,'#ead9aa');}
  if([2,19,67,80,84,85,88].includes(i)){ctx.fillStyle=`rgba(241,193,95,${.4+.5*Math.sin(u*30)**2})`;ctx.beginPath();ctx.arc(1580,300,25,0,7);ctx.fill();if([2,84,85,88].includes(i))typeText('● INTERFONE ●',W*.73,H*.25,50,'#f7d28a');}
  if([24,25,27,28,96].includes(i)){ctx.fillStyle='rgba(226,232,220,.35)';for(let j=0;j<14;j++){ctx.beginPath();ctx.arc((j*151+u*410)%W,H*.6-(j*91+u*420)%550,2+j%3,0,7);ctx.fill();}}
  if([45,107,108].includes(i))typeText('TUM…  TUM…  TUM…',W/2,H*.72,70,'#eac785');
  if(i===75)typeText('DESVIANDO OXIGÊNIO · ANDARES 2–30',W/2,H*.72,50,'#ffcf8d');
  if(i===98)typeText('SEGURO HÁ 25 ANOS',W/2,H*.73,72,'#baf1e4');
  if(i===109)typeText('ANTONY · ANO 39 · TRAVA PELO LADO DE FORA',W/2,H*.78,53);
  if(i===110)typeText('28           29           30           31',W/2,H*.78,65);
}
function exterior(i,u){
  // A imagem da câmera é uma placa 2D dentro do monitor, com abertura de campo no último plano.
  const x=120,y=90,w=W-240,h=H-230;
  ctx.save();ctx.fillStyle='#12242b';ctx.fillRect(x-14,y-14,w+28,h+28);
  ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
  const sky=ctx.createLinearGradient(0,y,0,y+h*.75);sky.addColorStop(0,'#4c9fc2');sky.addColorStop(.75,'#c0e4dc');sky.addColorStop(1,'#dceac7');
  ctx.fillStyle=sky;ctx.fillRect(x,y,w,h);
  ctx.fillStyle='#f7eec0';ctx.beginPath();ctx.arc(W*.72,H*.24,80,0,7);ctx.fill();
  ctx.fillStyle='#6d9861';ctx.beginPath();ctx.moveTo(x,y+h*.56);ctx.bezierCurveTo(W*.37,H*.48,W*.65,H*.62,x+w,y+h*.52);ctx.lineTo(x+w,y+h);ctx.lineTo(x,y+h);ctx.fill();
  ctx.fillStyle='#416d4b';ctx.fillRect(x,y+h*.71,w,h*.29);
  if(i===109){
    // Macacão cinza, sobrancelha marcada e rosto do outro Antony em 3/4.
    const ax=W*.48+ease(u)*W*.08,ay=H*.42;
    ctx.fillStyle='#414b4c';ctx.beginPath();ctx.moveTo(ax-165,ay+390);ctx.lineTo(ax-105,ay+125);ctx.quadraticCurveTo(ax,ay+70,ax+117,ay+130);ctx.lineTo(ax+177,ay+390);ctx.fill();
    ctx.fillStyle='#c29b78';ctx.beginPath();ctx.ellipse(ax,ay,95,128,-.18,0,7);ctx.fill();
    ctx.fillStyle='#2a3437';ctx.beginPath();ctx.ellipse(ax-9,ay-100,95,55,-.18,Math.PI,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#2a2e31';ctx.lineWidth=10;ctx.beginPath();ctx.moveTo(ax-50,ay-20);ctx.lineTo(ax-12,ay-27);ctx.moveTo(ax+22,ay-24);ctx.lineTo(ax+57,ay-28);ctx.stroke();
    ctx.strokeStyle='#7d5148';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(ax+35,ay-42);ctx.lineTo(ax+61,ay-4);ctx.stroke();
    ctx.strokeStyle='#c29b78';ctx.lineWidth=42;ctx.beginPath();ctx.moveTo(ax+105,ay+150);ctx.lineTo(ax+270,ay+10);ctx.stroke();
    ctx.fillStyle='#80908b';ctx.fillRect(W*.77,H*.57,205,33);
    for(let j=0;j<4;j++){ctx.strokeStyle='#aab5af';ctx.lineWidth=7;ctx.beginPath();ctx.ellipse(W*.83,H*.60,120-j*17,46-j*5,0,Math.PI*.1,Math.PI*.91);ctx.stroke();}
  }else{
    const zoom=1+ease(u)*.8;
    for(let j=0;j<30;j++){const row=Math.floor(j/6),col=j%6,scale=(.6+row*.32)*zoom;
      const hx=x+100+col*255*zoom-row*30,hy=y+h*.55+row*110*zoom;
      ctx.save();ctx.translate(hx,hy);ctx.scale(scale,scale);ctx.fillStyle='#586463';ctx.beginPath();ctx.ellipse(0,0,70,27,0,0,7);ctx.fill();ctx.strokeStyle='#a8b0ab';ctx.lineWidth=7;ctx.beginPath();ctx.ellipse(0,0,70,27,0,0,7);ctx.stroke();ctx.fillStyle='#e4dfc6';ctx.font='900 24px Arial';ctx.textAlign='center';ctx.fillText(String(25+j),0,8);ctx.restore();}
  }
  ctx.restore();ctx.strokeStyle='#789aa2';ctx.lineWidth=12;ctx.strokeRect(x-7,y-7,w+14,h+14);
  typeText('CAM-00  ·  SUPERFÍCIE',W/2,60,43,'#bedbd8');
}
window.renderFrame=function renderFrame(time){const t=clamp(Number(time)||0,0,window.DURACAO-.0001),i=at(t),p=P[i],u=clamp((t-p.s)/(p.e-p.s),0,1);
  for(const g of Object.values(carried))g.visible=false;
  const key=i===96&&u<.35?'controle':setting(i),paint=Object.hasOwn(PLACA,key)?key:null,set=paint?null:motor[key];
  const lighting=[0,1,2,3,4,79,80,81,89,90,92,93,94,95].includes(i)?'alarme':i>=96?'apagao':key==='capsulas'?'frio':'normal';modoLuz(lighting,t);
  motor.controle.paineis.forEach(x=>x.setAceso(i>=74));radio.setAceso([2,80,84,85,88].includes(i)?.3+.7*Math.sin(u*30)**2:0);
  monitor.material.map=i>=105?tex.lock:tex.sensor;monitor.material.needsUpdate=true;
  for(const s of built)for(const d of s.portas)d.setAbertura([30,32,68,74].includes(i)?ease(u*2):i>=75?0:.15);
  const a=position(i,p,u,key,set);let cam;
  if(a&&[1,79,85,89,95,102].includes(i))reach(a,'right',i===95?targets.vent:i===85?targets.radio:i===102?V(cx+1.3,1.55,back+.3):targets.buttons);
  if([9,10].includes(i)&&u>.34)hold('bia','tomato',u);
  if(i===25)hold('bia','leaf',u);
  if([40,52].includes(i))hold('antony','fabric',u);
  if(i===64)hold('luna','folder',u);
  if([71,83].includes(i))hold('luna','card',u);
  if(a){const type=/plano geral|visto de cima|contra-plongée/.test(p.plano)?'aberto':/close|contraplano/.test(p.plano)?'close':/médio|medio/.test(p.plano)?'medio':'americano';
    cam=enquadra(a,type,{set,side:a.root.rotation.y>0?-1:1,dolly:[4,13,16,50,56,81,89,92,99,100,106,111].includes(i)?u:undefined});}
  else{const target=paint?V(0,1.3,0):key==='controle'?targets.buttons:set.marcas.centro.clone().add(V(0,1.4,0));cam=detalhe(target,set);if(paint){cam.pos.set(.35,1.65,5.6);cam.look.set(0,1.35,-1.8);cam.fov=35;}
    if([0,33,74].includes(i)){cam.pos.set(set.opcoes.x+1.8,2.25,5.5);cam.look.set(set.opcoes.x,1.25,-1.2);cam.fov=43;}
    if([61,107].includes(i)){cam.pos.set(set.opcoes.x+.4,.95,2.1);cam.look.set(set.opcoes.x,3.4,-1.5);cam.fov=36;}}
  camera.near=.025;camera.updateProjectionMatrix();picture(i,key,paint,cam);
  if(cards.has(i))fullCard(i===112?'':labels[i],i===5||i===112);else if(art[i]&&!(i===96&&u<.35))showArt(art[i],u);
  if(labels[i]&&!cards.has(i))typeText(labels[i],W/2,H*.12,labels[i].length>46?44:59);
  if([103,109,110].includes(i))exterior(i,u);
  if(i===111&&u>.63)fullCard(labels[i],true);details(i,u,a);
  if(i===0||P[i-1].cap!==p.cap){if(t<p.s+2.5){ctx.fillStyle='rgba(10,25,31,.84)';ctx.fillRect(0,0,W,115);typeText(p.cap,W/2,57,52,'#f0d49b');}}
  {const oxygen=i<6?'11%':i<29?'72%':i<41?'67%':i<51?'60%':i<62?'52%':i<73?'44%':i<82?'33%':i<91?'22%':i<101?'11%':'19%';const day=i<6?24:i<30?21:i<63?22:i<83?23:24;
    ctx.fillStyle='rgba(9,24,29,.77)';ctx.fillRect(W-455,125,425,62);ctx.save();ctx.textAlign='right';ctx.textBaseline='middle';ctx.font='700 31px Arial';ctx.fillStyle='#f2d69d';ctx.fillText(`DIA ${day}  |  O₂ ${oxygen}  |  RAÇÃO 0`,W-48,157);ctx.restore();}
  legenda(t,/Abrigo|oxigênio|Turno|protocolo|Jorge|ar|cópias|escotilha/i);
};
window.ready=true;
