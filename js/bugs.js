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
    this.wings.forEach((w, i) => { w.rotation.z = (i % 2 ? -1 : 1) * (0.35 + Math.sin(this.t * 1.6) * 0.3); });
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
      ring.position.set(hx, hy - 0.22, hz - 0.2);
      ring.castShadow = true;
      g.add(ring);
      box(g, [0.14, 0.4, 0.05], '#d6312b', [hx + 0.15, hy - 0.45, hz - 0.05]);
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

  _cricket() {
    const b = this.body, c = this.color, dark = shade(c, 0.6);
    const [hx, hy, hz] = this.head;
    ball(b, 0.5, c, [0, 0.56, -0.38], [0.82, 0.72, 1.35]);
    ball(b, 0.46, tint(c, 0.2), [0, 0.74, -0.42], [0.7, 0.3, 1.2]);
    ball(b, 0.4, shade(c, 0.88), [0, 0.62, 0.28]);
    ball(b, this.headR, c, this.head);
    this._eyes([hx, hy + 0.08, hz + 0.22], 0.17, 0.1);
    ball(b, 0.07, dark, [hx, hy - 0.14, hz + 0.3], [1.6, 0.6, 1]);
    for (const s of [-1, 1]) {
      limb(b, [hx + 0.12 * s, hy + 0.25, hz + 0.1], [hx + 0.42 * s, hy + 0.95, hz + 0.35], 0.025, dark);
      limb(b, [hx + 0.42 * s, hy + 0.95, hz + 0.35], [hx + 0.6 * s, hy + 1.05, hz - 0.3], 0.018, dark);
      // Càng sau to, đặc trưng của dế
      limb(b, [0.36 * s, 0.55, -0.25], [0.7 * s, 1.05, -0.75], 0.13, shade(c, 0.82));
      limb(b, [0.7 * s, 1.05, -0.75], [0.74 * s, 0.03, -1.0], 0.05, dark);
      this._leg([0.25 * s, 0.5, 0.35], [0.62 * s, 0, 0.55], 0.045, dark);
      this._leg([0.28 * s, 0.5, 0.05], [0.68 * s, 0, 0.1], 0.045, dark);
    }
  }

  _ant() {
    const b = this.body, c = this.color, dark = shade(c, 0.65);
    this.head = [0, 0.62, 0.62];
    this.headR = 0.28;
    const [hx, hy, hz] = this.head;
    ball(b, 0.42, c, [0, 0.5, -0.5], [0.85, 0.8, 1.15]);
    ball(b, 0.26, c, [0, 0.52, 0.08]);
    ball(b, this.headR, c, this.head);
    this._eyes([hx, hy + 0.05, hz + 0.18], 0.14, 0.08);
    cyl(b, 0.1, 0, 0.34, '#f2f2ea', [hx, hy - 0.3, hz + 0.16]);
    for (const s of [-1, 1]) limb(b, [hx + 0.1 * s, hy + 0.2, hz + 0.1], [hx + 0.3 * s, hy + 0.6, hz + 0.4], 0.022, dark);
    this._sixLegs(dark, 0.45, 0.6, -0.15, 0.3);
    limb(b, [0.62, 0, 0.5], [0.55, 1.15, 0.45], 0.035, '#7a5a30');
  }

  _mantis() {
    const b = this.body, c = this.color, dark = shade(c, 0.65);
    this.head = [0, 1.95, 0.55];
    this.headR = 0.26;
    const [hx, hy, hz] = this.head;
    ball(b, 0.42, c, [0, 0.6, -0.6], [0.75, 0.7, 1.7]);
    limb(b, [0, 0.6, 0], [0, 1.75, 0.45], 0.2, tint(c, 0.1));
    ball(b, this.headR, c, this.head, [1.35, 0.85, 0.9]);
    this._eyes([hx, hy + 0.02, hz + 0.14], 0.26, 0.11);
    for (const s of [-1, 1]) {
      limb(b, [0.2 * s, 1.5, 0.4], [0.45 * s, 1.1, 0.95], 0.09, c);
      limb(b, [0.45 * s, 1.1, 0.95], [0.38 * s, 1.65, 1.2], 0.07, dark);
      limb(b, [hx + 0.1 * s, hy + 0.15, hz + 0.05], [hx + 0.35 * s, hy + 0.7, hz + 0.1], 0.02, dark);
    }
    this._sixLegs(dark, 0.55, 0.7, -0.6, 0);
    this._quanHat(b, [hx, hy + this.headR * 0.8, hz]);
    cyl(b, 0.24, 0.24, 0.1, '#c0392b', [0, 1.05, 0.18]);
  }

  _butterfly() {
    const b = this.body, c = this.color, dark = '#3a2a2a';
    this.head = [0, 0.95, 0.42];
    this.headR = 0.22;
    const [hx, hy, hz] = this.head;
    ball(b, 0.2, dark, [0, 0.85, -0.1], [0.8, 0.8, 2.4]);
    ball(b, this.headR, '#55413f', this.head);
    this._eyes([hx, hy + 0.03, hz + 0.14], 0.12, 0.07);
    for (const s of [-1, 1]) {
      limb(b, [hx + 0.06 * s, hy + 0.15, hz + 0.05], [hx + 0.22 * s, hy + 0.6, hz + 0.3], 0.016, dark);
      ball(b, 0.04, '#f2c94c', [hx + 0.22 * s, hy + 0.62, hz + 0.3]);
      const pivot = new THREE.Group();
      pivot.position.set(0.08 * s, 0.9, -0.05);
      b.add(pivot);
      ball(pivot, 0.5, c, [0.55 * s, 0.1, 0.2], [1.1, 0.06, 0.85]);
      ball(pivot, 0.4, tint(c, 0.3), [0.45 * s, 0.08, -0.4], [0.95, 0.06, 0.8]);
      ball(pivot, 0.14, '#fff3c4', [0.6 * s, 0.14, 0.22], [1, 0.1, 1]);
      this.wings.push(pivot);
    }
    this._sixLegs(dark, 0.75, 0.3, -0.2, 0.2);
  }

  _cicada() {
    const b = this.body, c = this.color, dark = shade(c, 0.6);
    this.head = [0, 0.7, 0.6];
    this.headR = 0.32;
    const [hx, hy, hz] = this.head;
    ball(b, 0.5, c, [0, 0.6, -0.25], [0.95, 0.8, 1.5]);
    ball(b, this.headR, dark, this.head, [1.3, 0.9, 0.9]);
    this._eyes([hx, hy + 0.05, hz + 0.12], 0.3, 0.11);
    for (const s of [-1, 1]) {
      // Kính thầy đồ
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 8, 20), mat('#2b2b2b'));
      ring.position.set(hx + 0.3 * s, hy + 0.1, hz + 0.24);
      b.add(ring);
      ball(b, 0.5, '#d9f2ff', [0.3 * s, 0.82, -0.45], [0.55, 0.05, 1.5], { opacity: 0.45 });
    }
    cyl(b, 0.06, 0, 0.3, '#f2f2ea', [hx, hy - 0.3, hz + 0.18]);
    this._sixLegs(dark, 0.45, 0.62, -0.3, 0.3);
  }

  _strider() {
    const b = this.body, c = this.color, dark = shade(c, 0.65);
    this.head = [0, 1.0, 0.5];
    this.headR = 0.2;
    const [hx, hy, hz] = this.head;
    ball(b, 0.24, c, [0, 0.95, -0.1], [0.8, 0.7, 2.6]);
    ball(b, this.headR, tint(c, 0.12), this.head);
    this._eyes([hx, hy + 0.03, hz + 0.12], 0.12, 0.07);
    cyl(b, 0, 0.36, 0.2, '#e2c98a', [hx, hy + 0.28, hz]);
    for (const s of [-1, 1]) {
      this._leg([0.12 * s, 0.9, 0.2], [1.2 * s, 0, 0.9], 0.03, dark);
      this._leg([0.12 * s, 0.9, -0.3], [1.3 * s, 0, -0.9], 0.03, dark);
    }
    limb(b, [-0.5, 0, 0.6], [-0.4, 1.7, 0.5], 0.03, '#7a5a30');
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
    const b = this.body, c = this.color, dark = shade(c, 0.55);
    this.head = [0, 0.55, 0.6];
    this.headR = 0.24;
    const [hx, hy, hz] = this.head;
    ball(b, 0.55, c, [0, 0.6, -0.1], [1, 0.85, 1.2]);
    box(b, [0.03, 0.5, 1.0], dark, [0, 0.85, -0.1]);
    ball(b, this.headR, dark, this.head);
    this._eyes([hx, hy + 0.05, hz + 0.14], 0.13, 0.07);
    limb(b, [hx, hy + 0.1, hz + 0.15], [hx, hy + 0.5, hz + 0.5], 0.05, dark);
    this._sixLegs(dark, 0.4, 0.65, -0.3, 0.3);
    limb(b, [0.7, 0, 0.3], [0.65, 2.0, 0.3], 0.035, '#7a5a30');
    cyl(b, 0, 0.09, 0.3, '#c9c9c9', [0.65, 2.12, 0.3]);
  }
}
