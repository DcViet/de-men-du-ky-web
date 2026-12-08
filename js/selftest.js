// Tự kiểm: mở trang với ?test để chơi hết bản dọc bằng mã, kết quả ở window.__test.
import * as Data from './data.js';
import { Riddle, Memory } from './minigames.js';

export async function run(game) {
  const results = [];
  const s = game.state, hud = game.hud;
  const check = (ok, what) => { results.push((ok ? 'OK   ' : 'FAIL ') + what); };
  const steps = (n = 3) => { for (let i = 0; i < n; i++) game.step(1 / 60); };
  const skip = () => {
    for (let i = 0; i < 60; i++) {
      if (hud.rewardActive()) hud.closeReward();
      else if (hud.dialogueActive()) hud.advance();
      else return;
    }
  };
  // Chơi thật mini-game đang mở cho tới khi thắng.
  const solve = () => {
    const mg = hud.minigame;
    mg.delay = 0;
    for (let i = 0; i < 300 && !mg.done; i++) {
      if (mg instanceof Riddle) mg.answer(mg.current().correct);
      else if (mg instanceof Memory) {
        const a = mg.cards.findIndex((c) => c.state === 0);
        const b = mg.cards.findIndex((c, j) => j !== a && c.state === 0 && c.symbol === mg.cards[a].symbol);
        mg.flip(a);
        mg.flip(b);
      } else {
        mg.marker = mg.zoneStart + mg.zoneWidth() / 2;
        mg.press();
      }
      mg.update(0.05);
    }
  };

  try {
    check(hud.dialogueActive(), 'mở game có lời dẫn');
    skip();
    check(Object.keys(game.npcs).length === 6 && game.pickups.length === 8 && game.jars.length === 10, 'làng có đủ nhân vật, vật nhặt, chum');

    game.interact('quan'); skip();
    check(!hud.minigame, 'chưa có thiếp thì quan không tiếp');
    game.interact('thay_ve'); skip();
    check(!hud.minigame, 'chưa ra mắt thì chưa được chơi');
    game.interact('cu_kien'); skip();
    check(s.questState('ra_mat') === 'done' && s.questState('chu_thay') === 'active', 'ra mắt cụ Kiến, nhận 3 việc');

    for (const [id, item] of [['thay_ve', 'thiep_chu'], ['co_buom', 'thiep_cho'], ['chu_gong', 'thiep_ben']]) {
      game.interact(id); skip();
      check(!!hud.minigame, `${id} mở mini-game`);
      solve(); skip();
      check(s.count(item) === 1, `thắng trò của ${id}, nhận thiếp`);
    }
    check(s.questState('dau_tri') === 'active', 'đủ 3 thiếp, mở việc đấu trí');

    game.interact('thay_ve'); skip();
    let coins = s.coins;
    hud.minigame.finish(false, 0); skip();
    check(s.coins === coins && !hud.minigame, 'bỏ cuộc thì không có thưởng');

    game.interact('quan');
    for (let i = 0; i < 3; i++) {
      skip();
      check(!!hud.minigame, `thử thách Quan, vòng ${i + 1}`);
      solve();
    }
    skip();
    check(s.badges.includes(Data.BADGE_ID), 'thắng Quan, nhận ấn trấn');
    check(s.questState('dau_tri') === 'done' && s.level > 1, 'xong việc chính, đã lên cấp');
    check(!game.village.colliders.some((c) => c.id === 'gate'), 'cổng sang trấn sau đã mở');

    for (const p of game.pickups.slice()) { game.teleport(p.x, p.z); steps(); skip(); }
    check(s.count('suong') === 5 && s.questState('suong_som') === 'done', 'nhặt đủ 5 giọt sương');
    game.interact('de_choat'); skip();
    game.interact('de_choat'); skip();
    check(s.questState('thoc_choat') === 'done' && s.count('thoc') === 0, 'đưa thóc cho Dế Choắt');

    const jar = game.jars[0];
    game.teleport(jar.x, jar.z - 1.5);
    game.player.fx = 0; game.player.fz = 1;
    coins = s.coins;
    check(game.useSkill('kick'), 'dùng chiêu Đạp');
    check(s.coins > coins && game.jars.length === 9, 'đạp vỡ chum được xu');
    check(!game.useSkill('kick'), 'chiêu đang hồi thì không dùng được');
    game.teleport(0, 8);
    game.useSkill('dash');
    steps(20);
    check(Math.hypot(game.player.x, game.player.z - 8) > 3, 'chiêu Nhảy lướt đi xa');

    // Va chạm: đi thẳng vào đình không được xuyên qua
    game.teleport(0, -9.5);
    game.player.fx = 0; game.player.fz = -1;
    game.cooldown.dash = 0;
    game.useSkill('dash');
    steps(20);
    check(game.player.z > -11.5, 'không xuyên qua tường đình');

    for (const loc of Object.values(Data.LOCATIONS)) { game.teleport(loc.pos[0], loc.pos[1] + 3); steps(); }
    check(s.discovered.length === Object.keys(Data.LOCATIONS).length, 'khám phá đủ mọi địa điểm');
    game.interact('chest'); skip();
    check(s.collected.includes('ruong'), 'mở rương bí mật');

    s.addCoins(200);
    check(s.buy('non_la') && s.costume === 'non_la', 'mua và đội nón lá');
    check(!s.buy('non_la'), 'không mua trùng');
    for (const [tab] of hud.tabs) hud.openPanel(tab);
    hud.closePanel();
    check(!hud.blocking(), 'mở và đóng đủ 6 bảng');
    check(s.achievements.includes('trang_lang') && s.achievements.includes('thong_lang'), 'nhận thành tựu');

    const saved = JSON.parse(JSON.stringify(s.toObject()));
    s.fromObject({});
    check(s.level === 1 && !s.badges.length, 'xoá tiến trình');
    s.fromObject(saved);
    check(s.badges.includes(Data.BADGE_ID) && s.count('suong') === 5 && s.costume === 'non_la', 'nạp lại tiến trình đã lưu');
  } catch (e) {
    results.push('FAIL lỗi khi chạy: ' + (e.stack || e));
  }
  window.__test = { results, failures: results.filter((r) => r.startsWith('FAIL')).length };
  console.log(results.join('\n'));
}
