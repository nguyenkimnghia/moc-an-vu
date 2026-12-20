# Cài form tư vấn → Google Sheet + email

Mất khoảng 10 phút, làm 1 lần. Không cần máy chủ, khách không cần đăng nhập.
Dùng tài khoản Google của xưởng (email nhận thông báo nên là email này).

## 1. Tạo Google Sheet
1. Vào https://sheets.new (đăng nhập Google của xưởng).
2. Đặt tên file, ví dụ **Mộc An Vũ – Khách tư vấn**.

## 2. Dán script
1. Trong Sheet: **Tiện ích mở rộng → Apps Script**.
2. Xoá hết nội dung có sẵn trong `Code.gs`, dán toàn bộ nội dung file [`Code.gs`](Code.gs) vào.
3. Sửa dòng `OWNER_EMAIL` thành email nhận thông báo (nhiều email thì cách nhau bằng dấu phẩy).
4. Bấm biểu tượng **Lưu** (💾).

## 3. Chạy thử và cấp quyền
1. Ở thanh trên, chọn hàm **chayThu** rồi bấm **Chạy**.
2. Google hỏi quyền: chọn tài khoản → **Nâng cao** → **Đi tới … (không an toàn)** → **Cho phép**.
   (Cảnh báo này là bình thường vì script do bạn tự tạo.)
3. Kiểm tra: Sheet có tab **Khách tư vấn** với 1 dòng "Khách thử", và hộp thư có email báo. Xoá dòng thử đi.

## 4. Triển khai thành Web app
1. Bấm **Triển khai → Tùy chọn triển khai mới**.
2. Bấm bánh răng ⚙ cạnh "Chọn loại" → **Ứng dụng web**.
3. Điền:
   - Thực thi với tư cách: **Tôi**
   - Người có quyền truy cập: **Bất kỳ ai** (bắt buộc, để khách gửi được mà không cần đăng nhập)
4. Bấm **Triển khai**, sao chép **URL ứng dụng web** (dạng `https://script.google.com/macros/s/.../exec`).

## 5. Dán URL vào trang web
Mở file `js/config.js` trong repo và dán URL vào:

```js
window.MAV_CONFIG = {
  scriptUrl: 'https://script.google.com/macros/s/XXXX/exec'
};
```

Có thể sửa ngay trên GitHub: mở file → biểu tượng bút chì → dán → **Commit changes**.
Khoảng 1–2 phút sau trang web cập nhật. Gửi thử 1 lần từ trang thật để kiểm tra.

> Hoặc gửi URL đó cho Claude, Claude dán giúp.

## Khi sửa script về sau
Phải triển khai lại thì thay đổi mới có hiệu lực, và giữ nguyên URL như sau:
**Triển khai → Quản lý tùy chọn triển khai → ✏ Chỉnh sửa → Phiên bản: Phiên bản mới → Triển khai.**
(Nếu chọn "Tùy chọn triển khai mới" sẽ ra URL khác, phải dán lại vào `config.js`.)

## Ghi chú
- Cột **Trạng thái** mặc định là "Mới", bạn tự đổi thành "Đã gọi", "Đã chốt"… để theo dõi.
- Tài khoản Gmail thường gửi được khoảng 100 email/ngày, quá đủ cho form tư vấn.
- Cùng 1 số điện thoại gửi lặp trong 60 giây sẽ chỉ ghi 1 lần. Form có ô bẫy chống bot spam.
- Script nhận trường `action`, nên sau này có thể thêm chat AI (giữ khoá API trong
  **Cài đặt dự án → Thuộc tính tập lệnh**, không lộ ra trang web) mà không phải đổi URL.
