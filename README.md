# AirSpec HVAC — Mobile Engineering Design PWA

Ứng dụng web di động (**PWA**) tính toán kỹ thuật **HVAC** chuẩn **TCVN 5687** & **ASHRAE Fundamentals**, hỗ trợ chuyển đổi trực tiếp giữa hệ **SI** (`kW`, `m³/h`, `L/s`, `mm`, `Pa/m`) và hệ **Imperial** (`BTU/h`, `RT`, `CFM`, `in`, `inWG/100ft`), hoạt động offline và cài đặt được lên màn hình chính iOS / Android.

## Tính năng chính

1. **Tính tải lạnh (`Tải lạnh`)**
   - Preset loại không gian (Văn phòng, Phòng ngủ, Phòng khách, Phòng họp, Nhà hàng, Showroom, Server, Lớp học) & vùng khí hậu Việt Nam (Bắc / Trung / Nam).
   - Bóc tách nhiệt hiện (Sensible) & nhiệt ẩn (Latent) từ vỏ bao che, kính hướng nắng, mái, chiếu sáng, thiết bị, người và gió tươi (Magnus-Tetens humidity ratio).
   - Đề xuất tự động loại hệ thống & công suất chuẩn (Split / Cassette / VRV / FCU / AHU / PAC) và chuyển nhanh lưu lượng sang tab **Ống gió**.

2. **Tính kích thước ống gió (`Ống gió`)**
   - Giải chính xác phương trình **Darcy-Weisbach + Colebrook-White** & đường kính tương đương **Huebscher**.
   - Hỗ trợ ống chữ nhật / ống tròn xoắn, phương pháp ma sát đều (Equal Friction) hoặc theo vận tốc, khống chế chiều cao `H max`.
   - Sơ đồ **SVG mặt cắt tỷ lệ thực**, cảnh báo vận tốc & tỷ lệ cạnh (`≤ 3:1` / `≤ 4:1`), bảng phương án ống vuông tương đương.
   - Ước tính độ dày tôn mạ kẽm, diện tích tôn (m²), khối lượng (kg) và số **đốt ống tiêu chuẩn 1180 mm** (tương thích quy trình Revit `CAD_TO_REVIT`).

3. **Tổn thất áp suất tĩnh (`Tổn thất`)**
   - Tính cột áp quạt (**ESP**) cho nhánh bất lợi nhất (ống thẳng + thư viện 20 loại phụ kiện/thiết bị với hệ số `ζ` và `ΔP` cố định).
   - Ước tính công suất trục quạt & công suất motor điện.

4. **Gió tươi & Thông gió (`Gió tươi`)**
   - Tính lưu lượng theo bội số **ACH** và mật độ người/diện tích (TCVN 5687 / ASHRAE 62.1), tự chọn giá trị chi phối.
   - Chọn nhanh kích thước cổ & mặt ngoài miệng gió (SAG, RAG, Linear Slot, Jet Nozzle, Louver).
   - Tích hợp máy tính định luật đồng dạng quạt (**Affinity Laws**: `Q ∝ N`, `P ∝ N²`, `kW ∝ N³`).

5. **Hồ sơ dự án & BOQ (`Hồ sơ`)**
   - Lưu trữ cục bộ (`localStorage`), tổng hợp công suất lạnh, diện tích/khối lượng tôn, tổng lưu lượng gió tươi.
   - Xuất báo cáo **CSV (mở được trực tiếp bằng Excel tiếng Việt UTF-8 BOM)**, **In / Lưu PDF**, và **Sao chép JSON** sẵn sàng tích hợp với add-in Revit / MCP.

## Chạy phát triển & kiểm thử

```bash
npm install
npm test        # Kiểm thử công thức kỹ thuật (node --test)
npm run dev     # Khởi chạy dev server
npm run build   # Build bản production (PWA + Service Worker)
npm run preview # Xem trước bản production
```

## Triển khai thành App Mobile (PWA)

Deploy thư mục `dist/` sau khi chạy `npm run build` lên GitHub Pages, Vercel hoặc Netlify (HTTPS). Trên iOS (Safari) hoặc Android (Chrome), chọn **“Thêm vào màn hình chính” (Add to Home Screen)** để sử dụng như ứng dụng native offline.
