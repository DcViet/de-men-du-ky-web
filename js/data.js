// Dữ liệu trò chơi: địa điểm, nhân vật, nhiệm vụ, câu đố, cửa hàng.
// Thêm Trấn mới = thêm dữ liệu ở đây, không sửa hệ thống.

export const TRAN_NAME = 'Trấn Bờ Ruộng';
export const BADGE_ID = 'an_bo_ruong';
export const BADGE_NAME = 'Ấn Trấn Bờ Ruộng';
export const NEXT_TRAN = 'Trấn Rừng Cỏ';
export const WORLD = { x: 42, z: 30 };  // nửa kích thước làng
// Vùng đi được: làng, lối qua cổng nam, Bãi Cỏ Hoang. Người chơi luôn nằm trong một trong các ô này.
export const WILD = { x0: -100, x1: 100, z0: 36, z1: 112 };
export const AREAS = [{ x0: -42, x1: 42, z0: -30, z1: 30 }, { x0: 1.5, x1: 6.5, z0: 29, z1: 37 }, WILD];
export const BOUNDS = { x0: -104, x1: 104, z0: -32, z1: 116 };
export const SOUTH_GATE = [4, 30.5];
export const BOSS_POS = [0, 104];
export const HANG_MEN = [-19, 25];
export const COC_POS = [16.5, 19];
export const GRAVE = [-7, 27];
export const START = [-19, 21];
export const GATE = [41, 0];
export const CHEST = [0, -24];
export const POND = [27, 19];

// pos = [x, z]
export const LOCATIONS = {
  hang_men: { name: 'Hang Dế Mèn', pos: HANG_MEN, use: 'Nhà của Mèn, vào nghỉ để hồi sức' },
  dinh: { name: 'Đình làng', pos: [0, -14], use: 'Nhận việc làng, điểm danh mỗi ngày' },
  phu: { name: 'Phủ Trấn', pos: [26, -14], use: 'Đấu trí với Quan Bọ Ngựa' },
  truong: { name: 'Trường học', pos: [-26, -14], use: 'Giải đố cùng thầy Ve Sầu' },
  cho: { name: 'Chợ quê', pos: [-16, 10], use: 'Lật hình tìm cặp với cô Bướm' },
  ben: { name: 'Bến nước', pos: [20, 13], use: 'Nhảy lá sen với chú Gọng Vó' },
  nha_choat: { name: 'Nhà Dế Choắt', pos: [-2, 20], use: 'Việc vặt giúp hàng xóm' },
  bi_mat: { name: 'Hốc đá sau đình', pos: [0, -24], use: 'Chỗ giấu rương', secret: true },
  bai_co: { name: 'Bãi Cỏ Hoang', pos: [4, 46], use: 'Vùng hoang ngoài cổng nam, có quái', wild: true },
  rung_nam: { name: 'Rừng Nấm', pos: [-62, 66], use: 'Nhện rừng giăng tơ giữa các cây nấm', wild: true },
  dam_lau: { name: 'Đầm Lau', pos: [60, 64], use: 'Ong đất làm tổ quanh vũng nước', wild: true },
  hang_nhen: { name: 'Hang Nhện Chúa', pos: [0, 96], use: 'Sào huyệt của trùm vùng hoang', wild: true },
};

export const NPCS = [
  { id: 'cu_kien', kind: 'ant', name: 'Cụ Kiến', role: 'Tiên chỉ làng', pos: [0, -8.5], color: '#8a2f1c', scale: 1.0 },
  { id: 'thay_ve', kind: 'cicada', name: 'Thầy Ve Sầu', role: 'Thầy đồ', pos: [-26, -8.5], color: '#6f8a5a', scale: 1.1 },
  { id: 'co_buom', kind: 'butterfly', name: 'Cô Bướm', role: 'Bán hàng xén', pos: [-16, 7.5], color: '#e86aa0', scale: 1.0 },
  { id: 'chu_gong', kind: 'strider', name: 'Chú Gọng Vó', role: 'Lái đò', pos: [18.5, 12.5], color: '#4f6f8f', scale: 1.0 },
  { id: 'quan', kind: 'mantis', name: 'Quan Bọ Ngựa', role: 'Tri phủ', pos: [26, -8], color: '#3f9b3a', scale: 1.5 },
  { id: 'de_choat', kind: 'cricket', name: 'Dế Choắt', role: 'Hàng xóm', pos: [-2, 16.5], color: '#b59b6a', scale: 0.75 },
];

export const QUEST_ORDER = ['c1_hang', 'c1_choat', 'c1_coc', 'c1_tron', 'c1_loi_cuoi', 'c1_mo', 'ra_mat', 'chu_thay', 'cho_que', 'ben_nuoc', 'dau_tri', 'thoc_choat', 'suong_som', 'bai_co', 'nhen_chua'];
export const HUNT_GOAL = 8;
// main: true là mạch truyện theo chương; còn lại là việc phụ.
export const QUESTS = {
  c1_hang: { name: 'Chương 1: Hang của Mèn', goal: 'Về hang ở góc tây nam làng và đào cho thật sâu', main: true },
  c1_choat: { name: 'Chương 1: Người hàng xóm', goal: 'Sang nhà Dế Choắt ở phía nam sân đình', main: true },
  c1_coc: { name: 'Chương 1: Chiều bên bến nước', goal: 'Ra bến nước phía đông nam xem chị Cốc', main: true },
  c1_tron: { name: 'Chương 1: Chạy!', goal: 'Chạy về hang của Mèn ở góc tây nam làng, đừng để chị Cốc bắt kịp', main: true },
  c1_loi_cuoi: { name: 'Chương 1: Lời trăng trối', goal: 'Sang xem Dế Choắt ra sao', main: true },
  c1_mo: { name: 'Chương 1: Bài học đầu đời', goal: 'Đưa Choắt ra bãi cỏ xanh cạnh nhà, đắp mộ', main: true },
  ra_mat: { name: 'Ra mắt làng', goal: 'Gặp cụ Kiến trước Đình làng', main: false },
  chu_thay: { name: 'Chữ thầy Ve', goal: 'Thắng trò Giải đố ở Trường học', main: false },
  cho_que: { name: 'Tinh mắt chợ quê', goal: 'Thắng trò Lật hình ở Chợ quê', main: false },
  ben_nuoc: { name: 'Nhanh chân bến nước', goal: 'Thắng trò Nhảy lá sen ở Bến nước', main: false },
  dau_tri: { name: 'Đấu trí Quan Bọ Ngựa', goal: 'Mang 3 thiếp tới Phủ Trấn và thắng Quan', main: false },
  thoc_choat: { name: 'Thóc cho Choắt', goal: 'Nhặt 3 hạt thóc ở ruộng phía tây, mang cho Dế Choắt', main: false },
  suong_som: { name: 'Sương sớm', goal: 'Tìm 5 giọt sương giấu quanh làng (dùng chiêu Gáy để soi)', main: false },
  bai_co: { name: 'Dẹp yên bãi cỏ', goal: 'Hạ 8 con quái ở Bãi Cỏ Hoang', main: false },
  nhen_chua: { name: 'Hang Nhện Chúa', goal: 'Tìm hang ở cuối Bãi Cỏ Hoang (phía nam) và hạ Nhện Chúa', main: false },
};

export const ITEMS = {
  thiep_chu: 'Thiếp chữ của thầy Ve',
  thiep_cho: 'Thiếp chợ của cô Bướm',
  thiep_ben: 'Thiếp bến của chú Gọng Vó',
  thoc: 'Hạt thóc',
  suong: 'Giọt sương',
  to_nhen: 'Cuộn tơ Nhện Chúa',
};

export const GAME_NPCS = {
  thay_ve: { kind: 'riddle', quest: 'chu_thay', item: 'thiep_chu',
    intro: ['Ve ve ve... Muốn có thiếp tiến cử lên quan thì phải có chữ.', 'Trả lời câu đố của ta xem nào!'] },
  co_buom: { kind: 'memory', quest: 'cho_que', item: 'thiep_cho',
    intro: ['Hàng họ bày ra rồi lại úp vào. Cậu nhớ được chỗ nào với chỗ nào không?', 'Lật đúng hết các cặp thì tôi viết thiếp cho.'] },
  chu_gong: { kind: 'timing', quest: 'ben_nuoc', item: 'thiep_ben',
    intro: ['Qua bến này phải nhảy lá sen. Lỡ nhịp là tõm xuống nước!', 'Bấm đúng lúc lá sen trôi tới nhé.'] },
};

export const SHOP = [
  { id: 'non_la', name: 'Nón lá', price: 40, desc: 'Che nắng đi chợ' },
  { id: 'khan_do', name: 'Khăn đỏ', price: 60, desc: 'Quàng cổ cho oai' },
  { id: 'mu_trang', name: 'Mũ trạng', price: 120, desc: 'Mũ cánh chuồn của bậc trạng' },
];

export const ACHIEVEMENTS = [
  { id: 'buoc_dau', name: 'Bước chân đầu tiên', desc: 'Ra mắt cụ Kiến' },
  { id: 'pha_chum', name: 'Tay đạp chum', desc: 'Đạp vỡ 5 chum sành' },
  { id: 'tinh_mat', name: 'Mắt sương', desc: 'Tìm đủ 5 giọt sương' },
  { id: 'thong_lang', name: 'Thuộc làng như lòng bàn chân', desc: 'Khám phá mọi địa điểm, kể cả chỗ bí mật' },
  { id: 'bac_thay', name: 'Bậc thầy trò chơi', desc: 'Thắng cả 3 trò ở độ khó 3' },
  { id: 'trang_lang', name: 'Trạng làng', desc: 'Thắng Quan Bọ Ngựa, nhận ấn trấn' },
  { id: 'dung_si', name: 'Dũng sĩ bãi cỏ', desc: 'Hạ Nhện Chúa' },
];

export const DEW_SPOTS = [[-34, -21], [35, -23], [-37, 27], [37, 26], [11, 26]];
export const RICE_SPOTS = [[-30, 6], [-34, 15], [-26, 23]];
export const JAR_SPOTS = [[-12, 14.5], [-20, 15], [-23.5, 9.5], [2, 23.6], [-6, 23], [5.5, -10], [-5.5, -10], [20.5, -6.5], [13.4, 21], [-20, -7]];

// Quái vùng hoang. range: tầm đánh, aggro: tầm phát hiện, leash: đuổi xa nhất tính từ chỗ đứng.
export const ENEMIES = {
  bo_xit: { name: 'Bọ Xít', kind: 'stinkbug', color: '#7d8f3c', scale: 0.95, hp: 30, dmg: 6, speed: 3.4, range: 1.5, aggro: 9, leash: 20, xp: 8, coins: [2, 5], barY: 1.5, respawn: 45 },
  nhen: { name: 'Nhện Rừng', kind: 'spider', color: '#5d4a72', scale: 1.0, hp: 46, dmg: 9, speed: 4.6, range: 1.6, aggro: 10, leash: 22, xp: 13, coins: [4, 8], barY: 1.6, respawn: 50 },
  ong: { name: 'Ong Đất', kind: 'wasp', color: '#e0a82a', scale: 1.0, hp: 24, dmg: 8, speed: 5.6, range: 1.5, aggro: 11, leash: 24, xp: 11, coins: [3, 7], barY: 2.1, respawn: 45 },
  nhen_chua: { name: 'Nhện Chúa', kind: 'spider', color: '#7a2f4a', scale: 2.6, hp: 420, dmg: 15, speed: 3.3, range: 3.0, aggro: 13, leash: 20, xp: 150, coins: [60, 60], barY: 4.4, respawn: 180, boss: true },
};
// Mỗi trại sinh n con quanh pos.
export const CAMPS = [
  { type: 'bo_xit', pos: [-12, 54], n: 3 }, { type: 'bo_xit', pos: [22, 52], n: 3 }, { type: 'bo_xit', pos: [-32, 46], n: 2 },
  { type: 'bo_xit', pos: [40, 78], n: 3 }, { type: 'bo_xit', pos: [-30, 78], n: 3 }, { type: 'bo_xit', pos: [84, 46], n: 2 },
  { type: 'nhen', pos: [-52, 58], n: 2 }, { type: 'nhen', pos: [-72, 76], n: 3 }, { type: 'nhen', pos: [-50, 88], n: 3 }, { type: 'nhen', pos: [-88, 52], n: 2 },
  { type: 'ong', pos: [50, 58], n: 3 }, { type: 'ong', pos: [72, 72], n: 3 }, { type: 'ong', pos: [58, 92], n: 3 }, { type: 'ong', pos: [88, 96], n: 2 },
  { type: 'nhen', pos: [-12, 84], n: 2 }, { type: 'nhen', pos: [13, 86], n: 2 },
  { type: 'nhen_chua', pos: BOSS_POS, n: 1 },
];
export const WILD_PATHS = [
  [[4, 37], [4, 46]], [[4, 46], [-26, 58]], [[-26, 58], [-62, 66]], [[4, 46], [30, 58]], [[30, 58], [60, 64]],
  [[4, 46], [2, 70]], [[2, 70], [0, 96]],
];

// Câu đố dân gian và đố mẹo. correct = vị trí đáp án đúng.
export const RIDDLES = [
  { q: 'Vừa bằng hạt đỗ, ăn giỗ cả làng. Là con gì?', a: ['Con ruồi', 'Con kiến', 'Con ong'], correct: 0 },
  { q: 'Bốn chân mà chỉ ở nhà, khi nào khách đến kéo ra mời ngồi. Là cái gì?', a: ['Cái bàn', 'Cái ghế', 'Cái chõng'], correct: 1 },
  { q: 'Da trắng muốt, ruột trắng tinh, bạn với học sinh, thích cọ đầu vào bảng. Là gì?', a: ['Cục tẩy', 'Tờ giấy', 'Viên phấn'], correct: 2 },
  { q: 'Mình tròn mũi nhọn, chẳng phải bò trâu, uống nước ao sâu, lên cày ruộng cạn. Là gì?', a: ['Cái bút mực', 'Cái cày', 'Con cò'], correct: 0 },
  { q: 'Con gì đập thì sống, không đập thì chết?', a: ['Con muỗi', 'Con tim', 'Con trống'], correct: 1 },
  { q: 'Hè về áo đỏ như son, hè đi thay lá xanh non mượt mà. Là cây gì?', a: ['Cây gạo', 'Cây bàng', 'Cây phượng'], correct: 2 },
  { q: 'Quả gì năm múi, cắt ngang ra hình ngôi sao?', a: ['Quả khế', 'Quả na', 'Quả bưởi'], correct: 0 },
  { q: 'Con gì kêu suốt mùa hè, hết hè lột xác im re trên cành?', a: ['Con dế', 'Con ve sầu', 'Con ếch'], correct: 1 },
];

const QUAN_TRICKS = [
  { q: 'Quan hỏi: Con gì càng to lại càng nhỏ?', a: ['Con voi còi', 'Con cua, càng nó to thì thân nó nhỏ', 'Con kiến'], correct: 1 },
  { q: 'Quan hỏi: Cái gì của ta mà dân dùng nhiều hơn ta?', a: ['Cái tên của quan', 'Cái kiệu của quan', 'Cái ấn của quan'], correct: 0 },
  { q: 'Quan hỏi: Mười con chim đậu trên cành, ta bắn rơi một con. Trên cành còn mấy con?', a: ['Chín con', 'Một con', 'Không con nào, chúng bay hết'], correct: 2 },
];

const QUAN_FINAL = [
  { q: 'Quan gầm lên: Ngươi dám bảo ta thua một con dế à? Mèn đáp thế nào?',
    a: ['Bẩm không dám, quan lớn nhất trấn ạ.', 'Bẩm, quan chỉ thua cái lý. Mà lý thì của chung cả làng.', 'Thua thì đã sao? Ra sân đấm nhau đi!'], correct: 1 },
];

export const MEMORY_SYMBOLS = [
  ['Lúa', '#d6b94a'], ['Sen', '#e58fb0'], ['Tre', '#6aa84f'], ['Nón', '#d9c08a'],
  ['Trống', '#c0392b'], ['Diều', '#5fa8d3'], ['Cá', '#f08a3c'], ['Đèn', '#f2c94c'],
];

function shuffled(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function gameConfig(kind, difficulty) {
  if (kind === 'riddle') {
    const count = 2 + difficulty;
    return { title: 'Giải đố cùng thầy Ve Sầu', goal: `Trả lời đúng ít nhất ${count - 1} trên ${count} câu`,
      questions: shuffled(RIDDLES).slice(0, count), need: count - 1, time: 19 - difficulty * 3 };
  }
  if (kind === 'memory') {
    const pairs = 2 + difficulty * 2;
    return { title: 'Lật hình chợ quê', goal: `Tìm đủ ${pairs} cặp hình trước khi hết giờ`, pairs, time: 30 + pairs * 6 };
  }
  const need = difficulty === 1 ? 3 : 4;
  return { title: 'Nhảy lá sen', goal: `Nhảy trúng lá sen ${need} trên 5 lần`, rounds: 5, need,
    speed: 0.55 + 0.3 * difficulty, zone: 0.28 - 0.05 * difficulty, action: 'Nhảy!' };
}

// Thử thách Tri phủ: chuỗi mô-đun mini-game dùng lại, chỉ đổi cấu hình.
export function quanSteps() {
  return [
    { kind: 'riddle',
      intro: [['Quan Bọ Ngựa', 'Ba cái thiếp quèn mà đòi gặp ta? Được. Trả lời ba câu hỏi của ta, sai hai câu thì nộp gấp đôi thuế sương!']],
      config: { title: 'Vòng 1: Quan hỏi mẹo', goal: 'Trả lời đúng ít nhất 2 trên 3 câu', questions: QUAN_TRICKS, need: 2, time: 18 } },
    { kind: 'timing',
      intro: [['Quan Bọ Ngựa', 'Giỏi mồm thôi! Để xem ngươi né được song đao của ta mấy nhát.'], ['Dế Mèn', '(Càng quan vung chậm lắm. Cứ nhắm đúng lúc mà lách.)']],
      config: { title: 'Vòng 2: Né song đao', goal: 'Né đúng nhịp 3 trên 5 nhát', rounds: 5, need: 3, speed: 1.1, zone: 0.2, action: 'Né!' } },
    { kind: 'riddle',
      intro: [['Quan Bọ Ngựa', 'Hộc... hộc... Ta... ta chưa thua!']],
      config: { title: 'Vòng 3: Một câu chốt hạ', goal: 'Chọn câu đáp khiến quan hết đường cãi', questions: QUAN_FINAL, need: 1, time: 25 } },
  ];
}
