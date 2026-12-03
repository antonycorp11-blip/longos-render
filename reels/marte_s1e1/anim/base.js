// Base comum dos Shorts de Harry Potter (Eps 4+): renderer, VRoid + Mixamo, Harry de óculos, Quirrell de turbante,
// rosto do Voldemort, Perebas, legenda sincronizada (embaixo), cartão SIM/NÃO. Copiada para cada pasta como ./base.js
import * as THREE from './lib/three.module.js';
import { GLTFLoader } from './lib/GLTFLoader.js';
import { VRMLoaderPlugin, VRMUtils } from './lib/three-vrm.module.js';
import { loadMixamoAnimation } from './lib/loadMixamoAnimation.js';
import { WORDS, FALAS } from './dados.js';
export { THREE, WORDS, FALAS };
export const W = 1920, H = 1080;
export const qs = new URLSearchParams(location.search);
const PREV = qs.get('prev') === '1';
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, u) => a + (b - a) * u;
export const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
export const between = (t, a, b) => t >= a && t < b;
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const off = (p, x, y, z) => p.clone().add(V(x, y, z));
export const lerp3 = (a, b, u) => V(lerp(a.x, b.x, u), lerp(a.y, b.y, u), lerp(a.z, b.z, u));
export const DURACAO = WORDS[WORDS.length - 1].e + 1.2;
export function T(palavra, k = 0) { const n = (s) => s.toLowerCase().replace(/[^a-zà-ú]/g, ''); let c = 0; for (const w of WORDS) if (n(w.w) === n(palavra)) { if (c === k) return w.s; c++; } throw new Error('palavra ' + palavra + ' ' + k); }

const glCanvas = document.createElement('canvas'); glCanvas.width = PREV ? 960 : 1280; glCanvas.height = PREV ? 540 : 720;
export const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: !PREV, preserveDrawingBuffer: true });
renderer.setSize(glCanvas.width, glCanvas.height, false); renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.75;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const out = document.getElementById('c'); export const ctx = out.getContext('2d');
export const scene = new THREE.Scene(); scene.background = new THREE.Color('#06070c');
export const camera = new THREE.PerspectiveCamera(50, W / H, 0.02, 400); scene.add(camera); window.CAMERA = camera; window.THREE = THREE;
export const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
export function box(w, h, d, x, y, z, mat, parent = scene) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; }
export function texCanvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
export const pedraTex = texCanvas(256, 256, (g) => { g.fillStyle = '#4a4440'; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { g.fillStyle = ['#5c5550', '#544d48', '#625a54'][(x + y) % 3]; g.fillRect(x * 64 + (y % 2) * 32 + 2, y * 32 + 2, 60, 28); } });
pedraTex.wrapS = pedraTex.wrapT = THREE.RepeatWrapping; pedraTex.repeat.set(4, 2);
export const pedra = new THREE.MeshStandardMaterial({ map: pedraTex, roughness: 0.95 });

// ---------- VRoid ----------
const ANIMS = ['sitting_talking', 'idle', 'surprised', 'terrified', 'talking', 'nervously_look_around', 'running', 'crying', 'sad_idle', 'laughing', 'walking', 'waving', 'yelling', 'kneeling', 'talking_on_phone', 'standing_arguing', 'fast_run', 'look_around'];
async function carregarVRM(arq, clips = ANIMS) {
  const l = new GLTFLoader(); l.register((p) => new VRMLoaderPlugin(p)); const g = await l.loadAsync(arq); const vrm = g.userData.vrm;
  if (vrm.meta?.metaVersion === '0') VRMUtils.rotateVRM0(vrm);
  vrm.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
  const root = new THREE.Group(); root.add(vrm.scene); scene.add(root);
  const mixer = new THREE.AnimationMixer(vrm.scene); const actions = {};
  await Promise.all(clips.map(async (k) => { try { const clip = await loadMixamoAnimation('./mixamo/' + k + '.fbx', vrm);
    for (const tr of clip.tracks) if (tr.name.endsWith('.position')) { const f = tr.values.slice(0, 3); for (let j = 0; j < tr.values.length; j += 3) { tr.values[j] = f[0]; tr.values[j + 2] = f[2]; } }
    actions[k] = mixer.clipAction(clip); } catch (e) { } }));
  const hb = vrm.humanoid.getNormalizedBoneNode('head'); const headPivot = new THREE.Object3D(); headPivot.position.set(0, -0.05, 0); hb.add(headPivot);
  const gaze = new THREE.Object3D(); scene.add(gaze); if (vrm.lookAt) vrm.lookAt.target = gaze;
  return { vrm, root, mixer, actions, headPivot, gaze, hb, ombroE: vrm.humanoid.getNormalizedBoneNode('leftShoulder'), maoD: vrm.humanoid.getNormalizedBoneNode('rightHand'), hips: vrm.humanoid.getNormalizedBoneNode('hips') };
}
const _qId = new THREE.Quaternion();
export function animar(a, k, t, vel = 1) { const kk = a.actions[k] ? k : 'idle'; for (const [n, ac] of Object.entries(a.actions)) { if (n === kk) { ac.enabled = true; ac.setEffectiveWeight(1); ac.play(); ac.time = (t * vel) % ac.getClip().duration; } else ac.stop(); } a.mixer.update(0);
  // o retarget do Mixamo derruba a cabeça para baixo: puxa pescoço e cabeça de volta para o neutro (fica só 20% do movimento) + leve balanço vivo
  for (const nome of ['neck', 'head']) { const b = a.vrm.humanoid.getNormalizedBoneNode(nome); if (b) { b.quaternion.slerp(_qId, 0.8); b.rotation.y += Math.sin(t * 0.7 + nome.length) * 0.04; b.rotation.x += Math.sin(t * 0.9) * 0.015; } } }
export function rosto(a, { boca = 0, susto = 0, feliz = 0, triste = 0, raiva = 0 } = {}) { const em = a.vrm.expressionManager; if (!em) return; em.setValue('aa', boca); em.setValue('surprised', susto); em.setValue('happy', feliz); em.setValue('sad', triste); em.setValue('angry', raiva); }
export function cabeca(a) { a.root.updateMatrixWorld(true); return a.headPivot.localToWorld(V(0, 0.125, 0)); }
export function frente(a) { return V(0, 0, 1).applyQuaternion(a.root.quaternion).normalize(); }
export function dirFrente(a, alvo, d, dy, lado = 0) { const f = frente(a); const l = V(f.z, 0, -f.x); return alvo.clone().add(f.clone().multiplyScalar(d)).add(l.multiplyScalar(lado)).add(V(0, dy, 0)); }
export function atras(a, alvo, d, dy) { return alvo.clone().add(frente(a).multiplyScalar(-d)).add(V(0, dy, 0)); }

export async function elenco(lista, clips = ANIMS) {
  const arqs = new Proxy({}, { get: (_, n) => './vrm/' + String(n) + '.vrm' });
  const vs = await Promise.all(lista.map((n) => carregarVRM(arqs[n], clips))); const E = {}; lista.forEach((n, i) => (E[n] = vs[i]));
  if (E.harry) { const g = new THREE.Group(); g.position.set(0, 0.06, 0.1); E.harry.hb.add(g); const mat = new THREE.MeshStandardMaterial({ color: '#141414', metalness: 0.6, roughness: 0.3 });
    for (const sx of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.027, 0.0026, 8, 28), mat); r.position.set(sx * 0.038, 0, 0); g.add(r); const h = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.003, 0.08), mat); h.position.set(sx * 0.066, 0.004, -0.045); g.add(h); }
    const p = new THREE.Mesh(new THREE.TorusGeometry(0.0085, 0.0022, 6, 12, Math.PI), mat); p.position.set(0, 0.003, 0); g.add(p);
    const cic = new THREE.Mesh(new THREE.PlaneGeometry(0.004, 0.02), new THREE.MeshBasicMaterial({ color: '#a03030' })); cic.position.set(0.02, 0.105, 0.1); cic.rotation.z = 0.5; E.harry.hb.add(cic); }
  if (E.quirrell) { const q = E.quirrell;
    q.vrm.scene.traverse((o) => { if (!o.isMesh) return; const mats = Array.isArray(o.material) ? o.material : [o.material]; for (const m of mats) { const n = m.name || ''; if (/HAIR/.test(n)) o.visible = false; else if (/CLOTH/.test(n)) { m.color?.set('#2a1a38'); if (m.shadeColorFactor) m.shadeColorFactor.set('#120a1a'); } } });
    const turb = new THREE.Group(); turb.position.set(0, 0.11, -0.01); q.hb.add(turb); const tm = M('#5a2a7a', { roughness: 0.85 }); q.aneis = [];
    for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.085 - i * 0.012, 0.03, 10, 24), tm); r.rotation.x = Math.PI / 2 + (i % 2 ? 0.15 : -0.1); r.position.y = i * 0.035; turb.add(r); q.aneis.push(r); }
    const topo = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), tm); topo.position.y = 0.09; topo.scale.y = 0.8; turb.add(topo);
    const joia = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), M('#c8a24a', { metalness: 0.8, roughness: 0.3 })); joia.position.set(0, 0.03, 0.105); turb.add(joia); q.turbante = turb;
    // rosto do Voldemort na nuca (aparece quando o turbante sai)
    const vf = new THREE.Group(); vf.position.set(0, 0.07, -0.088); vf.rotation.y = Math.PI; q.hb.add(vf); const pele = M('#b8b4ac', { roughness: 0.85 });
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.062, 18, 14), pele); face.scale.set(0.85, 1.15, 0.45); vf.add(face);
    for (const sx of [-1, 1]) { const cav = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 8), M('#3a3030')); cav.scale.set(1.4, 0.7, 0.4); cav.position.set(sx * 0.022, 0.016, 0.025); vf.add(cav);
      const o = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.003, 0.003), new THREE.MeshBasicMaterial({ color: '#ff2020' })); o.position.set(sx * 0.022, 0.016, 0.03); vf.add(o);
      const n = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.012, 0.003), M('#2a2020')); n.position.set(sx * 0.004, -0.006, 0.028); vf.add(n); }
    const bocaV = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.003, 0.003), M('#3a1515')); bocaV.position.set(0, -0.03, 0.026); vf.add(bocaV); q.voldemort = vf; q.bocaV = bocaV; vf.visible = false;
    const luzV = new THREE.PointLight('#ff3030', 0, 0.6, 2); luzV.position.set(0, 0.05, -0.2); q.hb.add(luzV); q.luzV = luzV; }
  return E;
}

// ---------- Perebas ----------
export function criarRato() { const rato = new THREE.Group(); scene.add(rato); const pelo = M('#8a7a6a', { roughness: 1 });
  const corpo = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), pelo); corpo.scale.set(1, 0.85, 1.5); rato.add(corpo);
  const cab = new THREE.Mesh(new THREE.SphereGeometry(0.038, 14, 10), pelo); cab.position.set(0, 0.02, 0.085); cab.scale.set(1, 0.95, 1.25); rato.add(cab);
  for (const sx of [-1, 1]) { const o = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), M('#c99a8a')); o.position.set(sx * 0.028, 0.058, 0.068); o.scale.set(1, 1, 0.4); rato.add(o);
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 8), new THREE.MeshBasicMaterial({ color: '#000' })); e.position.set(sx * 0.02, 0.035, 0.112); rato.add(e);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.0028, 6, 4), new THREE.MeshBasicMaterial({ color: '#fff' })); b.position.set(0.003, 0.004, 0.007); e.add(b); }
  return rato; }

// ---------- fala ----------
export const falando = (sp, t) => FALAS.some((f) => f.sp === sp && t >= f.s && t < f.e);
export function boca(sp, t) { if (!falando(sp, t)) return 0; const w = WORDS.find((x) => x.sp === sp && t >= x.s && t < x.e); if (!w) return 0.12; const u = (t - w.s) / Math.max(0.05, w.e - w.s); return 0.25 + 0.6 * Math.abs(Math.sin(u * Math.PI * 2.2)); }

// ---------- 2D ----------
const CHUNKS = []; { let cur = []; for (const w of WORDS) { cur.push(w); if (cur.length >= 3 || /[.?!…,:]$/.test(w.w)) { CHUNKS.push(cur); cur = []; } } if (cur.length) CHUNKS.push(cur); }
const CORES = { NARRADOR: '#ffffff', HARRY: '#ffd34d', RONY: '#ff8a3d', HERMIONE: '#ff9ad5', QUIRRELL: '#c9a0ff', VOLDEMORT: '#ff4040' };
export function legenda(t, destaque) {
  const c = CHUNKS.find((k) => t >= k[0].s - 0.03 && t < k[k.length - 1].e + 0.1); if (!c) return;
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const txt = c.map((w) => w.w.toUpperCase().replace(/["“”„‟«»'‘’—–…]/g, '')); ctx.font = '900 74px "Arial Black", Impact, sans-serif';
  const GAP = 30; const total = txt.reduce((a, s) => a + ctx.measureText(s).width + GAP, 0) - GAP; const esc = Math.min(1, 940 / total);
  const y = H * 0.84; ctx.translate(W / 2, y); ctx.scale(esc, esc); ctx.translate(-W / 2, -y); let x = W / 2 - total / 2;
  for (let i = 0; i < c.length; i++) { const w = c[i], s = txt[i], ww = ctx.measureText(s).width + GAP; const ativo = t >= w.s; const pop = ativo ? 1 + 0.07 * (1 - ease((t - w.s) / 0.1)) : 1;
    ctx.save(); ctx.translate(x + (ww - GAP) / 2, y); ctx.scale(pop, pop); ctx.lineWidth = 13; ctx.strokeStyle = '#000'; ctx.strokeText(s, 0, 0);
    ctx.fillStyle = !ativo ? 'rgba(255,255,255,0.5)' : destaque.test(w.w) ? '#ffcf33' : (CORES[w.sp] || '#fff'); ctx.fillText(s, 0, 0); ctx.restore(); x += ww; }
  ctx.restore();
}
export function cartaoSimNao(t, t0, t1, pergunta) {
  if (!between(t, t0, t1)) return; const a = ease((t - t0) / 0.25);
  ctx.save(); ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const y = H * 0.2;
  for (const [lbl, x, cor] of [['SIM', W * 0.3, '#2fbf71'], ['NÃO', W * 0.7, '#e0453a']]) { ctx.fillStyle = cor; ctx.beginPath(); ctx.roundRect(x - 180, y - 80, 360, 160, 34); ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = '#000'; ctx.stroke();
    ctx.font = '900 104px "Arial Black", Impact, sans-serif'; ctx.fillStyle = '#fff'; ctx.lineWidth = 12; ctx.strokeText(lbl, x, y + 6); ctx.fillText(lbl, x, y + 6); }
  ctx.font = '900 54px "Arial Black", Impact, sans-serif'; ctx.lineWidth = 12; ctx.strokeStyle = '#000'; ctx.fillStyle = '#fff'; ctx.strokeText(pergunta, W / 2, y - 140); ctx.fillText(pergunta, W / 2, y - 140); ctx.restore();
}
// desenha o quadro 3D + vinheta + flash; o resto (2D) cada episódio chama depois
export function compor(c, tenso, flash) {
  camera.position.copy(c.pos); camera.fov = c.fov; camera.updateProjectionMatrix(); camera.lookAt(c.look); if (c.roll) camera.rotateZ(c.roll);
  renderer.render(scene, camera);
  ctx.save(); ctx.filter = c.sat < 1 ? `saturate(${c.sat}) contrast(1.15)` : 'none'; ctx.drawImage(glCanvas, 0, 0, W, H); ctx.restore();
  if(c.escurecerFundo){const shade=ctx.createRadialGradient(W/2,H/2,90,W/2,H/2,850);shade.addColorStop(0,'rgba(0,0,0,0)');shade.addColorStop(1,'rgba(0,0,0,.72)');ctx.fillStyle=shade;ctx.fillRect(0,0,W,H);}
  if(c.ombro){
    // O ouvinte ocupa o primeiro plano no contraplano, fora de foco e em sombra.
    const left=c.ombro.lado>0,x=left?-70:W+70,sg=left?1:-1;
    const cor={antony:'#3d4645',bia:'#405840',luna:'#a3aaa5'}[c.ombro.ouvinte]||'#374347';
    ctx.save();ctx.filter='blur(24px)';ctx.globalAlpha=c.ombro.opacidade;
    ctx.fillStyle=cor;ctx.beginPath();ctx.ellipse(x+sg*95,H+100,340,480,-sg*.15,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#172124';ctx.beginPath();ctx.ellipse(x+sg*155,H*.43,142,185,-sg*.2,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#0c1519';ctx.beginPath();ctx.ellipse(x+sg*145,H*.35,150,115,-sg*.25,Math.PI,Math.PI*2);ctx.fill();
    ctx.restore();
  }
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, tenso ? 'rgba(12,24,32,0.4)' : 'rgba(0,0,0,0.3)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  if (flash > 0) { ctx.fillStyle = `rgba(255,255,255,${flash})`; ctx.fillRect(0, 0, W, H); }
}
export function planoAtFn(S) { S.sort((a, b) => a[0] - b[0]); return (t) => { let i = 0; for (let k = 0; k < S.length; k++) if (t >= S[k][0]) i = k; return { i, t0: S[i][0], t1: i + 1 < S.length ? S[i + 1][0] : DURACAO, p: S[i][1] }; }; }
export function finalizarCam(c, t, pl, semVariar) { const durP = pl.t1 - pl.t0; if (durP > 1.3 && (t - pl.t0) > durP * 0.55 && !semVariar.test(pl.p)) c.fov *= 0.76; return c; }
