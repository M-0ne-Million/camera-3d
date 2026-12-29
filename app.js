import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { GLTFLoader } from './vendor/GLTFLoader.js';
import { Reflector } from './vendor/Reflector.js';
import { versioni, rilevato } from './prodotti.js';

const $ = s => document.querySelector(s), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const euro = n => n.toLocaleString('it-IT', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' €';
const totale = v => versioni[v].prodotti.reduce((s, p) => s + p.q * p.prezzo, 0);
const fermo = matchMedia('(prefers-reduced-motion:reduce)').matches;
let versione = location.hash.toUpperCase() === '#B' ? 'B' : 'A', attivo = null, punti3d = {}, nodi = {}, segni = [];

/* ---------- pannello prodotti: funziona anche senza 3D ---------- */
for (const v of ['A', 'B']) {
  const b = el('button'); b.dataset.v = v; b.append(el('b', '', euro(totale(v))), versioni[v].nome); b.onclick = () => scegli(v); $('#versioni').append(b);
}
$('#note').textContent = `Prezzi letti su IKEA Italia il ${rilevato}: ricontrollali prima di comprare. L’anta bianca in alto è quella che hai già. Misura un vano: gli inserti sono da 33×33 cm. Progetto personale, non collegato a IKEA.`;
function scegli(v) {
  versione = v; attivo = null; history.replaceState(null, '', '#' + v);
  document.querySelectorAll('#versioni button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v));
  $('#lista').replaceChildren(...versioni[v].prodotti.map((p, i) => {
    const li = el('li'); li.dataset.id = p.id;
    const n = el('button', 'num', i + 1); n.setAttribute('aria-label', `Mostra ${p.nome} nel modello`);
    const t = el('button', 'nome', p.nome); n.onclick = t.onclick = () => seleziona(p.id, true);
    const s = el('div', 'sotto'); s.append(`${p.uso}. ${p.desc}`, p.nota ? `. ${p.nota}` : '', el('br'));
    const a = el('a', '', 'Vedi su IKEA'); a.href = p.url; a.target = '_blank'; a.rel = 'noopener'; a.setAttribute('aria-label', `Vedi ${p.nome} su IKEA, si apre in una nuova scheda`); s.append(a);
    li.append(n, t, el('span', 'prezzo', p.q > 1 ? `${p.q} × ${euro(p.prezzo)}` : euro(p.prezzo)), s); return li;
  }));
  $('#totale').textContent = euro(totale(v));
  if (nodi.versioneA) { nodi.versioneA.visible = v === 'A'; nodi.versioneB.visible = v === 'B'; }
  creaSegni(); ridisegna();
}
function creaSegni() {
  segni = versioni[versione].prodotti.flatMap((p, i) => p.punti.filter(k => punti3d[k]).map(k => {
    const b = el('button', 'punto', i + 1); b.setAttribute('aria-label', `${p.nome}, ${euro(p.prezzo)}`); b.title = p.nome; b.onclick = () => seleziona(p.id, false);
    return { b, id: p.id, pos: new THREE.Vector3(...punti3d[k]), coperto: false };
  })); $('#punti').replaceChildren(...segni.map(s => s.b)); controllaCoperti();
}
function seleziona(id, vola) {
  attivo = id; segni.forEach(s => s.b.classList.toggle('attivo', s.id === id));
  document.querySelectorAll('#lista li').forEach(l => { const si = l.dataset.id === id; l.classList.toggle('attivo', si); if (si && !vola) l.scrollIntoView({ block: 'nearest', behavior: fermo ? 'auto' : 'smooth' }); });
  const s = segni.find(s => s.id === id);
  if (vola && s) { premi(null); vai({ p: id === 'divisorio' ? [s.pos.x - .1, s.pos.y + .85, s.pos.z - .62] : [s.pos.x - .12, s.pos.y + .42, s.pos.z - 1.05], t: s.pos.toArray(), fov: 45 }); }
  ridisegna();
}
const didascalie = { kallax_A: 'Mobile TV con cestini LUSTIGKURRE', scrivania_A: 'Vista verso la scrivania, cestini', kallax_B: 'Mobile TV con contenitori DRÖNA', scrivania_B: 'Vista verso la scrivania, contenitori' };
$('#apriRender').onclick = () => {
  $('#immagini').replaceChildren(...[...versioni[versione].render, 'ingresso', 'letti', 'armadio', 'letti_sera'].map(n => {
    const f = el('figure'), i = el('img'), d = didascalie[n] || { ingresso: 'Vista dall’ingresso', letti: 'I letti di giorno', armadio: 'Verso l’armadio', letti_sera: 'I letti di sera' }[n];
    i.src = `render/${n}.jpg`; i.alt = d; i.loading = 'lazy'; i.width = 1920; i.height = 1200; f.append(i, el('figcaption', '', d)); return f;
  })); $('#galleria').showModal();
};
$('#chiudi').onclick = () => $('#galleria').close();
$('#galleria').onclick = e => { if (e.target === e.currentTarget) e.currentTarget.close(); };

/* ---------- 3D ---------- */
const scena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(45, 1, .03, 40); let rend, ctl, sporco = true, volo = null, timer;
const viste = { // coordinate three: x, altezza, -y
  mobile: { p: [2.72, 1.34, -2.05], t: [3.2, .62, -.2], fov: 52 }, stanza: { p: [1.0, 6.9, -7.3], t: [2.0, .75, -1.45], fov: 40 },
  scrivania: { p: [1.5, 1.6, -2.75], t: [2.55, .9, -.2], fov: 66 }, letti: { p: [2.6, 1.6, -.5], t: [2.62, .95, -2.9], fov: 68 },
};
function ridisegna() { sporco = true; }
function premi(n) { document.querySelectorAll('#viste button').forEach(b => b.setAttribute('aria-pressed', b.dataset.vista === n)); }
function campo(f) { return innerWidth <= 820 || cam.aspect < 1 ? Math.min(84, 2 * Math.atan(Math.tan(f * Math.PI / 360) * Math.max(1, 1.35 / cam.aspect)) * 180 / Math.PI) : f; }
let fovBase = 52;
function vai(v) {
  fovBase = v.fov; const a = { p: cam.position.clone(), t: ctl.target.clone(), f: cam.fov }, b = { p: new THREE.Vector3(...v.p), t: new THREE.Vector3(...v.t), f: campo(v.fov) };
  volo = { a, b, t0: performance.now(), d: fermo ? 1 : 900 }; ridisegna();
}
document.querySelectorAll('#viste button').forEach(b => b.onclick = () => { premi(b.dataset.vista); vai(viste[b.dataset.vista]); });
const raggio = new THREE.Raycaster();
function controllaCoperti() {
  clearTimeout(timer); timer = setTimeout(() => {
    const ost = Object.values(nodi).filter(n => n.visible); if (!ost.length) return;
    for (const s of segni) { const d = s.pos.clone().sub(cam.position), l = d.length(); raggio.set(cam.position, d.normalize()); raggio.near = .05; raggio.far = l - .09; s.coperto = raggio.intersectObjects(ost, true).length > 0; }
    ridisegna();
  }, 160);
}
function disponi() {
  const w = $('#scena').clientWidth, h = $('#scena').clientHeight, v = new THREE.Vector3();
  for (const s of segni) { v.copy(s.pos).project(cam); const fuori = v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1 || cam.position.z > s.pos.z - .05; s.b.classList.toggle('nascosto', fuori || s.coperto); s.b.style.transform = `translate(${(v.x + 1) * w / 2}px,${(1 - v.y) * h / 2}px)`; }
}
function misura() { const w = $('#scena').clientWidth, h = $('#scena').clientHeight; if (!w || !h) return; rend.setSize(w, h, false); cam.aspect = w / h; cam.fov = campo(fovBase); cam.updateProjectionMatrix(); controllaCoperti(); ridisegna(); }
function giro(ora) {
  if (volo) { const k = Math.min(1, (ora - volo.t0) / volo.d), e = k * k * (3 - 2 * k); cam.position.lerpVectors(volo.a.p, volo.b.p, e); ctl.target.lerpVectors(volo.a.t, volo.b.t, e); cam.fov = volo.a.f + (volo.b.f - volo.a.f) * e; cam.updateProjectionMatrix(); if (k === 1) { volo = null; controllaCoperti(); } sporco = true; }
  if (ctl.update()) sporco = true;
  if (sporco) { sporco = false; rend.render(scena, cam); disponi(); }
}
async function avvia() {
  const mgr = new THREE.LoadingManager(); mgr.onProgress = (_, n, t) => { const b = $('#barra'); if (b) b.value = n / t; };
  rend = new THREE.WebGLRenderer({ canvas: $('#tela'), antialias: true }); rend.setPixelRatio(Math.min(devicePixelRatio, 2)); rend.setClearColor('#d9ddd2');
  ctl = new OrbitControls(cam, rend.domElement); Object.assign(ctl, { enableDamping: !fermo, dampingFactor: .09, minDistance: .35, maxDistance: 12, maxPolarAngle: 1.6, zoomSpeed: .8 });
  ctl.addEventListener('start', () => { volo = null; $('#aiuto').classList.add('via'); }); ctl.addEventListener('change', () => { controllaCoperti(); ridisegna(); });
  const tl = new THREE.TextureLoader(mgr), gruppi = ['guscio', 'pavimento', 'letti', 'arredi', 'armadio', 'tv', 'scrivania', 'versioneA', 'versioneB'];
  const [info, glb, ...tex] = await Promise.all([fetch('modello/punti.json').then(r => { if (!r.ok) throw Error('punti.json'); return r.json(); }), new GLTFLoader(mgr).loadAsync('modello/stanza.glb'), ...gruppi.map(g => tl.loadAsync(`modello/${g}.jpg`))]);
  punti3d = info.hotspot;
  gruppi.forEach((g, i) => {
    const o = glb.scene.children.find(x => x.name.replace(/\.?\d{3}$/, '') === g), t = tex[i]; if (!o) throw Error('gruppo mancante: ' + g); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, rend.capabilities.getMaxAnisotropy());
    // le pareti si vedono solo dall'interno: da fuori la stanza si apre come una casa di bambola
    const m = new THREE.MeshBasicMaterial({ map: t, side: ['guscio', 'letti', 'arredi', 'armadio'].includes(g) ? THREE.FrontSide : THREE.DoubleSide }); o.traverse(x => { if (x.isMesh) x.material = m; }); nodi[g] = o;
  });
  scena.add(glb.scene);
  const sp = new Reflector(new THREE.PlaneGeometry(.80, 2.381), { textureWidth: 768, textureHeight: 1536, clipBias: .002 }); sp.position.set(.607, 1.27, -1.945); sp.rotation.y = Math.PI / 2; scena.add(sp);
  const fuga = new THREE.Mesh(new THREE.BoxGeometry(.004, 2.381, .005), new THREE.MeshBasicMaterial({ color: '#55554f' })); fuga.position.set(.608, 1.27, -2.084); scena.add(fuga);
  for (const [w, px, pz, r] of [[2.43, .006, -2.215, -Math.PI / 2], [1.152, .576, -3.428, Math.PI]]) { // schiena dell'armadio, visibile solo da fuori
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.94), new THREE.MeshBasicMaterial({ color: '#b5b0a8' })); m.position.set(px, 1.47, pz); m.rotation.y = r; scena.add(m);
  }
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 256); [[0, '#eef4f7'], [.45, '#dfe9e6'], [.7, '#b9c9a8'], [1, '#93a87f']].forEach(s => gr.addColorStop(...s)); x.fillStyle = gr; x.fillRect(0, 0, 64, 256);
  const ct = new THREE.CanvasTexture(c); ct.colorSpace = THREE.SRGBColorSpace; const fin = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.12), new THREE.MeshBasicMaterial({ map: ct })); fin.position.set(4.06, 1.54, -1.38); fin.rotation.y = -Math.PI / 2; scena.add(fin);
  new ResizeObserver(misura).observe($('#scena')); cam.aspect = $('#scena').clientWidth / $('#scena').clientHeight;
  const v = viste.mobile; cam.position.set(...v.p); ctl.target.set(...v.t); misura(); ctl.update(); scegli(versione);
  rend.setAnimationLoop(giro); $('#carica').classList.add('via'); window.__pronto = true; window.__camera3d = { cam, ctl, nodi, rend, scena };
}
scegli(versione);
avvia().catch(e => { console.error(e); const c = $('#carica'); c.classList.add('errore'); c.style.backgroundImage = `url(render/kallax_${versione}.jpg)`; $('#barra').remove(); $('#caricaTesto').textContent = 'Il modello 3D non si è caricato: prova a ricaricare la pagina. Render e link ai prodotti funzionano comunque.'; });
