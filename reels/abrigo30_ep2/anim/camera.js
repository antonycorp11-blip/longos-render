import { THREE,V,clamp,ease } from './base.js';

const point=(target,height=1.25)=>{
  if(target?.isVector3)return target.clone();
  if(typeof target==='string')target=window.ATORES?.[target]||window.CENARIO_PROPS?.[target];
  if(target?.root)target=target.root;
  if(target?.getWorldPosition)return target.getWorldPosition(V(0,0,0)).add(V(0,height,0));
  if(target?.position)return target.position.clone();
  if(Array.isArray(target))return V(...target);
  return V(0,height,0);
};
// A câmera de uma cena pintada permanece quase normal à placa.
export function frontalizar(c){
  const d=c.look.clone().sub(c.pos),distance=d.length();
  const yaw=clamp(Math.atan2(d.x,-d.z),-8*Math.PI/180,8*Math.PI/180);
  const pitch=clamp(Math.atan2(d.y,Math.hypot(d.x,d.z)),-(c.tipo==='baixo'?18:10)*Math.PI/180,(c.tipo==='baixo'?18:10)*Math.PI/180);
  return {...c,look:c.pos.clone().add(V(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(distance))};
}
const shot=(pos,look,fov,extra={})=>frontalizar({pos,look,fov,sat:.9,...extra});
export function lateral(x=0,escala='medium',y=.9,u=0){
  const cfg={wide:[9,24],medium:[6.4,23],close:[4.4,22],detail:[3.4,20]}[escala]||[6.4,23];
  return shot(V(x+.8,y+1.1,cfg[0]),V(x,y,0),cfg[1],{tipo:'lateral',lente:escala});
}
export function ombro(quemFala,quemOuve,u=0){
  const fala=point(quemFala),ouve=point(quemOuve),side=Math.sign(fala.x-ouve.x)||1;
  const pos=V(fala.x-side*.27,1.4,3.35);
  const look=V(fala.x,1.35,fala.z);
  return shot(pos,look,29,{tipo:'ombro',lente:'29',ombro:{lado:side,ouvinte:quemOuve?.name||quemOuve?.root?.name||'',opacidade:.78}});
}
export function baixo(alvo,u=0){const p=point(alvo);return shot(p.clone().add(V(.75,-.8,3.8)),p.clone().add(V(0,.4,0)),24,{tipo:'baixo',lente:'24'});}
export function alto(alvo,u=0){const p=point(alvo);return shot(p.clone().add(V(1.1,3.2,4.4)),p,31,{tipo:'alto',lente:'31'});}
export function aproxima(alvo,de=6,ate=2,u=0){const p=point(alvo,.9),d=de+(ate-de)*ease(clamp(u,0,1));return shot(p.clone().add(V(.45,.25,d)),p,25,{tipo:'aproxima',lente:'25'});}
export function trilho(ator,u=0){const p=point(ator);return shot(p.clone().add(V(-.6,.32,5.7)),p,27,{tipo:'trilho',lente:'27'});}
export function detalhe(objeto,u=0){const p=point(objeto,.4);return shot(p.clone().add(V(.25,.18,1.35)),p,30,{tipo:'detalhe',lente:'30',escurecerFundo:true});}
export function alternar(candidato,anterior){if(!anterior||candidato.tipo!==anterior.tipo||candidato.lente!==anterior.lente)return candidato;const p=candidato.pos.clone(),l=candidato.look.clone();return {...candidato,pos:V(2*l.x-p.x,p.y,p.z),look:l,fov:candidato.fov+5,lente:`${candidato.lente}+5`,invertido:true};}
export const cameras={lateral,ombro,baixo,alto,aproxima,trilho,detalhe,alternar};
