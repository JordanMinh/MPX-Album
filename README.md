# MPX

MPX là trang album ảnh lấy ảnh từ Google Drive. Bản GitHub Pages hiển thị album, cho khách đánh dấu, ghi chú và xuất danh sách lựa chọn trên thiết bị.

## Xuất bản bằng GitHub Pages

1. Tạo repository trên GitHub và đưa các tệp trong thư mục này lên nhánh `main`.
2. Mở **Settings → Pages**.
3. Ở **Build and deployment**, chọn **Deploy from a branch**, nhánh `main`, thư mục `/docs`, rồi lưu.
4. Mở địa chỉ GitHub Pages hiển thị trong phần Pages sau khi xuất bản.

## Thêm ảnh từ Google Drive

Chỉnh `docs/albums.json` trên GitHub. Mỗi ảnh cần tên và liên kết tới tệp Drive có thể xem bằng liên kết. Ảnh được mở trong trình xem Drive và không được lưu trong repository.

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

Thay `FILE_ID` bằng mã tệp thực. Thêm hoặc xóa phần tử trong `photos` để cập nhật album. Có thể thêm `downloadUrl` nếu có liên kết tải do Drive cung cấp. Mặc định nút tải mở trình xem Drive.

Bản Pages không tự liệt kê thư mục Drive. Hãy thêm liên kết từng tệp vào JSON. Lựa chọn và ghi chú của khách được lưu trên thiết bị và có thể xuất TXT.

## Máy chủ Node.js tùy chọn

Mã ở thư mục gốc hỗ trợ đăng ký, duyệt tài khoản, quản lý album và nhận lựa chọn. Các tính năng này cần nơi chạy Node.js và lưu dữ liệu tài khoản. GitHub Pages chỉ phục vụ trang tĩnh trong `docs/`.

Cài Node.js 20 trở lên rồi chạy `npm start`. Mở `http://127.0.0.1:3000`. Chọn **Đăng nhập → Thiết lập quản trị lần đầu**. Trong phần quản lý album mẫu, cấu hình Google Drive API key để thêm liên kết ảnh hoặc thư mục Drive. Ảnh mới được phát từ Drive khi xem hoặc tải, MPX lưu thông tin liên kết.

Sau khi thay đổi CSS hoặc phông trong `public/`, chạy `npm run build:pages` để cập nhật tài nguyên trong `docs/`.

Tài liệu [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site) và [Google Drive API](https://developers.google.com/workspace/drive/api/guides/manage-downloads).
