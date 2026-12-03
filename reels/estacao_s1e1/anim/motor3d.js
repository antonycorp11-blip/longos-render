// Motor de cenários do Kenney Space Station Kit. Coordenadas públicas em metros.
import { THREE, V, scene, camera, clamp, ease } from './base.js';
import { GLTFLoader } from './lib/GLTFLoader.js';

export const ESC = 2.8;
export const LAYER_CENARIO = 0, LAYER_ATORES = 1;
const loader = new GLTFLoader(), fontes = new Map(), remaps = new Map();
const toonRamp = new THREE.DataTexture(new Uint8Array([85, 158, 245]), 3, 1, THREE.RedFormat);
toonRamp.minFilter = toonRamp.magFilter = THREE.NearestFilter; toonRamp.needsUpdate = true;
const contorno = new THREE.MeshBasicMaterial({ color: '#172027', side: THREE.BackSide });
contorno.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * 0.010;'); };

function random(seed = 1) { let a = (Number(seed) || 1) >>> 0; return () => { a += 0x6D2B79F5; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function mapear(tex) {
  if (!tex?.image) return tex;
  if (remaps.has(tex)) return remaps.get(tex);
  const c = document.createElement('canvas'); c.width = tex.image.width; c.height = tex.image.height;
  const g = c.getContext('2d'); g.drawImage(tex.image, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    const r = p[i] / 255, v = p[i + 1] / 255, b = p[i + 2] / 255;
    const hi = Math.max(r, v, b), lo = Math.min(r, v, b), sat = hi - lo;
    // O mapa original usa vermelho/laranja fortes. A luminância preserva o relevo pintado.
    const col = sat < .12 ? [125, 141, 152] : r > v * 1.17 && r > b * 1.14 ? [124, 104, 70] : v > r * 1.14 ? [72, 134, 130] : b > r * 1.14 ? [92, 118, 140] : [118, 132, 139];
    const k = .34 + .73 * hi; p[i] = col[0] * k; p[i + 1] = col[1] * k; p[i + 2] = col[2] * k;
  }
  g.putImageData(d, 0, 0);
  const out = new THREE.CanvasTexture(c); out.colorSpace = THREE.SRGBColorSpace; out.flipY = tex.flipY;
  out.wrapS = tex.wrapS; out.wrapT = tex.wrapT; out.magFilter = THREE.NearestFilter;
  remaps.set(tex, out); return out;
}
async function peca(nome, parent, x, y, z, rot = 0, escala = [1, 1, 1]) {
  if (!fontes.has(nome)) fontes.set(nome, loader.loadAsync(`./kit3d/${nome}.glb`).then(g => g.scene));
  const o = (await fontes.get(nome)).clone(true);
  const malhas = []; o.traverse(m => { if (m.isMesh) malhas.push(m); });
  for (const m of malhas) {
    const mat = src => new THREE.MeshToonMaterial({ map: mapear(src.map), color: src.color?.clone() || new THREE.Color('#ffffff'), gradientMap: toonRamp, side: src.side });
    m.material = Array.isArray(m.material) ? m.material.map(mat) : mat(m.material);
    m.castShadow = m.receiveShadow = true;
    m.add(new THREE.Mesh(m.geometry, contorno));
  }
  o.position.set(x, y, z); o.rotation.y = rot; o.scale.set(ESC * escala[0], ESC * escala[1], ESC * escala[2]); parent.add(o); return o;
}
const C = hex => new THREE.Color(hex);
function canvasTex(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return new THREE.CanvasTexture(c); }
const haloTex = canvasTex(64, 64, (g, w, h) => { const q = g.createRadialGradient(32, 32, 1, 32, 32, 31); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(.18, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); });
const sombraTex = canvasTex(128, 128, (g, w, h) => { const q = g.createRadialGradient(64, 64, 3, 64, 64, 62); q.addColorStop(0, 'rgba(0,0,0,.52)'); q.addColorStop(.45, 'rgba(0,0,0,.22)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); });
const aoTex = canvasTex(16, 128, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(10,18,24,0)'); q.addColorStop(1, 'rgba(7,13,18,.72)'); g.fillStyle = q; g.fillRect(0, 0, w, h); });

let atmosfera;
export function configurarLuz({ modo, nevoa } = {}) {
  if (!atmosfera) {
    camera.layers.enable(LAYER_ATORES);
    // kit.js cria luzes globais ao importar. Limitá-las aos atores evita o banho âmbar.
    scene.traverse(o => { if (o.isLight) { o.layers.set(LAYER_ATORES); o.intensity = 0; } });
    const ambiente = new THREE.HemisphereLight('#aabdc8', '#29343c', .64); ambiente.layers.set(LAYER_CENARIO); scene.add(ambiente);
    const cenital = new THREE.DirectionalLight('#d1dce0', .76); cenital.position.set(-14, 12, 8); cenital.layers.set(LAYER_CENARIO); cenital.castShadow = true;
    cenital.shadow.mapSize.set(2048, 2048); cenital.shadow.camera.left = -180; cenital.shadow.camera.right = 180; cenital.shadow.camera.top = 30; cenital.shadow.camera.bottom = -30; cenital.shadow.normalBias = .02; scene.add(cenital);
    const key = new THREE.DirectionalLight('#f0e9dc', .9); key.position.set(-3, 7, 5); key.layers.set(LAYER_ATORES); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.normalBias = .025; scene.add(key);
    const fill = new THREE.DirectionalLight('#a8c9e0', .53); fill.position.set(4, 4, 6); fill.layers.set(LAYER_ATORES); scene.add(fill);
    const rim = new THREE.DirectionalLight('#d5edf5', .7); rim.position.set(2, 5, -4); rim.layers.set(LAYER_ATORES); scene.add(rim);
    const actorAmbient = new THREE.HemisphereLight('#d8e2e6', '#263746', .35); actorAmbient.layers.set(LAYER_ATORES); scene.add(actorAmbient);
    const rosto = new THREE.PointLight('#edf5f4', 0, 2.8, 2); rosto.layers.set(LAYER_ATORES); scene.add(rosto);
    atmosfera = { ambiente, cenital, key, fill, rim, actorAmbient, rosto, modo: modo ?? 'normal', nevoa: nevoa ?? .018, luzes: [], atualizar(t = 0) {
      const presets = { normal: [1, 1, 0], noite: [.70, .75, .1], apagao: [.28, .3, .52], alarme: [.82, .84, .35], frio: [.85, .95, .04] };
      const [a, k, e] = presets[this.modo] || presets.normal;
      this.ambiente.intensity = .64 * a; this.cenital.intensity = .76 * k;
      // No apagão, o personagem ainda precisa ser lido, sem ganhar cor das lâmpadas.
      const ator = this.modo === 'apagao' ? .27 : 1;
      this.key.intensity = .9 * ator; this.fill.intensity = .53 * ator;
      this.rim.intensity = .7 * ator; this.actorAmbient.intensity = .35 * ator;
      this.cenital.color.set(this.modo === 'frio' ? '#8fbfe0' : '#d1dce0');
      for (const l of this.luzes) { const pulse = this.modo === 'alarme' ? .68 + .32 * Math.sin(t * 6) ** 2 : 1;
        const power = l.emergencia ? e * pulse : (this.modo === 'apagao' ? 0 : a);
        l.light.intensity = l.base * power * l.fator; l.halo.material.opacity = clamp(power * l.fator * .58, 0, .8);
      }
    } };
  }
  if (modo !== undefined) atmosfera.modo = modo;
  if (nevoa !== undefined) atmosfera.nevoa = nevoa;
  scene.background = C('#0b1219'); scene.fog = new THREE.FogExp2('#0b1219', atmosfera.nevoa);
  atmosfera.atualizar(0); return atmosfera;
}
export function modoLuz(modo, t = 0) { const a = configurarLuz({ modo }); a.atualizar(t); return a; }
// Key neutra pequena, reposicionada a cada quadro diante dos ossos do falante.
export function luzRosto(ator, intensidade = 1.5) {
  const luz = (atmosfera || configurarLuz()).rosto;
  if (!ator?.root.visible || !ator.hb) { luz.intensity = 0; return; }
  ator.root.updateMatrixWorld(true);
  const cabeca = ator.hb.getWorldPosition(new THREE.Vector3());
  const frente = new THREE.Vector3(0, 0, 1).applyQuaternion(ator.root.getWorldQuaternion(new THREE.Quaternion()));
  luz.position.copy(cabeca).addScaledVector(frente, .62).add(new THREE.Vector3(0, .18, 0));
  luz.intensity = intensidade;
}
export function prepararAtores(atores) {
  configurarLuz();
  for (const a of Object.values(atores)) a.root.traverse(o => { if (o.isMesh) o.layers.set(LAYER_ATORES); });
  return atores;
}
export function sombrasAtores(atores) {
  const blobs = new Map();
  for (const [nome] of Object.entries(atores)) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(.8, .45), new THREE.MeshBasicMaterial({ map: sombraTex, transparent: true, depthWrite: false, opacity: .8, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.rotation.x = -Math.PI / 2; m.renderOrder = 2; scene.add(m); blobs.set(nome, m);
  }
  return { blobs, atualizar() { for (const [nome, m] of blobs) { const a = atores[nome]; m.visible = a.root.visible; if (m.visible) { m.position.set(a.root.position.x, .012, a.root.position.z); m.scale.setScalar(1 + Math.max(0, a.root.position.y) * .2); } } } };
}
function luz(parent, x, y, z, cor = '#d4e1e5', intensidade = 4, emergencia = false) {
  const a = configurarLuz(), light = new THREE.PointLight(cor, 0, 5.5, 1.7);
  light.position.set(x, y, z); light.layers.set(LAYER_CENARIO); parent.add(light);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: cor, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .5 }));
  halo.position.copy(light.position); halo.scale.set(.43, .43, 1); parent.add(halo);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(.055, 8, 6), new THREE.MeshBasicMaterial({ color: cor })); lamp.position.copy(light.position); parent.add(lamp);
  const item = { light, halo, lamp, base: intensidade, fator: 1, emergencia,
    setAceso(v) { this.fator = typeof v === 'number' ? clamp(v, 0, 1) : (v ? 1 : 0); a.atualizar(0); },
    piscar(t, hz = 4) { this.fator = Math.sin(t * hz * Math.PI * 2) > 0 ? 1 : .1; a.atualizar(t); } };
  a.luzes.push(item); a.atualizar(0); return item;
}
function ao(parent, x, z, largura, rot = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(largura, .8), new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  m.position.set(x, .4, z); m.rotation.y = rot; parent.add(m); return m;
}
function mancha(parent, x, y, z, rng, rot = 0) {
  const tex = canvasTex(96, 96, (g) => { for (let i = 0; i < 26; i++) { const px = rng() * 96, py = rng() * 96, rad = 2 + rng() * 14;
    const q = g.createRadialGradient(px, py, 0, px, py, rad); q.addColorStop(0, 'rgba(21,29,34,.28)'); q.addColorStop(1, 'rgba(21,29,34,0)'); g.fillStyle = q; g.beginPath(); g.arc(px, py, rad, 0, 7); g.fill(); } });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(.8 + rng(), .6 + rng()), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, side: THREE.DoubleSide }));
  m.position.set(x, y, z); m.rotation.y = rot; parent.add(m); return m;
}

function normalizar(o = {}) { return { x: o.x ?? 0, y: o.y ?? 0, z: o.z ?? 0, comprimento: Math.max(2, Math.round(o.comprimento ?? 5)), largura: Math.max(1, Math.round(o.largura ?? 2)), portas: o.portas ?? [], seed: o.seed ?? 1, variacao: o.variacao ?? 1, modo: o.modo ?? 'normal' }; }
async function modulo(tipo, opcoes = {}) {
  const o = normalizar(opcoes), rng = random(o.seed), g = new THREE.Group(); g.name = tipo; g.position.set(o.x, o.y, o.z); scene.add(g);
  const larguraM = o.largura * ESC, comprimentoM = o.comprimento * ESC;
  const result = { tipo, grupo: g, opcoes: o, marcas: {}, alvos: {}, luzes: [], portas: [], paineis: [], conteineres: [], objetos: [],
    ponto(x, y = 0, z = 0) { return V(o.x + x, o.y + y, o.z + z); },
    visivel(v) { g.visible = !!v; },
    atualizar(t = 0) { for (const l of this.luzes) if (l.pisca) l.piscar(t); } };
  const x0 = -comprimentoM / 2 + ESC / 2, z0 = -larguraM / 2 + ESC / 2, back = -larguraM / 2 - .2;
  for (let i = 0; i < o.comprimento; i++) for (let j = 0; j < o.largura; j++) await peca(rng() < .32 * o.variacao ? 'floor-panel' : 'floor', g, x0 + i * ESC, -.3 * ESC, z0 + j * ESC);
  const doors = Array.isArray(o.portas) ? o.portas : [o.portas];
  for (let i = 0; i < o.comprimento; i++) {
    const x = x0 + i * ESC, hasDoor = doors.some(d => (typeof d === 'number' ? d : d.indice) === i);
    await peca(hasDoor ? 'wall-door-wide' : (rng() < .2 * o.variacao ? 'wall-detail' : rng() < .2 ? 'wall-pillar' : 'wall'), g, x, 0, back);
    if (hasDoor) result.portas.push(await portaAutomatica(g, x, 0, back, { dupla: true }));
    else if (rng() < .36 * o.variacao) mancha(g, x + (rng() - .5) * .7, .7 + rng() * .8, back + .035, rng);
    if (i % 2 === 0) result.luzes.push(luz(g, x, 2.55, back + .3, tipo === 'enfermaria' ? '#c7edf0' : '#d3dfe3', 3.6));
  }
  ao(g, 0, back + .025, comprimentoM); ao(g, -comprimentoM / 2 + .06, 0, larguraM, Math.PI / 2); ao(g, comprimentoM / 2 - .06, 0, larguraM, Math.PI / 2);
  for (const side of [-1, 1]) for (let j = 0; j < o.largura; j++) await peca(rng() < .22 ? 'wall-detail' : 'wall', g, side * comprimentoM / 2, 0, z0 + j * ESC, side * Math.PI / 2);
  result.marcas.entrada = result.ponto(-comprimentoM * .38, 0, 0);
  result.marcas.centro = result.ponto(0, 0, 0);
  result.marcas.saida = result.ponto(comprimentoM * .38, 0, 0);
  result.marcas.atorA = result.ponto(-1.2, 0, .3);
  result.marcas.atorB = result.ponto(1.2, 0, .3);
  result.marcas.porta = result.portas[0]?.ponto;
  result.luzes.push(luz(g, -comprimentoM / 2 + .28, 1.9, back + .22, '#842c32', 2.2, true));
  return { r: result, g, o, rng, x0, z0, back, comprimentoM, larguraM };
}
export async function portaAutomatica(parent, x, y, z, { dupla = true } = {}) {
  const nomes = dupla ? ['door-double-closed', 'door-double-half', 'door-double'] : ['door-single-closed', 'door-single-half', 'door-single'];
  const estados = await Promise.all(nomes.map(n => peca(n, parent, x, y, z)));
  for (const o of estados) o.traverse(m => { if (!m.isMesh || m.material === contorno) return; for (const mat of (Array.isArray(m.material) ? m.material : [m.material])) { mat.transparent = true; mat.depthWrite = false; } });
  const porta = { estados, ponto: parent.localToWorld(V(x, y, z)), abertura: 0,
    setAbertura(v) { this.abertura = clamp(v, 0, 1); const p = this.abertura * 2;
      estados.forEach((o, i) => { const peso = clamp(1 - Math.abs(p - i), 0, 1); o.visible = peso > .001;
        o.traverse(m => { if (!m.isMesh || m.material === contorno) return; for (const mat of (Array.isArray(m.material) ? m.material : [m.material])) mat.opacity = peso; }); });
    },
    animar(t, inicio, duracao = .8) { this.setAbertura(ease((t - inicio) / duracao)); } };
  porta.setAbertura(0); return porta;
}
export async function painel(parent, x, y, z, { cor = '#64c9bf', escala = .65 } = {}) {
  const corpo = await peca('computer-screen', parent, x, y, z, 0, [escala, escala, escala]);
  const brilho = new THREE.Mesh(new THREE.PlaneGeometry(.52 * escala, .31 * escala), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
  brilho.position.set(x, y + .28 * escala, z + .09); parent.add(brilho);
  const alvo = parent.localToWorld(V(x, y + .28 * escala, z + .09));
  return { corpo, brilho, alvo, setAceso(v) { brilho.material.opacity = (typeof v === 'number' ? clamp(v, 0, 1) : v ? 1 : 0) * .68; } };
}
export async function conteiner(parent, x, y, z, { escala = .8, alto = false } = {}) {
  const nome = alto ? 'container-tall' : 'container-flat-open', base = await peca(nome, parent, x, y, z, 0, [escala, escala, escala]);
  // O casco aberto do kit fica coberto por uma tampa independente, que desliza.
  const tampa = new THREE.Mesh(new THREE.BoxGeometry(ESC * escala * .75, .055, ESC * escala * .48), new THREE.MeshStandardMaterial({ color: '#596e78', roughness: .72, metalness: .28 }));
  tampa.position.set(x, y + ESC * escala * (alto ? .83 : .48), z); tampa.castShadow = true; parent.add(tampa);
  return { base, tampa, alvo: parent.localToWorld(V(x, y + ESC * escala * .5, z + .35)), setAbertura(v) { const u = ease(v); tampa.position.x = x + u * ESC * escala * .47; tampa.rotation.z = -.12 * u; } };
}
async function objeto(r, nome, x, y, z, rot = 0, escala = [1, 1, 1]) { const p = await peca(nome, r.grupo, x, y, z, rot, escala); r.objetos.push(p); return p; }
export async function corredor(opcoes = {}) { const { r, rng, back, comprimentoM } = await modulo('corredor', { portas: [Math.round((opcoes.comprimento ?? 6) * .65)], comprimento: 6, ...opcoes });
  for (let i = 0; i < r.opcoes.comprimento; i++) if (rng() < .27 * r.opcoes.variacao) await objeto(r, rng() < .5 ? 'container' : 'pipe', -comprimentoM / 2 + (i + .5) * ESC, 0, back + .58, 0, [.55, .55, .55]);
  r.marcas.interruptor = r.ponto(-comprimentoM * .18, 1.25, back + .25); r.alvos.interruptor = r.marcas.interruptor;
  return r; }
export async function salaControle(opcoes = {}) { const { r, back } = await modulo('salaControle', opcoes);
  await objeto(r, 'table-large', -1, 0, back + 1, 0, [.8, .8, .8]);
  const p = await painel(r.grupo, -1, .9, back + .65); r.paineis.push(p); r.alvos.painel = p.alvo;
  await objeto(r, 'chair', -.8, 0, back + 2, Math.PI, [.68, .68, .68]); r.marcas.operador = r.ponto(-1, 0, back + 2.5); return r; }
export async function alojamento(opcoes = {}) { const { r, back, rng } = await modulo('alojamento', opcoes);
  for (const x of [-1.5, 1.5]) await objeto(r, rng() < .5 ? 'bed-single' : 'bed-single-cover', x, 0, back + 1.1, Math.PI / 2, [.72, .7, .72]);
  await objeto(r, 'container', 3.4, 0, back + .7, 0, [.65, .65, .65]); r.marcas.cama = r.ponto(-1.5, .35, back + 1.1); return r; }
export async function deposito(opcoes = {}) { const { r, back, rng } = await modulo('deposito', opcoes);
  for (const x of [-2.4, 0, 2.4]) { const c = await conteiner(r.grupo, x, 0, back + .9, { alto: x !== 0 && rng() < .3 }); r.conteineres.push(c); }
  r.alvos.conteiner = r.conteineres[1].alvo; r.marcas.trabalho = r.ponto(.5, 0, back + 2.3); return r; }
export async function passarela(opcoes = {}) { const { r, comprimentoM, z0 } = await modulo('passarela', { largura: 1, ...opcoes });
  for (let i = 0; i < r.opcoes.comprimento; i++) for (const side of [-1, 1]) await objeto(r, 'balcony-rail', -comprimentoM / 2 + (i + .5) * ESC, 0, z0 + side * ESC * .45, 0, [1, .7, 1]); return r; }
export async function eclusa(opcoes = {}) { const r = await corredor({ comprimento: 3, portas: [0, 2], ...opcoes }); r.tipo = r.grupo.name = 'eclusa';
  r.alvos.botoeira = r.ponto(0, 1.3, -r.opcoes.largura * ESC / 2 + .3); return r; }
export async function escada(opcoes = {}) { const { r, back } = await modulo('escada', opcoes);
  await objeto(r, 'stairs', 0, 0, back + 1.3, -Math.PI / 2); await objeto(r, 'stairs-handrail', 1.3, 0, back + 1.3, -Math.PI / 2);
  r.marcas.patamar = r.ponto(0, ESC, back + 1.3); return r; }
export async function enfermaria(opcoes = {}) { const { r, back } = await modulo('enfermaria', opcoes);
  for (const x of [-1.6, 1.6]) await objeto(r, 'bed-single', x, 0, back + 1, Math.PI / 2, [.75, .7, .75]);
  const p = await painel(r.grupo, 3, 1, back + .5, { cor: '#a5dfe2' }); r.paineis.push(p); r.alvos.monitor = p.alvo; r.marcas.paciente = r.ponto(-1.6, .4, back + 1); return r; }
export async function refeitorioEstacao(opcoes = {}) { const { r, back } = await modulo('refeitorioEstacao', opcoes);
  for (const x of [-2.3, 2.3]) { await objeto(r, 'table', x, 0, back + 2); for (const dz of [-1, 1]) await objeto(r, 'chair', x, 0, back + 2 + dz, dz < 0 ? 0 : Math.PI, [.7, .7, .7]); }
  r.marcas.mesa = r.ponto(-2.3, 0, back + 2); return r; }

function alvoPonto(alvo) { if (alvo?.isVector3) return alvo.clone(); if (alvo?.root) return alvo.root.position.clone().add(V(0, 1.2, 0)); if (alvo?.position) return alvo.position.clone(); return V(...(alvo || [0, 1.2, 0])); }
export const cameras = {
  lateral(alvo, distancia = 5) { const p = alvoPonto(alvo); return { pos: p.clone().add(V(.8, .3, distancia)), look: p, fov: 36, sat: .94 }; },
  ombro(fala, ouve) { const a = alvoPonto(fala), b = alvoPonto(ouve); return { pos: b.clone().add(V(-.3, .1, 1.6)), look: a, fov: 36, sat: .94 }; },
  baixo(alvo) { const p = alvoPonto(alvo); return { pos: p.clone().add(V(1, -1, 3.8)), look: p, fov: 38, sat: .94 }; },
  alto(alvo) { const p = alvoPonto(alvo); return { pos: p.clone().add(V(2, 3.2, 4.2)), look: p, fov: 38, sat: .94 }; },
  aproxima(alvo, de = 6, ate = 2.5, u = 0) { const p = alvoPonto(alvo); return { pos: p.clone().add(V(.5, .2, de + (ate - de) * ease(u))), look: p, fov: 35, sat: .94 }; },
  trilho(alvo, deslocamento = 0) { const p = alvoPonto(alvo); return { pos: p.clone().add(V(deslocamento - .7, .35, 5.2)), look: p, fov: 36, sat: .94 }; },
  detalhe(alvo) { const p = alvoPonto(alvo); return { pos: p.clone().add(V(.3, .12, 1.8)), look: p, fov: 33, sat: .94 }; }
};
