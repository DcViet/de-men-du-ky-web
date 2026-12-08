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
    $('tracker').textContent = tracked ? 'Nhiệm vụ: ' + Data.QUESTS[tracked].goal : 'Đi dạo quanh làng, tìm việc mới.';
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

  floatText(x, y, text) {
    const f = document.createElement('div');
    f.className = 'floater';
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

  _nextLine() {
    const [who, text] = this.lines.shift();
    $('speaker').textContent = who;
    $('line').textContent = text;
  }

  advance() {
    if (!this.dialogueActive()) return;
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
        body.innerHTML = `<div class="note">${Data.TRAN_NAME} · đã khám phá ${s.discovered.length}/${Object.keys(Data.LOCATIONS).length} địa điểm</div><canvas id="map" width="1480" height="1057"></canvas><div class="note">Mũi tên vàng là Mèn, đầu nhọn chỉ hướng đang đi. Phía trên bản đồ là phía xa trên màn hình.</div>`;
        this._drawMap($('map'));
        return;
      case 'quests': {
        let any = false;
        for (const id of Data.QUEST_ORDER) {
          const st = s.questState(id);
          if (!st) continue;
          any = true;
          const q = Data.QUESTS[id];
          html += `<div class="row ${st === 'done' ? 'done' : ''}"><div><b>${st === 'done' ? '✔ ' : ''}${esc(q.name)}</b><span class="tag">${q.main ? 'Chính' : 'Phụ'}</span><small>${esc(q.goal)}</small></div></div>`;
        }
        if (!any) html = '<div class="note">Chưa có nhiệm vụ. Hãy tới gặp cụ Kiến trước Đình làng.</div>';
        html += `<div class="note">Việc mỗi ngày: điểm danh với cụ Kiến ở Đình làng (+15 xu). ${s.daily === today() ? 'Hôm nay đã điểm danh.' : 'Hôm nay chưa điểm danh.'}</div>`;
        break;
      }
      case 'collection': {
        const has = s.badges.includes(Data.BADGE_ID);
        html += '<h3>Huy hiệu các Trấn</h3>';
        html += `<div class="row ${has ? '' : 'done'}"><div><b>${has ? '★' : '☆'} ${Data.BADGE_NAME}</b><small>${has ? 'Thắng Quan Bọ Ngựa' : 'Chưa có'}</small></div></div>`;
        html += `<div class="row done"><div><b>☆ Ấn ${Data.NEXT_TRAN}</b><small>Sắp ra mắt</small></div></div>`;
        html += `<div class="note">Giọt sương: ${s.count('suong')}/5 · Chum đã đạp: ${s.jars}</div><h3>Trang phục</h3>`;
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

  // mini: bản thu nhỏ ở góc màn hình, không ghi tên địa điểm.
  _drawMap(canvas, mini = false) {
    const c = canvas.getContext('2d'), W = canvas.width, H = canvas.height, w = Data.WORLD, s = this.state;
    const k = W / 1480 * (mini ? 2.6 : 1);
    const at = (p) => [(p[0] + w.x) / (w.x * 2) * W, (p[1] + w.z) / (w.z * 2) * H];
    c.fillStyle = '#7fae55';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#9cc7b0';
    c.fillRect(...at([-38.5, 2.5]), 14.5 / (w.x * 2) * W, 22.5 / (w.z * 2) * H);
    c.fillStyle = '#5fa8d3';
    c.beginPath();
    c.arc(...at(Data.POND), 8.2 / (w.x * 2) * W, 0, 7);
    c.fill();
    c.strokeStyle = '#dcc48f';
    c.lineWidth = 14 * k;
    c.lineCap = 'round';
    const line = (a, b) => { c.beginPath(); c.moveTo(...at(a)); c.lineTo(...at(b)); c.stroke(); };
    line([-26, -6.5], [26, -6.5]);
    for (const t of [[0, -10], [-16, 9], [18, 12], [-2, 18], [41, 0]]) line([0, 0], t);
    c.font = '700 30px "Segoe UI", sans-serif';
    c.textAlign = 'center';
    for (const [id, loc] of Object.entries(Data.LOCATIONS)) {
      const known = s.discovered.includes(id);
      if (loc.secret && !known) continue;
      const [x, y] = at(loc.pos);
      c.fillStyle = known ? '#c0392b' : '#555';
      c.beginPath();
      c.arc(x, y, 20 * k, 0, 7);
      c.fill();
      c.lineWidth = 4 * k;
      c.strokeStyle = '#fff';
      c.stroke();
      if (mini) continue;
      c.fillStyle = '#fff';
      c.strokeStyle = '#2a1708';
      c.lineWidth = 6;
      const name = known ? loc.name : '???';
      c.strokeText(name, x, y + 56);
      c.fillText(name, x, y + 56);
    }
    const [gx, gy] = at(Data.GATE);
    c.fillStyle = s.badges.length ? '#7fd05a' : '#7a1f1a';
    c.fillRect(gx - 12 * k, gy - 30 * k, 16 * k, 60 * k);
    const [px, py] = at(this.game.playerPos());
    // Mũi tên chỉ hướng Mèn đang quay mặt
    const p = this.game.player, r = 26 * k;
    c.save();
    c.translate(px, py);
    c.rotate(Math.atan2(p.fz, p.fx));
    c.beginPath();
    c.moveTo(r * 1.25, 0);
    c.lineTo(-r * 0.8, r * 0.8);
    c.lineTo(-r * 0.35, 0);
    c.lineTo(-r * 0.8, -r * 0.8);
    c.closePath();
    c.fillStyle = '#ffd23a';
    c.fill();
    c.lineWidth = 5 * k;
    c.lineJoin = 'round';
    c.strokeStyle = '#3a2410';
    c.stroke();
    c.restore();
    if (mini) return;
    c.fillStyle = '#ffe2a0';
    c.strokeStyle = '#2a1708';
    c.lineWidth = 6;
    c.strokeText('Mèn', px, py - 38);
    c.fillText('Mèn', px, py - 38);
  }
}
