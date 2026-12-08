// Giao diện HTML: HUD trên, thanh điều hướng, bảng ngữ cảnh, hội thoại, bảng thưởng,
// joystick và nút kỹ năng. Thế giới 3D luôn hiện phía sau.
import * as Data from './data.js';
import { today } from './state.js';

const TABS = [['map', 'Bản đồ'], ['quests', 'Nhiệm vụ'], ['collection', 'Sưu tập'], ['bag', 'Túi đồ'], ['feats', 'Thành tựu'], ['shop', 'Cửa hàng']];
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export class Hud {
  constructor(game) {
    this.game = game;
    this.state = game.state;
    this.tabs = TABS;
    this.minigame = null;
    this.currentTab = '';
    this.lines = [];
    this.onDone = null;
    this.stick = { x: 0, y: 0 };
    this._nav();
    this._joystick();
    this._skills();
    $('mini-map').onclick = $('mini-open').onclick = () => this.openPanel('map');
    $('prompt-go').onclick = () => game.interactNearest();
    $('dialogue').onclick = () => this.advance();
    $('panel-close').onclick = () => this.closePanel();
    $('reward-ok').onclick = () => this.closeReward();
    this.state.on('changed', () => this.refresh());
    this.state.on('toast', (t) => this.toast(t));
    this.state.on('reward', (title, lines) => this.showReward(title, lines));
    this.refresh();
  }

  // ---------- dựng ----------

  _nav() {
    for (const [id, name] of TABS) {
      const b = document.createElement('button');
      b.textContent = name;
      b.onclick = () => this.openPanel(id);
      $('nav').append(b);
    }
  }

  _joystick() {
    const zone = $('joy'), base = $('joy-base'), knob = $('joy-knob');
    let pointer = null, ox = 0, oy = 0;
    const R = 70;
    const reset = () => {
      pointer = null;
      this.stick = { x: 0, y: 0 };
      base.style.left = base.style.top = base.style.bottom = '';
      knob.style.transform = '';
    };
    this.releaseStick = reset;
    zone.addEventListener('pointerdown', (e) => {
      if (pointer !== null || this.blocking()) return;
      pointer = e.pointerId;
      zone.setPointerCapture(pointer);
      const rect = zone.getBoundingClientRect();
      ox = e.clientX;
      oy = e.clientY;
      base.style.left = (ox - rect.left - 75) + 'px';
      base.style.top = (oy - rect.top - 75) + 'px';
      base.style.bottom = 'auto';
    });
    zone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== pointer) return;
      let dx = e.clientX - ox, dy = e.clientY - oy;
      const len = Math.hypot(dx, dy);
      if (len > R) { dx *= R / len; dy *= R / len; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      this.stick = { x: dx / R, y: dy / R };
    });
    for (const type of ['pointerup', 'pointercancel']) zone.addEventListener(type, (e) => { if (e.pointerId === pointer) reset(); });
  }

  _skills() {
    this.skillButtons = {};
    for (const b of document.querySelectorAll('.skill')) {
      const skill = b.dataset.skill;
      this.skillButtons[skill] = b;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.game.useSkill(skill); });
    }
  }

  // ---------- trạng thái ----------

  blocking() {
    return !$('dialogue').classList.contains('hidden') || !$('overlay').classList.contains('hidden') || !$('reward').classList.contains('hidden');
  }

  dialogueActive() { return !$('dialogue').classList.contains('hidden'); }
  rewardActive() { return !$('reward').classList.contains('hidden'); }

  refresh() {
    const s = this.state;
    $('who').textContent = `Dế Mèn · Cấp ${s.level}`;
    $('xp-fill').style.width = (s.xp / s.xpNeeded() * 100) + '%';
    $('stats').innerHTML = `<span>Xu <b>${s.coins}</b></span><span>Ấn <b>${s.badges.length}/1</b></span><span>Khám phá <b>${s.discovered.length}/${Object.keys(Data.LOCATIONS).length}</b></span>`;
    const tracked = s.trackedQuest();
    const progress = tracked === 'bai_co' ? ` (${Math.min(Data.HUNT_GOAL, s.totalKills())}/${Data.HUNT_GOAL})` : '';
    $('tracker').textContent = tracked ? 'Nhiệm vụ: ' + Data.QUESTS[tracked].goal + progress : s.flags.c1 ? 'Chương 2 đang được viết. Việc phụ: gặp cụ Kiến ở đình, hoặc ra cổng nam.' : 'Đi dạo quanh làng, tìm việc mới.';
    if (this.currentTab && !$('panel').classList.contains('hidden')) this.fillPanel();
  }

  frame(cooldowns, maxes) {
    const block = this.blocking();
    for (const id of ['joy', 'skills', 'mini']) $(id).style.visibility = block ? 'hidden' : 'visible';
    if (!block) this._drawMap($('mini-map'), true);
    else if (this.currentTab === 'map' && $('map')) this._drawMap($('map'));
    if (block && (this.stick.x || this.stick.y)) this.releaseStick();
    for (const skill in this.skillButtons) this.skillButtons[skill].style.setProperty('--cd', (cooldowns[skill] / maxes[skill]).toFixed(3));
  }

  vitals(hp, max, boss) {
    $('hp-fill').style.width = Math.max(0, hp / max * 100) + '%';
    $('hp-text').textContent = Math.max(0, Math.ceil(hp)) + '/' + max;
    $('boss').classList.toggle('hidden', !boss);
    if (boss) {
      $('boss-name').textContent = boss.def.name;
      $('boss-fill').style.width = Math.max(0, boss.hp / boss.def.hp * 100) + '%';
    }
  }

  flashHurt() {
    const el = $('hurt');
    el.classList.remove('on');
    void el.offsetWidth;
    el.classList.add('on');
  }

  showPrompt(title, hint) {
    $('prompt-title').textContent = title;
    $('prompt-hint').textContent = hint;
    $('prompt').classList.remove('hidden');
  }

  hidePrompt() { $('prompt').classList.add('hidden'); }

  toast(text) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = text;
    $('toasts').append(t);
    while ($('toasts').children.length > 4) $('toasts').firstChild.remove();
    setTimeout(() => t.remove(), 3200);
  }

  floatText(x, y, text, kind = '') {
    const f = document.createElement('div');
    f.className = 'floater ' + kind;
    f.textContent = text;
    f.style.left = x + 'px';
    f.style.top = y + 'px';
    $('floaters').append(f);
    setTimeout(() => f.remove(), 950);
  }

  showReward(title, lines) {
    $('reward-title').textContent = title;
    $('reward-lines').innerHTML = lines.map(esc).join('<br>');
    $('reward').classList.remove('hidden');
  }

  closeReward() { $('reward').classList.add('hidden'); }

  // ---------- hội thoại ----------

  // lines: mảng [người nói, câu]
  say(lines, onDone = null) {
    this.lines = lines.slice();
    this.onDone = onDone;
    $('dialogue').classList.remove('hidden');
    this._nextLine();
  }

  // Một dòng là [người nói, câu], hoặc câu hỏi {who, text, options, onPick(i)}.
  // onPick có thể trả về các dòng chen vào ngay sau câu hỏi.
  _nextLine() {
    const line = this.lines.shift();
    const [who, text] = Array.isArray(line) ? line : [line.who, line.text];
    $('speaker').textContent = who;
    $('line').textContent = text;
    this.choice = Array.isArray(line) ? null : line;
    $('more').style.display = this.choice ? 'none' : '';
    $('choices').replaceChildren(...(this.choice ? line.options.map((t, i) => {
      const b = document.createElement('button');
      b.textContent = `${i + 1}. ${t}`;
      b.onclick = (e) => { e.stopPropagation(); this.choose(i); };
      return b;
    }) : []));
  }

  choose(i) {
    const c = this.choice;
    if (!c || i >= c.options.length) return;
    this.choice = null;
    $('choices').replaceChildren();
    const extra = c.onPick ? c.onPick(i) : null;
    if (Array.isArray(extra)) this.lines.unshift(...extra);
    this.advance();
  }

  advance() {
    if (!this.dialogueActive() || this.choice) return;
    if (this.lines.length) { this._nextLine(); return; }
    $('dialogue').classList.add('hidden');
    const done = this.onDone;
    this.onDone = null;
    if (done) done();
  }

  // ---------- mini-game ----------

  showGame(game) {
    this.minigame = game;
    $('panel').classList.add('hidden');
    $('game-host').replaceChildren(game.el);
    $('overlay').classList.remove('hidden');
  }

  closeGame() {
    this.minigame = null;
    $('game-host').replaceChildren();
    $('overlay').classList.add('hidden');
  }

  // ---------- các bảng ----------

  openPanel(tab) {
    if (this.minigame || this.dialogueActive()) return;
    this.currentTab = tab;
    $('panel').classList.remove('hidden');
    $('overlay').classList.remove('hidden');
    this.fillPanel();
  }

  closePanel() {
    if (this.minigame) return;
    this.currentTab = '';
    $('panel').classList.add('hidden');
    $('overlay').classList.add('hidden');
  }

  fillPanel() {
    const s = this.state;
    $('panel-title').textContent = TABS.find((t) => t[0] === this.currentTab)[1];
    const body = $('panel-body');
    let html = '';
    switch (this.currentTab) {
      case 'map':
        body.innerHTML = `<div class="note">${Data.TRAN_NAME} · đã khám phá ${s.discovered.length}/${Object.keys(Data.LOCATIONS).length} địa điểm</div><canvas id="map" width="1560" height="1110"></canvas><div class="note">Mũi tên vàng là Mèn, đầu nhọn chỉ hướng đang đi. Phía trên bản đồ là phía xa trên màn hình. Chấm tím là các khu ngoài Bãi Cỏ Hoang, ra bằng cổng nam.</div>`;
        this._drawMap($('map'));
        return;
      case 'quests': {
        let any = false;
        for (const id of Data.QUEST_ORDER) {
          const st = s.questState(id);
          if (!st) continue;
          any = true;
          const q = Data.QUESTS[id];
          html += `<div class="row ${st === 'done' ? 'done' : ''}"><div><b>${st === 'done' ? '✔ ' : ''}${esc(q.name)}</b><span class="tag">${q.main ? 'Truyện' : 'Phụ'}</span><small>${esc(q.goal)}</small></div></div>`;
        }
        if (!any) html = '<div class="note">Chưa có nhiệm vụ.</div>';
        html += '<div class="note">Việc phụ trong làng: gặp cụ Kiến ở Đình làng để lo chuyện Quan Bọ Ngựa. Ngoài làng: ra cổng nam.</div>';
        html += `<div class="note">Việc mỗi ngày: điểm danh với cụ Kiến ở Đình làng (+15 xu). ${s.daily === today() ? 'Hôm nay đã điểm danh.' : 'Hôm nay chưa điểm danh.'}</div>`;
        break;
      }
      case 'collection': {
        const has = s.badges.includes(Data.BADGE_ID);
        html += '<h3>Huy hiệu các Trấn</h3>';
        html += `<div class="row ${has ? '' : 'done'}"><div><b>${has ? '★' : '☆'} ${Data.BADGE_NAME}</b><small>${has ? 'Thắng Quan Bọ Ngựa' : 'Chưa có'}</small></div></div>`;
        html += `<div class="row done"><div><b>☆ Ấn ${Data.NEXT_TRAN}</b><small>Sắp ra mắt</small></div></div>`;
        html += `<div class="note">Giọt sương: ${s.count('suong')}/5 · Chum đã đạp: ${s.jars} · Quái đã hạ: ${s.totalKills()}</div><h3>Trang phục</h3>`;
        html += `<div class="row"><div><b>Không đội gì</b></div><button class="plain" data-wear="" ${s.costume === '' ? 'disabled' : ''}>${s.costume === '' ? 'Đang dùng' : 'Mặc'}</button></div>`;
        for (const e of Data.SHOP) {
          const owned = s.costumes.includes(e.id);
          html += `<div class="row ${owned ? '' : 'done'}"><div><b>${esc(e.name)}</b><small>${owned ? esc(e.desc) : 'Chưa có, mua ở Cửa hàng'}</small></div><button class="plain" data-wear="${e.id}" ${!owned || s.costume === e.id ? 'disabled' : ''}>${s.costume === e.id ? 'Đang dùng' : 'Mặc'}</button></div>`;
        }
        break;
      }
      case 'bag': {
        const ids = Object.keys(s.items);
        html += ids.length ? ids.map((id) => `<div class="row"><b>${esc(Data.ITEMS[id] || id)}</b><span>×${s.count(id)}</span></div>`).join('') : '<div class="note">Túi đang trống.</div>';
        html += `<div class="note">Xu: ${s.coins}</div>`;
        break;
      }
      case 'feats': {
        for (const e of Data.ACHIEVEMENTS) {
          const got = s.achievements.includes(e.id);
          html += `<div class="row ${got ? '' : 'done'}"><div><b>${got ? '★' : '☆'} ${esc(e.name)}</b><small>${esc(e.desc)}</small></div></div>`;
        }
        const w = s.wins;
        html += `<div class="note">Độ khó cao nhất đã thắng: Giải đố ${w.riddle || 0}/3 · Lật hình ${w.memory || 0}/3 · Nhảy lá sen ${w.timing || 0}/3</div>`;
        break;
      }
      case 'shop': {
        html += `<div class="note">Xu đang có: ${s.coins}</div>`;
        for (const e of Data.SHOP) {
          const owned = s.costumes.includes(e.id);
          html += `<div class="row"><div><b>${esc(e.name)}</b><small>${esc(e.desc)}</small></div><button class="go" data-buy="${e.id}" ${owned || s.coins < e.price ? 'disabled' : ''}>${owned ? 'Đã có' : 'Mua ' + e.price + ' xu'}</button></div>`;
        }
        html += '<div class="note">Kiếm xu: thắng trò chơi, đạp chum (chiêu Đạp), điểm danh, mở rương bí mật.</div>';
        break;
      }
    }
    body.innerHTML = html;
    for (const b of body.querySelectorAll('[data-wear]')) b.onclick = () => s.wear(b.dataset.wear);
    for (const b of body.querySelectorAll('[data-buy]')) b.onclick = () => s.buy(b.dataset.buy);
  }

  // Vẽ bản đồ theo toạ độ thế giới. mini: khung nhỏ bám theo Mèn, có chấm đỏ là quái.
  _drawMap(canvas, mini = false) {
    const c = canvas.getContext('2d'), W = canvas.width, H = canvas.height, s = this.state, g = this.game;
    const B = Data.BOUNDS, [px, pz] = g.playerPos();
    let x0 = B.x0, z0 = B.z0, span = B.x1 - B.x0;
    if (mini) { span = 66; x0 = px - span / 2; z0 = pz - span * H / W / 2; }
    const k = W / span, u = mini ? 1 : 1.5;  // u: cỡ ký hiệu theo đơn vị thế giới
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#35592f';
    c.fillRect(0, 0, W, H);
    c.setTransform(k, 0, 0, k, -x0 * k, -z0 * k);
    const [vil, lane, wild] = Data.AREAS;
    c.fillStyle = '#7fae55';
    c.fillRect(vil.x0, vil.z0, vil.x1 - vil.x0, vil.z1 - vil.z0);
    c.fillRect(lane.x0 - 1, lane.z0, lane.x1 - lane.x0 + 2, lane.z1 - lane.z0);
    c.fillStyle = '#6a9c49';
    c.fillRect(wild.x0, wild.z0, wild.x1 - wild.x0, wild.z1 - wild.z0);
    c.fillStyle = '#9cc7b0';
    c.fillRect(-38.5, 2.5, 14.5, 22.5);
    c.fillStyle = '#5fa8d3';
    const disc = (x, z, r) => { c.beginPath(); c.arc(x, z, r, 0, 7); c.fill(); };
    disc(Data.POND[0], Data.POND[1], 8.2);
    for (const [x, z, r] of g.village.pools) disc(x, z, r);
    c.fillStyle = '#8d8a80';
    disc(Data.BOSS_POS[0], Data.BOSS_POS[1], 10);
    c.strokeStyle = '#dcc48f';
    c.lineWidth = 2;
    c.lineCap = 'round';
    const line = (a, b) => { c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); };
    line([-26, -6.5], [26, -6.5]);
    for (const t of [[0, -10], [-16, 9], [18, 12], [-2, 18], [41, 0]]) line([0, 0], t);
    line([1, 11], [4, 37]);
    for (const [a, b] of Data.WILD_PATHS) line(a, b);
    c.fillStyle = s.badges.length ? '#7fd05a' : '#7a1f1a';
    c.fillRect(Data.GATE[0] - 1, Data.GATE[1] - 3.5, 2, 7);
    c.fillStyle = '#b02a1e';
    c.fillRect(Data.SOUTH_GATE[0] - 4, Data.SOUTH_GATE[1] - 0.8, 8, 1.6);

    c.font = `700 ${3.4 * u}px "Segoe UI", sans-serif`;
    c.textAlign = 'center';
    c.lineJoin = 'round';
    const text = (t, x, z, color = '#fff') => {
      c.lineWidth = 0.9 * u;
      c.strokeStyle = '#2a1708';
      c.strokeText(t, x, z);
      c.fillStyle = color;
      c.fillText(t, x, z);
    };
    for (const [id, loc] of Object.entries(Data.LOCATIONS)) {
      const known = s.discovered.includes(id);
      if (loc.secret && !known) continue;
      c.fillStyle = known ? (loc.wild ? '#8a4fb0' : '#c0392b') : '#555';
      disc(loc.pos[0], loc.pos[1], 1.7 * u);
      c.lineWidth = 0.4 * u;
      c.strokeStyle = '#fff';
      c.stroke();
      if (!mini) text(known ? loc.name : '???', loc.pos[0], loc.pos[1] + 5.6 * u);
    }
    if (mini) {
      for (const e of g.combat.alive()) {
        c.fillStyle = e.def.boss ? '#ff3ad0' : '#ff4a3a';
        disc(e.x, e.z, e.def.boss ? 2 : 1);
      }
      c.fillStyle = '#ffb62e';
      for (const o of g.combat.orbs) disc(o.x, o.z, 0.8);
    }
    // Mũi tên chỉ hướng Mèn đang quay mặt
    const p = g.player, r = 2.6 * u;
    c.save();
    c.translate(px, pz);
    c.rotate(Math.atan2(p.fz, p.fx));
    c.beginPath();
    c.moveTo(r * 1.25, 0);
    c.lineTo(-r * 0.8, r * 0.8);
    c.lineTo(-r * 0.35, 0);
    c.lineTo(-r * 0.8, -r * 0.8);
    c.closePath();
    c.fillStyle = '#ffd23a';
    c.fill();
    c.lineWidth = 0.5 * u;
    c.strokeStyle = '#3a2410';
    c.stroke();
    c.restore();
    if (!mini) text('Mèn', px, pz - 4.5 * u, '#ffe2a0');
    c.setTransform(1, 0, 0, 1, 0, 0);
  }
}
