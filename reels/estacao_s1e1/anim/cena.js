// Estação Aurora S1E1 — 82 planos dirigidos por índice e progresso normalizado.
import { THREE, W, H, V, ctx, scene, camera, compor, legenda, clamp, ease } from './base.js';
import { PLANOS } from './dados.js';
import { initActors, actors, speeds, actorState, reach } from './kit.js';
import { configurarLuz, modoLuz, luzRosto, prepararAtores, sombrasAtores, corredor, salaControle, alojamento, deposito, passarela, escada, eclusa, painel, cameras } from './motor3d.js';

const P = PLANOS;
const ultimo = P[P.length - 1].e;
window.DURACAO = ultimo;
camera.near = .055;
camera.updateProjectionMatrix();
configurarLuz({ modo: 'normal', nevoa: .012 });
const [juncao, quarto, controle, armazem, degraus, ponte, airlock, setorB] = await Promise.all([
  corredor({ x: 0, comprimento: 6, portas: [4], seed: 413, variacao: 1.2 }),
  alojamento({ x: 40, comprimento: 5, seed: 412, variacao: .8 }),
  salaControle({ x: 80, comprimento: 6, seed: 271, variacao: 1.05 }),
  deposito({ x: 120, comprimento: 6, seed: 406, variacao: 1.3 }),
  escada({ x: 160, comprimento: 4, seed: 179 }),
  passarela({ x: 200, y: 2.8, comprimento: 6, seed: 119, variacao: .75 }),
  eclusa({ x: 240, comprimento: 5, portas: [1, 3], seed: 414 }),
  corredor({ x: 280, comprimento: 4, seed: 55, variacao: .65 })
]);
const CENARIOS = [juncao, quarto, controle, armazem, degraus, ponte, airlock, setorB];
for (const c of CENARIOS) for (const l of c.luzes) if (l.emergencia) {
  l.light.color.set('#e0a45a'); l.halo.material.color.set('#e0a45a'); l.lamp.material.color.set('#e0a45a');
}
// Postos acessíveis aos braços, junto à comporta e ao console.
const postoJuncao = await painel(juncao.grupo, 3.15, 1.03, -2.3, { cor: '#d3a851', escala: .72 });
juncao.paineis.push(postoJuncao); juncao.alvos.interruptor = postoJuncao.alvo;
const teclado = await painel(controle.grupo, -1, .8, -1.18, { cor: '#83d4cf', escala: .5 });
controle.paineis.push(teclado); controle.alvos.teclado = teclado.alvo;
await initActors();
prepararAtores(actors);
const contatos = sombrasAtores(actors);

// Estrelas e horizonte de um planeta visto pelas janelas do kit.
function janela(c, x) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
  const g = cv.getContext('2d'); g.fillStyle = '#030912'; g.fillRect(0, 0, 512, 256);
  let seed = c.opcoes.seed;
  const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  for (let k = 0; k < 140; k++) { const xx = rnd() * 512, yy = rnd() * 225, r = rnd() > .94 ? 1.7 : .65; g.fillStyle = `rgba(217,237,255,${.25 + rnd() * .7})`; g.beginPath(); g.arc(xx, yy, r, 0, 7); g.fill(); }
  const glow = g.createRadialGradient(370, 420, 30, 370, 420, 350);
  glow.addColorStop(0, '#345c7a'); glow.addColorStop(.72, '#172e49'); glow.addColorStop(1, '#07101c');
  g.fillStyle = glow; g.beginPath(); g.arc(370, 420, 340, Math.PI, 2 * Math.PI); g.fill();
  g.strokeStyle = '#7cacc8'; g.lineWidth = 4; g.beginPath(); g.arc(370, 420, 340, Math.PI, 2 * Math.PI); g.stroke();
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const p = new THREE.Mesh(new THREE.PlaneGeometry(1.8, .85), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
  p.position.set(x, 1.45, -c.opcoes.largura * 2.8 / 2 + .11); c.grupo.add(p);
  const f = new THREE.Mesh(new THREE.BoxGeometry(1.95, .98, .05), new THREE.MeshBasicMaterial({ color: '#81929b', side: THREE.BackSide }));
  f.position.copy(p.position); f.position.z -= .01; c.grupo.add(f);
}
for (const c of [quarto, controle, armazem, airlock]) janela(c, -4.5);

// Objetos de ação, visíveis só nos planos que os pedem.
const branco = new THREE.MeshStandardMaterial({ color: '#e6ebeb', roughness: .6 });
const acento = new THREE.MeshBasicMaterial({ color: '#e4b24d' });
const cartucho = new THREE.Group();
const corpo = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .43, 16), branco);
corpo.rotation.z = Math.PI / 2; cartucho.add(corpo);
for (const sx of [-.18, .18]) { const aro = new THREE.Mesh(new THREE.CylinderGeometry(.097, .097, .025, 16), acento); aro.rotation.z = Math.PI / 2; aro.position.x = sx; cartucho.add(aro); }
scene.add(cartucho);
const tablet = new THREE.Mesh(new THREE.BoxGeometry(.34, .24, .025), new THREE.MeshBasicMaterial({ color: '#1d343b' }));
const tabletTela = new THREE.Mesh(new THREE.PlaneGeometry(.3, .2), new THREE.MeshBasicMaterial({ color: '#8fcbd2', side: THREE.DoubleSide }));
tabletTela.position.z = .015; tablet.add(tabletTela); scene.add(tablet);
const caixa = new THREE.Mesh(new THREE.BoxGeometry(.4, .27, .28), new THREE.MeshStandardMaterial({ color: '#73828a', roughness: .85 }));
scene.add(caixa);
const mae = new THREE.Group();
const maeAnel = new THREE.Mesh(new THREE.TorusGeometry(.16, .018, 8, 48), new THREE.MeshBasicMaterial({ color: '#67c7fa' }));
mae.add(maeAnel); const maeNucleo = new THREE.Mesh(new THREE.SphereGeometry(.055, 16, 12), new THREE.MeshBasicMaterial({ color: '#b1edff' })); mae.add(maeNucleo);
scene.add(mae);

const CAPITULOS = []; P.forEach((p, i) => { if (i === 0 || p.cap !== P[i - 1].cap) CAPITULOS.push({ i, s: p.s, cap: p.cap }); });
const SELOS = new Map([
  [0,'DIA 413 | O2 14,1% | CO2 3,2% | RAÇÃO 11 DIAS'],
  [4,'DIA 413 | O2 14,0% | CO2 3,3% | RAÇÃO 11 DIAS'],
  [5,'DIA 412 | O2 19,2% | CO2 0,8% | RAÇÃO 12 DIAS'],
  [12,'DIA 412 | O2 18,9% | CO2 0,9% | RAÇÃO 12 DIAS'],
  [20,'DIA 412 | O2 18,6% | CO2 1,1% | RAÇÃO 12 DIAS'],
  [21,'DIA 412 | O2 17,9% | CO2 1,5% | RAÇÃO 12 DIAS'],
  [26,'DIA 412 | O2 17,6% | CO2 1,6% | RAÇÃO 12 DIAS'],
  [31,'DIA 412 | O2 17,4% | CO2 1,8% | RAÇÃO 12 DIAS'],
  [37,'DIA 413 | O2 16,2% | CO2 2,2% | RAÇÃO 11 DIAS'],
  [45,'DIA 413 | O2 15,8% | CO2 2,5% | RAÇÃO 11 DIAS'],
  [51,'DIA 413 | O2 15,1% | CO2 2,8% | RAÇÃO 11 DIAS'],
  [57,'DIA 413 | O2 14,1% | CO2 3,2% | RAÇÃO 11 DIAS'],
  [62,'DIA 413 | O2 13,8% | CO2 3,6% | RAÇÃO 11 DIAS'],
  [63,'DIA 413 | O2 14,5% | CO2 2,7% | RAÇÃO 11 DIAS'],
  [64,'DIA 413 | O2 16,4% | CO2 1,4% | RAÇÃO 11 DIAS'],
  [71,'DIA 414 | O2 17,8% | CO2 0,7% | RAÇÃO 10 DIAS']
]);
function selo(i) { let s = SELOS.get(0); for (const [k, v] of SELOS) if (k <= i) s = v; return s; }
function planoEm(t) { let a = 0, b = P.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (P[m].s <= t) a = m; else b = m - 1; } return a; }
function cenarioPara(i) {
  if ([17, 23, 27, 32].includes(i)) return setorB;
  if (i <= 4 || i >= 56 && i <= 70 || i === 19 || i === 20) return juncao;
  if (i <= 18) return quarto;
  if (i <= 36) return controle;
  if (i <= 44) return armazem;
  if (i === 45 || i === 55) return degraus;
  if (i <= 54) return ponte;
  return airlock;
}
function mostrar(c) { for (const s of CENARIOS) s.visivel(s === c); }
function posar(nome, c, x, z, fase, anim = 'idle', yaw = Math.PI / 2, rosto = {}, altura = 0) {
  return actorState(nome, c.opcoes.x + x, anim, fase, yaw, rosto, c.opcoes.z + z, c.opcoes.y + altura);
}
function andar(nome, c, x0, x1, z, u, dur, fase, yaw = Math.PI / 2) {
  const v = speeds[nome].walking;
  const distancia = Math.min(Math.abs(x1 - x0), v * dur * .68);
  const destino = x0 + Math.sign(x1 - x0) * distancia;
  const tempo = distancia / Math.max(.05, v);
  const p = clamp(u * dur / Math.max(.01, tempo), 0, 1);
  return posar(nome, c, x0 + (destino - x0) * p, z, fase, p < 1 ? 'walking' : 'idle', yaw);
}
function mao(a, lado = 'right') { const n = a.vrm.humanoid.getNormalizedBoneNode(lado + 'Hand'); return n?.getWorldPosition(V(0, 0, 0)); }
function punho(a, lado) { const h = a.vrm.humanoid; for (const dedo of ['Thumb','Index','Middle','Ring','Little']) for (const parte of ['Proximal','Intermediate','Distal']) { const b = h.getNormalizedBoneNode(lado + dedo + parte); if (b) b.rotation.x += .58; } a.root.updateMatrixWorld(true); }
function segurar(obj, a, lado = 'right', deslocamento = V(0, 0, 0)) { const p = mao(a, lado); if (p) { obj.visible = true; obj.position.copy(p).add(deslocamento); obj.rotation.set(0, 0, a.root.rotation.y * .2); punho(a, lado); } }
function maex(i, c, t) {
  const sp = P[i].sp === 'MAE';
  mae.visible = sp || [1, 9, 26, 36, 50, 56, 64, 69, 80].includes(i);
  const lugar = c.paineis[0]?.alvo || c.alvos.interruptor || c.alvos.botoeira || c.ponto(0, 1.65, -2.3);
  mae.position.copy(lugar).add(V(0, .32, .14));
  const pulso = sp ? 1 + .14 * Math.sin(t * 7) : 1;
  mae.scale.setScalar(pulso);
}
function encenar(i, u, dur, t, c) {
  for (const a of Object.values(actors)) a.root.visible = false;
  cartucho.visible = tablet.visible = caixa.visible = false;
  for (const s of CENARIOS) { for (const d of s.portas) d.setAbertura(0); for (const p of s.paineis) p.setAceso(false); for (const b of s.conteineres) b.setAbertura(0); }
  let a, b, alvo;
  const fase = i + u * dur;
  const fala = P[i].sp;
  const bocaA = fala === 'ANTONY' ? .25 + .25 * Math.abs(Math.sin(fase * 11)) : 0;
  const bocaB = fala === 'BIA' ? .25 + .22 * Math.abs(Math.sin(fase * 10)) : 0;
  const tenso = i < 5 || i >= 49 && i <= 66 || i >= 75;
  const faceA = { boca: bocaA, susto: [30, 40, 65, 75, 78, 79].includes(i) ? .48 : 0, triste: tenso ? .18 : 0 };
  const faceB = { boca: bocaB, susto: i >= 75 ? .4 : 0, triste: i >= 49 && i <= 66 ? .2 : 0 };
  if (c === setorB) {
    b = posar('bia', c, -.5, .45, fase, fala === 'BIA' ? 'talking' : 'idle', -1.05, faceB);
    alvo = b.root.position.clone().add(V(0, 1.4, 0));
  } else if (c === quarto) {
    if (i <= 8) a = posar('antony', c, -1.5, -.9, fase, i === 6 || i === 7 ? 'sitting_talking' : 'idle', -1.05, faceA);
    else if (i === 10) a = andar('antony', c, -1.5, 2.5, .2, u, dur, fase, Math.PI / 2);
    else if (i === 16) a = posar('antony', c, 3.1, .2, fase, 'talking', -1.05, faceA);
    else a = posar('antony', c, i < 14 ? .4 : 2.4, .25, fase, fala === 'ANTONY' ? 'talking' : 'idle', i % 2 ? -1.05 : 1.05, faceA);
    alvo = i === 5 ? c.marcas.cama.clone().add(V(0, .15, 0)) : a.root.position.clone().add(V(0, 1.35, 0));
    if (i === 18) reach(a, 'left', c.alvos?.painel || c.ponto(3.2, 1.2, -1.7));
  } else if (c === controle) {
    if (i === 21) a = andar('antony', c, -3.4, -.8, .6, u, dur, fase);
    else a = posar('antony', c, -1, .45, fase, [22, 24, 28, 31, 33].includes(i) ? 'sitting_talking' : fala === 'ANTONY' ? 'talking' : 'idle', i % 2 ? -1.1 : 1.1, faceA);
    c.paineis[0].setAceso(true);
    c.paineis[1].setAceso(true);
    alvo = [24, 26, 28, 33, 36].includes(i) ? c.alvos.painel : a.root.position.clone().add(V(0, 1.35, 0));
    if ([22, 28, 31, 33].includes(i)) reach(a, i === 22 ? 'left' : 'right', c.alvos.teclado);
  } else if (c === armazem) {
    if (i === 37) a = andar('antony', c, -3.8, -.5, .45, u, dur, fase, -Math.PI / 2);
    else a = posar('antony', c, .3, i >= 39 && i <= 42 ? -1.2 : .45, fase, fala === 'ANTONY' ? 'talking' : 'idle', i % 2 ? -1.1 : 1.1, faceA);
    const caixa4 = c.conteineres[1];
    caixa4.setAbertura(i < 39 ? 0 : i === 39 ? ease(u) : 1);
    if (i >= 39 && i <= 41) { cartucho.visible = true; cartucho.position.copy(c.ponto(0, .52, -1.75)); }
    if ([39, 40, 41, 42].includes(i)) reach(a, 'right', c.alvos.conteiner);
    alvo = [40, 41].includes(i) ? c.alvos.conteiner : a.root.position.clone().add(V(0, 1.3, 0));
    if (i === 42) segurar(cartucho, a, 'right');
    if (i === 44) { caixa.visible = true; caixa.position.set(c.opcoes.x - 1 + u * 1.2, .18, c.opcoes.z + 1.1); }
  } else if (c === degraus) {
    const cima = i === 45;
    const percurso = Math.min(1.7, speeds.antony.walking * dur * .86);
    const p = clamp(u * dur * speeds.antony.walking / Math.max(.01, percurso), 0, 1);
    a = posar('antony', c, -.9 + p * percurso, .4, fase, p < 1 ? 'walking' : 'idle', cima ? 1.05 : -1.05, faceA, cima ? p * 1.9 : (1 - p) * 1.9);
    alvo = a.root.position.clone().add(V(0, 1.3, 0));
    segurar(cartucho, a, 'right');
    reach(a, 'left', a.root.position.clone().add(V(.4, .9, -.4)));
  } else if (c === ponte) {
    if ([46, 54].includes(i)) a = andar('antony', c, -2.5, 1.8, .1, u, dur, fase);
    else a = posar('antony', c, i >= 52 ? 1.5 : -.4, .1, fase, fala === 'ANTONY' ? 'talking' : 'idle', i % 2 ? -1.05 : 1.05, faceA, i === 46 ? .15 * Math.sin(Math.PI * u) : 0);
    if (i >= 46 && i <= 54) segurar(cartucho, a, 'right');
    if ([46, 49, 54].includes(i)) reach(a, 'left', a.root.position.clone().add(V(.35, .9, -.5)));
    alvo = [49, 51].includes(i) ? c.ponto(0, 1.4, -.6) : a.root.position.clone().add(V(0, 1.35, 0));
  } else if (c === juncao) {
    const noComeco = i <= 4;
    c.paineis[0].setAceso(i === 62 ? .9 : .55);
    if (i === 70) a = andar('antony', c, .2, 3.1, .55, u, dur, fase);
    else if (i === 19 || i === 20) a = posar('antony', c, 3.1, -1.4, fase, 'idle', -1.05, faceA);
    else if (i === 56) a = posar('antony', c, 3.0, -1.3, fase, 'idle', -1.05, faceA);
    else a = posar('antony', c, noComeco || i >= 57 && i <= 64 ? 3.15 : i === 66 ? 2.8 : 2.1, noComeco || i >= 57 && i <= 64 ? -1.65 : i === 66 ? 0 : .15, fase,
      noComeco || i >= 57 && i <= 64 ? 'kneeling' : i === 56 ? 'idle' : fala === 'ANTONY' ? 'talking' : 'idle', i % 2 ? -1.05 : 1.05, faceA);
    const abertura = i === 19 ? ease(u) : i >= 65 && i <= 70 ? i === 65 ? ease(u) : 1 : 0;
    juncao.portas[0].setAbertura(abertura);
    if (i >= 65 && i <= 70) {
      const bx = i === 70 ? -.3 + u * 2.8 : i === 66 ? 3.55 : 4.1;
      const bz = i === 65 ? -3.4 + ease(u) * 2.3 : i === 66 ? -.4 : -.9;
      b = posar('bia', c, bx, bz, fase, i === 70 ? 'walking' : fala === 'BIA' ? 'talking' : 'idle', -1.05, faceB);
      if (i === 66) reach(a, 'right', b.root.position.clone().add(V(0, 1.25, 0)));
      if (i >= 67) segurar(tablet, b, i === 71 ? 'left' : 'right', V(0, -.04, .08));
    }
    if (i === 57 || i >= 58 && i <= 60) { cartucho.visible = true; cartucho.position.copy(c.ponto(3.45, .12, .5)); }
    if (i === 61 || i === 62) segurar(cartucho, a, 'right');
    if (i === 56 || i === 64) juncao.portas[0].setAbertura(i === 64 ? 0 : 1 - ease(u));
    if ([0, 1, 3, 4, 57, 58, 60, 61, 62].includes(i)) reach(a, i === 1 ? 'left' : 'right', c.alvos.interruptor);
    alvo = [1, 4, 60, 61, 62, 64, 68].includes(i) ? c.alvos.interruptor : i === 70 ? c.marcas.porta.clone().add(V(0, 1.25, 0)) : a.root.position.clone().add(V(0, 1.35, 0));
  } else {
    if (i === 71) {
      a = andar('antony', c, -2.2, -.6, .3, u, dur, fase);
      b = andar('bia', c, .2, 1.5, -.8, u, dur, fase, -1.05);
    } else {
      a = posar('antony', c, [76, 80, 81].includes(i) ? .25 : -.6, [76, 80, 81].includes(i) ? -1.7 : .5, fase, fala === 'ANTONY' ? 'talking' : 'idle', 1.05, faceA);
      b = posar('bia', c, 1.25, -.8, fase, fala === 'BIA' ? 'talking' : 'idle', -1.05, faceB);
    }
    if (i >= 71) segurar(tablet, b, 'left', V(0, -.04, .08));
    if (i === 76 || i === 80 || i === 81) reach(a, 'right', c.alvos.botoeira);
    if (i >= 80) c.portas[c.portas.length - 1].setAbertura(i === 81 ? Math.min(.15, ease(u) * .15) : 0);
    alvo = [74, 76, 78, 80].includes(i) ? c.alvos.botoeira : fala === 'BIA' ? b.root.position.clone().add(V(0, 1.35, 0)) : a.root.position.clone().add(V(0, 1.35, 0));
  }
  if (i >= 42 && i <= 44) { if (i === 43 || i === 44) segurar(cartucho, a, 'right'); }
  if (i >= 65 && i <= 70 && b) { // Reações de quem ouve; os dois permanecem separados.
    if (fala === 'ANTONY') b.vrm.expressionManager?.setValue('surprised', .2);
    if (fala === 'BIA') a.vrm.expressionManager?.setValue('surprised', .15);
  }
  maex(i, c, t);
  return { a, b, alvo };
}

// A posição vem dos ossos após actorState; projeção e raycast validam cada tentativa.
const ray = new THREE.Raycaster(); ray.camera = new THREE.PerspectiveCamera();
function primeiroObstaculo(origem, destino, ambiente) {
  const dir = destino.clone().sub(origem), comprimento = dir.length();
  if (comprimento < .25) return null;
  ray.set(origem, dir.normalize()); ray.far = comprimento - .08;
  return ray.intersectObjects(ambiente.grupo.children, true).find(h => {
    if (!h.object.isMesh || h.distance < .12) return false;
    for (let o = h.object; o && o !== ambiente.grupo; o = o.parent) if (!o.visible) return false;
    const materiais = Array.isArray(h.object.material) ? h.object.material : [h.object.material];
    return materiais.some(m => m && (m.opacity === undefined || m.opacity > .15));
  }) || null;
}
function camSegura(c, ambiente) {
  const hit = primeiroObstaculo(c.look, c.pos, ambiente);
  if (hit) c.pos.copy(c.look).addScaledVector(c.pos.clone().sub(c.look).normalize(), Math.max(.4, hit.distance - .12));
  return c;
}
function enquadra(ator, tipo, opcoes = {}) {
  const { ambiente, lado = 1, objeto, u = 0 } = opcoes;
  ator.root.updateMatrixWorld(true);
  const h = ator.vrm.humanoid;
  const cabeca = h.getNormalizedBoneNode('head').getWorldPosition(V(0, 0, 0));
  const quadril = h.getNormalizedBoneNode('hips').getWorldPosition(V(0, 0, 0));
  const ombros = ['leftShoulder', 'rightShoulder'].map(n => h.getNormalizedBoneNode(n)?.getWorldPosition(V(0, 0, 0))).filter(Boolean);
  const largura = ombros.length === 2 ? ombros[0].distanceTo(ombros[1]) : .38;
  const altura = clamp((cabeca.y - quadril.y) / .67, .6, 1.25);
  const frente = V(0, 0, 1).applyQuaternion(ator.root.getWorldQuaternion(new THREE.Quaternion())).setY(0).normalize();
  const lateral = V(frente.z, 0, -frente.x);
  const bases = { close: 1.1, medio: 2.25, americano: 3.35, aberto: 5.1, ombro: 2.0, detalhe: 1.9 };
  const distanciaBase = Math.max(tipo === 'close' ? 1.2 : tipo === 'detalhe' ? 1.45 : 1,
    (bases[tipo] || bases.medio) * altura * clamp(largura / .38, .85, 1.18));
  const deslocamento = { close: .17, medio: .34, americano: .48, aberto: .75, ombro: .30, detalhe: .30 }[tipo] ?? .34;
  const angulos = [40, 55, 30, 48, 35, 53, 32, 42];
  let melhor, melhorErro = Infinity;
  for (let tentativa = 0; tentativa < 8; tentativa++) {
    const sinal = tentativa < 5 ? lado : -lado;
    const rad = angulos[tentativa] * Math.PI / 180;
    const distancia = distanciaBase * (1 - .045 * tentativa) * (tipo === 'close' ? 1 - .08 * ease(u) : 1);
    const look = cabeca.clone().add(V(0, -deslocamento, 0));
    if (objeto && tipo === 'detalhe' && objeto.distanceTo(cabeca) < 1.2) look.lerp(objeto, .15);
    const pos = cabeca.clone().addScaledVector(frente, Math.cos(rad) * distancia).addScaledVector(lateral, sinal * Math.sin(rad) * distancia);
    pos.y = Math.max(ambiente.opcoes.y + .28, cabeca.y + .10);
    const cam = { pos, look, fov: tipo === 'close' ? 38 : tipo === 'aberto' ? 42 : 40, sat: .94 };
    const obstaculo = primeiroObstaculo(cabeca.clone().addScaledVector(frente, .1), pos, ambiente);
    if (obstaculo) camSegura(cam, ambiente);
    camera.position.copy(cam.pos); camera.fov = cam.fov; camera.updateProjectionMatrix(); camera.lookAt(cam.look); camera.updateMatrixWorld(true);
    const cab = cabeca.clone().project(camera), topo = cabeca.clone().add(V(0, .13, 0)).project(camera);
    const margem = Math.max(0, Math.abs(cab.x) - .9) + Math.max(0, -.2 - cab.y) + Math.max(0, cab.y - .85) + Math.max(0, topo.y - .85);
    const erro = margem + (cab.z < -1 || cab.z > 1 ? 2 : 0) + (obstaculo ? 2 : 0);
    if (erro < melhorErro) { melhor = cam; melhorErro = erro; }
    if (erro < .001 && cab.z >= -1 && cab.z <= 1) return cam;
  }
  return melhor;
}
function cameraDoPlano(i, u, c, alvo, a, b) {
  const descricao = P[i].plano.toLowerCase();
  const detalhe = /detalhe|visor|monitor|tela|painel|rádio|mão direita/.test(descricao);
  const aberto = /plano aberto|corredor longo|fileiras|pequeno na passarela/.test(descricao);
  const falante = P[i].sp === 'BIA' ? b : P[i].sp === 'ANTONY' ? a : null;
  const ator = falante || a || b;
  let cam;
  if (ator) {
    const tipo = aberto ? 'aberto' : /close.*(rosto|olhos)|close em 3\/4/.test(descricao) || i === 0 || i === 3 || i === 57 || i === 60 ? 'close' :
      a && b && falante ? 'ombro' : /plano americano/.test(descricao) ? 'americano' : detalhe ? 'detalhe' : 'medio';
    cam = enquadra(ator, tipo, { ambiente: c, lado: i % 2 ? -1 : 1, objeto: alvo, u });
    if (a && b && falante) cam.ombro = { lado: i % 2 ? -1 : 1, ouvinte: falante === a ? 'bia' : 'antony', opacidade: .38 };
  } else cam = camSegura(cameras.detalhe(alvo), c);
  cam.sat = i < 5 || i >= 49 && i < 66 ? .86 : .94;
  return cam;
}
function caixa2d(x, y, w, h, titulo, linhas, cor = '#90d4df') {
  ctx.save(); ctx.fillStyle = 'rgba(5,18,27,.91)'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = cor; ctx.lineWidth = 3; ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = cor; ctx.font = '700 25px Arial'; ctx.fillText(titulo, x + 22, y + 38);
  ctx.fillStyle = '#ecf8fb'; ctx.font = '600 28px Arial';
  linhas.forEach((linha, k) => ctx.fillText(linha, x + 22, y + 90 + k * 43));
  ctx.restore();
}
function radio(t, tipo = 'RÁDIO / SETOR B') {
  const x = W - 390, y = H - 275;
  caixa2d(x, y, 315, 90, tipo, [], '#7bdca9');
  ctx.save(); ctx.strokeStyle = '#7bdca9'; ctx.lineWidth = 3; ctx.beginPath();
  for (let k = 0; k < 62; k++) { const xx = x + 18 + k * 4.5, yy = y + 64 + Math.sin(k * .76 + t * 15) * (4 + 12 * Math.abs(Math.sin(t * 5))); if (k === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy); }
  ctx.stroke(); ctx.restore();
}
function inserir(i, u, t) {
  if ([1, 9, 26, 36, 50, 56, 64, 69, 80].includes(i)) {
    const x = i === 1 || i === 26 ? 1370 : 1600, y = i === 1 || i === 26 ? 370 : 210;
    ctx.save(); ctx.strokeStyle = '#68caff'; ctx.lineWidth = 10; ctx.shadowColor = '#46bdf9'; ctx.shadowBlur = 28 + 12 * Math.sin(t * 7);
    ctx.beginPath(); ctx.arc(x, y, 62 + 5 * Math.sin(t * 6), 0, 7); ctx.stroke(); ctx.restore();
    ctx.fillStyle = '#b7eaff'; ctx.font = '700 21px Arial'; ctx.fillText('MÃE', x - 27, y + 100);
  }
  if ([2, 14, 15, 17, 19, 27, 32, 38, 43, 52, 59].includes(i) || P[i].sp === 'BIA' && i < 65) radio(t, [17, 23, 27, 32].includes(i) ? 'VÍDEO / SETOR B' : 'RÁDIO / SETOR B');
  const inserts = {
    5: ['HIBERNAÇÃO', ['DIA 412', 'DESPERTAR ANTECIPADO']],
    11: ['TRIPULAÇÃO AURORA', ['40 / 40 REGISTRADOS', 'STATUS: INDISPONÍVEL']],
    20: ['QUALIDADE DO AR', ['O2 18,6%  ↓', 'CO2 1,1%  ↑']],
    24: ['FILTRO DE CO2', ['CO2 ↑  LIMITE 3,0%', 'ALERTA: HIPERCAPNIA']],
    28: ['TERRA / DISTÂNCIA', ['250.000.000 KM', 'ATRASO: 14 MIN IDA', '14 MIN VOLTA']],
    31: ['HISTÓRICO CRIPTOGRAFADO', ['TRANSMISSÃO: HÁ 4 HORAS', 'ORIGEM: ESTAÇÃO']],
    33: ['ARQUIVO REMOVIDO', ['AUTORIZAÇÃO: MÃE', '▶ ÁUDIO DIA 406']],
    41: ['INVENTÁRIO / DIA 406', ['RETIRADA: 38 TRAJES EVA', '38 RAÇÕES → ECLUSA']],
    49: ['ALERTA DO CASCO', ['☢ RADIAÇÃO', 'TEMPESTADE SOLAR']],
    51: ['CASCO / NÚCLEO', ['RADIAÇÃO →→→', 'NÚCLEO DE ÁGUA: SEGURO']],
    62: ['VÁLVULA AUXILIAR', ['CARTUCHO ENCAIXADO', 'EQUALIZAÇÃO MANUAL']],
    68: ['MENSAGEM DA TERRA', ['PROTOCOLO QUARENTENA', 'ARQUIVO PARCIAL']],
    74: ['PRESSÃO DA ECLUSA', ['EQUALIZANDO  ▰▰▰▰▰', 'FAIXA VERDE']],
    76: ['CÂMERA EXTERNA', ['SINAL INTERMITENTE', 'TRAJE EVA / SILHUETA']],
    78: ['ACESSO EXTERNO CONFIRMADO', ['PASSAGEIRO 01: ANTONY', 'PULSO: 82 BPM']],
    80: ['ECLUSA PRINCIPAL', [`ABERTURA EM ${String(Math.max(8, 10 - Math.floor(2 * u))).padStart(2, '0')} S`, 'BLOQUEIO MANUAL']]
  };
  // Inserts informativos duram no máximo três segundos; o restante do plano é reação.
  const insertAtivo = t - P[i].s < 3;
  if (inserts[i] && insertAtivo) { const [titulo, linhas] = inserts[i]; caixa2d(i === 78 ? 570 : 1070, i === 78 ? 250 : 250, i === 78 ? 810 : 660, 95 + linhas.length * 45, titulo, linhas, i === 80 ? '#e8ae62' : '#8cd5df'); }
  if (i === 24 && insertAtivo) {
    ctx.save(); ctx.fillStyle = '#0a2830'; ctx.fillRect(1090, 470, 590, 120);
    ctx.fillStyle = '#6fcdb4'; ctx.fillRect(1110, 515, 185, 54);
    ctx.fillStyle = '#e6ac56'; ctx.fillRect(1300, 490, 210 + 80 * u, 79);
    ctx.strokeStyle = '#ffdc99'; ctx.beginPath(); ctx.moveTo(1510, 476); ctx.lineTo(1510, 580); ctx.stroke(); ctx.restore();
  }
  if (i === 51 && insertAtivo) {
    ctx.save(); ctx.strokeStyle = '#edaf63'; ctx.lineWidth = 6;
    for (let k = 0; k < 4; k++) { const yy = 505 + k * 33; ctx.beginPath(); ctx.moveTo(1110, yy); ctx.lineTo(1450, yy); ctx.stroke(); }
    ctx.fillStyle = '#65b9df'; ctx.beginPath(); ctx.arc(1580, 560, 72, 0, 7); ctx.fill(); ctx.restore();
  }
  if (i === 75) { ctx.save(); ctx.strokeStyle = '#dcb176'; ctx.lineWidth = 8; ctx.globalAlpha = .4 + .4 * Math.sin(u * 3 * Math.PI) ** 2; ctx.strokeRect(1050, 215, 700, 420); ctx.restore(); }
  if (i === 76 && insertAtivo) {
    ctx.save(); ctx.fillStyle = 'rgba(3,13,18,.95)'; ctx.fillRect(1090, 460, 610, 280);
    ctx.fillStyle = '#90b5b8'; ctx.beginPath(); ctx.ellipse(1400, 540, 52, 63, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#5e7f83'; ctx.fillRect(1350, 590, 100, 125);
    ctx.strokeStyle = '#b5d6d7'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(1400, 540, 58, 0, 7); ctx.stroke();
    ctx.fillStyle = 'rgba(201,233,231,.24)'; for (let k = 0; k < 24; k++) ctx.fillRect(1090, 463 + k * 11, 610, 2);
    ctx.restore();
  }
  if (i >= 80) {
    ctx.save(); ctx.fillStyle = 'rgba(218,241,246,.08)';
    for (let k = 0; k < 5; k++) { const x = 900 + k * 85 + u * 30; ctx.beginPath(); ctx.ellipse(x, 565 + 20 * Math.sin(t * 2 + k), 110, 32, -.15, 0, 7); ctx.fill(); }
    ctx.restore();
  }
  if ([17, 23, 27, 32].includes(i)) caixa2d(95, 160, 290, 65, 'LINK INTERNO', [], '#7bdca9');
}
function sobreposicoes(i, t, u) {
  ctx.save(); ctx.fillStyle = 'rgba(5,18,27,.76)'; ctx.fillRect(40, 32, 630, 58);
  ctx.fillStyle = '#d8ebed'; ctx.font = '700 23px Arial'; ctx.fillText(selo(i), 56, 68);
  ctx.restore();
  const cap = CAPITULOS.findLast(c => c.i <= i);
  if (cap && t >= cap.s && t < cap.s + 2.5) {
    ctx.save(); ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(3,12,20,.78)'; ctx.fillRect(460, 26, 1000, 72);
    ctx.fillStyle = '#e9f2f4'; ctx.font = '800 38px Arial'; ctx.fillText(cap.cap, W / 2, 75); ctx.restore();
  }
  inserir(i, u, t);
  legenda(t, /oxigênio|co2|terra|mãe|eclusa|contágio|antony|bia|quarentena|trinta|o2/i);
  if (i === 81 && u > .94) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); }
}
// Nas falas remotas, o rádio traz um retrato real do VRM de Bia no Setor B.
const quadroPrincipal = document.createElement('canvas'); quadroPrincipal.width = W; quadroPrincipal.height = H;
const quadroRemoto = document.createElement('canvas'); quadroRemoto.width = W; quadroRemoto.height = H;
const principalCtx = quadroPrincipal.getContext('2d'), remotoCtx = quadroRemoto.getContext('2d');
function retratoBia(i, t, c, a) {
  principalCtx.drawImage(ctx.canvas, 0, 0);
  c.visivel(false); setorB.visivel(true);
  if (a) a.root.visible = false;
  const bia = posar('bia', setorB, -.5, .45, t, 'talking', -1.05,
    { boca: .25 + .22 * Math.abs(Math.sin(t * 10)), triste: i >= 49 ? .2 : 0 });
  luzRosto(bia, 1.65);
  const remoto = enquadra(bia, 'close', { ambiente: setorB, lado: 1 });
  compor(remoto, false, 0);
  remotoCtx.drawImage(ctx.canvas, 0, 0);
  ctx.drawImage(quadroPrincipal, 0, 0);
  ctx.save();
  ctx.fillStyle = 'rgba(4,19,28,.96)'; ctx.fillRect(84, 160, 416, 350);
  ctx.strokeStyle = '#76d7ca'; ctx.lineWidth = 4; ctx.strokeRect(84, 160, 416, 350);
  ctx.drawImage(quadroRemoto, 620, 95, 680, 580, 92, 168, 400, 298);
  ctx.fillStyle = '#c7f4ec'; ctx.font = '700 24px Arial'; ctx.fillText('BIA  |  SETOR B', 106, 495);
  ctx.restore();
  setorB.visivel(false); c.visivel(true);
  if (a) a.root.visible = true;
}
window.renderFrame = function renderFrame(tempo) {
  const t = clamp(Number(tempo) || 0, 0, ultimo - .00001);
  const i = planoEm(t), p = P[i], u = clamp((t - p.s) / Math.max(.001, p.e - p.s), 0, 1), dur = p.e - p.s;
  const c = cenarioPara(i); mostrar(c);
  const modo = i < 5 || i >= 49 && i <= 66 ? 'alarme' : i >= 37 && i <= 48 ? 'noite' : i >= 21 && i <= 36 || i >= 71 ? 'frio' : 'normal';
  modoLuz(modo, t);
  const { a, b, alvo } = encenar(i, u, dur, t, c);
  luzRosto(p.sp === 'BIA' ? b || a : a || b, p.sp === 'ANTONY' || p.sp === 'BIA' ? 1.65 : 1.05);
  contatos.atualizar();
  for (const blob of contatos.blobs.values()) if (blob.visible) blob.position.y = c.opcoes.y + .012;
  const cam = cameraDoPlano(i, u, c, alvo, a, b);
  compor(cam, modo === 'alarme', 0);
  if (p.sp === 'BIA' && !b) retratoBia(i, t, c, a);
  sobreposicoes(i, t, u);
};
window.ready = true;
