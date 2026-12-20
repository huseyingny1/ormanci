import * as THREE from 'three';

const CAM_OFFSET = new THREE.Vector3(0, 19, 10.5);
const SKY = 0xbfe6f7;

function groundTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#7fbf5a';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) {
    const v = Math.random();
    g.fillStyle = v < 0.5 ? 'rgba(90,150,60,0.35)' : v < 0.85 ? 'rgba(150,205,105,0.3)' : 'rgba(70,120,50,0.4)';
    g.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 3, 2 + Math.random() * 5);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(14, 18);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function dirtPatch(w, d, color, x, z) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshStandardMaterial({ color, roughness: 1 }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, 0.01, z);
  m.receiveShadow = true;
  return m;
}

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(SKY);
  scene.fog = new THREE.Fog(SKY, 28, 62);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x7f9f65, 1.6));
  const sun = new THREE.DirectionalLight(0xfff0d0, 2.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const sc = sun.shadow.camera;
  sc.left = sc.bottom = -16; sc.right = sc.top = 16; sc.near = 1; sc.far = 60;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 120),
    new THREE.MeshStandardMaterial({ map: groundTexture(), roughness: 1 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, -11);
  ground.receiveShadow = true;
  scene.add(ground);
  // Kamp toprağı ve ormana giden patika.
  scene.add(dirtPatch(26, 16, 0xcaa66f, 0, 3));
  scene.add(dirtPatch(4, 10, 0xc19a62, 0, -8));
  scene.add(dirtPatch(30, 8, 0xd8b884, 0, 14));

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
  const look = new THREE.Vector3();
  camera.position.copy(CAM_OFFSET);

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Dar (dikey) ekranda biraz daha uzaktan bak.
    camera.fov = w < h ? 50 : 42;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  function follow(x, z, dt, snap = false) {
    const k = snap ? 1 : 1 - Math.exp(-dt * 6);
    look.x += (x - look.x) * k;
    look.z += (z - look.z) * k;
    camera.position.set(look.x + CAM_OFFSET.x, CAM_OFFSET.y, look.z + CAM_OFFSET.z);
    camera.lookAt(look.x, 0.8, look.z);
    sun.position.set(look.x + 9, 20, look.z + 7);
    sun.target.position.set(look.x, 0, look.z);
  }

  return { renderer, scene, camera, follow, resize, render: () => renderer.render(scene, camera) };
}
