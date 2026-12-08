// Ghép các hệ thống: thế giới 3D, Dế Mèn, tương tác, nhiệm vụ, mini-game, thưởng.
import * as THREE from 'three';
import * as Data from './data.js';
import { State, today } from './state.js';
import { Village, Pickup, makeJar } from './village.js';
import { Bug } from './bugs.js';
import * as Models from './models.js';
import { label, ball } from './builder.js';
import { Hud } from './hud.js';
import { GAMES } from './minigames.js';
import { Combat } from './combat.js';
import { Story } from './story.js';

const SKILLS = { kick: 0.45, dash: 2.0, chirp: 5.0 };
const SPEED = 7;
const RADIUS = 0.55;
const params = new URLSearchParams(location.search);

class Game {
  constructor() {
    this.state = new State(!params.has('test') && !params.has('nosave'));
    this.state.load();
    this._scene();
    this.village = new Village(this.scene);
    this._actors();
    this.story = new Story(this);
    this.time = 0;
    this.hp = this.maxHp();
    this.lastHit = -99;
    this.safeUntil = 0;
    this.hud = new Hud(this);
    this.combat = new Combat(this);
    this.state.on('changed', () => this.syncWorld());
    this.syncWorld();
    if (this.state.collected.includes('ruong')) this.village.openChest();
    if (this.state.badges.length) this.village.openGate();
    this._input();
    this.clock = new THREE.Clock();
    document.getElementById('loading').remove();
    if (!this.state.flags.intro) {
      this.state.flags.intro = true;
      this.story.begin();
    } else if (this.state.questState('c1_hang') === '') {
      this.state.startQuest('c1_hang');  // bản lưu cũ, chưa có mạch truyện
    }
    this.renderer.setAnimationLoop(() => this.frame());
  }

  // ---------- dựng cảnh ----------

  _scene() {
    const canvas = document.getElementById('scene');
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#bfe6f5');
    this.scene.fog = new THREE.Fog('#bfe6f5', 38, 80);
    this.scene.environment = Models.environment(this.renderer);
    this.scene.environmentIntensity = 0.5;
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.5, 200);
    this.scene.add(new THREE.HemisphereLight('#fff6e0', '#7a9a5a', 1.5));
    this.sun = new THREE.DirectionalLight('#fff0d0', 2.2);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = -34; sc.right = 34; sc.top = 34; sc.bottom = -34; sc.near = 1; sc.far = 90;
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.04;
    this.scene.add(this.sun, this.sun.target);
    const resize = () => {
      this.renderer.setSize(innerWidth, innerHeight, false);
      this.camera.aspect = innerWidth / innerHeight;
      // Màn dọc thì lùi camera cho đủ rộng
      this.camera.fov = innerWidth < innerHeight ? 58 : 40;
      this.camera.updateProjectionMatrix();
    };
    addEventListener('resize', resize);
    resize();
  }

  _actors() {
    const s = this.state;
    this.npcs = {};
    this.spots = [];  // điểm tương tác
    for (const info of Data.NPCS) {
      const bug = new Bug(info.kind, info.color, info.id);
      bug.group.scale.setScalar(info.scale);
      const g = new THREE.Group();
      g.position.set(info.pos[0], 0, info.pos[1]);
      g.add(bug.group);
      const h = (info.kind === 'mantis' ? 3.1 : 2.55) * info.scale + 0.35;
      label(g, info.name, [0, h, 0], 0.5);
      label(g, info.role, [0, h - 0.46, 0], 0.34, '#f2d9a0');
      const mark = label(g, '!', [0, h + 0.85, 0], 1.1, '#ffd23a');
      this.scene.add(g);
      this.npcs[info.id] = { info, bug, group: g, mark };
      this.village.solidCircle(info.pos[0], info.pos[1], 0.7 * info.scale, 'npc_' + info.id);
      this.spots.push({ id: info.id, pos: info.pos, radius: 3.4, title: info.name, hint: info.role });
    }
    this.spots.push({ id: 'hang_men', pos: [Data.HANG_MEN[0], Data.HANG_MEN[1] - 1.2], radius: 3.0, title: 'Hang Dế Mèn', hint: 'Nhà của Mèn' });
    this.spots.push({ id: 'chest', pos: Data.CHEST, radius: 2.6, title: 'Rương cũ', hint: 'Ai giấu ở đây nhỉ?' });
    this.spots.push({ id: 'gate', pos: Data.GATE, radius: 4.0, title: 'Cổng sang ' + Data.NEXT_TRAN, hint: 'Cần ấn của trấn này' });

    this.pickups = [];
    Data.DEW_SPOTS.forEach((p, i) => { if (!s.collected.includes('dew' + i)) this.pickups.push(new Pickup(this.scene, 'dew' + i, 'dew', p)); });
    Data.RICE_SPOTS.forEach((p, i) => { if (!s.collected.includes('rice' + i)) this.pickups.push(new Pickup(this.scene, 'rice' + i, 'rice', p)); });
    this.jars = [];
    Data.JAR_SPOTS.forEach((p, i) => {
      if (s.collected.includes('jar' + i)) return;
      this.jars.push({ id: 'jar' + i, x: p[0], z: p[1], mesh: makeJar(this.scene, p) });
      this.village.solidCircle(p[0], p[1], 0.5, 'jar' + i);
    });

    this.men = new Bug('cricket', '#6b3f1d', 'men');
    this.player = { x: Data.START[0], z: Data.START[1], fx: 0, fz: 1, dash: 0, kick: 0, angle: 0 };
    this.scene.add(this.men.group);
    // Vòng sáng dưới chân, cho dễ thấy nhân vật mình điều khiển
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.92, 32), new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: 0.75 }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    this.men.group.add(ring);
    this.cooldown = { kick: 0, dash: 0, chirp: 0 };
    this.rig = new THREE.Vector3(this.player.x, 0, this.player.z);
    this.nearest = '';
  }

  _input() {
    this.keys = new Set();
    addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.keys.add(e.code);
      if (this.hud.minigame) { this.hud.minigame.key(e.code); if (e.code === 'Space') e.preventDefault(); return; }
      if (this.hud.choice && /^(Digit|Numpad)[1-9]$/.test(e.code)) { this.hud.choose(Number(e.code.slice(-1)) - 1); return; }
      if (e.code === 'KeyE' || e.code === 'Enter') {
        if (this.hud.rewardActive()) this.hud.closeReward();
        else if (this.hud.dialogueActive()) this.hud.advance();
        else this.interactNearest();
      } else if (e.code === 'Escape') this.hud.closePanel();
      else if (e.code === 'KeyM') { if (this.hud.currentTab === 'map') this.hud.closePanel(); else this.hud.openPanel('map'); }
      else if (e.code === 'KeyJ') this.useSkill('kick');
      else if (e.code === 'Space') { e.preventDefault(); this.useSkill('dash'); }
      else if (e.code === 'KeyK') this.useSkill('chirp');
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
  }

  blocked() { return this.hud.blocking(); }

  // Thêm, thay hoặc gỡ (spot = null) một điểm tương tác.
  setSpot(id, spot) {
    this.spots = this.spots.filter((sp) => sp.id !== id);
    if (spot) this.spots.push(spot);
  }
  playerPos() { return [this.player.x, this.player.z]; }
  nameOf(id) { return Data.NPCS.find((n) => n.id === id)?.name || id; }

  // Dấu "!" trên đầu nhân vật còn việc, trang phục của Mèn.
  syncWorld() {
    const s = this.state;
    if (this.seenLevel !== s.level) { this.seenLevel = s.level; this.hp = this.maxHp(); }
    if (this.wearing !== s.costume) { this.wearing = s.costume; this.men.setCostume(s.costume); }
    this.story.sync();
    const hasAll = s.count('thiep_chu') > 0 && s.count('thiep_cho') > 0 && s.count('thiep_ben') > 0;
    const started = s.questState('ra_mat') === 'done';
    const marks = {
      cu_kien: !started || s.daily !== today(),
      thay_ve: started && s.questState('chu_thay') !== 'done',
      co_buom: started && s.questState('cho_que') !== 'done',
      chu_gong: started && s.questState('ben_nuoc') !== 'done',
      quan: hasAll && !s.badges.length,
      de_choat: this.story.choatMark(),
    };
    for (const id in this.npcs) this.npcs[id].mark.visible = !!marks[id];
  }

  // ---------- vòng lặp ----------

  frame() {
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.step(dt);
    this.renderer.render(this.scene, this.camera);
  }

  step(dt) {
    this.time += dt;
    for (const k in this.cooldown) this.cooldown[k] = Math.max(0, this.cooldown[k] - dt);
    if (this.hud.minigame) this.hud.minigame.update(dt);
    this._movePlayer(dt);
    this.village.update(dt, this.time);
    if (!this.blocked()) {
      this.story.update(dt);
      this.combat.update(dt);
      if (this.time - this.lastHit > 5 && this.hp < this.maxHp()) this.hp = Math.min(this.maxHp(), this.hp + this.maxHp() * 0.06 * dt);
    }
    this.hud.vitals(this.hp, this.maxHp(), this.combat.activeBoss());
    for (const p of this.pickups) p.update(dt);
    for (const id in this.npcs) {
      const n = this.npcs[id];
      n.bug.update(dt);
      const dx = this.player.x - n.group.position.x, dz = this.player.z - n.group.position.z;
      if (Math.hypot(dx, dz) < 9) n.bug.group.rotation.y = lerpAngle(n.bug.group.rotation.y, Math.atan2(dx, dz), Math.min(1, dt * 4));
      n.mark.position.y += Math.sin(this.time * 4) * 0.004;
    }
    // Camera nhìn lệch về phía Mèn đang quay mặt, để thấy trước đường đi (nhất là khi đi về phía màn hình)
    const ahead = this.player.fz > 0 ? 4.5 : 2.5;
    this.rig.lerp(new THREE.Vector3(this.player.x + this.player.fx * 2.5, 0, this.player.z + this.player.fz * ahead), Math.min(1, dt * 3.5));
    const portrait = innerWidth < innerHeight;
    this.camera.position.set(this.rig.x, this.rig.y + (portrait ? 17 : 14.5), this.rig.z + (portrait ? 12.5 : 11));
    this.camera.lookAt(this.rig.x, 0.8, this.rig.z);
    this.sun.position.set(this.rig.x + 14, 26, this.rig.z + 10);
    this.sun.target.position.copy(this.rig);
    this.hud.frame(this.cooldown, SKILLS);

    if (this.blocked()) { this.hud.hidePrompt(); return; }
    this._discover();
    this._collect();
    let best = 999;
    this.nearest = '';
    for (const spot of this.spots) {
      const d = Math.hypot(this.player.x - spot.pos[0], this.player.z - spot.pos[1]);
      if (d < spot.radius && d < best) { best = d; this.nearest = spot.id; this.hud.showPrompt(spot.title, spot.hint); }
    }
    if (!this.nearest) this.hud.hidePrompt();
  }

  _movePlayer(dt) {
    const p = this.player, k = this.keys;
    let ix = 0, iz = 0;
    if (!this.blocked()) {
      ix = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0) + this.hud.stick.x;
      iz = (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) - (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) + this.hud.stick.y;
      const len = Math.hypot(ix, iz);
      if (len > 1) { ix /= len; iz /= len; }
    }
    const moving = Math.hypot(ix, iz) > 0.1;
    if (moving) { const len = Math.hypot(ix, iz); p.fx = ix / len; p.fz = iz / len; }
    p.kick = Math.max(0, p.kick - dt);
    if (p.dash > 0) {
      p.dash -= dt;
      // Chia nhỏ bước để lướt nhanh vẫn không xuyên tường
      for (let i = 0; i < 4; i++) { p.x += p.fx * 24 * dt / 4; p.z += p.fz * 24 * dt / 4; this._collide(); }
    } else {
      p.x += ix * SPEED * dt;
      p.z += iz * SPEED * dt;
      this._collide();
    }
    const m = this.men;
    m.moving = moving;
    m.update(dt);
    p.angle = lerpAngle(p.angle, Math.atan2(p.fx, p.fz), Math.min(1, dt * 14));
    m.group.position.set(p.x, Math.sin(Math.max(0, Math.min(1, p.dash / 0.22)) * Math.PI) * 1.2, p.z);
    m.group.rotation.set(-0.5 * (p.kick / 0.25), p.angle, 0, 'YXZ');
  }

  // Đẩy một vật tròn (mặc định là Mèn) ra khỏi vật cản và giữ nó trong vùng đi được.
  _collide(p = this.player, RADIUS = 0.55) {
    for (let pass = 0; pass < 2; pass++) {
      for (const c of this.village.colliders) {
        if (c.r !== undefined) {
          const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), min = c.r + RADIUS;
          if (d < min && d > 0.0001) { p.x = c.x + dx / d * min; p.z = c.z + dz / d * min; }
        } else {
          const hx = c.w / 2, hz = c.d / 2;
          const nx = Math.max(c.x - hx, Math.min(p.x, c.x + hx)), nz = Math.max(c.z - hz, Math.min(p.z, c.z + hz));
          const dx = p.x - nx, dz = p.z - nz, d = Math.hypot(dx, dz);
          if (d < RADIUS && d > 0.0001) { p.x = nx + dx / d * RADIUS; p.z = nz + dz / d * RADIUS; }
          else if (d <= 0.0001) {
            // Tâm nằm trong hộp: đẩy ra theo cạnh gần nhất
            const ox = hx - Math.abs(p.x - c.x), oz = hz - Math.abs(p.z - c.z);
            if (ox < oz) p.x = c.x + Math.sign(p.x - c.x || 1) * (hx + RADIUS);
            else p.z = c.z + Math.sign(p.z - c.z || 1) * (hz + RADIUS);
          }
        }
      }
    }
    // Ngoài mọi vùng thì kéo về điểm gần nhất của vùng gần nhất
    let best = null, bd = Infinity;
    for (const a of Data.AREAS) {
      const nx = Math.max(a.x0, Math.min(a.x1, p.x)), nz = Math.max(a.z0, Math.min(a.z1, p.z));
      const d = Math.hypot(p.x - nx, p.z - nz);
      if (d < bd) { bd = d; best = [nx, nz]; }
    }
    if (bd > 0) { p.x = best[0]; p.z = best[1]; }
  }

  // ---------- chiến đấu ----------

  maxHp() { return 90 + this.state.level * 12; }
  atk() { return 9 + this.state.level * 3; }

  hurt(amount) {
    if (this.player.dash > 0 || this.time < this.safeUntil) return false;
    this.hp -= amount;
    this.lastHit = this.time;
    this.floatText(this.player.x, 2.4, this.player.z, '-' + amount, 'hurt');
    this.hud.flashHurt();
    if (this.hp <= 0) this._faint();
    return true;
  }

  heal(amount) {
    this.hp = Math.min(this.maxHp(), this.hp + amount);
    this.floatText(this.player.x, 2.4, this.player.z, '+' + amount + ' máu', 'heal');
  }

  // Hết máu: không mất gì, về sân đình nghỉ.
  _faint() {
    this.combat.reset();
    this.teleport(Data.START[0], Data.START[1]);
    this.hp = this.maxHp();
    this.safeUntil = this.time + 2;
    this.state.fainted = (this.state.fainted || 0) + 1;
    this.hud.say([
      ['', 'Mèn kiệt sức giữa bãi cỏ. Dân làng dìu Mèn về sân đình nghỉ ngơi.'],
      ['Dế Mèn', 'Lần sau phải né cho khéo: Nhảy lướt để tránh đòn, đánh xong nhớ nhặt giọt mật vàng hồi sức.'],
    ]);
  }

  onKill(e) {
    const s = this.state, def = e.def;
    s.kills[e.type] = (s.kills[e.type] || 0) + 1;
    const coins = def.coins[0] + Math.floor(Math.random() * (def.coins[1] - def.coins[0] + 1));
    this.floatText(e.x, 1.2, e.z, `+${coins} xu · +${def.xp} kn`);
    s.coins += coins;
    s.addXp(def.xp);
    if (s.questState('bai_co') === 'active' && s.totalKills() >= Data.HUNT_GOAL) {
      s.finishQuest('bai_co');
      s.startQuest('nhen_chua');
      s.reward('Dẹp yên bãi cỏ', { xp: 60, coins: 40 });
    }
    if (def.boss) {
      s.startQuest('nhen_chua');
      s.finishQuest('nhen_chua');
      s.reward('Hạ Nhện Chúa!', { xp: 120, coins: 100, item: 'to_nhen' });
      this.hud.say([['Dế Mèn', 'Xong! Từ nay dân làng ra bãi cỏ hái nấm không còn phải nơm nớp nữa.']]);
    }
  }

  teleport(x, z) {
    this.player.x = x;
    this.player.z = z;
    this._collide();
    this.rig.set(this.player.x, 0, this.player.z);
  }

  _discover() {
    for (const [id, loc] of Object.entries(Data.LOCATIONS)) {
      const d = Math.hypot(this.player.x - loc.pos[0], this.player.z - loc.pos[1]);
      if (d < (loc.secret ? 4 : loc.wild ? 12 : 9) && this.state.discover(id)) {
        this.state.toast('Khám phá: ' + loc.name);
        this.state.addXp(8);
        if (id === 'bai_co') {
          this.state.startQuest('bai_co');
          if (!this.state.flags.wildTip) {
            this.state.flags.wildTip = true;
            this.hud.say([['Dế Mèn', 'Ra khỏi làng là có quái. Đạp (J) để đánh, Nhảy (Space) để né, Gáy (K) làm chúng choáng.']]);
          }
        }
      }
    }
  }

  _collect() {
    const s = this.state;
    for (const p of this.pickups.slice()) {
      if (Math.hypot(this.player.x - p.x, this.player.z - p.z) > 1.4) continue;
      this.pickups.splice(this.pickups.indexOf(p), 1);
      s.collected.push(p.id);
      this.floatText(p.x, 1.6, p.z, '+1 ' + (p.kind === 'dew' ? 'sương' : 'thóc'));
      p.remove();
      if (p.kind === 'dew') {
        s.startQuest('suong_som');
        s.addItem('suong');
        if (s.count('suong') >= 5) {
          s.finishQuest('suong_som');
          s.reward('Sương sớm đủ đầy', { xp: 40, coins: 30 });
        }
      } else s.addItem('thoc');
    }
  }

  floatText(x, y, z, text, kind = '') {
    const v = new THREE.Vector3(x, y, z).project(this.camera);
    this.hud.floatText((v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight, text, kind);
  }

  // ---------- kỹ năng ----------

  useSkill(skill) {
    if (this.cooldown[skill] > 0 || this.blocked()) return false;
    this.cooldown[skill] = SKILLS[skill];
    const p = this.player;
    if (skill === 'kick') {
      p.kick = 0.25;
      // Tự quay về con quái gần nhất rồi đạp
      const target = this.combat.nearest(p.x, p.z, 3.4);
      if (target) {
        const dx = target.x - p.x, dz = target.z - p.z, d = Math.hypot(dx, dz) || 1;
        p.fx = dx / d; p.fz = dz / d;
      }
      this.combat.strike(p.x, p.z, p.fx, p.fz, 2.8, this.atk());
      for (const jar of this.jars.slice()) {
        const dx = jar.x - p.x, dz = jar.z - p.z, d = Math.hypot(dx, dz);
        if (d < 2.4 && (dx * p.fx + dz * p.fz) / (d || 1) > 0.2) {
          this.jars.splice(this.jars.indexOf(jar), 1);
          this.scene.remove(jar.mesh);
          this.village.colliders = this.village.colliders.filter((c) => c.id !== jar.id);
          this.state.collected.push(jar.id);
          const gain = 3 + Math.floor(Math.random() * 4);
          this.floatText(jar.x, 1.4, jar.z, `+${gain} xu`);
          this._shards(jar.x, jar.z);
          this.state.jars++;
          this.state.addCoins(gain);
        }
      }
    } else if (skill === 'dash') {
      p.dash = 0.22;
    } else {
      let found = 0;
      for (const pk of this.pickups) {
        if (pk.kind === 'dew' && Math.hypot(pk.x - p.x, pk.z - p.z) < 30) { pk.reveal(6); found++; }
      }
      this.floatText(p.x, 2.2, p.z, 'Ríc ríc!');
      const hits = this.combat.blast(p.x, p.z, 6, Math.round(this.atk() * 0.8), 1.6);
      if (!hits) this.state.toast(found ? `Tiếng gáy vọng lại: ${found} giọt sương lấp lánh gần đây.` : 'Tiếng gáy vọng lại: quanh đây không có sương.');
    }
    return true;
  }

  // Mảnh chum văng ra rồi biến mất.
  _shards(x, z, color = '#9a5a3a') {
    const g = new THREE.Group();
    this.scene.add(g);
    const bits = [];
    for (let i = 0; i < 7; i++) {
      const m = ball(g, 0.16, color, [x, 0.6, z], [1, 0.5, 1.3]);
      const a = Math.random() * 6.28;
      bits.push({ m, vx: Math.cos(a) * 3, vz: Math.sin(a) * 3, vy: 3 + Math.random() * 2 });
    }
    let life = 0.7;
    const tick = () => {
      life -= 1 / 60;
      for (const b of bits) {
        b.vy -= 14 / 60;
        b.m.position.x += b.vx / 60;
        b.m.position.z += b.vz / 60;
        b.m.position.y = Math.max(0.08, b.m.position.y + b.vy / 60);
      }
      if (life > 0) requestAnimationFrame(tick); else this.scene.remove(g);
    };
    tick();
  }

  // ---------- tương tác ----------

  interactNearest() {
    if (this.nearest && !this.blocked()) this.interact(this.nearest);
  }

  interact(id) {
    if (this.story.interact(id)) return;
    if (id === 'cu_kien') this._kien();
    else if (id === 'quan') this._quan();
    else if (id === 'de_choat') this._choat();
    else if (id === 'chest') this._chest();
    else if (id === 'gate') this._gate();
    else if (Data.GAME_NPCS[id]) this._gameNpc(id);
  }

  _kien() {
    const s = this.state, hud = this.hud;
    if (s.questState('ra_mat') !== 'done') {
      s.startQuest('ra_mat');
      hud.say([
        ['Cụ Kiến', 'A, cậu Mèn! Cậu vốn nhanh trí nhất xóm, giúp làng một việc nhé. Làng đang khổ vì Quan Bọ Ngựa thu thuế sương, mỗi nhà ba giọt một sáng.'],
        ['Cụ Kiến', 'Quan chỉ tiếp kẻ có đủ ba thiếp tiến cử: của thầy Ve Sầu ở trường, cô Bướm ngoài chợ, chú Gọng Vó dưới bến.'],
        ['Dế Mèn', 'Ba thiếp à? Cụ cứ để cháu. Xong cháu sẽ vào phủ hỏi quan vài câu cho ra nhẽ.'],
      ], () => {
        s.finishQuest('ra_mat');
        for (const q of ['chu_thay', 'cho_que', 'ben_nuoc']) s.startQuest(q);
        s.reward('Ra mắt làng', { xp: 20, coins: 15 });
      });
    } else if (s.daily !== today()) {
      s.daily = today();
      hud.say([['Cụ Kiến', 'Hôm nay cậu lại ghé đình. Quý hóa quá, cầm lấy ít xu uống nước.']], () => s.reward('Điểm danh hôm nay', { coins: 15, xp: 5 }));
    } else if (s.badges.length) {
      hud.say([['Cụ Kiến', `Cả làng mát lòng mát dạ. Cổng sang ${Data.NEXT_TRAN} đã mở cho cậu rồi đấy.`]]);
    } else {
      hud.say([['Cụ Kiến', 'Cứ gom đủ ba thiếp rồi lên phủ. Mà nhớ, thắng quan bằng lý chứ đừng bằng càng.']]);
    }
  }

  _gameNpc(id) {
    const s = this.state, info = Data.GAME_NPCS[id], who = this.nameOf(id);
    if (s.questState('ra_mat') !== 'done') {
      this.hud.say([[who, 'Cậu mới tới à? Ra đình chào cụ Kiến trước đã.']]);
      return;
    }
    const difficulty = Math.min(3, (s.wins[info.kind] || 0) + 1);
    const lines = s.questState(info.quest) !== 'done'
      ? info.intro.map((t) => [who, t])
      : [[who, `Lại tới chơi à? Lần này khó hơn đấy nhé. Độ khó ${difficulty}/3.`]];
    this.hud.say(lines, () => this.play(info.kind, Data.gameConfig(info.kind, difficulty), (ok) => this._gameResult(id, difficulty, ok)));
  }

  _gameResult(id, difficulty, ok) {
    const s = this.state, info = Data.GAME_NPCS[id], who = this.nameOf(id);
    if (!ok) {
      this.hud.say([[who, 'Chưa được rồi. Nghỉ một lát rồi thử lại nhé!']]);
      return;
    }
    s.wins[info.kind] = Math.max(s.wins[info.kind] || 0, difficulty);
    if (s.questState(info.quest) !== 'done') {
      s.finishQuest(info.quest);
      s.reward('Thắng rồi!', { xp: 30, coins: 20, item: info.item });
      if (s.count('thiep_chu') > 0 && s.count('thiep_cho') > 0 && s.count('thiep_ben') > 0) {
        s.startQuest('dau_tri');
        this.hud.say([[who, 'Thiếp của cậu đây.'], ['Dế Mèn', 'Đủ ba thiếp rồi. Lên Phủ Trấn thôi!']]);
      } else {
        this.hud.say([[who, 'Giỏi lắm! Thiếp tiến cử của cậu đây.']]);
      }
    } else {
      s.reward(`Thắng độ khó ${difficulty}`, { xp: 10, coins: 8 * difficulty });
    }
  }

  // Chạy một mô-đun mini-game với cấu hình cho trước, gọi lại khi xong.
  play(kind, config, onDone) {
    const game = new GAMES[kind](config, (ok, score) => {
      this.hud.closeGame();
      onDone(ok, score);
    });
    this.hud.showGame(game);
  }

  _quan() {
    const s = this.state;
    if (s.badges.length) {
      this.hud.say([['Quan Bọ Ngựa', 'Khụ... Thuế sương bãi rồi, bãi rồi. Cậu trạng đi đâu thì đi, đừng hỏi ta câu nào nữa.']]);
    } else if (s.questState('dau_tri') !== 'active') {
      this.hud.say([
        ['Quan Bọ Ngựa', 'Con dế ranh nào đây? Không có đủ ba thiếp tiến cử thì đừng hòng ta tiếp!'],
        ['Dế Mèn', '(Hống hách thật. Cứ gom đủ thiếp rồi tính.)'],
      ]);
    } else this._runQuan(0);
  }

  _runQuan(step) {
    const steps = Data.quanSteps();
    if (step >= steps.length) { this._quanWon(); return; }
    const st = steps[step];
    this.hud.say(st.intro, () => this.play(st.kind, st.config, (ok) => {
      if (ok) this._runQuan(step + 1);
      else this.hud.say([['Quan Bọ Ngựa', 'Ha ha ha! Trạng với chả nguyên. Về học thêm đi rồi hẵng tới!']]);
    }));
  }

  _quanWon() {
    const s = this.state;
    s.finishQuest('dau_tri');
    s.reward('Thắng Quan Bọ Ngựa!', { xp: 80, coins: 60, badge: Data.BADGE_ID });
    this.village.openGate();
    this.hud.say([
      ['Quan Bọ Ngựa', 'Ta... ta hết lời rồi. Thôi được, từ nay bãi thuế sương!'],
      ['Dế Mèn', 'Quan nói lời phải giữ lấy lời. Cả làng nghe thấy rồi đấy ạ.'],
      ['', `Dân làng reo hò. Cụ Kiến trao cho Mèn ${Data.BADGE_NAME}. Cổng sang ${Data.NEXT_TRAN} đã mở.`],
    ]);
  }

  _choat() {
    const s = this.state, st = s.questState('thoc_choat');
    if (st === '') {
      this.hud.say([
        ['Dế Choắt', 'Anh Mèn ơi, em ốm quá không ra ruộng được. Anh nhặt giúp em ba hạt thóc rơi bên ruộng phía tây nhé?'],
        ['Dế Mèn', 'Ba hạt thóc thì có gì khó. Chú cứ nằm nghỉ.'],
      ], () => s.startQuest('thoc_choat'));
    } else if (st === 'active') {
      if (s.count('thoc') >= 3) {
        this.hud.say([['Dế Choắt', 'Ôi, đủ ba hạt rồi! Em cảm ơn anh Mèn. Anh cầm lấy chút quà.']], () => {
          s.addItem('thoc', -3);
          s.finishQuest('thoc_choat');
          s.reward('Thóc cho Choắt', { xp: 35, coins: 25 });
        });
      } else {
        this.hud.say([['Dế Choắt', `Anh mới có ${s.count('thoc')}/3 hạt thôi. Thóc rơi ở mấy thửa ruộng phía tây làng ấy.`]]);
      }
    } else {
      this.hud.say([['Dế Choắt', 'Có thóc ăn em khỏe hẳn. Anh Mèn tốt quá!']]);
    }
  }

  _chest() {
    const s = this.state;
    if (s.collected.includes('ruong')) { this.hud.say([['Dế Mèn', 'Rương trống rồi.']]); return; }
    s.collected.push('ruong');
    this.village.openChest();
    s.reward('Rương bí mật sau đình', { coins: 40, xp: 15 });
  }

  _gate() {
    if (!this.state.badges.length) {
      this.hud.say([['Lính gác', `Cổng sang ${Data.NEXT_TRAN} đóng. Bao giờ có ${Data.BADGE_NAME} thì quay lại.`]]);
    } else {
      this.hud.say([['Dế Mèn', `${Data.NEXT_TRAN} ở ngay phía trước. Chuyến sau ta đi tiếp!`], ['', `Hết bản chơi thử. ${Data.NEXT_TRAN} sẽ có ở bản sau.`]]);
    }
  }
}

function lerpAngle(a, b, t) {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + d * t;
}

await Models.load();
window.game = new Game();
window.models = Models;
{
  const { ok, failed, unknown } = Models.report;
  if (ok.length) window.game.state.toast(`Đã nạp ${ok.length} model: ${ok.join(', ')}`);
  if (failed.length) window.game.state.toast('Không đọc được: ' + failed.join(', '));
  if (unknown.length) window.game.state.toast('Tên tệp không khớp ô nào: ' + unknown.join(', '));
}
if (params.has('test')) import('./selftest.js').then((m) => m.run(window.game));
