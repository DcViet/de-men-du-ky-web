// Dựng hình 3D từ khối cơ bản, tô kiểu hoạt hình (tạm, chờ model thật).
import * as THREE from 'three';

const mats = new Map();

export function mat(color, o = {}) {
  const key = `${color}|${o.opacity ?? 1}|${o.glow ? 1 : 0}`;
  if (!mats.has(key)) {
    mats.set(key, new THREE.MeshToonMaterial({
      color, transparent: (o.opacity ?? 1) < 1, opacity: o.opacity ?? 1,
      emissive: o.glow ? color : '#000000', emissiveIntensity: o.glow ? 0.55 : 0,
    }));
  }
  return mats.get(key);
}

function add(parent, geo, color, pos, o = {}) {
  const m = new THREE.Mesh(geo, mat(color, o));
  m.position.set(pos[0], pos[1], pos[2]);
  m.castShadow = !o.flat;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function box(parent, size, color, pos, o) {
  return add(parent, new THREE.BoxGeometry(size[0], size[1], size[2]), color, pos, o);
}

export function ball(parent, r, color, pos, scale = [1, 1, 1], o) {
  const m = add(parent, new THREE.SphereGeometry(r, 20, 14), color, pos, o);
  m.scale.set(scale[0], scale[1], scale[2]);
  return m;
}

export function cyl(parent, top, bottom, h, color, pos, o) {
  return add(parent, new THREE.CylinderGeometry(top, bottom, h, 20), color, pos, o);
}

// Thanh trụ nối hai điểm (chân, râu, cột nghiêng).
export function limb(parent, a, b, r, color) {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const d = vb.clone().sub(va);
  const m = add(parent, new THREE.CylinderGeometry(r * 0.7, r, d.length(), 8), color, [0, 0, 0]);
  m.position.copy(va).add(vb).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return m;
}

// Mái cong kiểu đình chùa: mặt cắt tam giác lõm, nóc chạy dọc trục X.
export function roof(parent, width, height, depth, color, pos) {
  const s = new THREE.Shape();
  const hd = depth / 2;
  s.moveTo(-hd, 0);
  s.quadraticCurveTo(-hd * 0.45, height * 0.18, 0, height);
  s.quadraticCurveTo(hd * 0.45, height * 0.18, hd, 0);
  s.lineTo(hd, -0.12);
  s.lineTo(-hd, -0.12);
  const geo = new THREE.ExtrudeGeometry(s, { depth: width, bevelEnabled: false, curveSegments: 10 });
  geo.translate(0, 0, -width / 2);
  geo.rotateY(Math.PI / 2);
  return add(parent, geo, color, pos);
}

// Nhãn chữ luôn quay về camera.
export function label(parent, text, pos, size = 0.6, color = '#ffffff') {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const font = '800 64px "Segoe UI", Roboto, Arial, sans-serif';
  ctx.font = font;
  const w = Math.ceil(ctx.measureText(text).width) + 40;
  canvas.width = w;
  canvas.height = 96;
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#2a1708';
  ctx.strokeText(text, w / 2, 48);
  ctx.fillStyle = color;
  ctx.fillText(text, w / 2, 48);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  sprite.scale.set(size * w / 96, size, 1);
  sprite.position.set(pos[0], pos[1], pos[2]);
  sprite.renderOrder = 10;
  parent.add(sprite);
  return sprite;
}
