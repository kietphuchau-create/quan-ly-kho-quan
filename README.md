# 01_quan-ly-kho-quan

Web quản lý **nhập quầy & kiểm tồn nguyên liệu** (trà, cà phê) thiết kế gọn nhẹ cho điện thoại, thay thế việc nhắn tin báo cáo thủ công qua Zalo.

Tham khảo stack và phong cách từ 2 dự án trong `D:\MonHocITC`:
- `01_HocTap/02_MonHoc_ITC/02_HK2/04_UngDung_Web/UDW` (React 19 + Vite + Tailwind CSS v4 + kiến trúc service + bảng màu kem/xanh rêu)
- `01_HocTap/01_CuocThi/03_Web_OnTap_TiengAnh` (cấu hình deploy public qua `netlify.toml`)

## Tính năng chính
- **Tồn kho hiện tại:** Hiện đủ 5 mặt hàng (`Lài đài lớn`, `Olong viên`, `Olong cám`, `CF`, `Trà đá`) cùng cảnh báo màu đỏ/vàng khi chạm ngưỡng sắp hết.
- **Báo cáo nhanh (Nhập quầy / Nhập thêm kho):** Bấm `+ / -` trên điện thoại, tự động liệt kê đủ tất cả các món để tránh báo sót. Có chế độ **Sửa tồn thực tế** nếu số đếm tay chênh lệch.
- **Tạo sẵn tin nhắn Zalo:** Copy 1 chạm ra đúng định dạng tin nhắn cũ để gửi Mợ út nếu cần.
- **Lịch sử báo cáo:** Dữ liệu mẫu khởi tạo sẵn từ 3 báo cáo thực tế (25/09, 05/10, 26/10/2026).
- **Cài đặt:** Tùy chỉnh tên quán, người nhận, danh sách nguyên liệu, ngưỡng cảnh báo, và tùy chọn **mã PIN** khi báo cáo/chỉnh sửa.

## Chạy ở máy local
```bash
npm install
npm run dev
```

## Build & Deploy public lên Netlify
```bash
npm run build
```
Sau đó đẩy lên GitHub rồi kết nối Netlify (đã có sẵn `netlify.toml`), hoặc kéo thả thư mục `dist/` lên Netlify Drop.

## Nâng cấp đồng bộ nhiều điện thoại (Firebase Firestore)
Hiện web chạy sẵn bằng `localStorage` để dùng thử ngay không cần cấu hình.
Khi muốn Mợ út và nhân viên mở link ở các điện thoại khác nhau mà **thấy dữ liệu chung real-time**:
1. Cài `npm install firebase`.
2. Sao chép `.env.example` thành `.env` và điền thông tin Firebase project.
3. Nối Firestore vào các hàm trong `src/services/inventoryService.js`.
