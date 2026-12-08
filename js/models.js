// Nạp model .glb từ assets/models theo manifest.json. Ô nào chưa có model thì game dùng khối dựng sẵn.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const CDN = 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/';

// Tên tệp (không đuôi) = tên ô. fit: co theo chiều cao hay bề ngang (trục X); size: cỡ mặc định trong game.
export const SLOTS = {
  men: { fit: 'height', size: 1.5, name: 'Dế Mèn (người chơi)' },
  cu_kien: { fit: 'height', size: 1.3, name: 'Cụ Kiến' },
  thay_ve: { fit: 'height', size: 1.3, name: 'Thầy Ve Sầu' },
  co_buom: { fit: 'height', size: 1.5, name: 'Cô Bướm' },
  chu_gong: { fit: 'height', size: 1.7, name: 'Chú Gọng Vó' },
  quan: { fit: 'height', size: 2.3, name: 'Quan Bọ Ngựa' },
  de_choat: { fit: 'height', size: 1.4, name: 'Dế Choắt' },
  chi_coc: { fit: 'height', size: 2.4, name: 'Chị Cốc' },
  linh_gac: { fit: 'height', size: 2.1, name: 'Lính gác bọ hung' },
  bo_xit: { fit: 'height', size: 1.0, name: 'Bọ Xít (quái)' },
  nhen: { fit: 'height', size: 1.3, name: 'Nhện Rừng (quái)' },
  ong: { fit: 'height', size: 1.6, name: 'Ong Đất (quái)' },
  nhen_chua: { fit: 'height', size: 1.3, name: 'Nhện Chúa (trùm)' },
  dinh: { fit: 'width', size: 16, name: 'Đình làng' },
  phu: { fit: 'width', size: 13, name: 'Phủ Trấn (nhà chính)' },
  truong: { fit: 'width', size: 9.6, name: 'Trường làng' },
  nha: { fit: 'width', size: 6, name: 'Nhà dân' },
  sap_cho: { fit: 'width', size: 3.2, name: 'Sạp chợ' },
  gieng: { fit: 'height', size: 2.9, name: 'Giếng làng' },
  den_long: { fit: 'height', size: 2.5, name: 'Cột đèn lồng' },
  cay: { fit: 'height', size: 4.6, name: 'Cây' },
  cay_da: { fit: 'height', size: 8.6, name: 'Cây đa đầu làng' },
  tre: { fit: 'height', size: 5.5, name: 'Bụi tre' },
  chum: { fit: 'height', size: 1.2, name: 'Chum sành' },
  suong: { fit: 'height', size: 0.7, name: 'Giọt sương' },
  thoc: { fit: 'height', size: 0.6, name: 'Hạt thóc' },
};

const loaded = {};
export const report = { ok: [], failed: [], unknown: [] };

export async function load(base = 'assets/models/') {
  let manifest;
  try {
    const res = await fetch(base + 'manifest.json', { cache: 'no-cache' });
    if (!res.ok) return report;
    manifest = await res.json();
  } catch { return report; }
  const loader = new GLTFLoader();
  loader.setDRACOLoader(new DRACOLoader().setDecoderPath(CDN + 'libs/draco/'));
  await Promise.all(Object.entries(manifest).map(async ([slot, cfg]) => {
    if (!cfg || !cfg.file) return;
    if (!SLOTS[slot]) { report.unknown.push(cfg.file); return; }
    try {
      const gltf = await loader.loadAsync(base + cfg.file);
      loaded[slot] = { scene: gltf.scene, clips: gltf.animations || [], cfg };
      report.ok.push(slot);
    } catch (e) {
      console.warn('Không đọc được model', cfg.file, e);
      report.failed.push(cfg.file);
    }
  }));
  return report;
}

export const has = (slot) => !!loaded[slot];

// Ánh sáng môi trường cho vật liệu PBR của model (vật liệu hoạt hình của khối dựng sẵn không bị ảnh hưởng).
export function environment(renderer) {
  if (!report.ok.length) return null;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  return tex;
}

// Trả về bản sao đã chuẩn hoá: chân chạm đất (y = 0), tâm ở gốc, co đúng cỡ. Không có model thì trả null.
// userData: height, width, depth, clips.
export function make(slot, opts = {}) {
  const m = loaded[slot];
  if (!m) return null;
  const def = SLOTS[slot], cfg = m.cfg;
  const obj = cloneSkinned(m.scene);
  obj.rotation.y += (cfg.rotY || 0) * Math.PI / 180;
  obj.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    if (o.isSkinnedMesh) o.frustumCulled = false;
  });
  obj.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(obj);
  const size = bb.getSize(new THREE.Vector3()), center = bb.getCenter(new THREE.Vector3());
  const fit = cfg.fit || def.fit;
  const span = Math.max(fit === 'width' ? size.x : size.y, 1e-6);
  const k = (opts.size ?? def.size) / span * (cfg.scale || 1);
  obj.position.x -= center.x;
  obj.position.y -= bb.min.y;
  obj.position.z -= center.z;
  const holder = new THREE.Group();
  holder.add(obj);
  obj.scale.multiplyScalar(k);
  obj.position.multiplyScalar(k);
  obj.position.y += cfg.y || 0;
  holder.userData = { height: size.y * k, width: size.x * k, depth: size.z * k, clips: m.clips, anims: cfg.anims || {} };
  return holder;
}

// Chọn clip đứng yên và clip đi theo tên; manifest có thể chỉ rõ bằng "anims": {"idle": "...", "walk": "..."}.
export function pickClips(holder) {
  const { clips, anims } = holder.userData;
  if (!clips.length) return null;
  const by = (name, re) => clips.find((c) => c.name === name) || clips.find((c) => re.test(c.name));
  const idle = by(anims.idle, /idle|stand|breath|rest/i);
  const walk = by(anims.walk, /walk|run|move|jog/i);
  return { idle: idle || (walk ? null : clips[0]), walk: walk || idle || clips[0] };
}
