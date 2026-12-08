# Model 3D

Thả tệp `.glb` vào thư mục này, đặt tên theo bảng dưới, là game dùng model đó thay cho khối dựng sẵn. Ô nào chưa có tệp thì vẫn hiện khối cũ, nên có thể thay dần từng cái.

## Cách làm

1. Xuất model ra `.glb` (một tệp, gồm cả texture).
2. Đặt tên theo cột "Tên tệp", chép vào đây.
3. Chạy `node tools/serve.js`, mở http://localhost:8123. Góc trên sẽ báo đã nạp những model nào, tệp nào hỏng, tên nào không khớp.
4. Trước khi đẩy lên GitHub mà chưa chạy bước 3, chạy `node tools/models.js` để cập nhật `manifest.json`.

## Tên tệp

| Tên tệp | Dùng cho | Cỡ trong game |
|---|---|---|
| `men.glb` | Dế Mèn (người chơi) | cao 1,5 |
| `cu_kien.glb` | Cụ Kiến | cao 1,3 |
| `thay_ve.glb` | Thầy Ve Sầu | cao 1,3 |
| `co_buom.glb` | Cô Bướm | cao 1,5 |
| `chu_gong.glb` | Chú Gọng Vó | cao 1,7 |
| `quan.glb` | Quan Bọ Ngựa | cao 2,3 (game nhân thêm 1,5) |
| `de_choat.glb` | Dế Choắt | cao 1,4 (game nhân 0,75) |
| `chi_coc.glb` | Chị Cốc (Chương 1) | cao 2,4 (game nhân 1,7) |
| `linh_gac.glb` | Hai lính gác cổng phủ | cao 2,1 |
| `bo_xit.glb` | Quái Bọ Xít | cao 1,0 |
| `nhen.glb` | Quái Nhện Rừng | cao 1,3 |
| `ong.glb` | Quái Ong Đất | cao 1,6 |
| `nhen_chua.glb` | Trùm Nhện Chúa | cao 1,3 (game nhân 2,6) |
| `dinh.glb` | Đình làng | ngang 16 |
| `phu.glb` | Nhà chính Phủ Trấn (tường rào giữ nguyên) | ngang 13 |
| `truong.glb` | Trường làng | ngang 9,6 |
| `nha.glb` | Nhà dân (5 căn dùng chung) | ngang theo từng căn |
| `sap_cho.glb` | Sạp chợ (4 sạp) | ngang 3,2 |
| `gieng.glb` | Giếng làng | cao 2,9 |
| `den_long.glb` | Cột đèn lồng | cao 2,5 |
| `cay.glb` | Cây thường và hàng cây viền làng | cao khoảng 4,6 |
| `cay_da.glb` | Cây đa đầu làng | cao 8,6 |
| `tre.glb` | Bụi tre | cao 5,5 |
| `chum.glb` | Chum sành | cao 1,2 |
| `suong.glb` | Giọt sương | cao 0,7 |
| `thoc.glb` | Hạt thóc | cao 0,6 |

Cổng trấn, rương, bến nước, ruộng và mặt đất chưa có ô, vẫn dựng bằng khối.

## Yêu cầu với model

- Mặt trước quay về **+Z**, trục đứng là **+Y** (mặc định của glTF).
- Không cần đúng tỉ lệ hay đúng gốc toạ độ: game tự co theo cỡ ở bảng, tự đặt chân chạm đất và căn giữa.
- Nhân vật có hoạt ảnh: clip có tên chứa `idle` (hoặc `stand`) dùng khi đứng, chứa `walk` (hoặc `run`) dùng khi đi. Không có clip thì model đứng yên.
- Nên giữ mỗi tệp dưới vài MB, vì người chơi tải qua mạng. Model nén Draco đọc được.

## Chỉnh tay trong `manifest.json`

`tools/models.js` chỉ thêm, bớt mục theo tệp có trong thư mục và giữ nguyên các chỉnh tay này:

```json
{
  "men": {
    "file": "men.glb",
    "scale": 1.2,
    "rotY": 180,
    "y": 0.05,
    "fit": "height",
    "anims": { "idle": "Armature|Breathing", "walk": "Armature|Run" }
  }
}
```

- `scale`: nhân thêm sau khi tự co.
- `rotY`: xoay quanh trục đứng, tính bằng độ (dùng khi model quay sai hướng).
- `y`: nâng lên hoặc hạ xuống.
- `fit`: `height` (co theo chiều cao) hoặc `width` (co theo bề ngang).
- `anims`: chỉ đích danh tên clip khi tên không chứa `idle`, `walk`.
