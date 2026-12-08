// Chiến đấu: quái vùng hoang, trùm, giọt mật hồi sức. Dữ liệu ở Data.ENEMIES và Data.CAMPS.
import * as THREE from 'three';
import * as Data from './data.js';
import { Bug } from './bugs.js';
import { ball, label } from './builder.js';

const SLAM_RADIUS = 5;
const lerpAngle = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;

function sprite(color, w, h) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ color, depthTest: false, transparent: true }));
  s.scale.set(w, h, 1);
  s.renderOrder = 11;
  return s;
}

export class Combat {
  constructor(game) {
    this.game = game;
    this.enemies = [];
    this.orbs = [];
    this.rings = [];
    for (const camp of Data.CAMPS) {
      for (let i = 0; i < camp.n; i++) {
        const a = i / camp.n * 6.283 + camp.pos[0], r = camp.n > 1 ? 2.6 : 0;
        this._spawn(camp.type, camp.pos[0] + Math.cos(a) * r, camp.pos[1] + Math.sin(a) * r);
      }
    }
  }

  _spawn(type, x, z, temp = false) {
    const def = Data.ENEMIES[type];
    const bug = new Bug(def.kind, def.color, type);
    bug.group.scale.setScalar(def.scale);
    bug.group.rotation.y = Math.random() * 6.283;
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.add(bug.group);
    const w = def.boss ? 3.2 : 1.3;
    const back = sprite('#2a1708', w + 0.1, 0.24), fill = sprite('#e0463a', w, 0.15);
    back.position.y = fill.position.y = def.barY;
    fill.center.set(0, 0.5);
    fill.position.x = -w / 2;
    fill.renderOrder = 12;
    group.add(back, fill);
    if (def.boss) label(group, def.name, [0, def.barY + 0.55, 0], 0.6, '#ffb0c0');
    const e = { type, def, bug, group, back, fill, w, x, z, home: [x, z], hp: def.hp, state: 'idle', timer: 0, cd: 0, stun: 0, flash: 0, slamCd: 5, called: false, temp };
    if (def.boss) {
      e.zone = new THREE.Mesh(new THREE.CircleGeometry(SLAM_RADIUS, 40), new THREE.MeshBasicMaterial({ color: '#ff3a2a', transparent: true, opacity: 0.35, depthWrite: false }));
      e.zone.rotation.x = -Math.PI / 2;
      e.zone.position.y = 0.12;
      e.zone.visible = false;
      group.add(e.zone);
    }
    this.game.scene.add(group);
    this.enemies.push(e);
    this._bar(e);
    return e;
  }

  _bar(e) {
    const show = e.hp < e.def.hp || e.state === 'chase' || e.state === 'windup' || e.state === 'slam';
    e.back.visible = e.fill.visible = show;
    e.fill.scale.x = Math.max(0.001, e.w * e.hp / e.def.hp);
  }

  alive() { return this.enemies.filter((e) => e.state !== 'dead'); }

  // Trùm đang giao chiến, để HUD vẽ thanh máu lớn.
  activeBoss() { return this.enemies.find((e) => e.def.boss && (e.state === 'chase' || e.state === 'windup' || e.state === 'slam')) || null; }

  nearest(x, z, range) {
    let best = null, bd = range;
    for (const e of this.enemies) {
      if (e.state === 'dead') continue;
      const d = Math.hypot(e.x - x, e.z - z) - 0.5 * e.def.scale;
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }

  // Đòn đánh hình quạt trước mặt. Trả về số quái trúng.
  strike(x, z, fx, fz, range, amount) {
    let hits = 0;
    for (const e of this.alive()) {
      const dx = e.x - x, dz = e.z - z, d = Math.hypot(dx, dz) || 0.001, reach = range + 0.5 * e.def.scale;
      if (d > reach || (d > 1.2 && (dx * fx + dz * fz) / d < 0.2)) continue;
      const crit = Math.random() < 0.15;
      this.damage(e, Math.round(amount * (crit ? 2 : 1) * (0.9 + Math.random() * 0.2)), dx / d, dz / d, crit);
      hits++;
    }
    return hits;
  }

  // Đòn lan quanh một điểm, có thể làm choáng.
  blast(x, z, radius, amount, stun) {
    let hits = 0;
    for (const e of this.alive()) {
      const dx = e.x - x, dz = e.z - z, d = Math.hypot(dx, dz) || 0.001;
      if (d > radius + 0.5 * e.def.scale) continue;
      e.stun = Math.max(e.stun, e.def.boss ? stun * 0.4 : stun);
      this.damage(e, amount, dx / d, dz / d);
      hits++;
    }
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 40), new THREE.MeshBasicMaterial({ color: '#fff2a0', transparent: true, opacity: 0.8, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.15, z);
    this.game.scene.add(ring);
    this.rings.push({ mesh: ring, t: 0, radius });
    return hits;
  }

  damage(e, amount, kx = 0, kz = 0, crit = false) {
    if (e.state === 'dead') return;
    e.hp -= amount;
    e.flash = 0.12;
    if (e.state === 'idle' || e.state === 'return') e.state = 'chase';
    if (!e.def.boss) { e.x += kx * 0.7; e.z += kz * 0.7; }
    this.game.floatText(e.x, e.def.barY, e.z, (crit ? '★ ' : '') + amount, crit ? 'crit' : 'hit');
    if (e.hp <= 0) this._kill(e);
    else this._bar(e);
  }

  _kill(e) {
    e.state = 'dead';
    e.timer = e.def.respawn;
    e.group.visible = false;
    if (e.zone) e.zone.visible = false;
    this.game._shards(e.x, e.z, e.def.color);
    if (e.def.boss || Math.random() < 0.3) this.dropOrb(e.x, e.z);
    this.game.onKill(e);
  }

  _revive(e) {
    if (e.def.boss) {
      // Dọn nhện con được gọi ra ở lượt trước
      for (const t of this.enemies.filter((o) => o.temp)) this.game.scene.remove(t.group);
      this.enemies = this.enemies.filter((o) => !o.temp);
    }
    Object.assign(e, { x: e.home[0], z: e.home[1], hp: e.def.hp, state: 'idle', cd: 0, stun: 0, slamCd: 5, called: false });
    e.group.visible = true;
    this._bar(e);
  }

  dropOrb(x, z) {
    const mesh = ball(this.game.scene, 0.3, '#ffb62e', [x, 0.5, z], [1, 1.15, 1], { glow: true });
    this.orbs.push({ x, z, mesh, life: 25 });
  }

  // Mọi quái bỏ đuổi, về chỗ cũ (khi Mèn gục).
  reset() {
    for (const e of this.alive()) { if (e.state !== 'idle') e.state = 'return'; if (e.zone) e.zone.visible = false; }
  }

  update(dt) {
    const g = this.game, p = g.player;
    for (const e of this.enemies) {
      if (e.state === 'dead') {
        e.timer -= dt;
        if (e.timer <= 0 && !e.temp && Math.hypot(p.x - e.home[0], p.z - e.home[1]) > 28) this._revive(e);
        continue;
      }
      const def = e.def;
      e.cd = Math.max(0, e.cd - dt);
      e.flash = Math.max(0, e.flash - dt);
      const dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz) || 0.001;
      let moving = false, face = null;
      const walk = (tx, tz, speed) => {
        const mx = tx - e.x, mz = tz - e.z, md = Math.hypot(mx, mz) || 0.001, step = Math.min(md, speed * dt);
        e.x += mx / md * step;
        e.z += mz / md * step;
        moving = true;
        face = Math.atan2(mx, mz);
      };
      if (e.stun > 0) {
        e.stun -= dt;
      } else if (e.state === 'idle') {
        if (d < def.aggro) e.state = 'chase';
      } else if (e.state === 'return') {
        walk(e.home[0], e.home[1], def.speed * 1.7);
        e.hp = Math.min(def.hp, e.hp + def.hp * 0.5 * dt);
        if (Math.hypot(e.x - e.home[0], e.z - e.home[1]) < 0.3) { e.state = 'idle'; e.hp = def.hp; }
      } else if (Math.hypot(e.x - e.home[0], e.z - e.home[1]) > def.leash) {
        e.state = 'return';
        if (e.zone) e.zone.visible = false;
      } else if (e.state === 'windup') {
        face = Math.atan2(dx, dz);
        e.timer -= dt;
        if (e.timer <= 0) {
          e.state = 'chase';
          e.cd = 1.3;
          if (d < def.range + 1.0) g.hurt(def.dmg);
        }
      } else if (e.state === 'slam') {
        e.timer -= dt;
        e.zone.scale.setScalar(1 - Math.max(0, e.timer) / 1.2 * 0.75);
        if (e.timer <= 0) {
          e.state = 'chase';
          e.zone.visible = false;
          if (d < SLAM_RADIUS + 0.4) g.hurt(Math.round(def.dmg * 1.6));
          this.blastFx(e.x, e.z);
        }
      } else {
        face = Math.atan2(dx, dz);
        if (def.boss) {
          e.slamCd -= dt;
          if (e.slamCd <= 0 && d < 8) {
            e.state = 'slam';
            e.timer = 1.2;
            e.slamCd = 7;
            e.zone.visible = true;
          }
          if (!e.called && e.hp < def.hp * 0.5) {
            e.called = true;
            g.state.toast('Nhện Chúa gọi nhện con ra tiếp sức!');
            for (const s of [-1, 1]) this._spawn('nhen', e.x + 4 * s, e.z - 2, true).state = 'chase';
          }
        }
        if (e.state === 'chase') {
          if (d > def.range) walk(p.x, p.z, def.speed);
          else if (e.cd <= 0) { e.state = 'windup'; e.timer = 0.45; }
        }
      }
      // Không chồng lên nhau
      for (const o of this.enemies) {
        if (o === e || o.state === 'dead') continue;
        const ox = e.x - o.x, oz = e.z - o.z, od = Math.hypot(ox, oz), min = 0.55 * (def.scale + o.def.scale);
        if (od < min && od > 0.001 && !def.boss) { e.x += ox / od * (min - od) * 0.5; e.z += oz / od * (min - od) * 0.5; }
      }
      g._collide(e, 0.45 * def.scale);
      e.group.position.set(e.x, 0, e.z);
      if (face !== null) e.bug.group.rotation.y = lerpAngle(e.bug.group.rotation.y, face, Math.min(1, dt * 10));
      e.bug.group.rotation.x = e.state === 'windup' ? -0.4 : 0;
      e.bug.group.scale.setScalar(def.scale * (1 + e.flash * 1.6));
      e.bug.moving = moving;
      e.bug.update(dt);
      this._bar(e);
    }

    for (const o of this.orbs.slice()) {
      o.life -= dt;
      o.mesh.position.y = 0.5 + Math.sin(o.life * 4) * 0.12;
      const take = Math.hypot(p.x - o.x, p.z - o.z) < 1.5 && g.hp < g.maxHp();
      if (take) g.heal(Math.round(g.maxHp() * 0.3));
      if (take || o.life <= 0) {
        g.scene.remove(o.mesh);
        this.orbs.splice(this.orbs.indexOf(o), 1);
      }
    }

    for (const r of this.rings.slice()) {
      r.t += dt * 2.6;
      r.mesh.scale.setScalar(Math.max(0.01, r.t * r.radius));
      r.mesh.material.opacity = 0.8 * (1 - r.t);
      if (r.t >= 1) { g.scene.remove(r.mesh); this.rings.splice(this.rings.indexOf(r), 1); }
    }
  }

  blastFx(x, z) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 40), new THREE.MeshBasicMaterial({ color: '#ff5a3a', transparent: true, opacity: 0.8, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.15, z);
    this.game.scene.add(ring);
    this.rings.push({ mesh: ring, t: 0, radius: SLAM_RADIUS });
  }
}
