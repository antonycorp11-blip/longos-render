import { ctx,W,H,clamp,ease } from './base.js';

const files=['ins_corte','ins_corte_alto','ins_fichas','ins_saudacao','ins_ficha_luz','ins_batida','ins_papel','ins_folha_lista','ins_lousa','ins_pegada','ins_olhos','ins_etiqueta','ins_gravador','ins_helena','ins_refeitorio_cima','ins_maos_corrimao','ins_capsula','ins_tomate','ins_poco_descida','fundo_porta1','fundo_estufa'];
const images={};
const pending=[];
for(const name of files){const image=new Image();pending.push(new Promise(resolve=>{image.onload=resolve;image.onerror=resolve;}));image.src='./arte/'+name+'.jpg';images[name]=image;}
export const insertosProntos=Promise.all(pending);
const U=u=>ease(clamp(u,0,1));
export function imagem(name,u=0,opts={}){
  ctx.fillStyle='#0d171c';ctx.fillRect(0,0,W,H);
  const im=images[name];if(!im?.complete||!im.naturalWidth)return false;
  const vertical=im.naturalHeight>im.naturalWidth;
  const zoom=1+.06*U(u);
  const scale=Math.max(W/im.naturalWidth,H/im.naturalHeight)*(vertical?1:zoom);
  const dw=im.naturalWidth*scale,dh=im.naturalHeight*scale;
  const pan=vertical?((opts.pan??u)-.5)*(dh-H):0;
  ctx.drawImage(im,(W-dw)/2,(H-dh)/2-pan,dw,dh);
  return true;
}
function text(s,x,y,size=58,color='#eee5cf',font='900',align='center'){
  ctx.save();ctx.textAlign=align;ctx.textBaseline='middle';ctx.lineJoin='round';ctx.font=`${font} ${size}px Arial, sans-serif`;
  ctx.lineWidth=Math.max(5,size*.14);ctx.strokeStyle='#172429';ctx.strokeText(s,x,y);ctx.fillStyle=color;ctx.fillText(s,x,y);ctx.restore();
}
export function corteAbrigo(u=0,op={}){imagem('ins_corte_alto',u,{pan:op.pan??u});if(op.faixas)text('BRANCO       VERDE       GRAXA',W/2,105,48);if(op.ponto){const y=170+U(u)*690;ctx.fillStyle='#ffd675';ctx.beginPath();ctx.arc(970,y,12,0,7);ctx.fill();}}
export function fichas(u=0){
  // Os três cartões ficam legíveis durante todo o plano; o foco passa por eles.
  ctx.fillStyle='#0d171c';ctx.fillRect(0,0,W,H);
  const im=images.ins_fichas;if(!im?.complete||!im.naturalWidth)return;
  ctx.drawImage(im,0,0,W,H);
  const cards=[[145,220,550,690],[700,220,535,690],[1245,220,550,690]];
  const active=Math.min(2,Math.floor(clamp(u,0,.999)*3));
  const phase=U((u*3-active)*2);
  cards.forEach(([x,y,w,h],i)=>{
    if(i===active){
      const cx=x+w/2,cy=y+h/2;
      ctx.save();ctx.beginPath();ctx.roundRect(x,y,w,h,24);ctx.clip();
      ctx.translate(cx,cy-12*(1-phase));ctx.scale(1.025,1.025);ctx.translate(-cx,-cy);
      ctx.drawImage(im,0,0,W,H);ctx.restore();
      ctx.save();ctx.shadowColor='#ffe0a0';ctx.shadowBlur=32;ctx.lineWidth=8;ctx.strokeStyle='#f6d687';ctx.beginPath();ctx.roundRect(x,y,w,h,24);ctx.stroke();ctx.restore();
    }
  });
  ['BRANCO','VERDE','GRAXA'].forEach((s,i)=>text(s,cards[i][0]+cards[i][2]/2,105,56,i===active?'#ffe29b':'#f1e7cd'));
}
export function fichaClasse(qual='graxa',u=0){fichas(u);}
export function cartaoLuna(u=0){
  const im=images.ins_fichas;if(!im?.naturalWidth)return;
  const x=W-510+440*(1-U(u/.35)),y=235;
  ctx.save();ctx.shadowColor='#071013';ctx.shadowBlur=22;
  ctx.drawImage(im,125,205,480,605,x,y,440,555);ctx.restore();
  text('LUNA',x+220,y+443,42,'#283638');text('ANDAR 4 · ARQUIVO',x+220,y+505,31,'#283638');
}
export function saudacao(u=0){imagem('ins_saudacao',u);text('EMBAIXO É SEGURO',W/2,105,76);}
export function fichaLuz(u=0){imagem('ins_ficha_luz',u);text(U(u)<.55?'8h':'7h',1530,270,150,'#f6d879');}
export function batidas(u=0){imagem('ins_batida',u);const n=Math.min(8,Math.floor(u*8)+1);text('TUM '.repeat(n).trim(),W/2,900,64,'#e9c883');}
export function bilhete(s='Desculpa. Eu não consigo mais sozinho.',u=0){imagem('ins_papel',u);ctx.save();ctx.translate(960,510);ctx.rotate(-.035);const lines=s==='Desculpa. Eu não consigo mais sozinho.'?['Desculpa.','Eu não consigo mais sozinho.']:String(s).split('\n');lines.forEach((line,i)=>text(line,0,(i-(lines.length-1)/2)*100,65,'#4c4034','italic 600'));ctx.restore();}
export function seloRacao(s='1 PÃO POR DIA',u=0){
  if(s==='1 PÃO POR DIA'){
    const x=-650+U(Math.min(1,u/.3))*675;ctx.fillStyle='#6e4032';ctx.fillRect(x,795,680,210);
    text('◉  RAÇÃO',x+330,855,60);text(s,x+330,945,43);return;
  }
  const x=-710+U(Math.min(1,u/.3))*735,label=s==='DIA DA SUBIDA'?s:`RAÇÃO: ${s}`;
  ctx.fillStyle='#6e4032';ctx.fillRect(x,705,700,125);
  ctx.save();ctx.font=`900 ${label.length>28?33:label.length>20?40:52}px Arial,sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=6;ctx.strokeStyle='#241e1b';ctx.strokeText(label,x+350,767,660);ctx.fillStyle='#f5e7ce';ctx.fillText(label,x+350,767,660);ctx.restore();
}
export function letreiro(s='21 DIAS ANTES',u=0){ctx.fillStyle='#030507';ctx.fillRect(0,0,W,H);text(s,W/2,535,114,'#e9d9ad');}
export function ledGravador(u=0){
  // A pequena luz vem da própria arte, na mesma posição do plano seguinte.
  imagem('ins_gravador',0);
  const x=W*1228/1672,y=H*440/941;
  const r=12+24*U(u),g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,'rgba(0,0,0,.12)');g.addColorStop(.42,'rgba(0,0,0,.68)');g.addColorStop(1,'rgba(0,0,0,1)');
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
}
export function gravador(u=0){
  imagem('ins_gravador',u);
  const g=ctx.createRadialGradient(W*.72,H*.48,100,W*.72,H*.48,1000);
  g.addColorStop(0,'rgba(0,0,0,.15)');g.addColorStop(1,'rgba(0,0,0,.78)');
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
}
export function vinhetaConselho(u=0){imagem('ins_helena',u);const a=.35+.35*Math.sin(u*16);ctx.fillStyle=`rgba(255,208,105,${a})`;ctx.beginPath();ctx.arc(1480,170,24,0,7);ctx.fill();}
export function altoFalante(u=0){ctx.fillStyle='#0d171c';ctx.fillRect(0,0,W,H);const im=images.fundo_porta1;if(im?.complete&&im.naturalWidth){const z=1+.07*U(u),sw=440/z,sh=248/z;ctx.drawImage(im,1230+(440-sw)/2,45+(248-sh)/2,sw,sh,0,0,W,H);}const glow=ctx.createRadialGradient(970,420,20,970,420,650);glow.addColorStop(0,`rgba(242,191,107,${.1+.13*Math.sin(u*20)**2})`);glow.addColorStop(1,'rgba(242,191,107,0)');ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);}
export function flashPortas(u=0){imagem('ins_olhos',u);}
export function trilhaPegadas(u=0){
  const im=images.ins_pegada;if(!im?.naturalWidth)return;
  const marks=[[410,760,170,-.3],[730,645,125,-.15],[970,515,90,.14]];
  marks.forEach(([x,y,w,r],j)=>{
    ctx.save();ctx.globalAlpha=.42*U(u*2-j*.2);ctx.translate(x,y);ctx.rotate(r);
    ctx.beginPath();ctx.ellipse(0,0,w*.45,w*.7,0,0,Math.PI*2);ctx.clip();
    ctx.drawImage(im,595,35,610,835,-w*.5,-w*.7,w,w*1.4);ctx.restore();
  });
}
export function tabelaRacao(u=0){imagem('ins_lousa',u);text('RAÇÃO POR ANDAR',W/2,105,76);text('BRANCO · 2 PÃES',W/2,330,64);text('VERDE · 1 PÃO',W/2,465,64);text('GRAXA · MEIO PÃO',W/2,600,64);}
export function lousa(u=0){imagem('ins_lousa',u);text('300 BOCAS',W/2,345,88);text('30 PORÇÕES',W/2,505,88);}
export function registroAntigo(u=0){imagem('ins_papel',u);text('REGISTRO · ANO 0',W/2,130,54,'#3a342c');text('Desculpa. Eu não consigo mais sozinho.',W/2,410,48,'#4c4034','italic 600');}
export function listaT1(u=0,parte='turnos'){
  imagem('ins_folha_lista',u);
  ctx.save();ctx.font='700 59px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#262c2b';
  const linhas=parte==='assinatura'?['TURNO 1 — ACORDADO','TURNO 2 — DORMINDO','Conselheira Helena']:
    ['TURNO 1 — ACORDADO','TURNO 2 — DORMINDO','ANTONY   ·   BIA   ·   LUNA'];
  linhas.forEach((s,i)=>ctx.fillText(s,W/2,280+i*130));ctx.restore();
  if(parte==='assinatura')text('CONSELHEIRA HELENA',W/2,690,62,'#612f29','italic 600');
}
export function etiqueta(u=0,nome='ANTONY · SUBIU ANO 39'){imagem('ins_etiqueta',u);text(nome,W/2,360,66,'#e9dcc3');}
export function helena(u=0,congelada=false){imagem('ins_helena',congelada?0:u);ctx.save();ctx.strokeStyle='#87c9db';ctx.lineWidth=28;ctx.strokeRect(95,65,W-190,H-220);ctx.restore();if(!congelada){const a=.3+.4*Math.sin(u*22)**2;ctx.fillStyle=`rgba(255,208,105,${a})`;ctx.beginPath();ctx.arc(1710,112,20,0,7);ctx.fill();}}
export function refeitorioDeCima(u=0){imagem('ins_refeitorio_cima',u);}
export function maosCorrimao(u=0){imagem('ins_maos_corrimao',u);const n=Math.min(8,Math.floor(u*8)+1);text('TUM... '.repeat(n).trim(),W/2,115,55,'#e9c883');}
export function pocoDescida(u=0,numero=29){
  imagem('ins_poco_descida',u,{pan:u});
  // A figura pintada vira uma sombra sem detalhes de uniforme ou capacete.
  const im=images.ins_poco_descida;
  if(im?.naturalWidth){
    const scale=W/im.naturalWidth,dh=im.naturalHeight*scale;
    ctx.save();ctx.translate(0,-(dh-H)*u);ctx.scale(scale,scale);
    ctx.fillStyle='rgba(2,8,10,.93)';ctx.shadowColor='#02080a';ctx.shadowBlur=17;
    ctx.beginPath();ctx.moveTo(350,858);ctx.quadraticCurveTo(364,823,398,831);ctx.quadraticCurveTo(429,842,424,873);
    ctx.lineTo(448,896);ctx.lineTo(469,906);ctx.lineTo(470,924);ctx.lineTo(438,921);
    ctx.lineTo(458,979);ctx.lineTo(486,1008);ctx.lineTo(476,1030);ctx.lineTo(427,1002);
    ctx.lineTo(395,960);ctx.lineTo(376,932);ctx.lineTo(338,923);ctx.lineTo(333,890);ctx.closePath();ctx.fill();ctx.restore();
  }
  const n=numero+Math.floor(u*3);text(String(n),W/2,120,104,'#f8d788');
}
export function corteAlto(u=0,modo='apagando'){
  imagem('ins_corte_alto',u,{pan:modo==='subindo'||modo==='andar1'?1-u:u});
  const pointY=modo==='subindo'?835-690*U(u):modo==='andar1'?165:160+700*U(u);
  ctx.save();ctx.fillStyle='#ffda82';ctx.shadowColor='#ffe2a5';ctx.shadowBlur=30;ctx.beginPath();ctx.arc(970,pointY,13,0,7);ctx.fill();ctx.restore();
  if(modo==='apagando'){ctx.fillStyle=`rgba(1,7,15,${.15+.6*U(u)})`;ctx.fillRect(0,0,W,120+H*U(u));}
}
export function capsula(u=0){imagem('ins_capsula',u);}
export function tomate(u=0){imagem('ins_tomate',u);}
export function fim(u=0){
  imagem('ins_tomate',0);
  const im=images.ins_tomate;
  if(im?.naturalWidth){
    const sx=W/im.naturalWidth,sy=H/im.naturalHeight,dx=770*sx,dy=715*sy,dw=145*sx,dh=135*sy;
    // A pintura fornece o tomate; o recorte percorre o piso e para no centro.
    ctx.drawImage(im,940,715,145,135,dx,dy,dw,dh);
    const x=dx-370+ease(clamp(u*1.5,0,1))*370;
    ctx.save();ctx.beginPath();ctx.ellipse(x+dw/2,dy+dh/2,dw*.45,dh*.49,0,0,Math.PI*2);ctx.clip();ctx.drawImage(im,770,715,145,135,x,dy,dw,dh);ctx.restore();
  }
  ctx.fillStyle='rgba(3,10,14,.78)';ctx.fillRect(0,0,W,200);
  text('O ABRIGO 30 — EPISÓDIO 2',W/2,102,82,'#e9d9ad');
}
window.INSERTOS={imagem,corteAbrigo,fichas,fichaClasse,cartaoLuna,saudacao,fichaLuz,batidas,bilhete,seloRacao,letreiro,ledGravador,gravador,vinhetaConselho,altoFalante,flashPortas,trilhaPegadas,tabelaRacao,lousa,registroAntigo,listaT1,etiqueta,helena,refeitorioDeCima,maosCorrimao,pocoDescida,corteAlto,capsula,tomate,fim};
