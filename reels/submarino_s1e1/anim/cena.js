// Estação Abissal Nereu: encenação por índice e progresso normalizado de cada plano.
import { THREE,W,H,V,ctx,camera,renderer,compor,clamp,ease,boca,legenda } from './base.js';
import { initActors,actors,speeds,actorState,reach,hand } from './kit.js';
import { configurarLuz,modoLuz,prepararAtores,sombrasAtores,corredor,salaControle,alojamento,deposito,escada,passarela,eclusa } from './motor3d.js';

const planos=await fetch('../planos.json').then(r=>{if(!r.ok)throw Error('planos.json');return r.json();})
 .catch(()=>fetch('./planos.json').then(r=>r.json()));
window.DURACAO=planos.at(-1).e;
renderer.toneMappingExposure=1.75;
const rig=configurarLuz({modo:'normal',nevoa:.011});
const sets={
 corredor:await corredor({x:0,comprimento:6,portas:[4],seed:78,variacao:.7}),
 controle:await salaControle({x:40,comprimento:5,portas:[3],seed:11,variacao:.6}),
 alojamento:await alojamento({x:80,comprimento:4,portas:[2],seed:24,variacao:.6}),
 deposito:await deposito({x:120,comprimento:5,portas:[3],seed:29,variacao:.7}),
 escada:await escada({x:160,comprimento:4,seed:52,variacao:.5}),
 passarela:await passarela({x:200,comprimento:5,seed:56,variacao:.5}),
 eclusa:await eclusa({x:240,comprimento:3,portas:[0,2],seed:96,variacao:.5})
};
await initActors(); prepararAtores(actors);
const sombras=sombrasAtores(actors);
const metal=new THREE.MeshStandardMaterial({color:'#71858c',roughness:.43,metalness:.48});
const ciano=new THREE.MeshBasicMaterial({color:'#4bd7eb'});
const branco=new THREE.MeshBasicMaterial({color:'#dcf7fa'});
function m(parent,geo,mat,x=0,y=0,z=0){const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
function point(g,x,y,z){return g.localToWorld(V(x,y,z));}
function disk(g,r,mat,z=0){return m(g,new THREE.CircleGeometry(r,40),mat,0,0,z);}
function ring(g,r){return m(g,new THREE.TorusGeometry(r,.055,8,40),metal,0,0,.025);}

// Vigias: água negra, partículas e organismos luminosos em planos fixos do casco.
const windows={};
for(const [name,r,x] of [['corredor',.65,-3.4],['passarela',1.03,0],['eclusa',.78,0]]){
 const s=sets[name],g=new THREE.Group();s.grupo.add(g);g.position.set(x,1.5,-s.opcoes.largura*1.4+.07);
 disk(g,r,new THREE.MeshBasicMaterial({color:'#020b17'}));ring(g,r+.035);
 const life=[];
 for(let j=0;j<20;j++){const a=j*2.4,rr=Math.sqrt((j+.5)/20)*r*.83;
  const o=m(g,new THREE.SphereGeometry(j%5?.02:.04,8,6),j%3?ciano:branco,Math.cos(a)*rr,Math.sin(a)*rr,.055);
  life.push({o,x:o.position.x,y:o.position.y,j});}
 windows[name]={g,life};
}
// Intercomunicador de parede reutilizado nas falas do Comandante.
const intercom={};
for(const name of ['controle','corredor','deposito','eclusa']){
 const s=sets[name],g=new THREE.Group();s.grupo.add(g);
 g.position.set(name==='eclusa'?-1.8:3.3,1.45,-s.opcoes.largura*1.4+.28);
 m(g,new THREE.BoxGeometry(.5,.52,.12),metal);
 for(let j=-2;j<=2;j++)m(g,new THREE.BoxGeometry(.32,.018,.015),new THREE.MeshBasicMaterial({color:'#162730'}),0,j*.06,.07);
 const led=m(g,new THREE.SphereGeometry(.035,8,6),new THREE.MeshBasicMaterial({color:'#583a20'}),.18,.18,.08);
 intercom[name]={g,led,target:point(g,.16,-.14,.11)};
}
const term=new THREE.Group();sets.eclusa.grupo.add(term);term.position.set(1.55,1.32,-.8);
m(term,new THREE.BoxGeometry(.85,.72,.12),metal);m(term,new THREE.PlaneGeometry(.68,.5),new THREE.MeshBasicMaterial({color:'#0a5061'}),0,.04,.07);
const termTarget=point(term,0,.04,.08);
const wheel=new THREE.Group();sets.eclusa.grupo.add(wheel);wheel.position.set(0,1.3,-2.55);ring(wheel,.39);
for(let j=0;j<6;j++){const spoke=m(wheel,new THREE.BoxGeometry(.72,.045,.06),metal);spoke.rotation.z=j*Math.PI/6;}
m(wheel,new THREE.CylinderGeometry(.13,.13,.12,14),metal,0,0,.08).rotation.x=Math.PI/2;
const latch=m(sets.eclusa.grupo,new THREE.BoxGeometry(.4,.12,.13),metal,.55,1.3,-2.48);
const shadow=m(windows.eclusa.g,new THREE.SphereGeometry(.55,16,10),new THREE.MeshBasicMaterial({color:'#07131a'}),0,-.05,.035);
shadow.scale.set(1.35,.42,.04);shadow.visible=false;
const doorView=new THREE.Group();sets.corredor.grupo.add(doorView);
const doorPoint=sets.corredor.marcas.porta;
doorView.position.set(doorPoint.x-sets.corredor.opcoes.x,1.42,doorPoint.z-sets.corredor.opcoes.z+.23);
disk(doorView,.43,new THREE.MeshBasicMaterial({color:'#03131b'}));ring(doorView,.47);
const flood=disk(doorView,.39,new THREE.MeshBasicMaterial({color:'#225e70',transparent:true,opacity:0}),.04);
doorView.visible=false;
const leak=new THREE.Group();sets.alojamento.grupo.add(leak);leak.position.set(1.3,1.3,-2.45);
m(leak,new THREE.CylinderGeometry(.017,.035,3.2,8),new THREE.MeshBasicMaterial({color:'#dcfbff',transparent:true,opacity:.82}),.25,-.58,1).rotation.x=Math.PI/2.5;
const mist=m(leak,new THREE.SphereGeometry(.48,12,8),new THREE.MeshBasicMaterial({color:'#b6e4e6',transparent:true,opacity:.17,depthWrite:false}),.5,-1.05,2);
const tank=new THREE.Group();sets.deposito.grupo.add(tank);tank.position.set(-.1,0,-1.3);
m(tank,new THREE.CylinderGeometry(.46,.46,2.2,16),metal,0,1.1,0);
const valve=new THREE.Group();tank.add(valve);valve.position.set(-.15,1.15,.55);ring(valve,.22);
for(let j=0;j<4;j++){const spoke=m(valve,new THREE.BoxGeometry(.38,.026,.04),metal);spoke.rotation.z=j*Math.PI/4;}
const valveTarget=point(valve,0,0,.05);
const lever=m(sets.deposito.grupo,new THREE.BoxGeometry(.07,.32,.07),new THREE.MeshBasicMaterial({color:'#59b18b'}),1.5,1.2,-2.26);
const leverTarget=point(sets.deposito.grupo,1.5,1.2,-2.26);
const fuse=m(sets.deposito.grupo,new THREE.BoxGeometry(.42,.42,.12),metal,2.5,1.45,-2.18);
const spark=m(sets.deposito.grupo,new THREE.SphereGeometry(.045,8,6),ciano,2.5,1.45,-2.08);
const fuseTarget=point(sets.deposito.grupo,2.5,1.45,-2.07);
const vapor=m(sets.deposito.grupo,new THREE.SphereGeometry(.27,10,7),new THREE.MeshBasicMaterial({color:'#b5dce0',transparent:true,opacity:.2,depthWrite:false}),-.13,1.35,-.55);
const breath=[0,1].map(()=>m(sets.controle.grupo.parent,new THREE.SphereGeometry(.13,10,7),new THREE.MeshBasicMaterial({color:'#d3f0f2',transparent:true,opacity:.15,depthWrite:false})));
const dust=new THREE.Group();sets.corredor.grupo.add(dust);
for(let j=0;j<25;j++)m(dust,new THREE.SphereGeometry(.013+j%3*.006,6,4),new THREE.MeshBasicMaterial({color:'#acaba0'}),(j*1.37%6)-3,2.4-j%5*.1,(j*.83%3)-1.5);
const props={};
for(const [n,geo] of [['lanterna',new THREE.CylinderGeometry(.045,.06,.32,12)],['caneca',new THREE.CylinderGeometry(.1,.08,.18,12)],['chave',new THREE.CylinderGeometry(.012,.02,.26,8)],['inglesa',new THREE.BoxGeometry(.07,.35,.05)],['mochila',new THREE.BoxGeometry(.23,.34,.12)]]){
 props[n]=m(sets.controle.grupo.parent,geo,metal);props[n].visible=false;
}
const beam=new THREE.SpotLight('#c5f6ff',0,7,.32,.5);sets.controle.grupo.parent.add(beam,beam.target);

const clocks=[[0,78,16],[3,0,100],[12,0,99],[17,1,97],[21,2,95],[22,24,74],[28,25,71],[33,28,64],[40,29,61],[44,52,42],[55,56,35],[59,58,31],[63,78,16],[68,79,14],[74,80,13],[78,96,7],[85,97,5]];
const chapters=new Map([[0,'DIA 4 · O IMPACTO'],[3,'DIA 1 · O CABO ROMPIDO'],[22,'DIA 2 · O MÓDULO PERDIDO'],[44,'DIA 3 · LUZES NO ABISMO'],[63,'DIA 4 · O QUE BATE NO CASCO'],[78,'DIA 5 · DO OUTRO LADO DA ECLUSA']]);
function clock(i){let v=clocks[0];for(const q of clocks)if(i>=q[0])v=q;return `HORA ${v[1]} · OXIGÊNIO: ${v[2]}%`;}
function room(i){if(i<3||i===21||i>=27&&i<=34||i>=63&&i<=77)return 'corredor';if(i>=3&&i<=20||i>=55&&i<=62)return 'controle';if(i>=22&&i<=26)return 'alojamento';if(i>=35&&i<=43)return 'deposito';if(i===44||i===78)return 'escada';if(i>=45&&i<=54)return 'passarela';return 'eclusa';}
function lightMode(i){if(i>=3&&i<=11)return 'normal';if(i===12)return 'apagao';if(i>=22&&i<=32||i===44||i>=78&&i<=84)return 'frio';if(i>=45&&i<=54)return 'noite';return 'alarme';}
const objects=new Set([0,4,8,12,14,17,24,25,28,33,34,48,52,58,59,65,68,71,74,81,84,86,88,90]);
function bone(a,n,fallback){a.root.updateMatrixWorld(true);return a.vrm.humanoid.getNormalizedBoneNode(n)?.getWorldPosition(V(0,0,0))||a.root.position.clone().add(V(0,fallback,0));}
function front(a){return V(0,0,1).applyQuaternion(a.root.quaternion).setY(0).normalize();}
const ray=new THREE.Raycaster();ray.camera=new THREE.PerspectiveCamera();
function geometry(set){const arr=[];set.grupo.traverse(o=>{if(o.isMesh&&o.visible&&!o.material?.transparent&&o.geometry?.type!=='PlaneGeometry'&&o.geometry?.type!=='CircleGeometry')arr.push(o);});return arr;}
function collision(from,to,geo,near=.08){const d=to.clone().sub(from),len=d.length();ray.set(from,d.normalize());ray.near=near;ray.far=len-.1;return ray.intersectObjects(geo,false)[0];}
function beforeWall(look,pos,geo){const hit=collision(look,pos,geo,.18);if(hit){const dir=pos.clone().sub(look).normalize();pos.copy(look).addScaledVector(dir,Math.max(.57,hit.distance-.2));}return pos;}
// Cabeça e quadril após actorState; câmera a 30–55° da frente e na altura dos olhos.
function enquadra(a,type,opt){
 const h=bone(a,'head',1.55),hip=bone(a,'hips',.9),f=front(a),side=opt.side||1;
 const target=opt.target?.clone()||h.clone().lerp(hip,{close:.12,medio:.38,americano:.5,aberto:.66,ombro:.32,detalhe:.22}[type]||.38);
 const dist={close:1.18,medio:2.2,americano:3.0,aberto:4.4,ombro:2.1,detalhe:1.55}[type]||2.2;
 const fov={close:33,medio:35,americano:37,aberto:40,ombro:35,detalhe:32}[type]||35;
 const geo=geometry(opt.set);let best;
 for(let n=0;n<8;n++){
  const angle=clamp(40+(n?Math.ceil(n/2)*15*(n%2?1:-1):0),30,55)*Math.PI/180*side;
  const dir=f.clone().applyAxisAngle(V(0,1,0),angle);
  const pos=h.clone().addScaledVector(dir,dist*(n>3?.88:1));pos.y=h.y+(type==='aberto'?.18:.08);
  beforeWall(target,pos,geo);
  camera.position.copy(pos);camera.fov=fov;camera.near=.08;camera.updateProjectionMatrix();camera.lookAt(target);camera.updateMatrixWorld(true);
  const hp=h.clone().project(camera),good=Math.abs(hp.x)<=.9&&hp.y>=-.2&&hp.y<=.85&&!collision(pos,h,geo);
  best={pos,look:target,fov,sat:.96};if(good)break;
 }
 if(type==='ombro'&&opt.listener)best.ombro={ouvinte:opt.listener,lado:side,opacidade:.62};
 return best;
}
function detail(set,target,i,u){const pos=target.clone().add(V(i%2?-.55:.55,.12,1.55+.3*(1-u)));beforeWall(target,pos,geometry(set));return{pos,look:target,fov:34,sat:.95};}
function objectTarget(name,set,i){
 if([0,28,65,68].includes(i))return point(doorView,0,0,.05);
 if(i===8)return props.caneca.position.clone();
 if(i===12)return set.marcas.centro.clone().add(V(0,1.4,0));
 if([14,34,71,84].includes(i))return intercom[name].target;
 if([4,17,58,59].includes(i))return set.alvos.painel;
 if([33,74].includes(i))return intercom[name].target;
 if([24,25].includes(i))return point(leak,.2,-.5,1);
 if([48,52].includes(i))return point(windows.passarela.g,0,0,0);
 if(i===81)return termTarget;
 if(i===86)return point(windows.eclusa.g,0,0,0);
 if(i===88)return point(wheel,0,0,0);
 if(i===90)return latch.getWorldPosition(V(0,0,0));
 return set.marcas.centro.clone().add(V(0,1.3,0));
}
function grip(a,side){for(const finger of ['Thumb','Index','Middle','Ring','Little'])for(const joint of ['Proximal','Intermediate','Distal']){const b=a.vrm.humanoid.getNormalizedBoneNode(`${side}${finger}${joint}`);if(b)b.rotation.x+=finger==='Thumb'?.3:.65;}a.root.updateMatrixWorld(true);}
function hold(n,a,side){const p=props[n];p.visible=true;grip(a,side);p.position.copy(hand(a,side));p.rotation.set(.1,a.root.rotation.y,n==='lanterna'?Math.PI/2:.15);if(n==='lanterna'){beam.position.copy(p.position);beam.target.position.copy(p.position).add(front(a).multiplyScalar(2));beam.target.updateMatrixWorld(true);beam.intensity=3.3;}}
function panel(i,u){
 ctx.save();ctx.fillStyle='rgba(3,20,29,.94)';ctx.fillRect(390,175,1140,690);ctx.strokeStyle='#80969c';ctx.lineWidth=16;ctx.strokeRect(390,175,1140,690);
 ctx.font='bold 42px monospace';ctx.fillStyle='#67d7c6';ctx.fillText(i===4?'CABO UMBILICAL':i===17?'PRESSÃO DO CASCO':i===33?'RESERVA DE OXIGÊNIO':i===58||i===59?'SONAR — NEREU':i===74?'SUPORTE DE VIDA':'DIAGNÓSTICO',470,270);
 if(i===81){ctx.fillStyle='#f3b351';for(const [j,s] of ['MÓDULO DE COMANDO: INUNDADO','HÁ 96 HORAS · PRESSÃO 300 ATM','SINAIS VITAIS: ZERO'].entries())ctx.fillText(s,470,390+j*110);}
 else if(i===4){ctx.strokeStyle='#6fe5a9';ctx.lineWidth=14;ctx.beginPath();ctx.moveTo(860,700);ctx.lineTo(860,350);ctx.stroke();ctx.fillText('NAVIO',990,360);ctx.fillText('ESTAÇÃO NEREU',990,720);}
 else if(i===58||i===59){ctx.strokeStyle='#58d8b8';ctx.lineWidth=4;for(let r=80;r<=310;r+=75){ctx.beginPath();ctx.arc(950,550,r,0,7);ctx.stroke();}ctx.fillStyle='#09121a';ctx.beginPath();ctx.ellipse(990+u*60,550,230,140,-.35,0,7);ctx.fill();}
 else{const values=i===74?[.95,.92,0]:i===33?[.64,.57,.48]:[.82,.69,.54];values.forEach((v,j)=>{ctx.fillStyle=i===74&&j===2?'#a9473a':'#59d6af';ctx.fillRect(520,365+j*115,780*v,55);});}
 ctx.restore();
}
function overlays(i,t,u){
 ctx.save();ctx.fillStyle='rgba(3,16,23,.83)';ctx.fillRect(36,28,510,60);ctx.font='bold 27px Arial';ctx.fillStyle='#d8e6df';ctx.fillText(clock(i),57,68);
 for(const [index,cap] of chapters)if(t>=planos[index].s&&t<planos[index].s+2.5){ctx.fillStyle='rgba(7,22,31,.9)';ctx.fillRect(530,30,860,88);ctx.font='bold 43px Arial';ctx.textAlign='center';ctx.fillStyle='#f5d38e';ctx.fillText(cap,W/2,89);break;}
 ctx.restore();if([4,17,33,58,59,74,81].includes(i))panel(i,u);
 legenda(t,/oxigênio|pressão|cabo|comandante|inundado|sonar|porta|água/i);
}
function planAt(t){let lo=0,hi=planos.length-1;while(lo<hi){const mid=(lo+hi+1)>>1;if(planos[mid].s<=t)lo=mid;else hi=mid-1;}return lo;}
window.renderFrame=function renderFrame(raw){
 const t=clamp(Number(raw)||0,0,window.DURACAO-.0001),i=planAt(t),p=planos[i],u=clamp((t-p.s)/(p.e-p.s),0,1),name=room(i),set=sets[name];
 for(const [k,s] of Object.entries(sets))s.visivel(k===name);
 for(const a of Object.values(actors))a.root.visible=false;
 for(const prop of Object.values(props))prop.visible=false;beam.intensity=0;
 vapor.visible=i>=36&&i<=39;if(vapor.visible)vapor.scale.setScalar(1+u*.4);
 for(const fog of breath)fog.visible=false;
 spark.visible=i===37&&Math.sin(u*42)>0;
 valve.rotation.z=i===39?ease(u)*1.2:i>39?1.2:0;
 lever.rotation.z=i>=40?-.45:0;
 leak.visible=i===24||i===25;if(leak.visible)mist.scale.setScalar(1+u*.55);
 doorView.visible=i===28||i===68;
 flood.material.opacity=doorView.visible ? .16+.5*u : 0;
 shadow.visible=i===86||i===89;
 if(shadow.visible)shadow.position.x=-.45+u*.9;
 latch.position.x=.55+(i===90?ease(u)*.28:0);
 dust.visible=i===0||i===65;if(dust.visible)dust.children.forEach((o,j)=>o.position.y=2.4-(j*.11+u*1.6)%2.1);
 for(const [k,w] of Object.entries(windows))for(const v of w.life){v.o.visible=k===name&&(k==='passarela'&&i>=48&&i<=52||k==='eclusa'&&i>=85&&i<=89||k==='corredor'&&i>=63)&&!(i===52&&u>.5);v.o.position.x=v.x+Math.sin(t*.32+v.j*.6)*.09;v.o.position.y=v.y+Math.cos(t*.4+v.j*.7)*.07;}
 for(const [k,d] of Object.entries(intercom))d.led.material.color.set(k===name&&p.sp==='COMANDANTE'&&Math.sin(t*14)>-.2?'#ffca60':'#513922');
 modoLuz(i===12&&u<.78?'apagao':lightMode(i),t);
 for(const [k,s] of Object.entries(sets))for(const l of s.luzes)l.setAceso(k===name?(i===0||i===8||i===65||i===68?Math.sin(u*35)>-.1?1:.3:1):0);
 for(const pa of set.paineis)pa.setAceso(![12,13,14,15,16].includes(i));
 for(const d of set.portas)d.setAbertura([19,20,21,23,26,27,28,68,73,79,80].includes(i)?i===28||i===68?1-ease(u):ease(u):0);
 if(name==='eclusa')wheel.rotation.z=i>=88?ease(i===88?u:1)*.9:0;
 let a,b,focus;const x=set.opcoes.x,z=name==='passarela'?.1:.55;
 const sp=p.sp==='ANTONY'?'antony':p.sp==='BIA'?'bia':null;
 if(!objects.has(i)||i===16||i===42){
  let ax=x-1.15,bx=x+1.15,az=z,bz=z-.25;
  if(name==='controle'){ax=x-1.35;bx=x+1.05;}
  if([22,23,26].includes(i)){ax=x-1.4;bx=x+.4;}
  if([29,30,31,32].includes(i)){az=.9;bz=.9;}
  if(i===15||i===16)ax=x+2.8;
  if(i===41||i===42)bx=x+2.65;
  if(i===27||i===73)ax=set.alvos.interruptor.x+.45;
  if(i===80){ax=x+.85;bx=x-1.05;}
  const walkA=new Set([20,21,35,43,44,46,55,63,73,77,78]);
  const walkB=new Set([5,19,21,26,38,43,55,78,87]);
  if(walkA.has(i))ax+=Math.min(u,.2)*Math.min(speeds.antony.walking,1.4)*2;
  if(walkB.has(i))bx-=Math.min(u,.2)*Math.min(speeds.bia.walking,1.4)*1.5;
  const keyA=[36,39,66].includes(i)?'kneeling':[3,6].includes(i)?'sitting_talking':walkA.has(i)&&u<.2?'walking':sp==='antony'?'talking':'idle';
  const keyB=[7,56].includes(i)?'sitting_talking':walkB.has(i)&&u<.2?'walking':sp==='bia'?'talking':'idle';
  a=actorState('antony',ax,keyA,u*3,1.15,{boca:sp==='antony'&&u>.2?Math.max(boca('ANTONY',t),.25+.35*Math.abs(Math.sin(u*39))):0,susto:[1,9,10,22,23,66,69,70,83,89].includes(i)?.4:0},az);
  b=actorState('bia',bx,keyB,u*3,-1.15,{boca:sp==='bia'&&u>.2?Math.max(boca('BIA',t),.25+.35*Math.abs(Math.sin(u*39))):0,susto:[2,26,32,53,67,72,82,87].includes(i)?.4:0},bz);
  focus=sp==='bia'?b:a;
  if(!sp&&p.plano.startsWith('Bia')||[2,18,30,32,37,45,51,53,64,67,72,76,82,87].includes(i))focus=b;
  const targetA=i===15?intercom.controle.target:i===80?termTarget:i===39?valveTarget:i===40?leverTarget:name==='controle'?set.alvos.painel:name==='deposito'?set.alvos.conteiner:set.alvos.interruptor;
  if([1,3,6,9,10,15,23,27,39,40,57,63,69,73,75,80].includes(i)&&targetA)reach(a,i===23?'left':'right',targetA);
  const targetB=i===41?intercom.deposito.target:i===82?termTarget:i===37?fuseTarget:name==='controle'?set.alvos.painel:name==='deposito'?set.alvos.conteiner:name==='passarela'?point(windows.passarela.g,0,0,0):set.alvos.interruptor;
  if([2,11,18,19,30,37,41,47,51,56,60,64,76,82,87].includes(i)&&targetB)reach(b,[2,37,64,82].includes(i)?'left':'right',targetB);
  if(i===3)hold('chave',a,'right');if(i===5)hold('caneca',b,'left');
  if([18,22,35,61,77].includes(i))hold('lanterna',i===18?b:a,'right');
  if(i===64)hold('inglesa',b,'left');if(i===20)hold('mochila',a,'right');
  if(i===61)beam.intensity=0;
  if(i>=29&&i<=32){for(const [j,actor] of [a,b].entries()){const fog=breath[j];fog.visible=true;fog.position.copy(bone(actor,'head',1.55)).add(V(0,-.07,.22));fog.scale.setScalar(.7+.7*(u%1));}}
  if(i===16){focus=a;reach(a,'right',intercom.controle.target);}
  if(i===42){focus=b;reach(b,'right',intercom.deposito.target);}
 }
 if(i===8){const cup=props.caneca;cup.visible=true;cup.position.set(set.opcoes.x-.75,.95-1.7*ease(u),-1.0+u*.8);cup.rotation.z=ease(u)*1.3;}
 // Mantém pele e cenário legíveis mesmo no modo de emergência; o ângulo evita banho âmbar no rosto.
 if(i!==12||u>.78){rig.ambiente.intensity=Math.max(rig.ambiente.intensity,.33);rig.cenital.intensity=Math.max(rig.cenital.intensity,.48);}
 rig.key.intensity=Math.max(rig.key.intensity,.85);rig.fill.intensity=Math.max(rig.fill.intensity,.57);
 sombras.atualizar();
 let shot;
 if(focus){const type=i<3?'close':[13,21,29,43,49,55,62,78,85].includes(i)?'aberto':[3,22,35,44,63,77,79].includes(i)?'americano':sp&&i%2===0?'ombro':i%3===0?'close':'medio';
  shot=enquadra(focus,type,{set,side:focus===a?-1:1,listener:type==='ombro'?(focus===a?'bia':'antony'):null});}
 else shot=detail(set,objectTarget(name,set,i),i,u);
 compor(shot,i>=63,0);
 overlays(i,t,u);
 if(i===90&&u>.78){ctx.fillStyle=`rgba(0,0,0,${ease((u-.78)/.22)})`;ctx.fillRect(0,0,W,H);}
};
window.ready=true;
