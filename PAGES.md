# MPX trên GitHub Pages

## Xuất bản

1. Đưa nội dung dự án lên repository GitHub của bạn. Không đưa thư mục `data/` hoặc `config.local.json` lên GitHub.
2. Trong repository mở **Settings → Pages**.
3. Ở **Build and deployment**, chọn **Deploy from a branch**, chọn nhánh `main` và thư mục `/docs`, sau đó lưu.
4. GitHub hiển thị địa chỉ trang sau khi hoàn tất xuất bản.

Trang Pages lấy ảnh trực tiếp bằng trình xem Google Drive. Ảnh không được lưu trong repository hoặc thư mục `docs/`.

## Thêm và xóa ảnh

Chỉnh `docs/albums.json` trên GitHub. Mỗi ảnh dùng liên kết tới **tệp** Google Drive có quyền xem cho bất kỳ ai có liên kết. Một thư mục Drive cần được mở để lấy link từng ảnh cho bản Pages.

```json
{
  "albums": [
    {
      "id": "album-mau",
      "title": "Album mẫu MPX",
      "photos": [
        {
          "name": "DSC_001.jpg",
          "url": "https://drive.google.com/file/d/FILE_ID/view"
        }
      ]
    }
  ]
}
```

Thay `FILE_ID` bằng mã tệp thực. Thêm hoặc xóa một phần tử trong `photos` để cập nhật album. Có thể thêm `downloadUrl` bằng liên kết tải do Drive cung cấp. Khi không có, nút mở trình xem Drive để khách tải nếu được phép.

Khách đánh dấu và ghi chú trên thiết bị, sau đó xuất danh sách TXT. Bản Pages không có máy chủ để đăng nhập, duyệt tài khoản hoặc nhận danh sách gửi về.

## Bản có tài khoản và quản trị

Mã Node.js ở thư mục gốc hỗ trợ tài khoản, duyệt thành viên, quản lý album mẫu và nhận lựa chọn. Máy chủ cần một nơi chạy Node.js và lưu dữ liệu tài khoản. Ảnh Drive được phát trực tiếp qua máy chủ khi xem hoặc tải, MPX chỉ lưu mã và thông tin ảnh mới. Cấu hình Google Drive API key trong phần quản lý album mẫu để nhập ảnh hoặc thư mục. Khi dùng Pages riêng, các chức năng máy chủ này không hoạt động trên Pages.

Nếu thay đổi CSS hoặc phông ở `public/`, chạy `npm run build:pages` để cập nhật tài nguyên trong `docs/`.
