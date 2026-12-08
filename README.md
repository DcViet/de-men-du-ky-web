# Trạng Dế Mèn — Làng Bờ Ruộng

Game phiêu lưu 3D chạy thẳng trên trình duyệt, viết bằng Three.js, không cần bước build.

Chơi: https://dcviet.github.io/de-men-du-ky-web/

Game phiêu lưu, giải đố đi theo các chương của truyện. Chương 1 "Bài học đầu đời": Mèn đào hang, coi thường Dế Choắt, trêu chị Cốc và nhận bài học đầu tiên. Nhân vật được nhân hoá (dáng người, có áo quần). Việc phụ: đấu trí với Quan Bọ Ngựa trong làng, đánh quái ở Bãi Cỏ Hoang ngoài cổng nam. Nhân vật Dế Mèn lấy cảm hứng từ truyện của Tô Hoài (còn bản quyền); đây là bản thử nghiệm phi thương mại, lời thoại viết mới.

| Việc | Phím | Cảm ứng |
|---|---|---|
| Đi | WASD / mũi tên | Joystick góc trái dưới |
| Tương tác, qua lời thoại | E / Enter | Nút "Tương tác", chạm khung thoại |
| Mở, đóng bản đồ | M | Chạm bản đồ nhỏ góc phải trên |
| Đạp (đánh quái, vỡ chum) | J | Nút Đạp |
| Nhảy lướt (né đòn) | Space | Nút Nhảy |
| Gáy (làm quái choáng, soi sương) | K | Nút Gáy |

## Chạy trên máy

```
node tools/serve.js
```

Rồi mở http://localhost:8123. Thêm `?test` để tự kiểm (kết quả ở `window.__test` và console), `?nosave` để không lưu tiến trình.

## Thay model 3D

Thả tệp `.glb` đúng tên (ví dụ `men.glb`, `dinh.glb`, `cay.glb`) vào `assets/models/` rồi tải lại trang. Bảng tên và yêu cầu ở [assets/models/README.md](assets/models/README.md).

## Cấu trúc

| Tệp | Vai trò |
|---|---|
| `js/data.js` | Dữ liệu: địa điểm, nhân vật, nhiệm vụ, câu đố, cửa hàng. Thêm Trấn mới ở đây |
| `js/state.js` | Tiến trình, thưởng, thành tựu, lưu vào localStorage |
| `js/builder.js`, `js/bugs.js`, `js/village.js` | Hình 3D dựng từ khối cơ bản, dùng khi ô chưa có model |
| `js/models.js`, `assets/models/` | Nạp model `.glb` thay khối dựng sẵn. Xem `assets/models/README.md` |
| `js/story.js` | Mạch truyện chính theo chương (hiện có Chương 1) |
| `js/combat.js` | Quái, trùm, giọt mật hồi sức. Chỉ số ở `ENEMIES`, chỗ đứng ở `CAMPS` trong `data.js` |
| `js/minigames.js` | Khung mini-game và 3 trò: Giải đố, Lật hình, Nhảy lá sen |
| `js/hud.js`, `css/style.css` | Giao diện HTML: HUD, joystick, nút chiêu, 6 bảng |
| `js/main.js` | Vòng lặp, va chạm, kỹ năng, tương tác, thử thách Quan |
| `js/selftest.js` | Tự kiểm: chơi hết bản dọc bằng mã |

Three.js nạp từ CDN jsDelivr (bản 0.170.0), nên cần mạng khi chơi.
