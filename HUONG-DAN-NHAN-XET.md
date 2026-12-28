# Lưu nhận xét vào Google Sheet

1. Tạo một Google Sheet mới. Hàng 1: Thời gian, Họ tên, Email, Chủ đề, Số sao, Nội dung.
2. Trong Sheet: Tiện ích mở rộng > Apps Script. Xóa mã cũ, dán đoạn dưới rồi lưu.

```js
function doPost(e) {
  const p = e.parameter;
  // Dấu ' ở đầu để Sheet không hiểu chữ người dùng nhập là công thức
  const text = (v) => "'" + String(v || "").slice(0, 1000);
  SpreadsheetApp.getActiveSpreadsheet().getSheets()[0].appendRow(
    [new Date(), text(p.name), text(p.email), text(p.topic), Number(p.stars), text(p.message)]);
  return ContentService.createTextOutput("ok");
}
```

3. Triển khai > Tùy chọn triển khai mới > loại Ứng dụng web. Thực thi bằng: Tôi. Ai có quyền truy cập: Bất kỳ ai.
4. Cấp quyền, chép link kết thúc bằng `/exec`.
5. Mở `extra.js`, dán link vào `const FEEDBACK_URL = "";`, rồi tải lại web lên GitHub Pages.
6. Gửi thử một nhận xét và kiểm tra Sheet có thêm dòng.

Giữ Sheet ở chế độ riêng tư vì có email người gửi.
