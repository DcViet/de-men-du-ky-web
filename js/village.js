// Làng Bờ Ruộng: địa hình, nhà cửa, cây cối, vật cản.
import * as THREE from 'three';
import * as Data from './data.js';
import { box, ball, cyl, limb, roof, label, mat } from './builder.js';
import { Bug } from './bugs.js';
import * as Models from './models.js';

const WALL = '#efe2c0', WOOD = '#7a4a2a', TILE = '#a8442f', TILE_DARK = '#8a3626', STRAW = '#d1a852';
const STONE = '#9a968c', PATH = '#dcc48f', RED = '#b02a1e';

// Bộ sinh số ngẫu nhiên có hạt giống, để làng luôn giống nhau.
function rng(seed) {
  let s = seed;
  return (a = 0, b = 1) => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return a + (s / 4294967296) * (b - a);
  };
}

export class Village {
  constructor(scene) {
    this.scene = scene;
    this.g = new THREE.Group();
    scene.add(this.g);
    this.colliders = [];  // {x, z, r} hoặc {x, z, w, d}
    this.bugs = [];
    this.spinners = [];
    this.rand = rng(21);
    this._ground();
    this._paths();
    this._dinh(Data.LOCATIONS.dinh.pos);
    this._phu(Data.LOCATIONS.phu.pos);
    this._truong(Data.LOCATIONS.truong.pos);
    this._cho(Data.LOCATIONS.cho.pos);
    this._ben();
    this._house([-2, 21.5], 4.0, 3.2, 2.0, WALL, STRAW);
    this._house([10, 21], 4.6, 3.4, 2.2, '#f0d9a8', TILE);
    this._house([-11, 21], 4.2, 3.2, 2.1, WALL, STRAW);
    this._house([-12, -1.5], 4.4, 3.4, 2.2, '#f0d9a8', TILE);
    this._house([13, -12], 4.0, 3.2, 2.0, WALL, STRAW);
    this._paddies();
    this._plaza();
    this._gate();
    this._secret();
    this._border();
    this._hang();
    this._wild();
    for (const loc of Object.values(Data.LOCATIONS)) {
      if (!loc.secret) label(this.g, loc.name, [loc.pos[0], 7.6, loc.pos[1] - 2], 0.62, '#fff1c9');
    }
  }

  // Đặt model .glb vào ô nếu có; trả null để bên gọi dựng bằng khối.
  _model(slot, x, z, size) {
    const m = Models.make(slot, { size });
    if (!m) return null;
    m.position.set(x, 0, z);
    this.g.add(m);
    return m;
  }

  solidBox(x, z, w, d, id) { this.colliders.push({ x, z, w, d, id }); }
  solidCircle(x, z, r, id) { this.colliders.push({ x, z, r, id }); }

  openGate() {
    this.colliders = this.colliders.filter((c) => c.id !== 'gate');
    this.gateDoors.visible = false;
  }

  openChest() { this.chestLid.rotation.x = -1.1; }

  update(dt, t) {
    for (const b of this.bugs) b.update(dt);
    this.water.position.y = 0.06 + Math.sin(t * 1.5) * 0.015;
  }

  _ground() {
    const r = this.rand;
    const ground = box(this.g, [280, 1, 220], '#86b85a', [0, -0.5, 42], { flat: true });
    ground.castShadow = false;
    for (let i = 0; i < 70; i++) {
      const rad = r(1.5, 4);
      cyl(this.g, rad, rad, 0.02, i % 2 ? '#93c466' : '#7fb054', [r(-42, 42), 0.01 + i * 0.0002, r(-30, 30)], { flat: true });
    }
    // Cỏ và hoa dùng InstancedMesh cho nhẹ
    const tuft = new THREE.InstancedMesh(new THREE.ConeGeometry(0.11, 0.55, 5), mat('#5f9a3e'), 220);
    const flower = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 8, 6), mat('#ffffff'), 60);
    const m = new THREE.Matrix4();
    const petals = ['#f5e050', '#f08fb0', '#ffffff'];
    let ti = 0, fi = 0;
    for (let i = 0; i < 280; i++) {
      const x = r(-42, 42), z = r(-30, 30);
      if (Math.hypot(x - Data.POND[0], z - Data.POND[1]) < 10) continue;
      if (i % 5 === 0 && fi < 60) {
        m.makeTranslation(x, 0.15, z);
        flower.setMatrixAt(fi, m);
        flower.setColorAt(fi, new THREE.Color(petals[fi % 3]));
        fi++;
      } else if (ti < 220) {
        m.makeTranslation(x, 0.27, z);
        tuft.setMatrixAt(ti++, m);
      }
    }
    tuft.count = ti;
    flower.count = fi;
    this.g.add(tuft, flower);
  }

  _path(a, b, width = 2.6) {
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const n = box(this.g, [width, 0.06, Math.hypot(dx, dz) + width * 0.5], PATH, [(a[0] + b[0]) / 2, 0.035, (a[1] + b[1]) / 2], { flat: true });
    n.rotation.y = Math.atan2(dx, dz);
  }

  _paths() {
    this._path([-26, -6.5], [26, -6.5]);
    this._path([0, 0], [0, -10]);
    this._path([-26, -6.5], [-26, -10]);
    this._path([26, -6.5], [26, -10]);
    this._path([0, 0], [-16, 9]);
    this._path([0, 0], [18, 12]);
    this._path([0, 0], [-2, 18]);
    this._path([0, 0], [40, 0]);
    this._path([1, 11], [4, 37]);
  }

  _house(pos, w, d, h, wall, roofColor, slot = 'nha') {
    const [x, z] = pos, g = this.g;
    this.solidBox(x, z, w + 0.4, d + 0.4);
    if (this._model(slot, x, z, w + 1.6)) return;
    box(g, [w + 0.8, 0.3, d + 0.8], STONE, [x, 0.15, z]);
    box(g, [w, h, d], wall, [x, 0.3 + h / 2, z]);
    const rh = h * 0.8;
    roof(g, w + 1.6, rh, d + 2.0, roofColor, [x, 0.3 + h, z]);
    box(g, [w + 1.7, 0.14, 0.22], '#4a3020', [x, 0.3 + h + rh, z]);
    box(g, [0.9, h * 0.72, 0.1], WOOD, [x, 0.3 + h * 0.36, z + d / 2 + 0.03]);
    for (const s of [-1, 1]) {
      box(g, [0.7, 0.6, 0.1], '#5a3a22', [x + w * 0.3 * s, 0.3 + h * 0.6, z + d / 2 + 0.03]);
      cyl(g, 0.1, 0.1, h, WOOD, [x + (w / 2 + 0.2) * s, 0.3 + h / 2, z + d / 2 + 0.5]);
    }
  }

  _lantern(x, z) {
    const g = this.g;
    if (this._model('den_long', x, z)) return;
    cyl(g, 0.06, 0.08, 2.4, WOOD, [x, 1.2, z]);
    box(g, [0.7, 0.07, 0.07], WOOD, [x + 0.3, 2.35, z]);
    ball(g, 0.24, '#e8402a', [x + 0.6, 2.05, z], [1, 1.25, 1], { glow: true });
    cyl(g, 0.1, 0.1, 0.06, '#f2c94c', [x + 0.6, 2.36, z]);
    cyl(g, 0.02, 0.06, 0.2, '#f2c94c', [x + 0.6, 1.68, z]);
  }

  _tree(x, z, s = 1) {
    const g = this.g;
    this.solidCircle(x, z, 0.5 * s);
    if (this._model('cay', x, z, 4.6 * s)) return;
    cyl(g, 0.22 * s, 0.36 * s, 2.2 * s, '#6b4a2a', [x, 1.1 * s, z]);
    ball(g, 1.5 * s, '#3f8a3a', [x, 3.0 * s, z]);
    ball(g, 1.1 * s, '#4f9e45', [x + 0.8 * s, 3.6 * s, z + 0.3 * s]);
    ball(g, 1.0 * s, '#62b254', [x - 0.7 * s, 3.8 * s, z - 0.2 * s]);
  }

  _bamboo(x, z) {
    const r = this.rand;
    this.solidCircle(x, z, 0.9);
    if (this._model('tre', x, z)) return;
    for (let i = 0; i < 5; i++) {
      const ox = r(-0.6, 0.6), oz = r(-0.6, 0.6), h = r(4, 6);
      cyl(this.g, 0.07, 0.1, h, '#7fae3e', [x + ox, h / 2, z + oz]);
      ball(this.g, 0.55, '#5f9a3e', [x + ox + 0.2, h, z + oz], [1.3, 0.5, 1]);
    }
  }

  _dinh(pos) {
    const [x, z] = pos, g = this.g, w = 12, d = 6;
    this.solidBox(x, z, w + 0.6, d + 0.6);
    if (this._model('dinh', x, z + 0.6)) return;
    box(g, [w + 3, 0.6, d + 4], STONE, [x, 0.3, z + 0.6]);
    box(g, [5, 0.3, 1.6], '#b0aca0', [x, 0.15, z + d / 2 + 3.0]);
    box(g, [w, 3.2, d], '#8c3a26', [x, 2.2, z]);
    roof(g, w + 4.0, 2.3, d + 5.4, TILE_DARK, [x, 3.9, z + 0.6]);
    box(g, [w - 2.6, 0.9, d - 1.4], '#7a3020', [x, 5.2, z + 0.4]);
    roof(g, w - 1.2, 1.7, d + 0.6, TILE, [x, 5.6, z + 0.4]);
    box(g, [w - 1.0, 0.2, 0.34], '#3a2a22', [x, 7.3, z + 0.4]);
    for (const s of [-1, 1]) ball(g, 0.28, '#f2c94c', [x + (w / 2 - 0.7) * s, 7.4, z + 0.4], [1.6, 1, 1]);
    for (let i = 0; i < 5; i++) {
      cyl(g, 0.22, 0.26, 3.3, RED, [x - w / 2 + 0.4 + (w - 0.8) * i / 4, 2.25, z + d / 2 + 1.6]);
    }
    box(g, [2.2, 2.4, 0.1], '#3a2418', [x, 1.8, z + d / 2 + 0.04]);
    box(g, [3.6, 0.8, 0.12], '#2b1d12', [x, 3.35, z + d / 2 + 1.75]);
    label(g, 'ĐÌNH LÀNG', [x, 3.35, z + d / 2 + 1.9], 0.55, '#f2c94c');
    for (const s of [-1, 1]) {
      cyl(g, 0.3, 0.4, 1.2, '#84807a', [x + 4.2 * s, 0.6, z + d / 2 + 4.2]);
      ball(g, 0.3, '#f2c94c', [x + 4.2 * s, 1.4, z + d / 2 + 4.2], [1, 1, 1], { glow: true });
    }
  }

  _fence(a, b) {
    const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
    const cx = (a[0] + b[0]) / 2, cz = (a[1] + b[1]) / 2, alongZ = Math.abs(dz) > Math.abs(dx);
    box(this.g, alongZ ? [0.4, 1.5, len] : [len, 1.5, 0.4], '#e3c36a', [cx, 0.75, cz]);
    box(this.g, alongZ ? [0.65, 0.2, len] : [len, 0.2, 0.65], TILE_DARK, [cx, 1.58, cz]);
    this.solidBox(cx, cz, alongZ ? 0.5 : len, alongZ ? len : 0.5);
  }

  _phu(pos) {
    const [x, z] = pos, g = this.g, w = 10, d = 6;
    if (!this._model('phu', x, z)) {
      box(g, [w + 2, 0.5, d + 2], STONE, [x, 0.25, z]);
      box(g, [w, 3.4, d], '#e8b84a', [x, 2.2, z]);
      roof(g, w + 3.0, 2.6, d + 3.6, '#8a2f22', [x, 3.9, z]);
      box(g, [w + 3.2, 0.22, 0.34], '#3a2a22', [x, 6.5, z]);
      box(g, [2.4, 2.6, 0.1], '#7a1f1a', [x, 1.8, z + d / 2 + 0.04]);
      for (const s of [-1, 1]) {
        cyl(g, 0.24, 0.28, 3.4, RED, [x + 2.0 * s, 2.2, z + d / 2 + 0.5]);
        box(g, [1.4, 1.1, 0.1], '#5a3a22', [x + 3.6 * s, 2.4, z + d / 2 + 0.04]);
      }
    }
    this.solidBox(x, z, w + 0.6, d + 0.6);
    // Tường rào, chừa cổng phía nam
    const x0 = x - 8, x1 = x + 8, z0 = z - 5.5, z1 = z + 9.5;
    this._fence([x0, z0], [x1, z0]);
    this._fence([x0, z0], [x0, z1]);
    this._fence([x1, z0], [x1, z1]);
    this._fence([x0, z1], [x - 2.2, z1]);
    this._fence([x + 2.2, z1], [x1, z1]);
    for (const s of [-1, 1]) {
      box(g, [0.7, 3.0, 0.7], RED, [x + 2.2 * s, 1.5, z1]);
      roof(g, 1.5, 0.6, 1.5, TILE_DARK, [x + 2.2 * s, 3.0, z1]);
      const fx = x + 6.0 * s, fz = z1 - 1.5;
      cyl(g, 0.06, 0.08, 5.0, WOOD, [fx, 2.5, fz]);
      box(g, [1.4, 0.9, 0.05], '#d6312b', [fx + 0.75, 4.4, fz]);
      box(g, [0.5, 0.3, 0.06], '#f2c94c', [fx + 0.75, 4.4, fz]);
      const guard = new Bug('beetle', '#34507a', 'linh_gac');
      guard.group.position.set(x + 3.6 * s, 0, z1 + 1.0);
      g.add(guard.group);
      this.bugs.push(guard);
      this.solidCircle(x + 3.6 * s, z1 + 1.0, 0.7);
    }
    box(g, [1.2, 0.8, 1.2], WOOD, [x - 5, 0.4, z + 5.5]);
    const drum = cyl(g, 0.7, 0.7, 0.9, '#c0392b', [x - 5, 1.5, z + 5.5]);
    drum.rotation.x = Math.PI / 2;
    this.solidBox(x - 5, z + 5.5, 1.4, 1.4);
  }

  _truong(pos) {
    const [x, z] = pos, g = this.g;
    this._house(pos, 8, 5, 2.6, WALL, STRAW, 'truong');
    if (!Models.has('truong')) {
      box(g, [3.4, 0.8, 0.12], '#2b1d12', [x, 3.25, z + 3.3]);
      label(g, 'TRƯỜNG LÀNG', [x, 3.25, z + 3.45], 0.5, '#f2c94c');
    }
    for (let i = 0; i < 4; i++) {
      const px = x - 3 + (i % 2) * 6, pz = z + 4.8 + Math.floor(i / 2) * 1.6;
      box(g, [1.3, 0.1, 0.7], '#96643c', [px, 0.5, pz]);
      box(g, [0.1, 0.5, 0.6], WOOD, [px - 0.5, 0.25, pz]);
      box(g, [0.1, 0.5, 0.6], WOOD, [px + 0.5, 0.25, pz]);
      box(g, [0.4, 0.04, 0.3], '#ffffff', [px, 0.57, pz]);
    }
    this._bamboo(x - 7, z + 1);
    this._bamboo(x + 7, z - 1);
  }

  _stall(x, z, cloth, goods) {
    const g = this.g;
    this.solidBox(x, z, 2.8, 1.6);
    if (this._model('sap_cho', x, z)) return;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const h = sz < 0 ? 2.4 : 2.0;
      cyl(g, 0.07, 0.07, h, WOOD, [x + 1.3 * sx, h / 2, z + sz]);
    }
    const top = box(g, [3.2, 0.08, 2.6], cloth, [x, 2.25, z]);
    top.rotation.x = 0.16;
    const stripe = box(g, [3.22, 0.09, 0.5], '#ffffff', [x, 2.26, z]);
    stripe.rotation.x = 0.16;
    box(g, [2.6, 0.8, 1.2], '#96643c', [x, 0.4, z]);
    for (let i = 0; i < 5; i++) ball(g, 0.2, i % 2 ? '#fff0b0' : goods, [x - 0.9 + i * 0.45, 0.95, z + this.rand(-0.3, 0.3)]);
  }

  _cho(pos) {
    const [x, z] = pos, g = this.g;
    cyl(g, 8.5, 8.5, 0.05, '#e6d2a4', [x, 0.045, z], { flat: true });
    this._stall(x - 5, z - 2.5, '#d6453a', '#f08a3c');
    this._stall(x + 5, z - 2.5, '#3f7fc4', '#8fd07a');
    this._stall(x - 5, z + 3.5, '#e8b83a', '#d6453a');
    this._stall(x + 5, z + 3.5, '#4fa86a', '#f2d24a');
    const fruit = ['#d6453a', '#f2d24a', '#8fd07a', '#f08a3c'];
    for (let i = 0; i < 4; i++) {
      cyl(g, 0.45, 0.3, 0.3, '#c9a86a', [x - 1.5 + i, 0.15, z + 5.8]);
      ball(g, 0.36, fruit[i], [x - 1.5 + i, 0.3, z + 5.8], [1, 0.5, 1]);
    }
    this._lantern(x - 8, z - 5);
    this._lantern(x + 7.4, z - 5);
  }

  _ben() {
    const [cx, cz] = Data.POND, g = this.g, r = this.rand;
    cyl(g, 9.2, 9.2, 0.04, '#e0cf9a', [cx, 0.03, cz], { flat: true });
    this.water = cyl(g, 8.2, 8.2, 0.05, '#4f9fcc', [cx, 0.06, cz], { flat: true, opacity: 0.9 });
    this.solidCircle(cx, cz, 7.9);
    for (let i = 0; i < 9; i++) {
      const a = i * Math.PI * 2 / 9 + 0.4, rad = r(2, 6.5);
      const px = cx + Math.cos(a) * rad, pz = cz + Math.sin(a) * rad;
      cyl(g, 0.7, 0.7, 0.04, '#4f9e45', [px, 0.11, pz], { flat: true });
      if (i % 3 === 0) ball(g, 0.28, '#f5a6c8', [px, 0.3, pz], [1, 0.8, 1]);
    }
    const pier = box(g, [1.6, 0.16, 6.0], '#96643c', [21.6, 0.3, 15.2]);
    pier.rotation.y = -0.85;
    for (let i = 0; i < 3; i++) cyl(g, 0.1, 0.1, 1.0, WOOD, [20 + i * 1.5, 0.4, 13.3 + i * 1.4]);
    const boat = ball(g, 1.0, '#7a4a2a', [cx - 2.5, 0.25, cz - 1.5], [0.7, 0.35, 1.9]);
    boat.rotation.y = 0.6;
    this._lantern(16.5, 14.5);
    this._tree(34, 12, 1.1);
    this._bamboo(18, 24);
  }

  _paddies() {
    const g = this.g;
    const rice = new THREE.InstancedMesh(new THREE.ConeGeometry(0.14, 0.6, 5), mat('#ffffff'), 150);
    const m = new THREE.Matrix4();
    let n = 0;
    for (let row = 0; row < 3; row++) for (let col = 0; col < 2; col++) {
      const px = -35 + col * 7.5, pz = 6 + row * 7.5;
      box(g, [6.6, 0.08, 6.6], '#9cc7b0', [px, 0.04, pz], { flat: true });
      box(g, [7.2, 0.14, 0.3], '#8a6f45', [px, 0.07, pz + 3.45]);
      box(g, [0.3, 0.14, 7.2], '#8a6f45', [px + 3.45, 0.07, pz]);
      for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
        m.makeTranslation(px - 2.6 + i * 1.3, 0.34, pz - 2.6 + j * 1.3);
        rice.setMatrixAt(n, m);
        rice.setColorAt(n, new THREE.Color((i + j) % 2 ? '#a8b83e' : '#c9c04a'));
        n++;
      }
    }
    g.add(rice);
  }

  _plaza() {
    const g = this.g, r = this.rand;
    cyl(g, 5.5, 5.5, 0.05, '#e6d2a4', [0, 0.05, 0], { flat: true });
    // Cây đa đầu làng
    const tx = 7.5, tz = 5;
    if (!this._model('cay_da', tx, tz)) {
      cyl(g, 0.8, 1.2, 3.2, '#6b4a2a', [tx, 1.6, tz]);
      ball(g, 3.4, '#3f8a3a', [tx, 5.2, tz]);
      ball(g, 2.4, '#4f9e45', [tx + 2.2, 5.8, tz + 0.8]);
      ball(g, 2.2, '#62b254', [tx - 2.0, 6.0, tz - 0.6]);
      for (let i = 0; i < 5; i++) cyl(g, 0.04, 0.04, 2.6, '#5a3d22', [tx + r(-2.4, 2.4), 2.6, tz + r(-1.6, 1.6)]);
    }
    this.solidCircle(tx, tz, 1.3);
    // Giếng làng
    const wx = -6, wz = -2.5;
    if (!this._model('gieng', wx, wz)) {
      cyl(g, 1.0, 1.1, 0.9, STONE, [wx, 0.45, wz]);
      cyl(g, 0.8, 0.8, 0.06, '#3f7fb0', [wx, 0.88, wz], { flat: true });
      for (const s of [-1, 1]) cyl(g, 0.07, 0.07, 2.2, WOOD, [wx + s, 1.1, wz]);
      roof(g, 2.8, 0.7, 1.8, STRAW, [wx, 2.2, wz]);
    }
    this.solidCircle(wx, wz, 1.2);
    for (const [x, z] of [[4, -4.2], [-4, 4.2], [10, -8.2], [-10, -8.2], [-18, -8.2], [18, -8.2], [20, 1.6], [32, 1.6]]) this._lantern(x, z);
  }

  _gate() {
    const [x, z] = Data.GATE, g = this.g;
    for (const s of [-1, 1]) {
      box(g, [1.0, 4.4, 1.0], RED, [x, 2.2, z + 2.4 * s]);
      this.solidBox(x, z + 2.4 * s, 1.0, 1.0);
    }
    const top = roof(g, 7.6, 1.1, 2.4, TILE_DARK, [x, 4.4, z]);
    top.rotation.y = Math.PI / 2;
    this.gateDoors = new THREE.Group();
    g.add(this.gateDoors);
    box(this.gateDoors, [0.3, 3.4, 3.8], '#7a1f1a', [x, 1.7, z]);
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) ball(this.gateDoors, 0.12, '#f2c94c', [x - 0.18, 1.0 + i * 0.9, z + 0.5 * s]);
    this.solidBox(x, z, 1.0, 3.8, 'gate');
    label(g, Data.NEXT_TRAN, [x - 1, 6.4, z], 0.9, '#fff1c9');
  }

  _secret() {
    const [x, z] = Data.CHEST, g = this.g, r = this.rand;
    for (let i = 0; i < 6; i++) {
      const a = Math.PI + i * Math.PI / 5;
      const px = x + Math.cos(a) * 2.6, pz = z - Math.sin(a) * 1.6 - 0.6;
      ball(g, r(0.7, 1.2), i % 2 ? '#8a867c' : STONE, [px, 0.4, pz], [1, 0.8, 1]);
      this.solidCircle(px, pz, 0.7);
    }
    box(g, [1.2, 0.7, 0.8], WOOD, [x, 0.35, z]);
    box(g, [1.24, 0.12, 0.84], '#f2c94c', [x, 0.45, z]);
    this.chestLid = new THREE.Group();
    this.chestLid.position.set(x, 0.7, z - 0.4);
    g.add(this.chestLid);
    box(this.chestLid, [1.2, 0.3, 0.8], '#8a5a36', [0, 0.15, 0.4]);
    ball(this.chestLid, 0.1, '#f2c94c', [0, 0.1, 0.82]);
    this.solidBox(x, z, 1.2, 0.8);
    this._tree(x - 5, z, 1.2);
    this._tree(x + 5, z - 1, 1.3);
  }

  // Hang của Mèn: ụ đất có cửa hang quay về phía bắc (phía làng).
  _hang() {
    const [x, z] = Data.HANG_MEN, g = this.g;
    ball(g, 2.4, '#8a6f45', [x, 0, z + 1.6], [1.25, 0.85, 1]);
    ball(g, 1.5, '#7fae55', [x + 0.4, 1.3, z + 1.9], [1.3, 0.5, 1]);
    ball(g, 0.95, '#2a1a10', [x, 0.5, z - 0.35], [1, 1.1, 0.5]);
    cyl(g, 1.6, 1.6, 0.04, '#b89a66', [x, 0.03, z - 1.6], { flat: true });
    for (const s of [-1, 1]) ball(g, 0.4, STONE, [x + 1.5 * s, 0.2, z - 0.9]);
    this.solidCircle(x, z + 1.6, 2.3);
  }

  // Cây viền, không cản đường (ranh giới do Data.AREAS giữ).
  _plant(x, z, r) {
    const greens = ['#3f8a3a', '#4f9e45', '#468f3e'];
    const s = r(1.0, 1.5);
    if (this._model('cay', x, z, 5.0 * s)) return;
    cyl(this.g, 0.25 * s, 0.35 * s, 2.0 * s, '#6b4a2a', [x, s, z]);
    ball(this.g, 1.6 * s, greens[Math.floor(r(0, 3))], [x, 3.0 * s, z]);
  }

  // Bãi Cỏ Hoang: vùng rộng phía nam làng, có Rừng Nấm, Đầm Lau và Hang Nhện Chúa.
  _wild() {
    const g = this.g, r = rng(77), A = Data.WILD, L = Data.LOCATIONS;
    const cx = (A.x0 + A.x1) / 2, cz = (A.z0 + A.z1) / 2;
    box(g, [A.x1 - A.x0 + 14, 0.02, A.z1 - A.z0 + 10], '#74a851', [cx, 0.011, cz + 1], { flat: true });
    // Cổng nam
    const [gx, gz] = Data.SOUTH_GATE;
    for (const s of [-1, 1]) {
      box(g, [0.9, 3.6, 0.9], RED, [gx + 3.6 * s, 1.8, gz]);
      this.solidBox(gx + 3.6 * s, gz, 0.9, 0.9);
    }
    roof(g, 9.4, 1.0, 2.2, TILE_DARK, [gx, 3.6, gz]);
    label(g, 'Cổng nam · ra Bãi Cỏ Hoang', [gx, 5.6, gz], 0.7, '#ffd9a0');
    for (const [a, b] of Data.WILD_PATHS) this._path(a, b, 2.2);

    const spots = [...Data.CAMPS.map((c) => c.pos), L.bai_co.pos, L.rung_nam.pos, L.dam_lau.pos, L.hang_nhen.pos, Data.BOSS_POS];
    const free = (x, z, m) => !spots.some((p) => Math.hypot(x - p[0], z - p[1]) < m + 5)
      && !Data.WILD_PATHS.some(([a, b]) => segDist(x, z, a, b) < m + 1.8) && Math.hypot(x - Data.BOSS_POS[0], z - Data.BOSS_POS[1]) > 13;

    // Cỏ cao
    const grass = new THREE.InstancedMesh(new THREE.ConeGeometry(0.16, 1.0, 5), mat('#4f8a36'), 1400);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    let n = 0;
    for (let i = 0; i < 1400; i++) {
      const x = r(A.x0, A.x1), z = r(A.z0, A.z1), s = r(0.7, 1.6);
      if (Data.WILD_PATHS.some(([a, b]) => segDist(x, z, a, b) < 1.4)) continue;
      m.compose(v.set(x, 0.5 * s, z), q, sc.set(1, s, 1));
      grass.setMatrixAt(n++, m);
    }
    grass.count = n;
    g.add(grass);

    // Đá và cây rải rác
    for (let i = 0; i < 46; i++) {
      const x = r(A.x0 + 3, A.x1 - 3), z = r(A.z0 + 3, A.z1 - 3), s = r(0.8, 1.9);
      if (!free(x, z, s)) continue;
      ball(g, s, i % 2 ? '#8a867c' : STONE, [x, s * 0.3, z], [1, 0.7, r(0.8, 1.2)]);
      this.solidCircle(x, z, s * 0.85);
    }
    for (let i = 0; i < 60; i++) {
      const x = r(A.x0 + 3, A.x1 - 3), z = r(A.z0 + 3, A.z1 - 3);
      if (free(x, z, 1) && Math.hypot(x - L.dam_lau.pos[0], z - L.dam_lau.pos[1]) > 22) this._tree(x, z, r(0.9, 1.5));
    }

    // Rừng Nấm
    const caps = ['#d6453a', '#e8843a', '#c95a8a', '#e3b53a'];
    for (let i = 0; i < 34; i++) {
      const a = r(0, 6.283), d = r(4, 30), s = r(0.8, 2.0);
      const x = L.rung_nam.pos[0] + Math.cos(a) * d, z = L.rung_nam.pos[1] + Math.sin(a) * d * 0.8;
      if (x < A.x0 + 2 || z < A.z0 + 2 || z > A.z1 - 2 || !free(x, z, 0.6)) continue;
      cyl(g, 0.28 * s, 0.4 * s, 1.7 * s, '#f1e6cf', [x, 0.85 * s, z]);
      ball(g, 1.25 * s, caps[i % 4], [x, 1.65 * s, z], [1, 0.55, 1]);
      for (let k = 0; k < 4; k++) {
        const b = k * 1.57 + i;
        ball(g, 0.2 * s, '#fff6e0', [x + Math.cos(b) * 0.7 * s, 1.95 * s, z + Math.sin(b) * 0.7 * s], [1, 0.5, 1]);
      }
      this.solidCircle(x, z, 0.5 * s);
    }

    // Đầm Lau
    this.pools = [];
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + 0.3, d = i ? r(9, 20) : 0, rad = i ? r(3, 5.5) : 6;
      const x = L.dam_lau.pos[0] + Math.cos(a) * d, z = L.dam_lau.pos[1] + 6 + Math.sin(a) * d;
      cyl(g, rad + 0.7, rad + 0.7, 0.03, '#b9c08a', [x, 0.02 + i * 0.001, z], { flat: true });
      cyl(g, rad, rad, 0.04, '#5aa7c8', [x, 0.04 + i * 0.001, z], { flat: true, opacity: 0.85 });
      this.pools.push([x, z, rad]);
      for (let k = 0; k < 9; k++) {
        const b = r(0, 6.283), h = r(1.6, 3.0);
        const rx = x + Math.cos(b) * (rad + r(0.2, 1.2)), rz = z + Math.sin(b) * (rad + r(0.2, 1.2));
        cyl(g, 0.035, 0.05, h, '#8fae4e', [rx, h / 2, rz]);
        cyl(g, 0.09, 0.09, 0.5, '#7a5230', [rx, h, rz]);
      }
    }

    // Hang Nhện Chúa: vách đá hình cung, mạng nhện trên nền, kén tơ
    const [bx, bz] = Data.BOSS_POS;
    for (let i = 0; i <= 12; i++) {
      const a = -0.25 + (Math.PI + 0.5) * i / 12, s = r(2.6, 4.2);
      const x = bx + Math.cos(a) * 14, z = bz + Math.sin(a) * 9.5;
      ball(g, s, i % 2 ? '#6f6b66' : '#5e5a58', [x, s * 0.45, z], [1, 1.1, 1]);
      if (z < A.z1 - 0.5) this.solidCircle(x, Math.min(z, A.z1), s * 0.8);
    }
    cyl(g, 10.5, 10.5, 0.03, '#8d8a80', [bx, 0.03, bz], { flat: true });
    const web = (a, b) => { const t = limb(g, a, b, 0.035, '#f4f4f0'); t.castShadow = false; };
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5;
      web([bx, 0.08, bz], [bx + Math.cos(a) * 9.5, 0.08, bz + Math.sin(a) * 9.5]);
      for (const rad of [3.2, 6.2, 9.2]) {
        const a2 = a + Math.PI / 5;
        web([bx + Math.cos(a) * rad, 0.08, bz + Math.sin(a) * rad], [bx + Math.cos(a2) * rad, 0.08, bz + Math.sin(a2) * rad]);
      }
    }
    for (const [ox, oz] of [[-8, 3], [8.5, 2], [-6, 6.5], [6, 7]]) {
      ball(g, 0.7, '#f4f4f0', [bx + ox, 0.9, bz + oz], [0.8, 1.3, 0.8]);
      this.solidCircle(bx + ox, bz + oz, 0.6);
    }

    // Cây viền quanh vùng hoang
    for (let x = A.x0 - 3; x <= A.x1 + 3; x += 5) {
      this._plant(x, A.z1 + 3 + r(-0.8, 0.8), r);
      if (Math.abs(x) > Data.WORLD.x + 4) this._plant(x, A.z0 - 3 + r(-0.8, 0.8), r);
    }
    for (let z = A.z0; z <= A.z1; z += 5) {
      this._plant(A.x0 - 3 + r(-0.8, 0.8), z, r);
      this._plant(A.x1 + 3 + r(-0.8, 0.8), z, r);
    }
  }

  _border() {
    const w = Data.WORLD, r = this.rand;
    const plant = (x, z) => this._plant(x, z, r);
    for (let x = -w.x - 2; x <= w.x + 2; x += 4.5) {
      plant(x, -w.z - 2.5 + r(-0.8, 0.8));
      if (Math.abs(x - Data.SOUTH_GATE[0]) > 5.5) plant(x, w.z + 2.5 + r(-0.8, 0.8));
    }
    for (let z = -w.z; z <= w.z; z += 4.5) {
      plant(-w.x - 2.5 + r(-0.8, 0.8), z);
      if (Math.abs(z) > 4) plant(w.x + 2.5 + r(-0.8, 0.8), z);
    }
    for (const [x, z] of [[-38, -4], [-16, -20], [15, -22], [37, -8], [4, 12], [-22, 25], [30, 5], [-36, -14]]) this._tree(x, z, r(0.9, 1.3));
  }
}

function segDist(x, z, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
}

// Vật nhặt: giọt sương hoặc hạt thóc, có cột sáng khi bị "gáy" soi.
export class Pickup {
  constructor(scene, id, kind, pos) {
    this.id = id;
    this.kind = kind;
    this.x = pos[0];
    this.z = pos[1];
    this.g = new THREE.Group();
    this.g.position.set(this.x, 0, this.z);
    scene.add(this.g);
    const model = Models.make(kind === 'dew' ? 'suong' : 'thoc');
    if (model) { model.position.y = 0.6; this.g.add(model); }
    this.mesh = model || (kind === 'dew')
      ? model || ball(this.g, 0.32, '#bfeaff', [0, 0.6, 0], [1, 1.2, 1], { glow: true, opacity: 0.9 })
      : ball(this.g, 0.3, '#e8c84a', [0, 0.6, 0], [0.6, 0.6, 1.3], { glow: true });
    this.beam = cyl(this.g, 0.12, 0.12, 14, '#fff2a0', [0, 7.5, 0], { glow: true, opacity: 0.5, flat: true });
    this.beam.visible = false;
    this.beamLeft = 0;
    this.t = Math.random() * 6;
  }

  reveal(seconds) { this.beamLeft = seconds; this.beam.visible = true; }

  update(dt) {
    this.t += dt;
    this.mesh.position.y = 0.6 + Math.sin(this.t * 3) * 0.12;
    this.mesh.rotation.y = this.t * 1.5;
    if (this.beamLeft > 0) {
      this.beamLeft -= dt;
      this.beam.visible = this.beamLeft > 0;
    }
  }

  remove() { this.g.parent.remove(this.g); }
}

export function makeJar(scene, pos) {
  const g = new THREE.Group();
  g.position.set(pos[0], 0, pos[1]);
  scene.add(g);
  const model = Models.make('chum');
  if (model) { g.add(model); return g; }
  const c = '#9a5a3a';
  cyl(g, 0.32, 0.22, 0.25, '#8a5034', [0, 0.12, 0]);
  ball(g, 0.48, c, [0, 0.6, 0], [1, 1.05, 1]);
  cyl(g, 0.3, 0.26, 0.16, '#aa6a48', [0, 1.08, 0]);
  cyl(g, 0.22, 0.22, 0.02, '#3a2418', [0, 1.17, 0]);
  return g;
}
