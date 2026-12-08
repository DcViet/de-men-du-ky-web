// Mạch truyện chính theo chương. Chương 1: Bài học đầu đời (đào hang, Dế Choắt, chị Cốc).
// Lời thoại viết mới, chỉ bám theo diễn biến của truyện.
import * as THREE from 'three';
import * as Data from './data.js';
import { Bug } from './bugs.js';
import { ball, box, cyl, label } from './builder.js';

const DIG = { title: 'Đào hang', goal: 'Bổ càng đúng nhịp 3 trên 5 lần', rounds: 5, need: 3, speed: 0.8, zone: 0.24, action: 'Đào!' };
const COC_SPEED = 6.6;

export class Story {
  constructor(game) {
    this.game = game;
    this.chase = null;
    this.coc = null;
    this.grave = null;
  }

  get s() { return this.game.state; }
  q(id) { return this.s.questState(id); }

  // Mở đầu game mới.
  begin() {
    this.game.hud.say([
      ['', 'Chương 1 · Bài học đầu đời'],
      ['', 'Mèn là một chàng dế thanh niên cường tráng ở làng Bờ Ruộng. Càng mẫm bóng, râu dài, đi đứng lúc nào cũng ra dáng con nhà võ.'],
      ['Dế Mèn', 'Cả cái xóm này ai bì được với ta? Việc đầu tiên: về đào hang cho thật sâu, thật đẹp.'],
    ], () => this.s.startQuest('c1_hang'));
  }

  // Dấu "!" trên đầu Dế Choắt.
  choatMark() {
    return this.q('c1_choat') === 'active' || this.q('c1_loi_cuoi') === 'active' || (!this.s.flags.choatGone && this.q('thoc_choat') !== 'done' && this.q('c1_coc') !== 'done');
  }

  // Khớp thế giới với tiến trình: Choắt còn hay mất, chị Cốc, nấm mộ.
  sync() {
    const g = this.game, s = this.s, choat = g.npcs.de_choat;
    if (s.flags.choatGone && choat.group.visible) {
      choat.group.visible = false;
      g.setSpot('de_choat', null);
      g.village.colliders = g.village.colliders.filter((c) => c.id !== 'npc_de_choat');
    }
    choat.bug.group.rotation.z = this.q('c1_loi_cuoi') === 'active' ? 1.35 : 0;
    const wantCoc = this.q('c1_coc') === 'active' || this.q('c1_tron') === 'active';
    if (wantCoc && !this.coc) this._spawnCoc();
    if (!wantCoc && this.coc) { g.scene.remove(this.coc.group); this.coc = null; g.setSpot('coc', null); this.chase = null; }
    if (this.q('c1_tron') === 'active' && !this.chase) this._startChase(false);
    const wantGrave = this.q('c1_mo') !== '';
    if (wantGrave && !g.spots.some((sp) => sp.id === 'mo_choat')) {
      g.setSpot('mo_choat', { id: 'mo_choat', pos: Data.GRAVE, radius: 2.6, title: 'Bãi cỏ xanh', hint: 'Chỗ yên nghỉ của Dế Choắt' });
    }
    if (this.q('c1_mo') === 'done' && !this.grave) this._buildGrave();
  }

  _spawnCoc() {
    const g = this.game, bug = new Bug('stork', '#e4e9ee', 'chi_coc');
    bug.group.scale.setScalar(1.7);
    const group = new THREE.Group();
    group.position.set(Data.COC_POS[0], 0, Data.COC_POS[1]);
    group.add(bug.group);
    label(group, 'Chị Cốc', [0, 4.6, 0], 0.5);
    g.scene.add(group);
    this.coc = { bug, group, x: Data.COC_POS[0], z: Data.COC_POS[1] };
    g.setSpot('coc', { id: 'coc', pos: Data.COC_POS, radius: 4.2, title: 'Chị Cốc', hint: 'Đang rỉa lông bên bến nước' });
  }

  _buildGrave() {
    const g = new THREE.Group(), [x, z] = Data.GRAVE;
    g.position.set(x, 0, z);
    ball(g, 0.9, '#7a9a4a', [0, 0.1, 0], [1.3, 0.55, 1]);
    box(g, [0.5, 0.8, 0.14], '#9a968c', [0, 0.55, -0.9]);
    for (const [fx, fz, c] of [[-0.7, 0.6, '#ffffff'], [0.6, 0.7, '#f5e050'], [0.1, 0.95, '#f08fb0']]) {
      cyl(g, 0.02, 0.02, 0.4, '#5f9a3e', [fx, 0.2, fz]);
      ball(g, 0.12, c, [fx, 0.44, fz]);
    }
    this.game.scene.add(g);
    this.grave = g;
  }

  // Trả true nếu mạch truyện đã xử lý lần tương tác này.
  interact(id) {
    const hud = this.game.hud, s = this.s;
    if (id === 'hang_men') return this._hang(), true;
    if (id === 'coc') return this._coc(), true;
    if (id === 'mo_choat') return this._grave(), true;
    if (id !== 'de_choat') return false;
    if (s.flags.choatGone) return true;
    if (this.q('c1_choat') === 'active') return this._choatVisit(), true;
    if (this.q('c1_loi_cuoi') === 'active') return this._lastWords(), true;
    return false;  // còn lại: việc nhờ nhặt thóc
  }

  _hang() {
    const g = this.game, hud = g.hud, s = this.s;
    if (this.q('c1_hang') === 'active') {
      hud.say([
        ['Dế Mèn', 'Hang phải có ngách thượng, ngách hậu, lối thoát hiểm đàng hoàng. Nào, bổ càng xuống!'],
      ], () => g.play('timing', DIG, (ok) => {
        if (!ok) { hud.say([['Dế Mèn', 'Đất rắn quá. Nghỉ lấy hơi rồi đào tiếp.']]); return; }
        s.finishQuest('c1_hang');
        s.startQuest('c1_choat');
        s.reward('Hang sâu, ngách rộng', { xp: 25, coins: 10 });
        hud.say([
          ['Dế Mèn', 'Đẹp! Hang thế này mới xứng với ta. Sang xem cái hang của thằng Choắt hàng xóm ra sao nào.'],
        ]);
      }));
    } else if (this.q('c1_hang') === '') {
      hud.say([['Dế Mèn', 'Hang của ta đây.']]);
    } else {
      if (g.hp < g.maxHp()) g.heal(g.maxHp());
      hud.say([['Dế Mèn', s.flags.c1 ? 'Hang vẫn sâu và mát. Chỉ có điều từ nay bên hàng xóm vắng hẳn một tiếng gọi.' : 'Hang của ta: sâu, mát, nhiều ngách. Chui vào đây thì chẳng ai làm gì nổi.']]);
    }
  }

  _choatVisit() {
    const s = this.s;
    this.game.hud.say([
      ['Dế Mèn', 'Chú mày ăn ở kiểu gì mà hang nông choèn thế này? Có đứa nào ghé mỏ vào là xong đời.'],
      ['Dế Choắt', 'Em ốm yếu quá, đào chẳng nổi anh ạ. Hay anh cho em đào một cái ngách thông sang hang anh, lỡ có chuyện thì em chạy sang?'],
      { who: 'Mèn đáp', text: 'Choắt đang nhìn Mèn chờ câu trả lời.', options: ['Hang ta là của ta. Chú tự lo lấy!', 'Thông sang để chú làm bẩn hang ta à? Thôi đi!'] },
      ['Dế Choắt', 'Vâng... thế thì thôi ạ.'],
      ['', 'Mèn quay lưng đi về, trong bụng còn lấy làm đắc ý. Lúc ấy Mèn chưa biết mình vừa bỏ lỡ điều gì.'],
      ['', 'Chiều xuống. Ngoài bến nước có tiếng vỗ cánh: chị Cốc vừa bay về.'],
    ], () => {
      s.finishQuest('c1_choat');
      s.startQuest('c1_coc');
    });
  }

  _coc() {
    const s = this.s;
    if (this.q('c1_coc') !== 'active') return;
    this.game.hud.say([
      ['', 'Chị Cốc đứng rỉa lông bên mép nước, cao lêu nghêu, cái mỏ dài và nhọn.'],
      { who: 'Mèn nghĩ', text: 'Cái tính nghịch ranh nổi lên.', options: ['Trêu chị ta một mẻ cho vui!', 'Chị ta to thế kia... để lúc khác.'],
        onPick: (i) => (this.teased = i === 0) ? [
          ['Dế Mèn', '(Mèn cất giọng véo von hát một câu chòng ghẹo, cố ý cho chị Cốc nghe thấy.)'],
          ['Chị Cốc', 'Đứa nào? Đứa nào dám trêu tao đấy?!'],
          ['', 'Chạy! Về hang của Mèn ở góc tây nam làng, trước khi chị Cốc tìm ra!'],
        ] : [['', 'Mèn lảng ra xa. Nhưng cái ý định ấy vẫn ngứa ngáy trong lòng.']] },
    ], () => {
      if (this.q('c1_coc') !== 'active' || !this.teased) return;
      this.teased = false;
      s.finishQuest('c1_coc');
      s.startQuest('c1_tron');
    });
  }

  _startChase(fromPond) {
    const g = this.game;
    if (fromPond) g.teleport(Data.COC_POS[0] - 4, Data.COC_POS[1]);
    this.coc.x = Data.COC_POS[0];
    this.coc.z = Data.COC_POS[1];
    this.chase = { wait: 1.2 };
    g.setSpot('coc', null);
  }

  update(dt) {
    const c = this.coc;
    if (c) {
      c.bug.moving = !!this.chase && this.chase.wait <= 0;
      c.bug.update(dt);
      c.group.position.set(c.x, 0, c.z);
    }
    if (!this.chase) return;
    const g = this.game, p = g.player, hud = g.hud;
    if (Math.hypot(p.x - Data.HANG_MEN[0], p.z - Data.HANG_MEN[1]) < 3.2) { this._hidden(); return; }
    this.chase.wait -= dt;
    if (this.chase.wait > 0) return;
    const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz) || 0.001;
    c.x += dx / d * COC_SPEED * dt;
    c.z += dz / d * COC_SPEED * dt;
    c.bug.group.rotation.y = Math.atan2(dx, dz);
    if (d < 1.7 && p.dash <= 0) {
      hud.say([['', 'Cái mỏ chị Cốc sượt qua lưng! Mèn lăn một vòng thoát ra. Phải chạy lại từ bến nước, đừng dừng chân.']], () => this._startChase(true));
      this.chase = { wait: 99 };
    }
  }

  // Mèn về tới hang: chị Cốc trút giận lên Dế Choắt.
  _hidden() {
    const g = this.game, s = this.s, choat = g.npcs.de_choat.info.pos;
    this.chase = null;
    this.coc.x = choat[0] + 2.2;
    this.coc.z = choat[1] + 1;
    this.coc.bug.group.rotation.y = -1.2;
    g.hud.say([
      ['', 'Mèn chui tọt vào hang, nằm im thin thít. Chị Cốc không thấy Mèn đâu, lại thấy Dế Choắt đang loay hoay trước cửa hang nhà nó.'],
      ['Chị Cốc', 'À, ra là mày trêu tao!'],
      ['Dế Choắt', 'Thưa chị, không phải em...'],
      ['', 'Chị Cốc chẳng nghe. Mổ hai cái, rồi vỗ cánh bay đi. Trong hang, Mèn nghe rõ từng tiếng mà không dám ló đầu ra.'],
    ], () => {
      s.finishQuest('c1_tron');
      s.startQuest('c1_loi_cuoi');
    });
  }

  _lastWords() {
    const s = this.s;
    this.game.hud.say([
      ['Dế Mèn', 'Choắt ơi! Nào tôi có ngờ cơ sự lại ra nông nỗi này. Tôi hối lắm...'],
      ['Dế Choắt', 'Em vốn yếu, chẳng trách ai được. Nhưng trước khi nhắm mắt, em có một lời muốn nói với anh.'],
      ['Dế Choắt', 'Sống mà quen thói hung hăng, làm gì cũng chẳng nghĩ trước nghĩ sau, thì sớm muộn cũng tự rước hoạ vào mình đấy anh ạ.'],
      { who: 'Mèn nói', text: 'Giọng Choắt nhỏ dần.', options: ['Tôi sai rồi. Tôi xin nhớ lời chú suốt đời.', 'Giá mà tôi để chú đào cái ngách ấy...'] },
      ['', 'Dế Choắt tắt thở. Mèn đứng lặng hồi lâu.'],
    ], () => {
      s.flags.choatGone = true;
      if (this.q('thoc_choat') === 'active') delete s.quests.thoc_choat;
      s.finishQuest('c1_loi_cuoi');
      s.startQuest('c1_mo');
    });
  }

  _grave() {
    const s = this.s, hud = this.game.hud;
    if (this.q('c1_mo') === 'done') { hud.say([['', 'Mộ Dế Choắt. Mèn đứng lặng một lát rồi mới đi.']]); return; }
    hud.say([
      ['', 'Mèn đưa Choắt ra bãi cỏ xanh, đắp một nấm mộ nhỏ.'],
      ['Dế Mèn', 'Bài học đầu tiên trong đời, tôi phải trả bằng mạng của một người bạn. Từ nay tôi sẽ sống khác.'],
    ], () => {
      s.finishQuest('c1_mo');
      s.flags.c1 = true;
      s.reward('Hết Chương 1 · Bài học đầu đời', { xp: 80, coins: 30 });
      hud.say([['', 'Chương 2 đang được viết. Trong lúc chờ: gặp cụ Kiến ở đình để lo việc làng, hoặc ra cổng nam khám phá Bãi Cỏ Hoang.']]);
    });
  }
}
