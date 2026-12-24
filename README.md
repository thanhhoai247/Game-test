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

- Chủ đề: ca dao tục ngữ, câu nói hot trend, tên bài hát, tên phim, từ ngữ, hoặc trộn tất cả.
- Mỗi lượt 10 câu ngẫu nhiên, ưu tiên câu chưa gặp. Đúng được 10 điểm, mỗi gợi ý trừ 3 điểm.
- Hình đố được vẽ riêng bằng SVG và emoji, không dùng ảnh của trang khác.
- Thêm câu mới: thêm một dòng vào mảng `PUZZLES` (`a` đáp án, `c` chủ đề, `e` giải thích, `g` hình vẽ).
