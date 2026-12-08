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
      else if (hud.choice) hud.choose(0);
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

    // Chương 1 theo truyện
    check(s.questState('c1_hang') === 'active', 'mở đầu Chương 1: về đào hang');
    game.interact('hang_men'); skip();
    check(!!hud.minigame, 'đào hang là một trò bấm đúng nhịp');
    solve(); skip();
    check(s.questState('c1_hang') === 'done' && s.questState('c1_choat') === 'active', 'đào xong hang, sang nhà Choắt');
    game.interact('de_choat'); skip();
    check(s.questState('c1_coc') === 'active' && !!game.story.coc, 'Mèn từ chối Choắt, chị Cốc xuất hiện ở bến nước');
    for (const p of game.pickups.filter((p) => p.kind === 'rice')) { game.teleport(p.x, p.z); steps(); skip(); }
    game.interact('de_choat'); skip();
    check(s.questState('thoc_choat') === 'active', 'trong lúc ấy vẫn nhận được việc nhặt thóc cho Choắt');
    game.interact('de_choat'); skip();
    check(s.questState('thoc_choat') === 'done' && s.count('thoc') === 0, 'đưa thóc cho Dế Choắt');
    game.teleport(Data.COC_POS[0] - 3, Data.COC_POS[1]);
    game.interact('coc'); skip();
    check(s.questState('c1_tron') === 'active' && !!game.story.chase, 'trêu chị Cốc thì bị đuổi');
    const cocX = game.story.coc.x;
    game.teleport(Data.COC_POS[0] - 22, Data.COC_POS[1] - 6);
    steps(120);
    check(game.story.coc.x < cocX - 1, 'chị Cốc đuổi theo Mèn');
    game.teleport(Data.HANG_MEN[0], Data.HANG_MEN[1] - 2); steps(2); skip();
    check(s.questState('c1_loi_cuoi') === 'active' && !game.story.coc, 'trốn kịp vào hang, chị Cốc bỏ đi');
    game.interact('de_choat'); skip();
    check(s.flags.choatGone && !game.npcs.de_choat.group.visible && s.questState('c1_mo') === 'active', 'Choắt trăng trối rồi mất');
    game.interact('mo_choat'); skip();
    check(s.flags.c1 && s.questState('c1_mo') === 'done' && !!game.story.grave, 'đắp mộ, hết Chương 1');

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

    for (const loc of Object.values(Data.LOCATIONS)) { game.teleport(loc.pos[0], loc.pos[1] + 3); steps(); skip(); }
    check(s.discovered.length === Object.keys(Data.LOCATIONS).length, 'khám phá đủ mọi địa điểm');
    game.interact('chest'); skip();
    check(s.collected.includes('ruong'), 'mở rương bí mật');

    // Vùng hoang và chiến đấu
    check(game.combat.enemies.length > 30 && s.questState('bai_co') === 'active', 'vùng hoang có quái, nhận việc dẹp bãi cỏ');
    skip();
    game.teleport(4, 33); steps(2);
    check(Math.abs(game.player.z - 33) < 0.1, 'đi được qua cổng nam');
    game.teleport(60, -10); steps(2);
    check(game.player.x <= 42.01, 'không đi lọt ra ngoài ranh giới làng');
    const foe = game.combat.enemies.find((e) => e.type === 'bo_xit');
    game.teleport(foe.x, foe.z - 1.8); steps(2);
    check(foe.state !== 'idle', 'quái phát hiện Mèn');
    check(game.hp === game.maxHp() && game.maxHp() > 102, 'lên cấp thì máu tối đa tăng và hồi đầy');
    const hpBefore = game.hp;
    for (let i = 0; i < 240 && game.hp === hpBefore; i++) { steps(1); skip(); }
    check(game.hp < hpBefore, 'quái đánh trúng, Mèn mất máu');
    game.cooldown.chirp = 0;
    game.useSkill('chirp');
    check(foe.stun > 0 && foe.hp < foe.def.hp, 'chiêu Gáy gây sát thương và làm choáng');
    const xp0 = s.xp + s.level * 1000, kills0 = s.totalKills();
    for (let i = 0; i < 40 && foe.state !== 'dead'; i++) { game.cooldown.kick = 0; game.useSkill('kick'); steps(1); }
    skip();
    check(foe.state === 'dead' && s.totalKills() === kills0 + 1 && s.xp + s.level * 1000 > xp0, 'đạp hạ quái, được kinh nghiệm');
    game.safeUntil = 0;
    game.hurt(99999); skip();
    check(Math.hypot(game.player.x - Data.START[0], game.player.z - Data.START[1]) < 1 && game.hp === game.maxHp(), 'hết máu thì về sân đình, hồi đầy');
    for (const e of game.combat.enemies.filter((e) => !e.def.boss && e.state !== 'dead').slice(0, 8)) game.combat.damage(e, 9999);
    skip();
    check(s.questState('bai_co') === 'done' && s.questState('nhen_chua') === 'active', 'hạ đủ quái, mở việc Nhện Chúa');
    const boss = game.combat.enemies.find((e) => e.def.boss);
    game.teleport(boss.x, boss.z - 5);
    game.combat.damage(boss, 250); steps(2);
    check(game.combat.enemies.some((e) => e.temp) && game.combat.activeBoss() === boss, 'Nhện Chúa dưới nửa máu thì gọi nhện con');
    game.combat.damage(boss, 9999); skip();
    check(s.questState('nhen_chua') === 'done' && s.count('to_nhen') === 1 && s.achievements.includes('dung_si'), 'hạ Nhện Chúa, nhận thưởng');
    game.teleport(0, 3);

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
    check(s.badges.includes(Data.BADGE_ID) && s.count('suong') === 5 && s.costume === 'non_la' && s.kills.nhen_chua === 1, 'nạp lại tiến trình đã lưu');
  } catch (e) {
    results.push('FAIL lỗi khi chạy: ' + (e.stack || e));
  }
  window.__test = { results, failures: results.filter((r) => r.startsWith('FAIL')).length };
  console.log(results.join('\n'));
}
