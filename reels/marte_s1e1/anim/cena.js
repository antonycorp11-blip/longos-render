// Marte S1E1: direção por índice de plano e progresso normalizado.
import { THREE, W, H, V, scene, camera, ctx, compor, legenda, boca, clamp, ease, box } from './base.js';
import { initActors, actors, speeds, actorState, reach, hand } from './kit.js';
import { configurarLuz, modoLuz, prepararAtores, sombrasAtores,
  corredor, salaControle, deposito, alojamento, passarela, eclusa, escada, cameras } from './motor3d.js';

const PLANOS = await (await fetch('../planos.json')).json();
window.DURACAO = PLANOS.at(-1).e;
const luz = configurarLuz({ modo: 'normal', nevoa: .009 });
const cen = {};
[
  cen.eclusa, cen.deposito, cen.corredor, cen.escada, cen.passarela,
  cen.controle, cen.alojamento, cen.estufa
] = await Promise.all([
  eclusa({ x: 0, comprimento: 4, largura: 2, portas: [1, 3], seed: 5, variacao: 1.2 }),
  deposito({ x: 45, comprimento: 5, seed: 16, variacao: 1.1, portas: [3] }),
  corredor({ x: 90, comprimento: 6, seed: 28, variacao: 1.2, portas: [1, 4] }),
  escada({ x: 135, comprimento: 4, seed: 33 }),
  passarela({ x: 180, comprimento: 5, largura: 1, seed: 42 }),
  salaControle({ x: 225, comprimento: 5, seed: 51, variacao: 1.2, portas: [4] }),
  alojamento({ x: 270, comprimento: 4, seed: 63 }),
  corredor({ x: 315, comprimento: 5, largura: 2, seed: 74, variacao: .45, portas: [0] })
]);
await initActors();
prepararAtores(actors);
const sombras = sombrasAtores(actors);
actors.bia.root.visible = false;
actors.luna.root.visible = false;

const MAT = (c, extras = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .69, metalness: .18, ...extras });
const CYAN = new THREE.MeshBasicMaterial({ color: '#72eaf2' });
const CYAN_DIM = new THREE.MeshBasicMaterial({ color: '#238b9b' });
const AMBER = new THREE.MeshBasicMaterial({ color: '#f1c57b' });
function mesh(geom, mat, parent, x, y, z) {
  const m = new THREE.Mesh(geom, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
function cube(parent, w, h, d, x, y, z, mat) { return mesh(new THREE.BoxGeometry(w, h, d), mat, parent, x, y, z); }
function rod(parent, radius, height, x, y, z, mat, rotation = 0) {
  const m = mesh(new THREE.CylinderGeometry(radius, radius, height, 12), mat, parent, x, y, z); m.rotation.z = rotation; return m;
}
function screen(parent, x, y, z, width, height, color = '#70e2d8') {
  const canvas = document.createElement('canvas'); canvas.width = 768; canvas.height = 384;
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
  const panel = mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide }), parent, x, y, z);
  let last = '';
  return { panel, set(lines, accent = color) {
    const key = lines.join('|') + accent;
    if (key === last) return;
    last = key;
    const g = canvas.getContext('2d'); g.fillStyle = '#354b54'; g.fillRect(0, 0, 768, 384);
    g.strokeStyle = accent; g.lineWidth = 13; g.strokeRect(8, 8, 752, 368);
    g.fillStyle = accent; g.font = 'bold 44px monospace';
    lines.forEach((line, i) => { g.fillText(String(line).slice(0, 26), 38, 92 + i * 78); });
    texture.needsUpdate = true;
  } };
}
// Janela com céu pálido e poeira. A geometria fica atrás do vidro e da eclusa.
function makeSky(r, x) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d'); const grad = g.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#c8b6a2'); grad.addColorStop(.58, '#d6ac80'); grad.addColorStop(1, '#8c796c');
  g.fillStyle = grad; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) { const px = (i * 137.7) % 512, py = (i * 73.3) % 512;
    g.fillStyle = `rgba(233,204,161,${.07 + (i % 4) * .04})`; g.beginPath(); g.arc(px, py, 1 + i % 5, 0, Math.PI * 2); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sky = mesh(new THREE.PlaneGeometry(2.6, 1.35), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }), r.grupo, x, 1.64, -2.86);
  cube(r.grupo, 2.78, .08, .09, x, 2.36, -2.75, MAT('#657984'));
  cube(r.grupo, 2.78, .08, .09, x, .92, -2.75, MAT('#657984'));
  cube(r.grupo, .08, 1.48, .09, x - 1.36, 1.64, -2.75, MAT('#657984'));
  cube(r.grupo, .08, 1.48, .09, x + 1.36, 1.64, -2.75, MAT('#657984'));
  return sky;
}
for (const key of ['eclusa', 'deposito', 'corredor', 'controle', 'alojamento', 'estufa']) makeSky(cen[key], 3.4);

// Parafuso: caixa arredondada, cabeça cilíndrica, visor ciano, garra apontável e rodas reais.
const robo = new THREE.Group(); scene.add(robo);
const dark = MAT('#263844'), steel = MAT('#80939d'), track = MAT('#1c2932');
const rounded = new THREE.Shape();
rounded.moveTo(-.29, -.285); rounded.lineTo(.29, -.285); rounded.quadraticCurveTo(.38, -.285, .38, -.195);
rounded.lineTo(.38, .195); rounded.quadraticCurveTo(.38, .285, .29, .285); rounded.lineTo(-.29, .285);
rounded.quadraticCurveTo(-.38, .285, -.38, .195); rounded.lineTo(-.38, -.195);
rounded.quadraticCurveTo(-.38, -.285, -.29, -.285);
const body = mesh(new THREE.ExtrudeGeometry(rounded, { depth: .43, bevelEnabled: true, bevelSize: .055, bevelThickness: .055, bevelSegments: 3 }), steel, robo, 0, .68, -.215);
cube(robo, .82, .12, .64, 0, .35, 0, dark);
const wheels = [];
for (const x of [-.27, .27]) for (const z of [-.31, .31]) {
  const w = rod(robo, .17, .13, x, .22, z, track, Math.PI / 2); wheels.push(w);
  rod(w, .08, .135, 0, 0, 0, steel);
}
const head = new THREE.Group(); head.position.set(0, 1.12, 0); robo.add(head);
rod(head, .30, .37, 0, .07, 0, steel);
const visor = cube(head, .43, .14, .025, 0, .1, .292, CYAN);
const warnLed = mesh(new THREE.SphereGeometry(.035, 8, 6), AMBER, head, .25, -.005, .245);
const chest = screen(robo, 0, .69, .286, .55, .3); chest.set(['ARES', 'OK']);
const armPivot = new THREE.Group(); armPivot.position.set(.48, .86, .02); robo.add(armPivot);
cube(armPivot, .38, .09, .1, .2, -.04, 0, steel);
rod(armPivot, .09, .17, .41, -.04, 0, dark, Math.PI / 2);
cube(armPivot, .22, .07, .08, .55, -.04, 0, steel);
const clawA = cube(armPivot, .06, .14, .055, .66, .015, -.07, steel);
const clawB = cube(armPivot, .06, .14, .055, .66, .015, .07, steel);
const robotShadow = mesh(new THREE.CircleGeometry(.52, 24), new THREE.MeshBasicMaterial({ color: '#091016', transparent: true, opacity: .32, depthWrite: false }), scene, 0, .012, 0); robotShadow.rotation.x = -Math.PI / 2;

// Acessórios pedidos pelo roteiro, visíveis apenas nos planos pertinentes.
const radio = new THREE.Group(); scene.add(radio);
cube(radio, .19, .29, .075, 0, 0, 0, dark);
const radioLed = new THREE.MeshBasicMaterial({ color: '#70d7c9' });
cube(radio, .13, .105, .014, 0, .055, .045, radioLed);
rod(radio, .012, .17, -.065, .19, 0, steel);
const badge = new THREE.Group(); scene.add(badge);
cube(badge, .24, .32, .025, 0, 0, 0, MAT('#dce5de'));
const badgeFace = screen(badge, 0, 0, .015, .21, .28); badgeFace.set(['BOREAL', 'LUNA']);
const fuse = new THREE.Group(); scene.add(fuse);
cube(fuse, .065, .24, .055, 0, 0, 0, MAT('#288fc9'));
rod(fuse, .026, .04, 0, .14, 0, steel);
const ration = new THREE.Group(); scene.add(ration);
cube(ration, .20, .13, .055, 0, 0, 0, MAT('#b2a178'));
const plug = new THREE.Group(); scene.add(plug);
rod(plug, .055, .24, 0, 0, 0, MAT('#e1b75a'), Math.PI / 2);
const cable = mesh(new THREE.TorusGeometry(.5, .025, 6, 28, Math.PI), MAT('#d4aa53'), cen.estufa.grupo, .6, .8, -1.2);
const controlScreen = screen(cen.controle.grupo, -1, 1.36, -2.05, 1.35, .8);
const egressScreen = screen(cen.eclusa.grupo, -.25, 1.36, -2.48, .65, .48, '#e6b25a');
const passScreen = screen(cen.passarela.grupo, .5, 1.35, -1.35, .75, .55);
const greenhouseScreen = screen(cen.estufa.grupo, -.6, 1.35, -2.45, .75, .55);
const doorButton = cube(cen.eclusa.grupo, .17, .17, .07, -.8, 1.3, -2.45, MAT('#35c38a', { emissive: '#1a6652', emissiveIntensity: .55 }));
const hatch = cube(cen.eclusa.grupo, .08, .62, .08, 1.35, 1.1, -2.45, MAT('#d7ad63'));
const valve = rod(cen.eclusa.grupo, .15, .06, -1.2, .65, -2.42, MAT('#308abd'), Math.PI / 2);
const whiteMark = cube(cen.eclusa.grupo, .24, .02, .01, -1.13, .8, -2.37, MAT('#f3f2e6'));
const egressPoint = cen.eclusa.ponto(-.8, 1.3, -2.38);
const hatchPoint = cen.eclusa.ponto(1.35, 1.1, -2.38);
const valvePoint = cen.eclusa.ponto(-1.2, .65, -2.3);
const passPoint = cen.passarela.ponto(.5, 1.35, -1.2);
const greenPoint = cen.estufa.ponto(-.6, 1.35, -2.35);
// Hidroponia: bandejas com água, folhas e luz de cultivo.
const plants = [], growLamps = [];
for (const x of [-2.1, 0, 2.1]) for (const z of [-1.45, -.15]) {
  cube(cen.estufa.grupo, 1.45, .09, .56, x, .85, z, MAT('#7b8b90'));
  cube(cen.estufa.grupo, 1.28, .025, .42, x, .91, z, MAT('#558d94', { emissive: '#204f58', emissiveIntensity: .15 }));
  for (const dx of [-.42, 0, .42]) {
    const stem = rod(cen.estufa.grupo, .016, .2, x + dx, 1.05, z, MAT('#5c9b59'));
    const leaf = mesh(new THREE.SphereGeometry(.095, 8, 5), MAT('#559a55'), cen.estufa.grupo, x + dx + .06, 1.16, z);
    leaf.scale.set(1.4, .34, .7); plants.push(stem, leaf);
  }
  const lamp = cube(cen.estufa.grupo, 1.45, .045, .12, x, 1.9, z, new THREE.MeshBasicMaterial({ color: '#a67fd2' }));
  growLamps.push(lamp);
}
const dust = new THREE.Group(); cen.eclusa.grupo.add(dust);
for (let i = 0; i < 40; i++) {
  const p = mesh(new THREE.SphereGeometry(.012 + (i % 4) * .006, 5, 4), new THREE.MeshBasicMaterial({ color: '#d9b985', transparent: true, opacity: .24 }), dust,
    (i * 1.77) % 3.2 - 1.6, .25 + (i * .71) % 2, -2.1 + (i * .43) % 2.5);
  p.userData.seed = i;
}
const depotDust = new THREE.Group(); cen.deposito.grupo.add(depotDust);
for (let i = 0; i < 24; i++) {
  const p = mesh(new THREE.SphereGeometry(.012 + i % 3 * .008, 5, 4),
    new THREE.MeshBasicMaterial({ color: '#d4bba2', transparent: true, opacity: .32 }), depotDust,
    (i * 1.31) % 4 - 2, 1.8 + (i * .31) % .8, -.8 + (i * .59) % 2);
  p.userData.seed = i;
}
const rocket = new THREE.Group(); cen.deposito.grupo.add(rocket);
const rocketFlame = mesh(new THREE.ConeGeometry(.19, 1.5, 10),
  new THREE.MeshBasicMaterial({ color: '#f5e7ca' }), rocket, 3.4, 1.55, -2.77);
rocketFlame.rotation.z = Math.PI;
const rocketGlow = mesh(new THREE.SphereGeometry(.37, 12, 8),
  new THREE.MeshBasicMaterial({ color: '#f6ddad', transparent: true, opacity: .24 }), rocket, 3.4, 1.2, -2.76);
const frost = mesh(new THREE.PlaneGeometry(2.65, 1.35),
  new THREE.MeshBasicMaterial({ color: '#d9e8ec', transparent: true, opacity: .42, side: THREE.DoubleSide, depthWrite: false }),
  cen.estufa.grupo, 3.4, 1.64, -2.74);

const scenes = [
  'eclusa','eclusa','eclusa','eclusa','deposito','deposito','deposito','deposito','deposito',
  'corredor','corredor','escada','controle','controle','controle','controle','controle','controle','controle','controle','controle','controle','controle','controle','controle','controle','controle','controle','controle',
  'alojamento','alojamento','corredor','controle','controle','controle','controle','controle','controle','controle','deposito','escada','passarela','passarela','passarela','corredor','escada','corredor','corredor',
  'eclusa','eclusa','eclusa','eclusa','eclusa','eclusa','eclusa','eclusa','eclusa','eclusa','eclusa','eclusa','corredor','corredor','eclusa','corredor',
  'estufa','estufa','estufa','estufa','estufa','corredor','estufa','estufa','estufa','estufa','estufa','estufa','estufa','estufa','estufa','estufa',
  'controle','controle','controle','controle','controle','corredor','eclusa','eclusa','eclusa','eclusa','eclusa','eclusa','eclusa','eclusa','eclusa'
];
if (scenes.length !== PLANOS.length) throw Error('Mapa de cenários incompleto');
const close = new Set([1,12,16,18,23,27,35,41,46,55,57,74,78,83,87,88,89,91,94]);
const robotOnly = new Set([9,15,18,20,32,34,37,44,46,50,54,59,61,67,72,76,81,88]);
const robotWith = new Set([2,8,10,19,21,25,40,43,45,48,49,52,53,56,58,60,62,63,70,75,77,79,80,82,84,85,86,90,92,93]);
const walking = new Set([10,11,31,38,40,45,64,69,85,86]);
const kneeling = new Set([0,39,41,53,54,56,68,70]);
const sitting = new Set([4,13,14,29,60,80,82,84]);
const radioClose = new Set([1,23,27,35,55,78,87]);
const radioHand = new Set([24,26,28,36,63,77,79]);
const badgeHand = new Set([74,75,76,77]);
const fuseHand = new Set([39,40,41]);
const rationHand = new Set([31]);
const plugHand = new Set([69,70]);
const robotPoint = new Set([2,15,32,37,44,50,54,59,67,72,76,81,88]);
function at(t) {
  if (t < PLANOS[0].s) return [0, 0];
  let lo = 0, hi = PLANOS.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (PLANOS[m].s <= t) lo = m; else hi = m - 1; }
  const p = PLANOS[lo]; return [lo, clamp((t - p.s) / (p.e - p.s), 0, 1)];
}
function setProp(p, atWorld, scale = 1, rot = 0) {
  p.visible = !!atWorld;
  if (atWorld) { p.position.copy(atWorld); p.scale.setScalar(scale); p.rotation.set(0, rot, 0); }
}
function grip(a, side) {
  const h = a.vrm.humanoid;
  for (const finger of ['Index','Middle','Ring','Little','Thumb']) {
    for (const segment of ['Proximal','Intermediate']) {
      const bone = h.getNormalizedBoneNode(`${side}${finger}${segment}`);
      if (bone) bone.rotation.x = finger === 'Thumb' ? .35 : .8;
    }
  }
  a.root.updateMatrixWorld(true);
}
function releaseFingers(a) {
  const h = a.vrm.humanoid;
  for (const side of ['left','right']) for (const finger of ['Index','Middle','Ring','Little','Thumb'])
    for (const segment of ['Proximal','Intermediate']) {
      const bone = h.getNormalizedBoneNode(`${side}${finger}${segment}`);
      if (bone) bone.rotation.x = 0;
    }
}
function actor(i, u, r) {
  const p = PLANOS[i], speech = p.sp === 'ANTONY';
  let x = r.opcoes.x - .75, z = -.2, yaw = i % 2 ? -1.2 : 1.2;
  if (scenes[i] === 'eclusa') {
    x = r.opcoes.x + ([48,51].includes(i) ? .85 : -.95);
    z = -1.65;
    yaw = i % 2 ? -1.35 : 1.15;
  }
  if (scenes[i] === 'controle') { x = r.opcoes.x - 1.0; z = -1.2; yaw = i % 2 ? -1.3 : 1.2; }
  if (scenes[i] === 'passarela') { x = r.opcoes.x + .45; z = -.65; }
  if (scenes[i] === 'deposito') {
    x = i === 6 ? r.portas[0].ponto.x - .35 : r.opcoes.x + (i === 7 ? 2.1 : .4);
    z = i === 6 ? -1.85 : -1.2;
  }
  if (scenes[i] === 'alojamento') { x = r.opcoes.x - 1.5; z = -1.05; }
  if (scenes[i] === 'estufa') {
    x = r.opcoes.x - ([68,70].includes(i) ? .85 : 1.35);
    z = [68,70].includes(i) ? -1.7 : .15;
  }
  let key = speech ? 'talking' : 'idle';
  if (kneeling.has(i)) key = 'kneeling';
  if (sitting.has(i)) key = 'sitting_talking';
  if ([3,26,28,47,62,79,84,90,93].includes(i)) key = 'sad_idle';
  if ([6,36,43,49,77,85,90].includes(i) && speech) key = 'standing_arguing';
  if (walking.has(i)) {
    const duration = p.e - p.s;
    const walkFraction = speech ? .22 : .70;
    const walkSeconds = Math.min(duration * walkFraction, 2.5);
    const elapsed = Math.min(u * duration, walkSeconds);
    const sign = [38,69,85].includes(i) ? 1 : -1;
    x += sign * speeds.antony.walking * elapsed;
    if (i === 85) x = Math.min(x, r.opcoes.x + .35); // 0,85 m do robô ao parar.
    key = u * duration < walkSeconds ? 'walking' : (speech ? 'talking' : 'idle');
    yaw = sign * 1.35;
  }
  const a = actorState('antony', x, key, p.s + u * (p.e - p.s), yaw,
    { boca: speech && key !== 'walking' ? boca('ANTONY', p.s + u * (p.e - p.s)) : 0,
      susto: [7,25,27,28,37,47,55,84,88,90,91].includes(i) ? .3 : 0,
      feliz: [21,73].includes(i) ? .18 : 0 }, z);
  releaseFingers(a);
  return a;
}
function robot(i, u, r, t) {
  const needed = robotOnly.has(i) || robotWith.has(i) || /Parafuso/i.test(PLANOS[i].plano) || PLANOS[i].sp === 'PARAFUSO';
  robo.visible = robotShadow.visible = needed;
  if (!needed) return;
  const x = r.opcoes.x + (robotOnly.has(i) ? .35 : 1.20) + ([8,59,86].includes(i) ? ease(u) * .35 : 0);
  const z = robotOnly.has(i) ? -.2 : .35;
  robo.position.set(x, 0, z); robo.rotation.y = i % 2 ? -.45 : .55;
  robotShadow.position.set(x, .015, z);
  head.rotation.y = (i % 2 ? -.32 : .28) + .13 * Math.sin(u * Math.PI);
  armPivot.rotation.z = robotPoint.has(i) ? -.55 * ease(u / .4) : -.08;
  armPivot.rotation.y = robotPoint.has(i) ? -.32 : 0;
  for (const w of wheels) w.rotation.y = [8,59,86].includes(i) ? -ease(u) * .35 / .17 : 0;
  const speaking = PLANOS[i].sp === 'PARAFUSO';
  visor.material = speaking && Math.sin(t * 22) < 0 ? CYAN_DIM : CYAN;
  warnLed.visible = [34,50,67].includes(i) && Math.sin(t * 10) > 0;
}
function sceneState(i, u, t) {
  const mode = (i <= 3 || i >= 80 || i >= 48 && i <= 58) ? 'alarme'
    : (i === 30 || i >= 31 && i <= 41 || i >= 66 && i <= 70) ? 'apagao'
    : (i >= 29 && i <= 47 || i >= 64 && i <= 79) ? 'frio' : 'normal';
  cen.deposito.portas[0]?.setAbertura(i >= 8 ? 1 : 0);
  cen.eclusa.portas.forEach((p, k) => p.setAbertura(k === 0 ? (i === 59 ? ease(u) : i >= 60 && i <= 63 ? 1 : 0) : 0));
  cen.corredor.portas.forEach(p => p.setAbertura([10,11,31,38,45,69,85,86].includes(i) ? .7 : 0));
  for (const [key, r] of Object.entries(cen)) {
    for (const l of r.luzes) if (!l.emergencia) l.fator =
      key === 'estufa' && i >= 66 && i <= 70 ? 0 : i === 30 ? 0 : i === 42 || i === 71 ? ease(u) : 1;
    for (const p of r.paineis) p.setAceso(true);
  }
  modoLuz(mode, t);
  dust.visible = (i >= 51 && i <= 58);
  for (const p of dust.children) {
    p.position.y = .25 + (p.userData.seed * .71 + t * .25) % 2;
    p.material.opacity = i === 58 ? .24 * (1 - ease(u)) : .24;
  }
  depotDust.visible = i === 5 || i === 7;
  for (const p of depotDust.children) p.position.y = 1.8 - (u * 1.7 + p.userData.seed * .04) % 1.65;
  rocket.visible = i === 5 || i === 7;
  rocket.position.y = u * .55;
  rocketGlow.material.opacity = .14 + .12 * Math.sin(t * 18) ** 2;
  frost.visible = i >= 66 && i <= 71;
  frost.material.opacity = i === 66 ? ease(u) * .42 : i === 71 ? (1 - ease(u)) * .42 : .42;
  for (const lamp of growLamps) lamp.visible = !(i >= 66 && i <= 70) && (i !== 71 || u > .25);
  hatch.rotation.z = i === 51 ? -.48 * Math.sin(u * Math.PI) : 0;
  valve.rotation.y = i >= 57 && i <= 58 ? -ease(u) * 1.7 : 0;
  doorButton.material.emissiveIntensity = i === 89 ? (Math.sin(t * 15) > 0 ? 1 : .15) : .55;
  controlScreen.set(i === 12 ? ['HORIZONTE-4', 'ORBITA MARTE', 'SUBINDO']
    : i === 16 ? ['SEM SINAL TERRA', 'ATRASO 20 MIN']
    : i === 18 ? ['RESGATE', '500 DIAS']
    : i >= 32 && i <= 42 ? ['SOLAR 4%', 'BATERIA BAIXA', '3H 12MIN']
    : i === 83 ? ['BASE BOREAL', 'EVACUACAO', 'COMPLETA']
    : i >= 80 ? ['ARQUIVOS', 'TRAVA MANUAL', 'LUNA'] : ['ARES / CONTROLE', 'VHF LOCAL']);
  egressScreen.set(i >= 89 ? ['ACESSO EXTERNO', 'SOLICITADO'] : i >= 52 && i <= 58 ? ['BIO BLOQUEIO', 'O2 52%'] : ['ECLUSA', 'PRESSAO OK']);
  passScreen.set(i <= 42 ? ['INVERSOR', 'FUSIVEL AZUL', i === 42 ? 'ONLINE' : 'OFFLINE'] : ['INVERSOR', 'ONLINE']);
  greenhouseScreen.set(i >= 66 && i <= 71 ? ['ESTUFA', i === 66 ? '03 C' : '19 C', i === 71 ? 'ONLINE' : 'OFFLINE'] : ['ESTUFA', '21 C', 'HIDROPONIA']);
  chest.set(i === 18 ? ['500'] : i === 46 ? ['TRAVA MANUAL', '06:14'] : i === 88 ? ['40M > 0M'] : ['ARES', PLANOS[i].sp === 'PARAFUSO' ? 'FALANDO' : 'OK']);
}
function props(i, a, r, t, u) {
  if (a && [0,6,13,35,41,48,49,51,56,57,68,70,90,91,92,94].includes(i)) {
    const target = i === 6 ? cen.deposito.portas[0].ponto.clone().add(V(0, 1.3, .45))
      : i === 41 ? passPoint : i === 57 || i === 56 ? valvePoint
      : i === 48 || i === 51 ? hatchPoint : i >= 68 && i <= 70 ? greenPoint
      : i === 13 || i === 35 ? cen.controle.alvos.painel : egressPoint;
    reach(a, i === 49 ? 'left' : 'right', target);
  }
  const right = a?.root.visible ? hand(a, 'right') : null;
  const left = a?.root.visible ? hand(a, 'left') : null;
  setProp(radio, null); setProp(badge, null); setProp(fuse, null); setProp(ration, null); setProp(plug, null);
  if (i === 22) setProp(radio, cen.controle.ponto(-.55, 1.05, -1.05), 1.2, .3);
  if (radioClose.has(i)) setProp(radio, i === 55 ? cen.eclusa.ponto(-.3, .14, .5) : i === 1 || i === 87 ? cen.eclusa.ponto(-.7, .95, -.35) : cen.controle.ponto(-.55, 1.05, -1.05), 1.2, .3);
  if (radioHand.has(i) && right) { setProp(radio, right, 1, -.3); grip(a, 'right'); }
  if (PLANOS[i].sp === 'LUNA' && !radioClose.has(i) && !radioHand.has(i))
    setProp(radio, a ? a.root.position.clone().add(V(.15, .83, .1)) : r.ponto(-.55, 1.05, -1.05));
  if (badgeHand.has(i) && left) { setProp(badge, left, 1, .2); grip(a, 'left'); }
  if (fuseHand.has(i) && right) { setProp(fuse, right, 1, .4); grip(a, 'right'); }
  if (rationHand.has(i) && left) { setProp(ration, left); grip(a, 'left'); }
  if (plugHand.has(i) && right) { setProp(plug, right, 1, .3); grip(a, 'right'); }
  cable.visible = i >= 69 && i <= 73;
  radio.userData.talking = PLANOS[i].sp === 'LUNA' || i === 22 || i === 78;
  radioLed.color.set(radio.userData.talking && Math.sin(t * 16) > -.2 ? '#e6ba75' : '#70d7c9');
}
const ray = new THREE.Raycaster(); ray.camera = new THREE.PerspectiveCamera();
const provaCamera = new THREE.PerspectiveCamera();
const mundo = new THREE.Vector3(), frenteLocal = V(0, 0, 1);
function ossos(ator) {
  if (ator === robo) {
    robo.updateMatrixWorld(true);
    return { cabeca: head.getWorldPosition(V(0, 0, 0)).add(V(0, .09, 0)),
      quadril: body.getWorldPosition(V(0, 0, 0)),
      frente: frenteLocal.clone().applyQuaternion(head.getWorldQuaternion(new THREE.Quaternion())).setY(0).normalize() };
  }
  ator.root.updateMatrixWorld(true);
  const h = ator.vrm.humanoid;
  const cabeca = h.getNormalizedBoneNode('head')?.getWorldPosition(V(0, 0, 0)) || ator.root.position.clone().add(V(0, 1.5, 0));
  const quadril = h.getNormalizedBoneNode('hips')?.getWorldPosition(V(0, 0, 0)) || ator.root.position.clone().add(V(0, .9, 0));
  const frente = frenteLocal.clone().applyQuaternion(ator.root.getWorldQuaternion(new THREE.Quaternion())).setY(0).normalize();
  return { cabeca, quadril, frente };
}
function obstaculo(h, comprimento) {
  return h.distance > .005 && h.distance < comprimento - .28 && h.object.isMesh && h.object.visible &&
    !h.object.material?.transparent && h.object.geometry?.type !== 'PlaneGeometry' && h.object.material !== CYAN;
}
function livre(pos, alvo, r, ator) {
  const v = alvo.clone().sub(pos), comprimento = v.length();
  if (comprimento < 1.15) return false; // impede câmera dentro da cabeça do Parafuso
  ray.set(pos, v.normalize()); ray.near = .005; ray.far = comprimento; ray.camera = camera;
  if (ray.intersectObject(r.grupo, true).some(h => obstaculo(h, comprimento))) return false;
  const outro = ator === robo ? actors.antony.root : robo;
  if (outro.visible && ray.intersectObject(outro, true).some(h => obstaculo(h, comprimento))) return false;
  if (outro.visible && new THREE.Box3().setFromObject(outro).containsPoint(pos)) return false;
  return true;
}
function projetado(c, ponto) {
  provaCamera.position.copy(c.pos); provaCamera.fov = c.fov;
  provaCamera.aspect = camera.aspect; provaCamera.near = .035; provaCamera.far = camera.far;
  provaCamera.updateProjectionMatrix(); provaCamera.lookAt(c.look); provaCamera.updateMatrixWorld(true);
  return ponto.clone().project(provaCamera);
}
// Enquadramento sempre medido após actorState: cabeça e quadril acompanham a pose real.
function enquadra(ator, tipo = 'medio', opcoes = {}) {
  const { cabeca, quadril, frente } = ossos(ator);
  const rob = ator === robo, altura = Math.max(.55, cabeca.y - quadril.y);
  const escala = rob ? 1.15 : clamp(altura / .72, .8, 1.25);
  const distancias = { close: 1.35, medio: 2.9, americano: 3.75, aberto: 5.3, ombro: 3.05, detalhe: 2.5 };
  const quedas = { close: .18, medio: .36, americano: .48, aberto: .65, ombro: .34, detalhe: .32 };
  const fov = tipo === 'close' ? 35 : tipo === 'aberto' ? 40 : 38;
  const baseDist = (distancias[tipo] || distancias.medio) * escala * (opcoes.dolly ? 1.12 - .2 * ease(opcoes.u) : 1);
  const look = cabeca.clone().add(V(0, -(quedas[tipo] + (opcoes.fala ? .12 : 0)) * escala, 0));
  if (opcoes.detalhe) look.lerp(opcoes.detalhe, tipo === 'detalhe' ? .24 : .12);
  let melhor = null, melhorNota = -Infinity;
  for (let tentativa = 0; tentativa < 8; tentativa++) {
    const lado = tentativa % 2 ? -1 : 1;
    const angulo = (35 + Math.floor(tentativa / 2) * 6) * Math.PI / 180 * lado * (opcoes.lado || 1);
    const direcao = frente.clone().applyAxisAngle(V(0, 1, 0), angulo);
    const distancia = Math.max(1.35, baseDist * (1 - .035 * Math.floor(tentativa / 2)));
    const pos = cabeca.clone().addScaledVector(direcao, distancia);
    pos.y = cabeca.y + (tentativa % 3 - 1) * .1;
    const c = { pos, look: look.clone(), fov, sat: .96 };
    const p = projetado(c, cabeca);
    const noQuadro = p.z < 1 && Math.abs(p.x) <= .9 && p.y >= -.2 && p.y <= .85;
    const faceAlta = !opcoes.fala || p.y >= .38;
    const visivel = livre(pos, cabeca, opcoes.cenario, ator);
    const nota = (noQuadro ? 10 : 0) + (faceAlta ? 3 : 0) + (visivel ? 15 : 0) - Math.abs(p.x) - Math.abs(p.y - .36);
    if (nota > melhorNota) { melhor = c; melhorNota = nota; }
    if (noQuadro && faceAlta && visivel) break;
  }
  camera.near = .035; camera.updateProjectionMatrix();
  return melhor;
}
function detalhe(alvo, r, i) {
  const c = cameras.detalhe(alvo);
  c.pos.z += 1.1; c.pos.x += i % 2 ? -.55 : .55;
  return cameraClearance(c, r);
}
function cameraClearance(c, r) {
  const from = c.look.clone(), toward = c.pos.clone().sub(from), len = toward.length();
  ray.set(from, toward.normalize()); ray.near = .12; ray.far = len; ray.camera = camera;
  const hits = ray.intersectObject(r.grupo, true).filter(h => obstaculo(h, len) && h.distance > .35);
  if (hits.length) c.pos.copy(from).addScaledVector(toward, Math.max(1.15, hits[0].distance - .18));
  camera.near = .035; camera.updateProjectionMatrix(); return c;
}
function chooseCamera(i, u, r, a) {
  const plano = PLANOS[i], fala = plano.sp === 'ANTONY' ? a : plano.sp === 'PARAFUSO' ? robo : null;
  const mencionaAntony = /Antony/i.test(plano.plano);
  const sujeito = fala || (mencionaAntony && a ? a : robo.visible ? robo : a);
  const alvoObjeto = radioClose.has(i) ? radio.position : i === 74 ? badge.position
    : i === 41 ? passPoint : i === 57 ? valvePoint : [89,91,94].includes(i) ? egressPoint
    : [12,16,83].includes(i) ? cen.controle.ponto(-1, 1.36, -2.05)
    : i === 66 ? greenhouseScreen.panel.getWorldPosition(mundo) : null;
  if (!sujeito) return detalhe(alvoObjeto || r.marcas.centro.clone().add(V(0, 1.2, 0)), r, i);
  const tipo = close.has(i) && !alvoObjeto ? 'close' : alvoObjeto ? 'detalhe'
    : [0,3,7,26,28,47,62,63,79,84,90,92,93].includes(i) ? 'medio'
    : walking.has(i) ? 'aberto' : robo.visible && a ? 'ombro' : i % 4 === 0 ? 'americano' : 'medio';
  return enquadra(sujeito, tipo, { cenario: r, fala: !!fala, detalhe: alvoObjeto,
    dolly: [0,3,7,26,28,47,62,63,79,84,90,92,93].includes(i), u, lado: i % 2 ? -1 : 1 });
}
function overlay(i, u, t) {
  const p = PLANOS[i];
  const sol = i <= 3 || i >= 80 ? 5 : i < 29 ? 1 : i < 48 ? 2 : i < 64 ? 3 : 4;
  const food = 91 - sol;
  const oxygen = i <= 3 || i >= 80 ? 61 : i >= 59 && i <= 63 ? 69 : i >= 54 && i <= 58 ? 52 : i >= 52 && i <= 53 ? 64 : i >= 48 && i <= 51 ? 78 : null;
  const label = `SOL ${sol}  ·  COMIDA: ${food} DIAS${oxygen === null ? '' : `  ·  OXIGÊNIO: ${oxygen}%`}`;
  ctx.save(); ctx.fillStyle = 'rgba(9,22,29,.78)'; ctx.fillRect(37, 37, 870, 56);
  ctx.fillStyle = '#e5d1aa'; ctx.font = 'bold 30px Arial, sans-serif'; ctx.textBaseline = 'middle'; ctx.fillText(label, 58, 66);
  if (i === 0 || p.cap !== PLANOS[i - 1]?.cap) {
    const elapsed = t - p.s;
    if (elapsed >= 0 && elapsed < 2.5) {
      ctx.fillStyle = 'rgba(10,26,33,.9)'; ctx.fillRect(0, 108, W, 94);
      ctx.fillStyle = '#f2d7aa'; ctx.font = 'bold 46px Arial, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(p.cap, W / 2, 155);
    }
  }
  if (p.sp === 'LUNA' || i === 78) {
    const waveX = radioClose.has(i) ? W * .73 : W * .82, waveY = H * .66;
    ctx.strokeStyle = '#e5bd75'; ctx.lineWidth = 4;
    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(waveX, waveY, 25 + k * 21 + 4 * Math.sin(t * 14), -.7, .7); ctx.stroke(); }
  }
  if ([12,16,18,32,41,46,57,66,74,83,88,89].includes(i)) {
    const text = {12:'HORIZONTE-4 · SUBINDO',16:'SEM SINAL TERRA · ATRASO 20 MIN',18:'RESGATE: 500 DIAS',32:'PAINÉIS SOLARES: 4%',41:'INVERSOR · FUSÍVEL AZUL',46:'TRAVA MANUAL CONFIRMADA · 06:14',57:'VÁLVULA AZUL · PURGA',66:'ESTUFA: 21°C → 3°C',74:'BASE BOREAL · LUNA',83:'EVACUAÇÃO COMPLETA',88:'SINAL: 40 M → 0 M',89:'ACESSO EXTERNO SOLICITADO'}[i];
    ctx.textAlign = 'center'; ctx.font = 'bold 35px monospace'; ctx.fillStyle = '#d6e6df';
    ctx.fillText(text, W / 2, H * .69);
  }
  ctx.restore();
  legenda(t, /Marte|Luna|oxigênio|comida|Terra|quinhentos|poeira|venenosa|trancou|segredo/i);
  if (i === 94 && u > .84) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); }
}
window.renderFrame = function renderFrame(time) {
  const t = clamp(Number(time) || 0, 0, window.DURACAO);
  const [i, u] = at(t), r = cen[scenes[i]];
  for (const room of Object.values(cen)) room.visivel(room === r);
  actors.antony.root.visible = false; actors.bia.root.visible = false; actors.luna.root.visible = false;
  sceneState(i, u, t);
  const hideAntony = !/Antony/i.test(PLANOS[i].plano) && PLANOS[i].sp !== 'ANTONY' &&
    (robotOnly.has(i) && !robotWith.has(i) || [12,16,27,46,55,66,78,83,88].includes(i));
  const a = hideAntony ? null : actor(i, u, r);
  robot(i, u, r, t);
  props(i, a, r, t, u);
  sombras.atualizar();
  const falante = PLANOS[i].sp === 'ANTONY' ? a : PLANOS[i].sp === 'PARAFUSO' ? robo : null;
  if (falante) {
    const pose = ossos(falante);
    luz.iluminarRosto(pose.cabeca, pose.frente, falante === robo);
  } else luz.iluminarRosto(null);
  compor(chooseCamera(i, u, r, a));
  overlay(i, u, t);
};
window.ready = true;
