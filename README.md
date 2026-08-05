# Hệ thống Quản lý Ký túc xá — Frontend

Đồ án môn **Nhập môn Công nghệ phần mềm**.
Phiên bản **frontend-only**: không backend, không database — toàn bộ dữ liệu là mô phỏng (mock),
nhưng mọi chức năng đều hoạt động thật (thêm / sửa / xóa / tìm kiếm / lọc / sắp xếp / phân trang).

---

## 1. Chạy dự án

```bash
npm install
npm run dev          # http://localhost:5173
```

> ⚠️ Nếu thư mục `node_modules` đã tồn tại sẵn, hãy **xóa đi và cài lại**.
> Một số gói (esbuild, rollup) chứa binary phụ thuộc hệ điều hành nên không dùng chung giữa Linux và Windows.

Lệnh khác:

| Lệnh | Tác dụng |
|---|---|
| `npm run build` | Build production (chạy `tsc` kiểm tra kiểu trước) |
| `npm run typecheck` | Chỉ kiểm tra kiểu TypeScript |
| `npm run test` | **Chạy kiểm thử tầng nghiệp vụ** (không cần trình duyệt) |
| `npm run preview` | Xem thử bản build |

### Kiểm thử

```bash
npm run test              # chạy toàn bộ
npm run test regression   # chỉ chạy hồi quy P0–P2
npm run test p3-buoc1     # chỉ chạy bộ P3 bước 1
npm run test p3-buoc2     # chỉ chạy bộ P3 bước 2
npm run test p3-buoc3     # chỉ chạy bộ P3 bước 3
npm run test p3-buoc4     # chỉ chạy bộ P3 bước 4
npm run test p4-buoc1     # chỉ chạy bộ P4 bước 1 (hợp đồng)
```

Các bộ test nằm ở `tests/`, chạy trực tiếp trên tầng service với mock DB.
Vì chỉ gọi qua interface trong `services/contracts/`, các bộ test này **dùng lại
được nguyên vẹn khi thay mock bằng API thật**.

## 2. Tài khoản đăng nhập (mô phỏng)

| Tên đăng nhập | Mật khẩu | Vai trò |
|---|---|---|
| `sinhvien` | `123456` | Sinh viên |
| `nhanvien` | `123456` | Nhân viên Quản lý KTX |
| `admin` | `123456` | Quản trị viên |

Màn hình đăng nhập có sẵn nút chọn nhanh 3 vai trò. Mỗi vai trò thấy một sidebar khác nhau
theo đúng **ma trận phân quyền** trong tài liệu `doc/04_Actor_PhanQuyen_UseCase.md`.

### Hồ sơ sinh viên dành riêng cho demo

Bốn sinh viên **đầu danh sách “Đang học”** được bộ sinh dữ liệu giữ lại, cố tình **không**
phát đơn đăng ký như 206 sinh viên còn lại. Không có việc này thì tài khoản `sinhvien`
đã mang sẵn một đơn `Đã cấp giường` và **BR-00 sẽ chặn ngay ở bước 1** — không demo được
luồng đăng ký.

| Mã sinh viên | Họ tên | Giới tính | Vai trò trong demo |
|---|---|---|---|
| `B22000000` | Đỗ Nguyễn Đức Mạnh | Nam | **Tài khoản `sinhvien`.** Hồ sơ trống hoàn toàn để chạy luồng đăng ký từ đầu |
| `B22000002` | Võ Đức Long | Nam | Đang giữ chỗ giường `A1-101-G02` (phòng nam 4 người) |
| `B23000004` | Dương Hữu Phong | Nam | Đang giữ chỗ giường `A1-102-G05` (phòng nam 8 người) |
| `B24000003` | Nguyễn Mỹ Oanh | Nữ | Đang giữ chỗ giường `B1-101-G04` (phòng nữ 4 người) |

Ba hồ sơ giữ chỗ là **dữ liệu sinh viên, không phải tài khoản đăng nhập** — mục đích duy
nhất của chúng là để sơ đồ giường luôn có sẵn ô màu cam “Sinh viên khác đang giữ chỗ”,
minh họa quy tắc chặn của BR-02 mà không phải dựng bằng tay.

> Hạn giữ chỗ của ba hồ sơ này là **45 phút tính từ lúc sinh dữ liệu**, đủ dài cho một
> buổi demo. Hết hạn thì hệ thống tự trả giường về quỹ — đó chính là hành vi đúng của
> BR-02, không phải lỗi. Muốn dựng lại: menu avatar → *Khôi phục dữ liệu mẫu*.

Tài khoản `sinhvien` là nam nên chỉ nhìn thấy hai giường bị giữ ở khu nam; giường phòng nữ
quan sát được bằng tài khoản `nhanvien` hoặc `admin` qua màn hình *Sơ đồ giường*.

Các mã trên được **bộ kiểm thử `p3-buoc2` khẳng định lại**, nên nếu ai đó sửa bộ sinh dữ
liệu làm lệch danh sách này thì `npm run test` sẽ báo đỏ thay vì để tài liệu nói sai.

## 3. Kiến trúc — điểm quan trọng nhất

Yêu cầu: *"sau này kết nối Backend thật mà không phải viết lại Frontend"*.
Điều đó được bảo đảm bằng **lớp trừu tượng dịch vụ**:

```
UI (features/)
   ↓  chỉ biết interface, không biết mock hay HTTP
services/contracts/     ← ICrudService<T>: danhSach, chiTiet, tatCa, taoMoi, capNhat, xoa
   ↓
services/index.ts       ← FACTORY: đọc VITE_DATA_SOURCE để chọn cài đặt
   ↓
services/mock/  ⟷  services/http/
```

**Đổi sang backend thật:**

1. Viết `services/http/crud-http.service.ts` cài đặt `ICrudService<T>` bằng `fetch`/`axios`.
2. Export các service với **cùng tên biến** như `services/mock/index.ts`.
3. Đổi `VITE_DATA_SOURCE=http` trong `.env`.

Không phải sửa một dòng nào trong `src/features/`.

## 4. Cấu trúc thư mục

```
src/
├── app/            Providers, router, route guard theo vai trò
├── config/
│   ├── enums.ts        ⭐ Nguồn sự thật duy nhất cho mọi enum + nhãn + màu badge
│   ├── constants.ts    Tham số nghiệp vụ (thời gian giữ chỗ, phí hành chính, regex...)
│   └── navigation.ts   Cây sidebar + quyền truy cập từng mục
├── types/          Interface ánh xạ 1-1 với CDM v2
├── services/       ⭐ Lớp trừu tượng (contracts / mock / http)
├── mock/           Mock DB (in-memory + localStorage) và bộ sinh dữ liệu mẫu
├── components/
│   ├── ui/             shadcn/ui primitives
│   └── shared/         DataTable, StatusBadge, ConfirmDialog, EmptyState, StatCard...
├── layouts/        DashboardLayout: Sidebar + Topbar + Breadcrumb
├── features/       Tổ chức theo module nghiệp vụ (không theo loại file)
├── hooks/          useTableState, useDebounce
└── lib/            Tiện ích và hàm định dạng (tiền VNĐ, ngày, đếm ngược)
```

## 5. Quy ước đặt tên

| Đối tượng | Quy ước | Ví dụ |
|---|---|---|
| Interface / Type | PascalCase tiếng Việt không dấu | `SinhVien`, `DonDangKy` |
| Thuộc tính | camelCase, bỏ tiền tố CDM | `SV_HOTEN` → `hoTen` |
| Component | PascalCase tiếng Anh | `DataTable`, `StatusBadge` |
| Route | kebab-case không dấu | `/dang-ky/duyet-don` |
| Enum | PascalCase + giá trị SCREAMING_SNAKE | `TrangThaiDon.CHO_DUYET` |

## 6. Truy vết Business Rules trong mã nguồn

| BR | Vị trí cài đặt |
|---|---|
| BR-01 | `types/entities.ts` → `ThongKeQuyCho`; `config/enums.ts` → `TRANG_THAI_GIUONG_CHIEM_CHO` |
| BR-02 | `config/constants.ts` → `THOI_GIAN_GIU_CHO_PHUT`; `lib/format.ts` → `dinhDangDemNguoc` |
| BR-03 | `lib/format.ts` → `lamTronLen`; `CAU_HINH.LAM_TRON_LE_PHI` |
| BR-04 | `CAU_HINH.SO_FILE_MINH_CHUNG_TOI_DA`, `KICH_THUOC_FILE_TOI_DA_BYTE` |
| BR-05 | `config/enums.ts` → `CHUYEN_TRANG_THAI_DON_HOP_LE`, `laChuyenTrangThaiHopLe()` |
| BR-06 | `config/enums.ts` → `VAI_TRO_KE_THUA`; `app/guards.tsx` → `RequireRole` |
| BR-07 | `CAU_HINH.PHI_HANH_CHINH`; `LY_DO_HOAN_TIEN_TRU_PHI` |
| BR-08 | `config/constants.ts` → `sinhMaPhong()`, `sinhMaGiuong()`; `services/mock/index.ts` → `kiemTraTruocKhiXoa` |
| BR-09 | `types/entities.ts` → `NhatKyKiemToan` (chỉ đọc, không có API sửa/xóa) |

## 7. Tiến độ

| Phase | Nội dung | Trạng thái |
|---|---|---|
| **P0** | Nền tảng, layout, dark mode, auth 3 vai trò, service layer, DataTable | ✅ **Hoàn thành** |
| **P1** | **Danh mục**: Khu, Dãy nhà, Loại phòng, Phòng, Giường, Sơ đồ giường, Học vụ (Năm học → Lớp), Nhân viên | ✅ **Hoàn thành** |
| **P2** | **Đối tượng & tài sản**: Sinh viên (chi tiết, import/export, kỷ luật, nhóm ưu tiên), Loại thiết bị, Thiết bị, Phân bổ tài sản, Yêu cầu sửa chữa | ✅ **Hoàn thành** |
| **P3** | ⭐ **Lõi nghiệp vụ**: Đợt đăng ký · Đăng ký + Giữ chỗ 10 phút · Xét duyệt + Xếp phòng · Nhận/Trả/Chuyển phòng | ✅ **Hoàn thành** (4 bước) |
| **P4** | **Hợp đồng & tài chính** — chia bốn bước, xem bảng dưới | 🔄 **Đang làm** (xong P4.1) |
| P5 | Dashboard & báo cáo: Thống kê, Biểu đồ, Dashboard, Báo cáo | ⏳ |

Các màn hình chưa làm vẫn có route và hiển thị trang tạm ghi rõ thuộc phase nào —
để thấy được toàn cảnh hệ thống ngay từ bây giờ.

### Lộ trình P4

Thứ tự này bám theo CDM: hợp đồng làm trước vì hóa đơn và hoàn tiền đều tham chiếu tới nó.
Làm ngược lại sẽ phải refactor khi các phân hệ bắt đầu liên kết.

| Bước | Nội dung | Trạng thái |
|---|---|---|
| **P4.1** | **Quản lý hợp đồng lưu trú** (UC-23): danh sách · tạo · sửa dự thảo · kích hoạt · thanh lý · xóa dự thảo · chi tiết · hợp đồng của tôi | ✅ **Hoàn thành** (3 bước) |
| P4.2 | Gia hạn hợp đồng | ⏳ |
| P4.3 | Hóa đơn và Thanh toán | ⏳ |
| P4.4 | Hoàn tiền, thanh lý hợp đồng và các nghiệp vụ liên quan | ⏳ |

### Màn hình P1 đã hoàn thành (13 màn hình)

**Danh mục lưu trú**

| Màn hình | Route | Ghi chú |
|---|---|---|
| Khu ký túc xá | `/luu-tru/khu` | Đếm số dãy, số phòng trực thuộc |
| Dãy nhà | `/luu-tru/day-nha` | Phân công nhân viên phụ trách; số tầng giới hạn tầng của phòng |
| Loại phòng | `/luu-tru/loai-phong` | Phân loại nam/nữ + sức chứa mặc định |
| Phòng | `/luu-tru/phong` | Mã tự sinh BR-08, thanh quỹ chỗ BR-01, lọc theo khu/dãy/giới tính/tình trạng |
| Chi tiết phòng | `/luu-tru/phong/:maPhong` | Sơ đồ giường của phòng, ngừng khai thác / khôi phục từng giường |
| Sơ đồ giường | `/luu-tru/so-do` | Bản đồ trực quan theo tầng, mỗi ô là một giường |

**Danh mục học vụ**

| Màn hình | Route |
|---|---|
| Năm học | `/hoc-vu/nam-hoc` |
| Học kỳ | `/hoc-vu/hoc-ky` |
| Đơn vị đào tạo | `/hoc-vu/don-vi-dao-tao` |
| Ngành | `/hoc-vu/nganh` |
| Khóa học | `/hoc-vu/khoa-hoc` |
| Lớp | `/hoc-vu/lop` |

**Nhân sự:** Nhân viên quản lý — `/nhan-su/nhan-vien`

### Nghiệp vụ đã cài đặt ở P1

| Quy tắc | Cài đặt |
|---|---|
| **BR-08** — Sinh mã | `MaPhong = [MaDayNha]-[Tang][SoPhong]`, `MaGiuong = [MaPhong]-G[STT]`. Mã sinh tự động, khóa không cho sửa |
| **BR-08** — Cấm xóa vật lý | Mọi danh mục kiểm tra dữ liệu liên quan trước khi xóa, ném lỗi `V-08-1` kèm số bản ghi cụ thể |
| **BR-08** — Đổi sức chứa | Tăng → tự tạo giường mới. Giảm → chỉ gỡ giường **Trống**, ưu tiên STT lớn nhất. Chặn nếu vượt quá số giường có thể gỡ (`V-08-3`) |
| **BR-08** — Ngừng khai thác | Chỉ giường **Trống** mới được ngừng khai thác (`V-08-2`) |
| **BR-01** — Quỹ chỗ | `tinhQuyCho()` luôn đọc trực tiếp từ nguồn, **không cache** — đúng yêu cầu "tính lại tại thời điểm ghi dữ liệu" |
| **BR-01** — Giới tính phục vụ | Mỗi phòng có `gioiTinhPhucVu`, sẵn sàng cho bộ lọc phòng ở P3 |
| **BR-03** — Số tháng học kỳ | `HocKy.soThang` là trường bắt buộc, phục vụ công thức tính lệ phí |

### Màn hình P2 đã hoàn thành (10 màn hình)

| Màn hình | Route | Vai trò | Ghi chú |
|---|---|---|---|
| Chi tiết sinh viên | `/sinh-vien/:maSo` | NV, QTV | 4 tab; có bảng kiểm tra điều kiện đăng ký theo BR-00 |
| Nhập sinh viên từ CSV | (dialog) | NV, QTV | Kiểm tra từng dòng và hiển thị lỗi **trước khi** ghi |
| Xuất sinh viên ra CSV | (nút) | NV, QTV | Xuất theo bộ lọc đang áp dụng, có BOM cho Excel |
| Kỷ luật | `/sinh-vien/ky-luat` | NV, QTV | Tự tính còn/hết hiệu lực (BR-00) |
| Nhóm ưu tiên | `/sinh-vien/nhom-uu-tien` | QTV | Điểm ưu tiên + miễn giảm (BR-03, BR-04) |
| Loại thiết bị | `/tai-san/loai-thiet-bi` | NV, QTV | Tổng giá trị theo loại |
| Thiết bị | `/tai-san/thiet-bi` | NV, QTV | Lọc theo kho / phòng / loại / tình trạng |
| **Phân bổ tài sản** | `/tai-san/phan-bo` | NV, QTV | Hai cột Kho ↔ Phòng, thao tác hàng loạt |
| Gửi yêu cầu sửa chữa | `/sua-chua/tao-yeu-cau` | SV | Thiết bị lọc theo phòng đã chọn |
| Yêu cầu của tôi | `/sua-chua/cua-toi` | SV | Theo dõi tiến độ |
| Quản lý sửa chữa | `/sua-chua` | NV, QTV | Máy trạng thái + phân công + chi phí |

### Nghiệp vụ đã cài đặt ở P2

| Quy tắc | Cài đặt |
|---|---|
| Thiết bị trong kho | `ThietBi.maPhong` cho phép rỗng = chưa phân bổ. Nền tảng cho màn hình Phân bổ tài sản |
| Máy trạng thái sửa chữa | `CHUYEN_TRANG_THAI_YCSC_HOP_LE` — một chiều, chặn nhảy cóc, cùng tinh thần BR-05 |
| Đồng bộ tình trạng thiết bị | Báo hỏng → `DANG_HONG`; bắt đầu xử lý → `DANG_SUA`; hoàn thành → `TOT` |
| Ràng buộc hoàn thành | Bắt buộc nhập chi phí; từ chối bắt buộc lý do ≥ 10 ký tự; tiếp nhận bắt buộc phân công |
| Ràng buộc phân bổ | Chặn phân bổ thiết bị đã thanh lý, thiết bị đang ở phòng khác, hoặc vào phòng ngừng khai thác |
| Ràng buộc thu hồi | Chặn thu hồi thiết bị đang có yêu cầu sửa chữa chưa xử lý xong |
| Cấm xóa (BR-08) | Loại TB còn thiết bị · thiết bị đang lắp tại phòng · yêu cầu đã vào quy trình xử lý |

### Màn hình P3 Bước 2 đã hoàn thành

| Màn hình | Route | Vai trò | Ghi chú |
|---|---|---|---|
| Đăng ký lưu trú | `/dang-ky/tao-don` | SV | 4 bước: Đợt → Loại phòng → Phòng → Giường; giữ chỗ 10 phút có đếm ngược |
| Hồ sơ đăng ký của tôi | `/dang-ky/don-cua-toi` | SV | Trạng thái hồ sơ, thời gian giữ chỗ còn lại, hủy đăng ký |

**Đổi thời gian giữ chỗ khi demo:** sửa đúng một dòng trong `config/constants.ts`

```ts
const GIU_CHO_DEMO_GIAY: number | null = 30;   // null = 10 phút theo BR-02
```

### Nghiệp vụ đã cài đặt ở P3 Bước 2

| Quy tắc | Cài đặt |
|---|---|
| **BR-00** — Điều kiện đăng ký | `dangKyService.kiemTraDieuKien()` trả về **từng** điều kiện kèm mã `V-00-x`, màn hình chỉ đúng chỗ sinh viên đang vướng thay vì báo chung chung |
| **BR-01** — Chọn phòng hợp lệ | Ẩn hoàn toàn phòng sai giới tính / ngừng khai thác. Quỹ chỗ tính lại tại thời điểm ghi, không tin số trên màn hình |
| **BR-02** — Giữ chỗ | Trống → Tạm giữ (hạn tuyệt đối 10 phút) → Tạm giữ–chờ duyệt khi xác nhận. Mỗi SV tối đa 1 giường |
| **BR-02** — Hết hạn | Không có server chạy nền nên dùng *lazy expiry*: mọi thao tác đọc/ghi đều quét và thu hồi phiên quá hạn trước |
| **BR-03** — Lệ phí | Đóng băng đơn giá tại thời điểm tạo đơn, dùng chung `tinhTongLePhi()` với seed |
| **BR-05** — Vòng đời đơn | Xác nhận đi qua Nháp → Chờ thanh toán → Chờ duyệt, mỗi bước đều qua `laChuyenTrangThaiHopLe()`. P4 chỉ cần chèn cổng thanh toán vào giữa |

### Màn hình P3 Bước 3 đã hoàn thành

| Màn hình | Route | Vai trò | Ghi chú |
|---|---|---|---|
| Duyệt đơn đăng ký | `/dang-ky/duyet-don` | NV, QTV | Hàng đợi sắp theo BR-04, chọn nhiều, duyệt/từ chối hàng loạt |
| Chi tiết hồ sơ | (dialog) | NV, QTV | 7 cụm thông tin + tab timeline lịch sử xử lý |

### Nghiệp vụ đã cài đặt ở P3 Bước 3

| Quy tắc | Cài đặt |
|---|---|
| **BR-04** — Thứ tự hàng đợi | Mặc định sắp điểm ưu tiên giảm dần, đồng điểm thì đơn nộp sớm đứng trước. Đây là thứ tự **nghiệp vụ**, đặt ở service chứ không phải mặc định của bảng |
| **BR-05** — Vòng đời đơn | Duyệt đi trọn chuỗi `Chờ duyệt → Đã duyệt → Đã cấp giường`. `Yêu cầu bổ sung` **không** duyệt thẳng được, phải chờ sinh viên nộp lại |
| **BR-06** — Thẩm quyền | Không tự xử lý hồ sơ của chính mình; từ chối cần lý do ≥ 20 ký tự; yêu cầu bổ sung cần nội dung ≥ 10 ký tự và hạn chót trong tương lai |
| **BR-09** — Nhật ký kiểm toán | `NhatKyMockService` **cố ý không có** `capNhat`/`xoa` — không thể sửa nhật ký kể cả khi gọi nhầm |
| Duyệt | Hồ sơ → Đã cấp giường · giường → Đã cấp · sinh bản ghi `XepPhong` "Đang ở" · ghi log. Bốn việc xảy ra cùng nhau, mọi kiểm tra chạy trước khi chạm dữ liệu |
| Từ chối | Giường lập tức trả về quỹ chung, hồ sơ gỡ liên kết giường, lưu lý do |
| Yêu cầu bổ sung | **Vẫn giữ giường** — sinh viên thiếu giấy tờ không nên mất luôn chỗ đã chọn |
| Hàng loạt | Không dừng ở lỗi đầu tiên; mỗi hồ sơ xử lý độc lập, lỗi gom lại báo cáo |
| "Hết hạn xử lý" | Trường **tính toán** từ `HAN_TU_HUY_DON_NGAY`, không lưu DB. Chỉ cảnh báo, không chặn nhân viên xử lý |

### Màn hình P3 Bước 4 đã hoàn thành

| Màn hình | Route | Vai trò | Ghi chú |
|---|---|---|---|
| Quản lý lưu trú | `/xep-phong` | NV, QTV | Nhận phòng, trả phòng, chuyển phòng, thu hồi chỗ; trả phòng hàng loạt |
| Chi tiết lưu trú | (dialog) | NV, QTV | Thông tin sinh viên/chỗ ở/mốc thời gian + tab timeline |

### Nghiệp vụ đã cài đặt ở P3 Bước 4

| Quy tắc | Cài đặt |
|---|---|
| **Trạng thái mới `CHO_NHAN_PHONG`** | Bổ sung so với CDM v2 §A4. Duyệt đơn chỉ CẤP CHỖ, chưa phải đã ở — thiếu trạng thái này thì "Đang ở" mang hai nghĩa lẫn lộn và danh sách lưu trú đếm cả người chưa tới ký túc xá |
| **Máy trạng thái lưu trú** | `Chờ nhận phòng → Đang ở → Đã trả phòng`, nhánh phụ `Đang ở → Đã chuyển phòng`. Một chiều, cùng tinh thần BR-05 |
| **BR-01** — Chuyển phòng | Chỉ hiện phòng đang khai thác và đúng giới tính phục vụ. Trả phòng cộng lại một chỗ vào quỹ |
| **BR-02** — Giải phóng giường | Trả phòng là điểm DUY NHẤT đưa giường từ "Đã cấp" về "Trống" |
| **BR-09** — Nhật ký | Mọi thao tác ghi log; chuyển phòng ghi vết trên **cả hai** bản ghi để tra từ phía nào cũng thấy đủ |
| Chuyển phòng | **Không sửa đè** — đóng bản ghi cũ (`Đã chuyển phòng`) và mở bản ghi mới. Giữ được lịch sử "tháng trước sinh viên ở đâu", cần khi đối soát hóa đơn phòng ở P4 |
| Thu hồi chỗ chưa nhận | Nhánh riêng của trả phòng, dùng khi sinh viên được cấp chỗ nhưng không tới — về nghiệp vụ không phải "trả phòng" vì chưa ai từng ở |
| Timeline | Gộp mốc của **đơn** và các bản ghi xếp phòng **sinh ra từ chính đơn đó** |

> **Gia hạn lưu trú không thuộc Bước 4.** CDM v2 §3.12 đặt `NgayBatDau`/`NgayKetThuc` ở
> `HOPDONG` và ghi rõ hợp đồng thay đổi khi "ký mới / **gia hạn** / thanh lý". Thêm cột hạn
> trên `XEP_PHONG` sẽ tạo nguồn sự thật thứ hai — đúng thứ §3.12 cảnh báo. Gia hạn được
> hoãn sang Bước 5 cùng hợp đồng (quyết định đã chốt).

### Màn hình P4.1 đã hoàn thành

| Màn hình | Route | Vai trò | Ghi chú |
|---|---|---|---|
| Quản lý hợp đồng | `/hop-dong` | NV, QTV | Danh sách, tạo, sửa dự thảo, kích hoạt; thanh lý và xóa chỉ QTV |
| Chi tiết hợp đồng | (dialog) | NV, QTV | Hai cột phòng tách bạch + lịch sử lưu trú + nhật ký + liên kết nhanh |
| Hợp đồng của tôi | `/hop-dong/cua-toi` | SV | Hợp đồng hiện tại, cảnh báo sắp/đã hết hạn, diễn biến |

### Nghiệp vụ đã cài đặt ở P4.1

| Quy tắc | Cài đặt |
|---|---|
| **ADR-001** | `HopDong.maPhong` là ảnh chụp lúc ký, **không đổi** khi chuyển phòng. Phòng hiện tại là trường tính toán đọc từ `XepPhong` còn hiệu lực. Có test và luồng UI kiểm chứng |
| **Trạng thái tính toán** | `TrangThaiHopDong` chỉ lưu 3 giá trị (`DU_THAO`, `DANG_HIEU_LUC`, `DA_THANH_LY`); "Sắp hết hạn" và "Đã hết hạn" do `tinhTrangThaiHopDong()` suy ra. TypeScript **chặn lúc biên dịch** nếu có người cố lưu chúng |
| **UC-23 G1** | Mỗi sinh viên tối đa một hợp đồng còn hiệu lực (tính cả bản dự thảo) |
| **UC-23 G2** | `NgayKy ≤ NgayBatDau ≤ NgayKetThuc` |
| **UC-23 G3** | Chỉ xóa được bản dự thảo; đã kích hoạt thì phải thanh lý |
| **UC-23 G4** | Thanh lý bắt buộc có lý do ≥ 10 ký tự, ghi vào `GhiChu` và nhật ký |
| **BR-09** | Mọi thay đổi trạng thái ghi nhật ký kiểm toán |
| Quyền đọc | `chiTietChoSinhVien()` kiểm quyền sở hữu ở **tầng dịch vụ**, không để màn hình tự lọc |

> **Dữ liệu mẫu không có hợp đồng nào.** Đây là chủ đích: sinh hợp đồng cho dữ liệu hiện tại
> sẽ vi phạm ràng buộc "mỗi sinh viên một hợp đồng" (xem TD-05). Người dùng tạo hợp đồng
> đầu tiên qua chức năng *Tạo hợp đồng* — nhờ vậy toàn bộ test cũng đi qua luồng nghiệp vụ thật.

### Quyết định kiến trúc (ADR)

Mọi quyết định ảnh hưởng kiến trúc, mô hình dữ liệu hoặc Business Rule được ghi thành ADR
trong `doc/`, thay vì nằm rải rác trong README hay comment.

| Mã | Chủ đề | Trạng thái |
|---|---|---|
| [ADR-001](doc/ADR-001-HopDong-MaPhong.md) | `HOPDONG.MaPhong` là ảnh chụp lịch sử, phòng hiện tại đọc từ `XEP_PHONG` | ✅ Đã chấp thuận |
| ADR-002 | Bổ sung trạng thái `CHO_NHAN_PHONG` vào `TrangThaiXepPhong` | 📋 Backlog |
| ADR-003 | Gia hạn lưu trú thực hiện qua Hợp đồng | 📋 Backlog — chặn P4.2 |

Quy ước đánh số và tiêu chí "khi nào cần viết ADR" nằm ở cuối [ADR-001](doc/ADR-001-HopDong-MaPhong.md).

### Nợ kỹ thuật đã ghi nhận

Các vấn đề đã biết và đã quyết định hoãn xử lý được ghi tại
[doc/technical-debt.md](doc/technical-debt.md) — mỗi mục nêu rõ mô tả, nguyên nhân, ảnh
hưởng, giải pháp đề xuất, lý do chưa xử lý, mức độ ưu tiên và giai đoạn dự kiến xử lý.
Đáng chú ý nhất:

- **TD-01** — Dữ liệu mẫu có sinh viên nam ở phòng nữ (luồng thật đã chặn đúng theo BR-01;
  nên dọn trước khi làm báo cáo thống kê ở P5).
- ~~**TD-02**~~ — ✅ đã xử lý ở Bước 4: `tinhQuyCho()` nay đọc số sinh viên đang ở trực tiếp
  từ bảng `XepPhong`.
- **TD-05** — Dữ liệu mẫu có 938 giường đã cấp cho 240 sinh viên nên mỗi người gánh tới 7
  chỗ ở cùng lúc, vi phạm BR-02 ngay từ seed. Luồng thật không tạo thêm vi phạm; nên dọn
  cùng lúc với TD-01.

### Ghi chú kiến trúc P1

`CrudPage` (`src/components/shared/crud/`) là component dùng chung gói trọn vòng đời một màn hình
danh mục. Nhờ nó, mỗi danh mục đơn giản chỉ còn **khoảng 60 dòng cấu hình** thay vì ~300 dòng JSX
lặp lại. Riêng Phòng / Giường dùng trang viết tay vì có nghiệp vụ BR-01, BR-08 đặc thù.

## 8. Mẹo khi demo

- **Khôi phục dữ liệu mẫu:** menu avatar góc trên phải → *Khôi phục dữ liệu mẫu*.
  Dữ liệu lưu ở `localStorage`, mọi thay đổi được giữ lại giữa các lần tải trang.
- **Dữ liệu mẫu có hạt giống cố định** — máy nào chạy cũng ra cùng một bộ dữ liệu.
- Thử **đăng nhập vai trò Sinh viên** rồi gõ thẳng URL `/sinh-vien` để thấy trang 403 —
  minh chứng phân quyền hoạt động ở cả hai lớp (ẩn menu + chặn route).
