# NỢ KỸ THUẬT (TECHNICAL DEBT)

Danh sách các vấn đề đã **biết**, đã **cân nhắc**, và đã **quyết định hoãn xử lý** —
kèm lý do và điều kiện để xử lý. Ghi lại để chúng không biến thành bất ngờ khi bàn giao.

Mỗi mục theo cấu trúc: Mô tả · Nguyên nhân · Ảnh hưởng · Giải pháp đề xuất ·
Lý do chưa xử lý · Mức độ ưu tiên · Giai đoạn dự kiến xử lý.

---

## Bảng tổng hợp

| Mã | Tóm tắt | Ưu tiên | Trạng thái | Dự kiến xử lý |
|---|---|---|---|---|
| [TD-01](#td-01--dữ-liệu-mẫu-có-sinh-viên-nam-ở-phòng-nữ) | Dữ liệu mẫu có sinh viên nam ở phòng nữ | Thấp | 🟡 Mở | Data Cleanup trước P5 |
| [TD-02](#td-02--tinhquycho-suy-số-sinh-viên-đang-ở-từ-số-giường-đã-cấp) | `tinhQuyCho()` suy số SV đang ở từ số giường đã cấp | — | ✅ **CLOSED** | Đã xử lý ở P3 Bước 4 |
| [TD-03](#td-03--chưa-có-tầng-http-thật) | Chưa có tầng HTTP thật | — | ⚪ Đúng thiết kế | Khi có backend |
| [TD-04](#td-04--xác-thực-mô-phỏng-lưu-mật-khẩu-dạng-plaintext) | Xác thực mô phỏng lưu mật khẩu plaintext | Trung bình | 🟡 Chấp nhận có điều kiện | Khi có backend |
| [TD-05](#td-05--dữ-liệu-seed-chưa-phản-ánh-đúng-br-02) | Dữ liệu seed chưa phản ánh đúng BR-02 | Thấp | 🟡 Mở | Data Cleanup trước P5 |

**Quy ước mức độ ưu tiên**

| Mức | Nghĩa |
|---|---|
| Cao | Chặn tính năng đang làm hoặc gây sai số liệu người dùng nhìn thấy |
| Trung bình | Chưa gây lỗi nhưng sẽ thành rủi ro thật khi sang môi trường kế tiếp |
| Thấp | Chỉ ảnh hưởng dữ liệu demo, không ảnh hưởng luồng nghiệp vụ |

---

## TD-01 — Dữ liệu mẫu có sinh viên nam ở phòng nữ

**Phạm vi:** `src/mock/seed.ts`, hàm `taoDon()` trong khối sinh đơn đăng ký
**Phát hiện:** P3 Bước 3 (29/07/2026) · **Trạng thái:** 🟡 Mở

### Mô tả

Trong dữ liệu mẫu có những hồ sơ gán sinh viên nam vào phòng nữ và ngược lại — ví dụ
"Dương Bá Hùng" (nam) nằm ở `B3-201` là phòng nữ.

### Nguyên nhân

Khối sinh đơn ở Bước 1 gán sinh viên vào giường theo vòng tròn mà **không đối chiếu**
`SinhVien.gioiTinh` với `Phong.gioiTinhPhucVu`. Lúc viết seed, BR-01 chưa được cài đặt ở
tầng dịch vụ nên không có gì chặn.

### Ảnh hưởng

- **Không ảnh hưởng luồng nghiệp vụ.** `dangKyService.batDauGiuCho()` và
  `kiemTraChuyenPhong()` đều kiểm BR-01 và ném `V-01-1` khi giới tính không khớp — có test
  khẳng định ở `p3-buoc2` và `p3-buoc4`. Người dùng không thể tạo ra dữ liệu lệch qua giao diện.
- **Sẽ ảnh hưởng báo cáo ở P5:** thống kê phân bố nam/nữ đọc từ bảng xếp phòng sẽ ra số
  liệu vô lý trên biểu đồ.

### Giải pháp đề xuất

Trong khối sinh đơn của `seed.ts`, khi chọn sinh viên cho một giường thì lọc theo
`gioiTinhPhucVu` của phòng chứa giường đó — giống hệt cách mục (5) đang làm cho ba phiên
giữ chỗ mẫu. Giữ nguyên tổng số đơn và số giường.

### Lý do chưa xử lý

Sửa sẽ phải phân bổ lại 938 hồ sơ đã cấp giường theo giới tính, kéo theo rủi ro cho các
bất biến mà 319 test đang neo vào. Cái giá không tương xứng với lợi ích ở giai đoạn này.

### Mức độ ưu tiên

**Thấp** — chỉ ảnh hưởng dữ liệu demo.

### Giai đoạn dự kiến xử lý

Đợt **Data Cleanup trước P5 (Dashboard & báo cáo)**, làm cùng lúc với TD-05 vì cả hai
đều nằm ở khối sinh đơn đăng ký.

---

## TD-02 — `tinhQuyCho()` suy số sinh viên đang ở từ số giường đã cấp

**Phạm vi:** `src/services/mock/phong.service.ts`
**Phát hiện:** P3 Bước 3 (29/07/2026) · **Trạng thái:** ✅ **CLOSED** — P3 Bước 4 (01/08/2026)

### Mô tả

`ThongKeQuyCho.soSinhVienDangO` trước đây lấy bằng `soGiuongDaCap`, trong khi comment
ngay trong hàm đã ghi *"Từ P3 sẽ đọc từ bảng XEP_PHONG trạng thái DANG_O"*.

### Nguyên nhân

Ở P1 chưa có bảng `XEP_PHONG` nên số giường đã cấp là xấp xỉ khả dĩ duy nhất.

### Ảnh hưởng (trước khi xử lý)

Không có — cho tới P3 Bước 4, hai cách tính cho **cùng kết quả** vì mỗi giường `DA_CAP`
ứng đúng một bản ghi `XepPhong` trạng thái `DANG_O`.

### Cách đã xử lý

P3 Bước 4 bổ sung trạng thái `CHO_NHAN_PHONG`, nên một giường "Đã cấp" có thể chưa có ai
thực sự ở — hai con số bắt đầu khác nhau và xấp xỉ cũ trở thành sai. `soSinhVienDangO`
nay đọc trực tiếp:

```ts
soSinhVienDangO: db().xepPhong.filter(
  (x) => x.trangThai === 'DANG_O' && giuong.some((g) => g.maGiuong === x.maGiuong),
).length,
```

**Kiểm chứng:** `p3-buoc4` mục 3 (*"Số sinh viên đang ở của phòng tăng đúng 1"* sau
check-in) và mục 7 (*"Số sinh viên đang ở giảm đúng 1"* sau check-out). Toàn bộ 319 test PASS.

### Không còn việc cần làm

---

## TD-03 — Chưa có tầng HTTP thật

**Phạm vi:** `src/services/http/`
**Trạng thái:** ⚪ Đúng thiết kế — ghi lại để không bị hiểu nhầm là thiếu sót

### Mô tả

Thư mục `services/http/` chỉ có `README.md` hướng dẫn, chưa có cài đặt nào.

### Nguyên nhân

Chủ đích: dự án ở giai đoạn frontend-only, chưa có backend.

### Ảnh hưởng

Không. Toàn bộ 319 test chạy qua interface trong `services/contracts/` nên **dùng lại được
nguyên vẹn** khi thay mock bằng API thật.

### Giải pháp đề xuất

Khi có backend: viết `services/http/crud-http.service.ts` cài đặt `ICrudService<T>`, export
cùng tên biến như `services/mock/index.ts`, đổi `VITE_DATA_SOURCE=http`. Không phải sửa
dòng nào trong `src/features/`.

### Lý do chưa xử lý

Chưa có backend để kết nối.

### Mức độ ưu tiên

— (không phải nợ)

### Giai đoạn dự kiến xử lý

Khi dự án có backend thật.

---

## TD-04 — Xác thực mô phỏng lưu mật khẩu dạng plaintext

**Phạm vi:** `src/features/auth/auth.store.ts`, `src/mock/seed.ts`
**Trạng thái:** 🟡 Chấp nhận trong phạm vi đồ án

### Mô tả

Mật khẩu được so sánh dạng plaintext trong bộ nhớ trình duyệt, và đối tượng người dùng
(gồm cả mật khẩu) được lưu vào `localStorage`.

### Nguyên nhân

Không có backend để phát hành token, nên phiên đăng nhập phải mô phỏng hoàn toàn ở client.
Code đã tự cảnh báo bằng comment ở đầu `auth.store.ts`.

### Ảnh hưởng

- Trong phạm vi đồ án frontend-only chạy trên máy cá nhân: **không có rủi ro thực tế** —
  không có dữ liệu thật, không có người dùng thật.
- Nếu đem nguyên trạng lên môi trường có người dùng thật: đây là lỗ hổng nghiêm trọng.

### Giải pháp đề xuất

Thay `dangNhap()` bằng lời gọi API trả JWT, lưu **token** thay vì lưu đối tượng người dùng.
Mật khẩu được hash phía server, không bao giờ rời khỏi form đăng nhập. Phần còn lại của
ứng dụng không đổi vì `coQuyen()` chỉ đọc vai trò.

### Lý do chưa xử lý

Phụ thuộc TD-03 — không có backend thì không có chỗ để hash và phát hành token.

### Mức độ ưu tiên

**Trung bình** — vô hại hiện tại, nhưng phải xử lý *trước khi* có người dùng thật.

### Giai đoạn dự kiến xử lý

Cùng lúc với TD-03, khi kết nối backend.

---

## TD-05 — Dữ liệu seed chưa phản ánh đúng BR-02

**Phạm vi:** `src/mock/seed.ts`, khối sinh đơn đăng ký
**Phát hiện:** P3 Bước 4 (01/08/2026) · **Trạng thái:** 🟡 Mở

### Mô tả

Dữ liệu mẫu có **938 giường "Đã cấp" nhưng chỉ 240 sinh viên**, nên mỗi đơn đã cấp giường
sinh ra một bản ghi `XEP_PHONG` và kết quả là **155 sinh viên gánh tới 7 chỗ ở cùng lúc**.
Điều này vi phạm BR-02 (*"mỗi sinh viên chỉ được giữ tối đa một giường tại một thời điểm"*)
ngay từ dữ liệu mẫu.

Số đo tại thời điểm ghi nhận:

| Chỉ số | Giá trị |
|---|---|
| Sinh viên có bản ghi lưu trú còn hiệu lực | 155 |
| Trong đó có **nhiều hơn một** bản ghi | 155 (100%) |
| Nhiều nhất | 7 bản ghi / sinh viên |

### Nguyên nhân

Seed dựng 938 đơn `DA_CAP_GIUONG` để khớp 1-1 với 938 giường `DA_CAP` (bất biến đặt ra từ
Bước 1 nhằm tránh dữ liệu đơn ↔ giường mâu thuẫn). Nhưng tổng số sinh viên chỉ có 240, nên
đơn buộc phải phát vòng tròn và một người nhận nhiều đơn.

### Ảnh hưởng

- **Không ảnh hưởng luồng nghiệp vụ thực tế.** BR-00 điều kiện 3 chặn sinh viên có hai hồ
  sơ còn hiệu lực trong cùng đợt; chuyển phòng luôn đóng bản ghi cũ trước khi mở bản ghi
  mới. Có test khẳng định ở `p3-buoc4` mục 12.
- **Đã buộc phải viết hai đoạn logic phòng thủ** để làm việc với dữ liệu demo:
  1. `xepPhongCuaSinhVien()` và `luuTruHienTai()` sắp theo `ngayVao` giảm dần rồi lấy bản
     ghi **mới nhất**, thay vì `find()` trả về bản ghi tùy ý.
  2. Timeline gộp theo **hồ sơ đăng ký** thay vì theo sinh viên — gộp theo sinh viên kéo
     cả 13 mốc từ những lần lưu trú không liên quan vào cùng một màn hình.
- **Sẽ ảnh hưởng báo cáo ở P5:** thống kê "số sinh viên đang lưu trú" sẽ đếm bản ghi thay
  vì đếm người, cho ra 938 thay vì 155.

### Giải pháp đề xuất

Giảm số giường `DA_CAP` trong seed xuống ≤ số sinh viên khả dụng, để mỗi sinh viên đúng một
chỗ ở. Kéo theo phải cập nhật các bất biến trong `p3-buoc1`, `p3-buoc3`, `p3-buoc4`.

Nếu muốn giữ tỷ lệ lấp đầy cao mà vẫn đúng BR-02: tăng số sinh viên trong seed thay vì
giảm số giường đã cấp.

### Lý do chưa xử lý

- **Phá vỡ 319 test hiện có** — nhiều bất biến neo vào chuỗi
  `giường DA_CAP ↔ đơn DA_CAP_GIUONG ↔ bản ghi XEP_PHONG`.
- **Giảm chất lượng dữ liệu demo** — tỷ lệ lấp đầy tụt từ ~70% xuống ~18%, biểu đồ và bộ
  lọc mất ý nghĩa.
- Đây là vấn đề của **dữ liệu mẫu**, không phải của luồng nghiệp vụ; logic phòng thủ hiện
  tại đã đủ để hệ thống chạy đúng.

### Mức độ ưu tiên

**Thấp** — chỉ ảnh hưởng dữ liệu demo và báo cáo tương lai.

### Giai đoạn dự kiến xử lý

Đợt **Data Cleanup trước P5**, hoặc khi có yêu cầu cụ thể. Làm cùng lúc với TD-01 vì cả
hai đều cần phân bổ lại quan hệ sinh viên ↔ giường trong cùng một khối mã.

---

## Phụ lục — Cảnh báo lint được chấp nhận

Mục này **không phải nợ kỹ thuật** nên không được đánh mã TD. Ghi lại để lần sau chạy
`npm run lint` thấy cảnh báo thì biết nó đã được xem xét và chấp nhận có chủ đích, thay vì
tưởng là sót.

### `react-hooks/incompatible-library` — 1 cảnh báo

**Vị trí:** `src/features/sua-chua/tao-yeu-cau.page.tsx:53`

```ts
const moTa = watch('moTaSuCo') ?? '';
```

**Nội dung cảnh báo:** `watch()` của react-hook-form trả về một hàm mới ở mỗi lần render
nên React Compiler bỏ qua việc memo hóa toàn bộ component.

**Quyết định (P3, 01/08/2026):** chấp nhận ở giai đoạn hiện tại vì

- không ảnh hưởng tính đúng đắn của hệ thống — component chạy đúng, chỉ mất tối ưu;
- đã tồn tại từ P2, không phải phát sinh mới;
- sửa sẽ phải chỉnh module P2 đã ổn định chỉ để loại một cảnh báo.

**Cách xử lý khi có dịp:** đổi sang `useWatch({ control, name: 'moTaSuCo' })` — API này đăng
ký đúng một trường và memo hóa được. Đã áp dụng cách này cho
`src/features/xet-duyet/components/dialog-xu-ly.tsx` viết ở P3 Bước 3, nên có sẵn mẫu để
đối chiếu.

**Xem xét lại khi:** có đợt refactor chạm vào module Sửa chữa, hoặc khi bật React Compiler
cho toàn dự án.
