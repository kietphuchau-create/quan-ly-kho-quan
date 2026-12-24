# Hướng dẫn Deploy Backend lên Render + Aiven MySQL

Cấu trúc giống dự án `MedSched`:
- **Frontend:** Vercel (`https://quan-ly-kho-quan.vercel.app`)
- **Backend:** Render (Node.js / Express — thư mục `backend/`)
- **Database:** Aiven for MySQL (tự tạo bảng & dữ liệu mẫu khi backend khởi động lần đầu)

## 1. Tạo MySQL trên Aiven (0đ)
1. Đăng nhập [aiven.io](https://aiven.io) → **Create Service → MySQL → Free**.
2. Chờ trạng thái **Running**, lấy 4 thông số: `Host`, `Port`, `Database name` (`defaultdb`), `User` (`avnadmin`), `Password`.

## 2. Tạo Web Service trên Render (0đ)
1. Đăng nhập [render.com](https://render.com) → **New + → Web Service**.
2. Chọn repo GitHub **`kietphuchau-create/quan-ly-kho-quan`**.
3. Điền cấu hình:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** `Free`
4. Thêm **Environment Variables**:
   - `DB_HOST` = *(Host từ Aiven)*
   - `DB_PORT` = *(Port từ Aiven)*
   - `DB_NAME` = `defaultdb`
   - `DB_USER` = `avnadmin`
   - `DB_PASSWORD` = *(Password từ Aiven)*
   - `DB_SSL` = `true`
   - `CORS_ORIGIN` = `https://quan-ly-kho-quan.vercel.app,http://localhost:5173`
5. Bấm **Create Web Service** → chờ deploy xong sẽ có link dạng `https://quan-ly-kho-quan-api.onrender.com`.

## 3. Nối Vercel Frontend với Render Backend
1. Vào Vercel project `quan-ly-kho-quan` → **Settings → Environment Variables**.
2. Thêm biến:
   - `VITE_API_URL` = `https://quan-ly-kho-quan-api.onrender.com` *(link Render của bạn, không có dấu `/` cuối)*
3. Vào **Deployments → Redeploy** để Vercel build lại với biến môi trường mới.

## 4. Giữ backend Render không ngủ (tùy chọn)
Dùng **UptimeRobot** ping đường dẫn `https://quan-ly-kho-quan-api.onrender.com/api/health` mỗi **5 phút**.
