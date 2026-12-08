// Tiến trình người chơi: cấp, xu, nhiệm vụ, sưu tập, thành tựu, lưu game.
import * as Data from './data.js';

const SAVE_KEY = 'trang-de-men-v1';

export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

export class State {
  constructor(persist = true) {
    this.persist = persist;
    this.handlers = { changed: [], toast: [], reward: [] };
    this.fromObject({});
  }

  on(event, fn) { this.handlers[event].push(fn); }
  emit(event, ...args) { for (const fn of this.handlers[event]) fn(...args); }
  toast(text) { this.emit('toast', text); }

  xpNeeded() { return 40 + this.level * 30; }

  addXp(n) {
    this.xp += n;
    while (this.xp >= this.xpNeeded()) {
      this.xp -= this.xpNeeded();
      this.level += 1;
      this.toast(`Lên cấp ${this.level}!`);
    }
    this.touch();
  }

  addCoins(n) { this.coins += n; this.touch(); }
  count(item) { return this.items[item] || 0; }
  totalKills() { return Object.values(this.kills).reduce((a, b) => a + b, 0); }

  addItem(item, n = 1) {
    this.items[item] = this.count(item) + n;
    if (this.items[item] <= 0) delete this.items[item];
    this.touch();
  }

  questState(id) { return this.quests[id] || ''; }

  startQuest(id) {
    if (this.questState(id) !== '') return;
    this.quests[id] = 'active';
    this.toast('Nhiệm vụ mới: ' + Data.QUESTS[id].name);
    this.touch();
  }

  finishQuest(id) {
    if (this.questState(id) === 'done') return;
    this.quests[id] = 'done';
    this.toast('Xong nhiệm vụ: ' + Data.QUESTS[id].name);
    this.touch();
  }

  trackedQuest() {
    return Data.QUEST_ORDER.find((id) => this.questState(id) === 'active') || '';
  }

  discover(id) {
    if (this.discovered.includes(id)) return false;
    this.discovered.push(id);
    this.touch();
    return true;
  }

  // r: {xp, coins, item, badge}
  reward(title, r) {
    const lines = [];
    if (r.badge) { this.badges.push(r.badge); lines.push('Huy hiệu: ' + Data.BADGE_NAME); }
    if (r.item) { this.items[r.item] = this.count(r.item) + 1; lines.push('Nhận: ' + Data.ITEMS[r.item]); }
    if (r.coins) { this.coins += r.coins; lines.push(`+${r.coins} xu`); }
    if (r.xp) { lines.push(`+${r.xp} kinh nghiệm`); this.addXp(r.xp); }
    this.touch();
    this.emit('reward', title, lines);
  }

  buy(id) {
    const entry = Data.SHOP.find((e) => e.id === id);
    if (!entry || this.costumes.includes(id) || this.coins < entry.price) return false;
    this.coins -= entry.price;
    this.costumes.push(id);
    this.costume = id;
    this.toast('Đã mua: ' + entry.name);
    this.touch();
    return true;
  }

  wear(id) {
    if (id === '' || this.costumes.includes(id)) { this.costume = id; this.touch(); }
  }

  achievementMet(id) {
    const w = this.wins;
    switch (id) {
      case 'buoc_dau': return this.questState('ra_mat') === 'done';
      case 'pha_chum': return this.jars >= 5;
      case 'tinh_mat': return this.questState('suong_som') === 'done';
      case 'thong_lang': return this.discovered.length >= Object.keys(Data.LOCATIONS).length;
      case 'bac_thay': return (w.riddle || 0) >= 3 && (w.memory || 0) >= 3 && (w.timing || 0) >= 3;
      case 'trang_lang': return this.badges.includes(Data.BADGE_ID);
      case 'dung_si': return (this.kills.nhen_chua || 0) > 0;
    }
    return false;
  }

  touch() {
    for (const entry of Data.ACHIEVEMENTS) {
      if (!this.achievements.includes(entry.id) && this.achievementMet(entry.id)) {
        this.achievements.push(entry.id);
        this.coins += 10;
        this.toast(`Thành tựu: ${entry.name} (+10 xu)`);
      }
    }
    this.emit('changed');
    this.save();
  }

  toObject() {
    const { level, xp, coins, items, badges, quests, discovered, collected, costumes, costume, wins, jars, daily, achievements, flags, kills } = this;
    return { level, xp, coins, items, badges, quests, discovered, collected, costumes, costume, wins, jars, daily, achievements, flags, kills };
  }

  fromObject(d) {
    this.level = d.level || 1;
    this.xp = d.xp || 0;
    this.coins = d.coins || 0;
    this.items = d.items || {};
    this.badges = d.badges || [];
    this.quests = d.quests || {};
    this.discovered = d.discovered || [];
    this.collected = d.collected || [];
    this.costumes = d.costumes || [];
    this.costume = d.costume || '';
    this.wins = d.wins || {};
    this.jars = d.jars || 0;
    this.daily = d.daily || '';
    this.achievements = d.achievements || [];
    this.flags = d.flags || {};
    this.kills = d.kills || {};
  }

  save() {
    if (!this.persist) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.toObject())); } catch (e) { /* bộ nhớ đầy hoặc bị chặn */ }
  }

  load() {
    if (!this.persist) return;
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) this.fromObject(JSON.parse(raw));
    } catch (e) { /* dữ liệu hỏng: chơi lại từ đầu */ }
  }

  reset() {
    this.fromObject({});
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* bỏ qua */ }
  }
}
