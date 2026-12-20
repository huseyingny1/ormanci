import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

// Her model: dosya ve oyundaki yüksekliği (metre). Yükseklik normalize edilir.
const MODELS = {
  player: { file: 'player.json', height: 1.8 },
  worker: { file: 'worker.json', height: 1.75 },
  customer: { file: 'customer1.json', height: 1.7 },
  customer2: { file: 'customer2.json', height: 1.65 },
  bear: { file: 'bear.json', height: 1.5 },
  tree: { file: 'tree1.json', height: 3.6 },
  tree2: { file: 'tree2.json', height: 4.0 },
  stump: { file: 'stump.json', height: 0.5 },
  log: { file: 'log.json', length: 0.7 },
  grill: { file: 'grill.json', height: 1.0 },
  cookedMeat: { file: 'meat.json', length: 0.4 },
  coin: { file: 'coin.json', height: 0.45 },
  axe: { file: 'axe.json', height: 0.75 },
  fence: { file: 'fence.json', length: 2 },
  rock: { file: 'rock.json', height: 0.7 },
  bush: { file: 'bush.json', height: 0.9 },
  grass: { file: 'grass.json', height: 0.35 },
};

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...extra });

// Model bulunamazsa basit 3D şekillerden yedek.
const FALLBACKS = {
  player: () => person(0xd9534f), worker: () => person(0x3a7bd5), customer: () => person(0x8e6fd8), customer2: () => person(0xe0a43a),
  bear: () => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), mat(0x6b4426)); body.scale.set(1, 0.8, 1.5); body.position.y = 0.7;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), mat(0x6b4426)); head.position.set(0, 0.95, 0.85);
    g.add(body, head); return g;
  },
  tree: () => tree(0x3f8f3a), tree2: () => tree(0x2e6b3a),
  stump: () => new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.35, 0.4, 8), mat(0x8a5a2c)).translateY(0.2),
  log: () => new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.7, 8), mat(0x8a5a2c)).rotateZ(Math.PI / 2),
  grill: () => box(0.8, 0.6, 0.6, 0x444444),
  cookedMeat: () => new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), mat(0xa0522d)),
  counter: () => box(2.2, 1.1, 1, 0xb07a44), coin: () => new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 12), mat(0xffcc33, { metalness: 0.6 })),
  axe: () => box(0.08, 0.7, 0.08, 0x8a5a2c), fence: () => box(2, 0.8, 0.1, 0x9c7a50),
  rock: () => new THREE.Mesh(new THREE.DodecahedronGeometry(0.4), mat(0x8c8c8c)),
  bush: () => new THREE.Mesh(new THREE.IcosahedronGeometry(0.45), mat(0x4a9a3f)),
  grass: () => new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.35, 4), mat(0x6fbf4a)),
};

// Kodla yapılan eşyalar (modeli olmayanlar).
const BUILT = {
  // Elde tutulan testere: sap aşağıda, bıçak yukarı uzanır (+Y).
  saw: () => {
    const g = new THREE.Group();
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.16, 0.09), mat(0xd94f3d)); handle.position.y = 0.08;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.62, 0.17), mat(0xd7dde3, { metalness: 0.7, roughness: 0.35 })); blade.position.set(0, 0.47, 0.03);
    const teeth = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.6, 0.03), mat(0x8a9299, { metalness: 0.6 })); teeth.position.set(0, 0.47, 0.13);
    g.add(handle, blade, teeth);
    return g;
  },
  // Açık tezgâh: üstündeki mallar yukarıdan görünsün.
  counter: () => {
    const g = new THREE.Group();
    const wood = mat(0x9a6a3e), dark = mat(0x6e4826);
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.14, 1.1), wood); top.position.y = 0.88;
    const front = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.8, 0.1), dark); front.position.set(0, 0.42, 0.5);
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.8, 0.1), dark); back.position.set(0, 0.42, -0.5);
    for (const x of [-1.15, 1.15]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.1, 0.12), dark); post.position.set(x, 1.05, 0.5); g.add(post);
    }
    const sign = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.35, 0.08), mat(0xd94f3d)); sign.position.set(0, 2.05, 0.5);
    g.add(top, front, back, sign);
    return g;
  },
  rawMeat: () => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), mat(0xc8454a));
    m.scale.set(1.3, 0.6, 1);
    return m;
  },
};

function box(w, h, d, color) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color)); m.position.y = h / 2; return m; }
function person(color) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.7, 4, 8), mat(color)); body.position.y = 0.75;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), mat(0xf1c39b)); head.position.y = 1.55;
  g.add(body, head); return g;
}
function tree(color) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 1.6, 7), mat(0x6b4423)); trunk.position.y = 0.8;
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4, 0), mat(color)); crown.position.y = 2.6;
  g.add(trunk, crown); return g;
}

// Modeli ölçekler: tabanı y=0'a, merkezi orijine oturur.
function normalize(obj, spec) {
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj, true);
  const size = box.getSize(new THREE.Vector3());
  const s = spec.height ? spec.height / Math.max(size.y, 1e-6) : spec.length / Math.max(size.x, size.z, 1e-6);
  const wrap = new THREE.Group();
  obj.scale.multiplyScalar(s);
  obj.position.set(-(box.min.x + size.x / 2) * s, -box.min.y * s, -(box.min.z + size.z / 2) * s);
  wrap.add(obj);
  return wrap;
}

function prepare(root) {
  root.traverse(o => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
      if (o.isSkinnedMesh) o.frustumCulled = false;
    }
  });
  return root;
}

export async function loadAssets(base = 'assets/models/', onProgress = () => {}) {
  const loader = new GLTFLoader();
  const keys = Object.keys(MODELS);
  let done = 0;
  const out = {};
  await Promise.all(keys.map(async key => {
    const spec = MODELS[key];
    try {
      const gltf = await loader.loadAsync(base + spec.file);
      out[key] = { scene: prepare(normalize(gltf.scene, spec)), animations: gltf.animations };
    } catch (e) {
      console.warn('Model yüklenemedi, yedek kullanılıyor:', key, e);
      out[key] = { scene: prepare(FALLBACKS[key]()), animations: [] };
    }
    onProgress(++done / keys.length);
  }));
  for (const [key, make] of Object.entries(BUILT)) out[key] = { scene: prepare(make()), animations: [] };
  return out;
}

// Bir varlığın bağımsız kopyası (iskeletli modeller için SkeletonUtils).
export function instance(asset) {
  return SkeletonUtils.clone(asset.scene);
}
