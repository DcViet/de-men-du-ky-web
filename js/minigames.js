// Khung mini-game dùng lại và 3 trò. Mỗi trò nhận cấu hình, báo kết quả qua onDone(ok, điểm).
import * as Data from './data.js';

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

class MiniGame {
  constructor(config, onDone) {
    this.config = config;
    this.onDone = onDone;
    this.delay = 1.0;  // nghỉ giữa các lượt; test đặt về 0
    this.done = false;
    this.el = el('div', 'window game');
    this.el.append(el('h2', '', config.title || ''), el('div', 'goal', config.goal || ''));
    this.body = el('div');
    this.el.append(this.body);
    const footer = el('footer');
    const quit = el('button', 'quit', 'Bỏ cuộc');
    quit.onclick = () => this.finish(false, 0);
    footer.append(quit);
    this.el.append(footer);
  }

  finish(ok, score) {
    if (this.done) return;
    this.done = true;
    this.onDone(ok, score);
  }

  update() {}
  key() {}
}

// Giải đố / chọn câu đáp. config: questions [{q, a[], correct}], need, time.
export class Riddle extends MiniGame {
  constructor(config, onDone) {
    super(config, onDone);
    this.index = 0;
    this.correctCount = 0;
    this.wait = -1;
    this.progress = el('div', 'info');
    this.question = el('div', 'question');
    this.answers = el('div', 'answers');
    const bar = el('div', 'timebar');
    this.bar = el('div');
    bar.append(this.bar);
    this.feedback = el('div', 'feedback');
    this.body.append(this.progress, this.question, this.answers, bar, this.feedback);
    this.show();
  }

  current() { return this.config.questions[this.index]; }

  show() {
    const q = this.current();
    this.progress.textContent = `Câu ${this.index + 1} / ${this.config.questions.length}`;
    this.question.textContent = q.q;
    this.feedback.textContent = '';
    this.answers.replaceChildren(...q.a.map((text, i) => {
      const b = el('button', '', `${i + 1}.  ${text}`);
      b.onclick = () => this.answer(i);
      return b;
    }));
    this.timeLeft = this.config.time || 15;
  }

  answer(choice) {
    if (this.wait >= 0 || this.done) return;
    const q = this.current();
    const ok = choice === q.correct;
    if (ok) this.correctCount++;
    this.feedback.textContent = ok ? 'Đúng rồi!' : (choice < 0 ? 'Hết giờ! ' : 'Sai rồi. ') + 'Đáp án: ' + q.a[q.correct];
    this.feedback.className = 'feedback ' + (ok ? 'ok' : 'bad');
    [...this.answers.children].forEach((b, i) => {
      b.disabled = true;
      if (i === q.correct) b.classList.add('right');
      else if (i === choice) b.classList.add('wrong');
    });
    this.wait = this.delay;
  }

  update(dt) {
    if (this.done) return;
    if (this.wait >= 0) {
      this.wait -= dt;
      if (this.wait < 0) {
        if (this.index + 1 >= this.config.questions.length) this.finish(this.correctCount >= (this.config.need || 1), this.correctCount);
        else { this.index++; this.show(); }
      }
      return;
    }
    this.timeLeft -= dt;
    this.bar.style.width = Math.max(0, this.timeLeft / (this.config.time || 15) * 100) + '%';
    if (this.timeLeft <= 0) this.answer(-1);
  }

  key(code) {
    const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(code);
    if (n >= 0 && n < this.current().a.length) this.answer(n);
  }
}

// Lật hình tìm cặp. config: pairs, time.
export class Memory extends MiniGame {
  constructor(config, onDone) {
    super(config, onDone);
    const pairs = config.pairs || 4;
    const order = [];
    for (let i = 0; i < pairs; i++) order.push(i, i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    this.moves = 0;
    this.open = [];
    this.hideIn = -1;
    this.timeLeft = config.time || 60;
    this.info = el('div', 'info');
    const grid = el('div', 'cards' + (pairs > 6 ? ' small' : ''));
    this.cards = order.map((symbol, i) => {
      const button = el('button', 'card', '?');
      button.onclick = () => this.flip(i);
      grid.append(button);
      return { symbol, button, state: 0 };  // 0 úp, 1 mở, 2 đã ghép
    });
    const bar = el('div', 'timebar');
    this.bar = el('div');
    bar.append(this.bar);
    this.body.append(this.info, grid, bar);
  }

  paint(i) {
    const card = this.cards[i];
    const b = card.button;
    if (card.state === 0) {
      b.textContent = '?';
      b.className = 'card';
      b.style.background = '';
    } else {
      const [text, color] = Data.MEMORY_SYMBOLS[card.symbol];
      b.textContent = text;
      b.className = 'card open' + (card.state === 2 ? ' matched' : '');
      b.style.background = color;
    }
  }

  flip(i) {
    if (this.done || this.hideIn >= 0 || this.cards[i].state !== 0) return;
    this.cards[i].state = 1;
    this.paint(i);
    this.open.push(i);
    if (this.open.length < 2) return;
    this.moves++;
    const [a, b] = this.open;
    if (this.cards[a].symbol === this.cards[b].symbol) {
      this.cards[a].state = this.cards[b].state = 2;
      this.paint(a);
      this.paint(b);
      this.open = [];
      if (this.cards.every((c) => c.state === 2)) this.finish(true, Math.floor(this.timeLeft));
    } else {
      this.hideIn = this.delay * 0.7;
    }
  }

  update(dt) {
    if (this.done) return;
    if (this.hideIn >= 0) {
      this.hideIn -= dt;
      if (this.hideIn < 0) {
        for (const i of this.open) { this.cards[i].state = 0; this.paint(i); }
        this.open = [];
      }
    }
    this.timeLeft -= dt;
    this.bar.style.width = Math.max(0, this.timeLeft / (this.config.time || 60) * 100) + '%';
    this.info.textContent = `Số lượt lật: ${this.moves}`;
    if (this.timeLeft <= 0) this.finish(false, 0);
  }
}

// Bấm đúng nhịp. config: rounds, need, speed, zone (độ rộng vùng trúng 0..1), action.
export class Timing extends MiniGame {
  constructor(config, onDone) {
    super(config, onDone);
    this.round = 0;
    this.hits = 0;
    this.marker = 0;
    this.dir = 1;
    this.wait = -1;
    this.info = el('div', 'info');
    const track = el('div', 'track');
    this.zoneEl = el('div', 'zone');
    this.markerEl = el('div', 'marker');
    track.append(el('div', 'water'), this.zoneEl, this.markerEl);
    this.feedback = el('div', 'feedback');
    const hit = el('button', 'go hit', `${config.action || 'Bấm!'}  (Space)`);
    hit.onpointerdown = (e) => { e.preventDefault(); this.press(); };
    this.body.append(this.info, track, this.feedback, hit);
    this.newRound();
  }

  zoneWidth() { return this.config.zone || 0.2; }

  newRound() {
    this.zoneStart = 0.1 + Math.random() * (0.8 - this.zoneWidth());
    this.marker = 0;
    this.dir = 1;
    this.feedback.textContent = '';
    this.zoneEl.style.left = this.zoneStart * 100 + '%';
    this.zoneEl.style.width = this.zoneWidth() * 100 + '%';
  }

  press() {
    if (this.done || this.wait >= 0) return;
    const ok = this.marker >= this.zoneStart && this.marker <= this.zoneStart + this.zoneWidth();
    if (ok) this.hits++;
    this.feedback.textContent = ok ? 'Trúng!' : 'Trượt!';
    this.feedback.className = 'feedback ' + (ok ? 'ok' : 'bad');
    this.wait = this.delay * 0.6;
  }

  update(dt) {
    if (this.done) return;
    const rounds = this.config.rounds || 5;
    this.info.textContent = `Lượt ${this.round + 1} / ${rounds}     Trúng: ${this.hits}`;
    if (this.wait >= 0) {
      this.wait -= dt;
      if (this.wait < 0) {
        if (this.round + 1 >= rounds) this.finish(this.hits >= (this.config.need || 3), this.hits);
        else { this.round++; this.newRound(); }
      }
    } else {
      this.marker += this.dir * (this.config.speed || 1) * dt;
      if (this.marker >= 1) { this.marker = 1; this.dir = -1; }
      else if (this.marker <= 0) { this.marker = 0; this.dir = 1; }
    }
    this.markerEl.style.left = this.marker * 100 + '%';
  }

  key(code) { if (code === 'Space') this.press(); }
}

export const GAMES = { riddle: Riddle, memory: Memory, timing: Timing };
