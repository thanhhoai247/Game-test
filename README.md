# 🏝️ Grow Island

Game giải đố kiểu **GROW** chơi trên iPhone (HTML5, không cần cài đặt thêm gì).
Chạm vào các biểu tượng để chúng lớn lên. Vật này cần vật kia đạt cấp nhất định mới lớn được,
và có thứ còn cản nhau, nên **thứ tự bấm** là mấu chốt. Đưa cả 8 vật lên MAX trong ít lượt nhất (hoàn hảo = 24 lượt).

## Chơi trên iPhone
1. Bật GitHub Pages: *Settings → Pages → Deploy from a branch → chọn nhánh + thư mục `/ (root)`*.
2. Mở `https://<tên-user>.github.io/Game-test/` bằng Safari.
3. Bấm nút Chia sẻ → **Thêm vào Màn hình chính** để chơi toàn màn hình như app.

Chạy thử trên máy tính: `npx http-server .` rồi mở trang bằng trình duyệt.

## Kiểm tra màn chơi
`node solve.js` xác nhận màn chơi thắng được và in một lời giải mẫu.
Luật chơi nằm trong `rules.js`, có thể sửa để tạo màn mới.

---

# 🔍 Đuổi Hình Bắt Chữ

Game đố chữ tiếng Việt, nằm riêng trong thư mục `duoi-hinh-bat-chu/`. Mở file `duoi-hinh-bat-chu/index.html`
bằng trình duyệt là chơi được, không cần cài đặt. Nếu đã bật GitHub Pages: `https://<tên-user>.github.io/Game-test/duoi-hinh-bat-chu/`.

- Chủ đề: ca dao tục ngữ, câu nói hot trend, tên bài hát, tên phim, truyện cổ tích, trò chơi dân gian, câu chúc Tết, từ ngữ, món ăn Việt, địa danh, tuổi thơ 8x 9x, lễ Tết, chuyện công sở, hoặc trộn tất cả (169 câu).
- Mỗi lượt tối đa 10 câu ngẫu nhiên, ưu tiên câu chưa gặp. Đúng được 10 điểm, mỗi gợi ý trừ 3 điểm.
- Hai cách trả lời: ghép từng chữ cái, hoặc gõ cả câu vào một ô (có dấu hay không dấu đều được). Đổi ở màn hình chính hoặc ngay lúc chơi.
- Đồng hồ: chọn sẵn 15 giây đến 2 phút, chỉnh từng 5 giây, hoặc không giới hạn. Bấm vào đồng hồ để đổi giờ khi đang chơi.
- Nhạc nền và hiệu ứng âm thanh được tạo trực tiếp bằng Web Audio, giai điệu tự soạn.

| File | Nội dung |
|---|---|
| `puzzles.js` | Đề bài: `a` đáp án, `c` chủ đề, `kind` loại câu, `e` giải thích |
| `game.js` | Luật chơi, đồng hồ, giao diện |
| `music.js` | Nhạc nền và hiệu ứng |
| `tranh/`, `tranh.js` | Tranh của từng câu (mỗi câu một ảnh ghép nhiều lớp) và vị trí các lớp để cử động |
| `hinh/` | Biểu tượng, logo, nền |
| `ve/` | Nguồn tranh: `but.js` bút vẽ và nhân vật, `canh.js` cảnh của từng câu, `hinh.js` hình giao diện, `dung.js` và `ghep.py` xuất ảnh |
| `fonts/` | Phông viết tay Playpen Sans và Mali (SIL OFL 1.1) |

Thêm câu mới: thêm một dòng vào `PUZZLES`, thêm cảnh cùng tên vào `ve/canh.js`, rồi trong `ve/` chạy
`node dung.js tranh <thư mục tạm>`, `python3 ghep.py <thư mục tạm>`, `python3 ghep.py <thư mục tạm> js` (cần Playwright và Pillow).

Giấy phép tranh: `tranh/`, `hinh/` và `ve/openmoji/` dùng CC BY-SA 4.0 vì có hình của [OpenMoji](https://openmoji.org), xem `tranh/GIAY-PHEP.txt`.
