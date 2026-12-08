// Mô hình côn trùng: dùng model .glb nếu ô (slot) có, không thì dựng từ khối cơ bản. Mặt quay về +Z.
// kind: cricket, ant, mantis, butterfly, cicada, strider, beetle
import * as THREE from 'three';
import { box, ball, cyl, limb, mat } from './builder.js';
import * as Models from './models.js';

const shade = (color, k) => '#' + new THREE.Color(color).multiplyScalar(k).getHexString();
const tint = (color, k) => '#' + new THREE.Color(color).lerp(new THREE.Color('#ffffff'), k).getHexString();

export class Bug {
  constructor(kind, color, slot) {
    this.kind = kind;
    this.slot = slot;
    this.arms = [];
    this.color = color;
    this.group = new THREE.Group();
    this.body = new THREE.Group();
    this.group.add(this.body);
    this.legs = [];
    this.wings = [];
    this.head = [0, 0.7, 0.72];
    this.headR = 0.34;
    this.costume = null;
    this.moving = false;
    this.t = Math.random() * 6;
    const model = slot && Models.make(slot);
    if (model) this._fromModel(model);
    else (this['_' + kind] || this._cricket).call(this);
  }

  _fromModel(model) {
    this.body.add(model);
    const { height, depth } = model.userData;
    this.headR = height * 0.2;
    this.head = [0, height * 0.8, depth * 0.2];
    const clips = Models.pickClips(model);
    if (!clips) return;
    this.mixer = new THREE.AnimationMixer(model);
    this.actions = { idle: clips.idle && this.mixer.clipAction(clips.idle), walk: this.mixer.clipAction(clips.walk) };
    this.current = null;
  }

  _animate(dt) {
    const next = this.moving ? this.actions.walk : this.actions.idle;
    if (next !== this.current) {
      if (this.current) this.current.fadeOut(0.2);
      if (next) next.reset().fadeIn(0.2).play();
      this.current = next;
    }
    this.mixer.update(dt);
  }

  update(dt) {
    if (this.mixer) { this._animate(dt); return; }
    this.t += dt * (this.moving ? 12 : 2.5);
    this.body.position.y = Math.abs(Math.sin(this.t)) * (this.moving ? 0.07 : 0.03);
    this.legs.forEach((leg, i) => { leg.rotation.x = this.moving ? Math.sin(this.t + i * Math.PI) * 0.55 : 0; });
    this.arms.forEach((arm, i) => { arm.rotation.x = this.moving ? Math.sin(this.t + (i + 1) * Math.PI) * 0.6 : Math.sin(this.t * 0.6) * 0.05; });
    const folk = this.arms.length > 0;
    this.wings.forEach((w, i) => {
      const flap = Math.sin(this.t * 1.6);
      if (folk) w.rotation.y = (i % 2 ? 1 : -1) * (0.25 + flap * 0.25);
      else w.rotation.z = (i % 2 ? -1 : 1) * (0.35 + flap * 0.3);
    });
  }

  setCostume(id) {
    if (this.costume) { this.body.remove(this.costume); this.costume = null; }
    if (!id) return;
    const g = new THREE.Group();
    this.body.add(g);
    this.costume = g;
    const [hx, hy, hz] = this.head;
    const top = [hx, hy + this.headR * 0.85, hz];
    if (id === 'non_la') {
      cyl(g, 0, 0.64, 0.36, '#e2c98a', [top[0], top[1] + 0.12, top[2]]);
      cyl(g, 0.62, 0.64, 0.03, '#c9ad6a', [top[0], top[1] - 0.05, top[2]]);
    } else if (id === 'khan_do') {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.08, 10, 20), mat('#d6312b'));
      ring.rotation.x = Math.PI / 2;
      ring.position.set(hx, hy - this.headR * 0.85, hz);
      ring.castShadow = true;
      g.add(ring);
      box(g, [0.14, 0.4, 0.05], '#d6312b', [hx + 0.15, hy - this.headR * 0.85 - 0.22, hz + 0.26]);
    } else if (id === 'mu_trang') {
      this._quanHat(g, top);
    }
  }

  _quanHat(parent, top) {
    const c = '#23232b';
    const [x, y, z] = top;
    box(parent, [0.46, 0.2, 0.42], c, [x, y + 0.06, z]);
    box(parent, [0.3, 0.24, 0.2], c, [x, y + 0.26, z - 0.1]);
    box(parent, [0.5, 0.05, 0.14], c, [x + 0.45, y + 0.1, z - 0.12]);
    box(parent, [0.5, 0.05, 0.14], c, [x - 0.45, y + 0.1, z - 0.12]);
    ball(parent, 0.05, '#f2c94c', [x, y + 0.1, z + 0.22]);
  }

  _leg(hip, foot, r, c) {
    const pivot = new THREE.Group();
    pivot.position.set(...hip);
    this.body.add(pivot);
    const end = [foot[0] - hip[0], foot[1] - hip[1], foot[2] - hip[2]];
    const knee = [end[0] * 0.5, end[1] * 0.5 + 0.25, end[2] * 0.5];
    limb(pivot, [0, 0, 0], knee, r, c);
    limb(pivot, knee, end, r * 0.8, c);
    this.legs.push(pivot);
  }

  _eyes(center, spread, r) {
    for (const side of [-1, 1]) {
      const p = [center[0] + spread * side, center[1] + 0.06, center[2]];
      ball(this.body, r, '#ffffff', p);
      ball(this.body, r * 0.55, '#1a1208', [p[0], p[1], p[2] + r * 0.6]);
    }
  }

  _sixLegs(c, y, spread, zFrom, zTo) {
    for (let i = 0; i < 3; i++) {
      const z = zFrom + (zTo - zFrom) * i / 2;
      for (const side of [-1, 1]) this._leg([0.22 * side, y, z], [spread * side, 0, z + 0.12], 0.045, c);
    }
  }

  // Dáng nhân hoá: đứng hai chân, có tay, mặc áo. Trả về các số đo để gắn thêm chi tiết.
  _folk(o) {
    const b = this.body, skin = o.skin, out = o.outfit, dark = shade(out, 0.6);
    const L = o.leg ?? 0.55, T = o.torso ?? 0.7, w = o.width ?? 0.34, hr = o.headR ?? 0.37, lr = o.legR ?? 0.09;
    for (const s of [-1, 1]) {
      const hip = new THREE.Group();
      hip.position.set(0.15 * s, L, 0);
      b.add(hip);
      cyl(hip, lr, lr * 0.8, L, o.pants ?? dark, [0, -L / 2, 0]);
      ball(hip, lr * 1.25, o.shoe ?? '#3a2a1c', [0, -L + 0.07, 0.05], [1, 0.6, 1.5]);
      this.legs.push(hip);
      const sh = new THREE.Group();
      sh.position.set((w + 0.03) * s, L + T - 0.1, 0);
      sh.rotation.z = 0.2 * s;
      b.add(sh);
      cyl(sh, 0.075, 0.06, T * 0.72, o.sleeve ?? out, [0, -T * 0.36, 0]);
      ball(sh, 0.085, skin, [0, -T * 0.76, 0]);
      this.arms.push(sh);
    }
    cyl(b, w * 0.78, w * (o.flare ?? 1), T, out, [0, L + T / 2, 0]);
    cyl(b, w * 0.95, w * 0.95, 0.08, o.belt ?? dark, [0, L + T * 0.42, 0]);
    this.headR = hr;
    this.head = [0, L + T + hr * 0.78, 0.02];
    const [hx, hy, hz] = this.head;
    ball(b, hr, skin, this.head, o.headScale ?? [1, 0.95, 0.95]);
    this._eyes([hx, hy, hz + hr * 0.8], hr * (o.eyeSpread ?? 0.42), hr * (o.eye ?? 0.22));
    ball(b, hr * 0.12, '#5a2a1c', [hx, hy - hr * 0.42, hz + hr * 0.86], [1.8, 0.6, 1]);
    const an = o.antenna ?? 0.6;
    if (an) for (const s of [-1, 1]) {
      const mid = [hx + hr * 0.5 * s, hy + hr + an * 0.6, hz + 0.1];
      limb(b, [hx + hr * 0.3 * s, hy + hr * 0.8, hz], mid, 0.022, o.antennaColor ?? shade(skin, 0.6));
      limb(b, mid, [hx + hr * 0.9 * s, hy + hr + an * 0.75, hz - an * 0.5], 0.016, o.antennaColor ?? shade(skin, 0.6));
    }
    return { L, T, w, hr, hx, hy, hz, back: -w * 0.8, shoulder: L + T - 0.1 };
  }

  // Đôi cánh sau lưng, vẫy nhẹ. big: cánh bướm.
  _backWings(m, color, size, opacity = 1) {
    for (const s of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(0.06 * s, m.shoulder, m.back);
      this.body.add(pivot);
      ball(pivot, size, color, [size * 0.7 * s, 0.1, -0.08], [1, 1.25, 0.07], { opacity });
      ball(pivot, size * 0.7, tint(color, 0.3), [size * 0.55 * s, -size * 0.9, -0.1], [1, 1.1, 0.07], { opacity });
      this.wings.push(pivot);
    }
  }

  _cricket() {
    const c = this.color, choat = this.slot === 'de_choat';
    const m = this._folk(choat
      ? { skin: c, outfit: '#8f8a6a', width: 0.27, legR: 0.07, antenna: 0.45 }
      : { skin: c, outfit: '#c2452d', pants: '#3a2a1c', belt: '#f2c94c', legR: 0.11, antenna: 0.9 });
    const b = this.body;
    // Cánh dế khoác sau lưng như áo choàng; Choắt cánh ngắn củn
    const len = choat ? 0.45 : 0.95;
    for (const s of [-1, 1]) ball(b, 0.3, shade(c, 0.7), [0.13 * s, m.shoulder - len * 0.45, m.back - 0.05], [0.75, len / 0.3 * 0.5, 0.25]);
    if (choat) {
      this.body.rotation.x = 0.12;
      box(b, [0.16, 0.14, 0.02], '#6a654a', [0.08, m.L + 0.3, m.w * 0.9]);
    } else {
      // Khăn đầu rìu đỏ
      const band = new THREE.Mesh(new THREE.TorusGeometry(m.hr * 0.93, 0.06, 8, 20), mat('#d6312b'));
      band.rotation.x = Math.PI / 2 - 0.25;
      band.position.set(m.hx, m.hy + m.hr * 0.42, m.hz);
      b.add(band);
      box(b, [0.1, 0.3, 0.04], '#d6312b', [m.hx + m.hr * 0.8, m.hy + 0.1, m.hz - m.hr * 0.5]);
    }
  }

  _ant() {
    const c = this.color;
    const m = this._folk({ skin: c, outfit: '#5a4334', width: 0.36, flare: 1.25, torso: 0.8, leg: 0.4, antenna: 0.35 });
    const b = this.body;
    const beard = cyl(b, 0.16, 0, 0.5, '#f2f2ea', [m.hx, m.hy - m.hr * 0.95, m.hz + m.hr * 0.55]);
    beard.rotation.x = 0.25;
    for (const s of [-1, 1]) box(b, [0.16, 0.05, 0.05], '#f2f2ea', [m.hx + m.hr * 0.42 * s, m.hy + m.hr * 0.42, m.hz + m.hr * 0.8]);
    limb(b, [0.62, 0, 0.3], [0.56, 1.9, 0.3], 0.035, '#7a5a30');
    ball(b, 0.09, '#7a5a30', [0.56, 1.95, 0.3]);
  }

  _mantis() {
    const c = this.color;
    const m = this._folk({ skin: c, outfit: '#b02a1e', belt: '#f2c94c', leg: 0.75, torso: 1.05, width: 0.36, flare: 1.2, headR: 0.32,
      headScale: [1.35, 0.85, 0.9], eyeSpread: 0.75, eye: 0.34, antenna: 0.5 });
    const b = this.body;
    // Song đao: hai càng gập trước ngực
    for (const s of [-1, 1]) {
      limb(b, [0.36 * s, m.shoulder - 0.25, 0.1], [0.5 * s, m.shoulder - 0.55, 0.6], 0.07, c);
      limb(b, [0.5 * s, m.shoulder - 0.55, 0.6], [0.4 * s, m.shoulder + 0.2, 0.8], 0.05, shade(c, 0.65));
    }
    box(b, [0.3, 0.3, 0.03], '#f2c94c', [0, m.L + m.T * 0.7, m.w * 0.85]);
    this._quanHat(b, [m.hx, m.hy + m.hr * 0.7, m.hz]);
  }

  _butterfly() {
    const c = this.color;
    const m = this._folk({ skin: '#f3d2b8', outfit: c, pants: shade(c, 0.75), flare: 1.3, width: 0.3, antenna: 0.4, antennaColor: '#3a2a2a' });
    const b = this.body;
    this._backWings(m, c, 0.62);
    ball(b, m.hr * 1.03, '#3a2a2a', [m.hx, m.hy + m.hr * 0.12, m.hz - m.hr * 0.12], [1, 0.95, 0.95]);
    ball(b, 0.16, '#3a2a2a', [m.hx, m.hy + m.hr * 1.05, m.hz - 0.1]);
    for (const s of [-1, 1]) ball(b, 0.045, '#f2c94c', [m.hx + m.hr * 0.9 * s, m.hy + m.hr + 0.3, m.hz - 0.2]);
    box(b, [0.5, 0.3, 0.3], '#c9a86a', [0.5, m.L + 0.25, 0.15]);
  }

  _cicada() {
    const c = this.color;
    const m = this._folk({ skin: '#e2c9a0', outfit: c, flare: 1.2, torso: 0.8, leg: 0.45, antenna: 0 });
    const b = this.body;
    this._backWings(m, '#d9f2ff', 0.5, 0.45);
    for (const s of [-1, 1]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(m.hr * 0.3, 0.022, 8, 20), mat('#2b2b2b'));
      ring.position.set(m.hx + m.hr * 0.42 * s, m.hy + 0.02, m.hz + m.hr * 0.88);
      b.add(ring);
    }
    // Khăn xếp thầy đồ
    const turban = new THREE.Mesh(new THREE.TorusGeometry(m.hr * 0.82, 0.11, 8, 20), mat('#23232b'));
    turban.rotation.x = Math.PI / 2;
    turban.position.set(m.hx, m.hy + m.hr * 0.55, m.hz);
    b.add(turban);
    box(b, [0.34, 0.26, 0.05], '#f4ecd8', [-0.42, m.L + 0.35, 0.22]);
  }

  _strider() {
    const c = this.color;
    const m = this._folk({ skin: '#d9b990', outfit: c, leg: 0.95, legR: 0.06, torso: 0.65, width: 0.27, headR: 0.3, antenna: 0 });
    const b = this.body;
    cyl(b, 0, 0.6, 0.3, '#e2c98a', [m.hx, m.hy + m.hr * 0.95, m.hz]);
    limb(b, [-0.5, 0, 0.3], [-0.42, 2.5, 0.3], 0.03, '#7a5a30');
  }

  _stinkbug() {
    const b = this.body, c = this.color, dark = shade(c, 0.55);
    this.head = [0, 0.42, 0.62];
    this.headR = 0.2;
    const [hx, hy, hz] = this.head;
    ball(b, 0.55, c, [0, 0.5, -0.08], [1.05, 0.6, 1.2]);
    ball(b, 0.3, dark, [0, 0.62, -0.5], [1.2, 0.5, 1]);
    box(b, [0.9, 0.06, 0.06], dark, [0, 0.82, 0.12]);
    ball(b, this.headR, dark, this.head);
    this._eyes([hx, hy + 0.04, hz + 0.12], 0.12, 0.07);
    for (const s of [-1, 1]) limb(b, [hx + 0.08 * s, hy + 0.12, hz + 0.1], [hx + 0.3 * s, hy + 0.5, hz + 0.45], 0.02, dark);
    this._sixLegs(dark, 0.38, 0.72, -0.35, 0.3);
  }

  _spider() {
    const b = this.body, c = this.color, dark = shade(c, 0.55);
    this.head = [0, 0.58, 0.42];
    this.headR = 0.3;
    const [hx, hy, hz] = this.head;
    ball(b, 0.55, c, [0, 0.72, -0.55], [1, 0.9, 1.15]);
    ball(b, 0.2, tint(c, 0.35), [0, 1.08, -0.6], [1.4, 0.4, 1.4]);
    ball(b, this.headR, dark, this.head, [1.1, 0.85, 1]);
    for (const [ex, ey] of [[-0.14, 0.1], [0.14, 0.1], [-0.07, -0.02], [0.07, -0.02]]) ball(b, 0.055, '#ff4a3a', [hx + ex, hy + ey, hz + 0.27], [1, 1, 1], { glow: true });
    for (const s of [-1, 1]) {
      cyl(b, 0.05, 0, 0.26, '#f2f2ea', [hx + 0.1 * s, hy - 0.26, hz + 0.2]);
      for (let i = 0; i < 4; i++) {
        const z = -0.25 + i * 0.22;
        this._leg([0.22 * s, 0.55, z], [(1.0 + (i % 2) * 0.15) * s, 0, -0.75 + i * 0.6], 0.04, dark);
      }
    }
  }

  _wasp() {
    const b = this.body, c = this.color, dark = '#2b2418';
    this.head = [0, 1.25, 0.42];
    this.headR = 0.22;
    const [hx, hy, hz] = this.head;
    ball(b, 0.3, c, [0, 1.2, -0.1], [0.9, 0.9, 1.1]);
    ball(b, 0.34, c, [0, 1.12, -0.62], [0.85, 0.85, 1.5]);
    for (const z of [-0.45, -0.75]) ball(b, 0.33, dark, [0, 1.12, z], [0.9, 0.9, 0.22]);
    const sting = cyl(b, 0, 0.07, 0.36, dark, [0, 1.05, -1.22]);
    sting.rotation.x = -Math.PI / 2;
    ball(b, this.headR, dark, this.head);
    this._eyes([hx, hy + 0.02, hz + 0.13], 0.13, 0.08);
    for (const s of [-1, 1]) {
      limb(b, [hx + 0.07 * s, hy + 0.14, hz + 0.05], [hx + 0.24 * s, hy + 0.5, hz + 0.3], 0.016, dark);
      const pivot = new THREE.Group();
      pivot.position.set(0.1 * s, 1.42, -0.15);
      b.add(pivot);
      ball(pivot, 0.5, '#e8f6ff', [0.5 * s, 0.05, -0.15], [1, 0.05, 0.5], { opacity: 0.55 });
      this.wings.push(pivot);
      limb(b, [0.15 * s, 1.0, 0], [0.3 * s, 0.6, 0.15], 0.025, dark);
    }
  }

  _beetle() {
    const c = this.color;
    const m = this._folk({ skin: shade(c, 0.7), outfit: c, width: 0.42, torso: 0.75, leg: 0.5, legR: 0.11, antenna: 0.3 });
    const b = this.body;
    ball(b, 0.5, shade(c, 0.6), [0, m.L + m.T * 0.55, m.back - 0.05], [0.95, 1.05, 0.5]);
    ball(b, m.hr * 1.08, '#8a8f98', [m.hx, m.hy + m.hr * 0.25, m.hz - 0.03], [1, 0.75, 1]);
    limb(b, [0.62, 0, 0.3], [0.58, 2.5, 0.3], 0.035, '#7a5a30');
    cyl(b, 0, 0.09, 0.3, '#c9c9c9', [0.58, 2.62, 0.3]);
  }

  // Chị Cốc: dáng cao, cổ dài, mỏ nhọn, cánh khoác như áo tơi.
  _stork() {
    const m = this._folk({ skin: '#f4f4f0', outfit: '#e4e9ee', pants: '#e08a3a', shoe: '#e08a3a', leg: 1.0, legR: 0.05, torso: 0.9,
      width: 0.4, flare: 1.15, headR: 0.27, sleeve: '#8a94a0', antenna: 0 });
    const b = this.body;
    const beak = cyl(b, 0, 0.09, 0.75, '#e08a3a', [m.hx, m.hy - 0.03, m.hz + m.hr + 0.33]);
    beak.rotation.x = Math.PI / 2;
    ball(b, 0.2, '#8a94a0', [m.hx, m.hy + m.hr * 0.7, m.hz - 0.1], [1, 0.5, 1.2]);
    for (const s of [-1, 1]) ball(b, 0.5, '#8a94a0', [(m.w + 0.12) * s, m.L + m.T * 0.45, -0.1], [0.3, 1.15, 0.85]);
    ball(b, 0.3, '#59616c', [0, m.L + 0.15, m.back - 0.2], [0.8, 0.5, 1.4]);
  }
}
