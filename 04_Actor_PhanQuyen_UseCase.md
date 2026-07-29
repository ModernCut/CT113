# ACTOR — MA TRẬN PHÂN QUYỀN — USE CASE (BẢN ĐỀ XUẤT)

**Trạng thái:** v1 đề xuất — chờ bạn review
**Phạm vi đặc tả chi tiết:** Các Use Case thuộc P0–P3 (lõi nghiệp vụ đã chốt)
**Ngày:** 27/07/2026

---

## PHẦN A — DANH SÁCH ACTOR

| Mã | Actor | Loại | Mô tả | Căn cứ |
|---|---|---|---|---|
| **AC-01** | Sinh viên | Chính | Người có nhu cầu lưu trú hoặc đang lưu trú tại KTX | Suy ra từ BR-00, BR-02, BR-04 |
| **AC-02** | Nhân viên Quản lý KTX | Chính | Vận hành hằng ngày: duyệt đơn, xếp phòng, ghi chỉ số, xử lý sửa chữa | **BR-06 nêu đích danh** |
| **AC-03** | Quản trị viên | Chính | Cấu hình hệ thống, quản lý danh mục & bảng giá, phê duyệt thay đổi quỹ giường, xem nhật ký kiểm toán | **BR-08 nêu đích danh** |
| **AC-04** | Hệ thống (Timer) | Phụ | Actor tự động: giải phóng giường hết hạn 10 phút (BR-02), tự hủy đơn quá 7 ngày (BR-05) | BR-02, BR-05 |
| **AC-05** | Cổng thanh toán | Ngoài | Hệ thống ngoài — **mô phỏng bằng mock** ở giai đoạn này | BR-05, BR-07 |

**Quan hệ kế thừa:** `AC-03 Quản trị viên` kế thừa toàn bộ quyền của `AC-02 Nhân viên QLKTX`.

---

## PHẦN B — MA TRẬN PHÂN QUYỀN

**Ký hiệu:** ✅ Toàn quyền · 🔵 Chỉ dữ liệu của mình · 👁 Chỉ xem · ➖ Không có quyền

### B1. Module Đăng ký & Xếp phòng (lõi)

| Chức năng | SV | NV QLKTX | QTV | BR |
|---|:--:|:--:|:--:|---|
| Xem đợt đăng ký đang mở | ✅ | ✅ | ✅ | BR-00 |
| Tạo/sửa/xóa đợt đăng ký | ➖ | ➖ | ✅ | BR-00 |
| Tạo đơn đăng ký | 🔵 | ➖ | ➖ | BR-00 |
| Chọn & giữ giường | 🔵 | ➖ | ➖ | BR-01, 02 |
| Thanh toán lệ phí | 🔵 | ➖ | ➖ | BR-05 |
| Nộp minh chứng / bổ sung | 🔵 | ➖ | ➖ | BR-04 |
| Tự hủy đơn | 🔵 | ➖ | ➖ | BR-05 |
| Xem hàng đợi duyệt đơn | ➖ | ✅ | ✅ | BR-06 |
| **Duyệt / Từ chối / Yêu cầu bổ sung** | ➖ | ✅ | ✅ | **BR-06 — chỉ 2 vai trò này** |
| Xử lý đơn của chính mình | ➖ | **❌ chặn** | **❌ chặn** | **BR-06** |
| Duyệt hàng loạt (cùng đợt, đủ minh chứng) | ➖ | ✅ | ✅ | BR-06 |
| Xem danh sách xếp phòng | 🔵 | ✅ | ✅ | — |
| Chuyển phòng / Trả phòng | ➖ | ✅ | ✅ | — |

### B2. Module Danh mục & Hạ tầng

| Chức năng | SV | NV QLKTX | QTV | BR |
|---|:--:|:--:|:--:|---|
| Xem danh sách phòng còn chỗ | 👁 (đã lọc theo giới tính) | ✅ | ✅ | BR-01 |
| CRUD Khu KTX / Dãy nhà / Loại phòng | ➖ | 👁 | ✅ | BR-08 |
| CRUD Phòng / Giường | ➖ | 👁 | ✅ | BR-08 |
| Chuyển phòng/giường sang "Ngừng khai thác" | ➖ | ➖ | ✅ | BR-08 |
| **Phê duyệt thay đổi làm giảm quỹ giường khi đợt đang mở** | ➖ | ➖ | ✅ | **BR-08** |
| CRUD danh mục Học vụ (ĐVĐT, Ngành, Lớp, Khóa, Học kỳ) | ➖ | 👁 | ✅ | — |
| CRUD Sinh viên | 👁 hồ sơ mình | ✅ | ✅ | — |
| CRUD Nhóm ưu tiên | ➖ | 👁 | ✅ | BR-03, 04 |
| CRUD Kỷ luật | 👁 của mình | ✅ | ✅ | BR-00 |

### B3. Module Tài chính

| Chức năng | SV | NV QLKTX | QTV | BR |
|---|:--:|:--:|:--:|---|
| **CRUD bảng giá phòng / dịch vụ** | ➖ | 👁 | ✅ | BR-03, BR-09 (ghi log) |
| Xem hóa đơn | 🔵 | ✅ | ✅ | — |
| Lập hóa đơn hàng tháng | ➖ | ✅ | ✅ | — |
| Ghi nhận thanh toán | ➖ | ✅ | ✅ | — |
| Tạo/xử lý phiếu hoàn tiền | ➖ | ✅ | ✅ | BR-07 |
| Xem công nợ toàn hệ thống | ➖ | ✅ | ✅ | BR-00 |

### B4. Module Hệ thống

| Chức năng | SV | NV QLKTX | QTV | BR |
|---|:--:|:--:|:--:|---|
| Quản lý người dùng & vai trò | ➖ | ➖ | ✅ | BR-06 |
| **Xem nhật ký kiểm toán** | ➖ | ➖ | 👁 | **BR-09 — chỉ đọc, không có nút sửa/xóa** |
| Cấu hình tham số hệ thống | ➖ | ➖ | ✅ | BR-02, 05, 07 |
| Nhận thông báo | ✅ | ✅ | ✅ | — |

> **Quy tắc UI:** quyền `➖` ⟹ **ẩn hoàn toàn** khỏi sidebar và ẩn nút thao tác, không hiển thị rồi báo lỗi khi bấm. Route được bảo vệ bằng `<RequireRole>` guard.

---

## PHẦN C — DANH SÁCH USE CASE

### C1. Sơ đồ Use Case (phạm vi lõi)

```mermaid
graph LR
    SV((Sinh viên))
    NV((NV QLKTX))
    QTV((Quản trị viên))
    SYS((Hệ thống))

    SV --- UC01[UC-01 Đăng ký lưu trú]
    SV --- UC02[UC-02 Theo dõi & hủy đơn]
    SV --- UC03[UC-03 Nộp minh chứng bổ sung]
    SV --- UC10[UC-10 Gửi yêu cầu sửa chữa]
    SV --- UC12[UC-12 Xem hóa đơn của tôi]

    NV --- UC04[UC-04 Duyệt đơn đăng ký]
    NV --- UC05[UC-05 Chuyển phòng]
    NV --- UC06[UC-06 Trả phòng]
    NV --- UC11[UC-11 Xử lý yêu cầu sửa chữa]
    NV --- UC13[UC-13 Ghi chỉ số điện nước]
    NV --- UC14[UC-14 Lập hóa đơn tháng]
    NV --- UC15[UC-15 Xử lý hoàn tiền]

    QTV --- UC07[UC-07 Quản lý đợt đăng ký]
    QTV --- UC08[UC-08 Quản lý phòng & giường]
    QTV --- UC09[UC-09 Cấu hình bảng giá]
    QTV --- UC16[UC-16 Xem nhật ký kiểm toán]

    SYS --- UC17[UC-17 Giải phóng giường hết hạn]
    SYS --- UC18[UC-18 Tự hủy đơn quá 7 ngày]

    UC01 -.include.-> UC19[UC-19 Kiểm tra điều kiện đăng ký]
    UC01 -.include.-> UC20[UC-20 Chọn & giữ giường]
    UC01 -.include.-> UC21[UC-21 Thanh toán lệ phí]
    UC04 -.include.-> UC22[UC-22 Ghi nhật ký kiểm toán]
    UC08 -.include.-> UC22
    UC09 -.include.-> UC22
```

### C2. Bảng tổng hợp Use Case

| Mã | Tên | Actor chính | Phase | BR liên quan | Ưu tiên |
|---|---|---|---|---|---|
| UC-01 | Đăng ký lưu trú | SV | P3 | 00,01,02,03,04,05 | **Cao nhất** |
| UC-02 | Theo dõi & hủy đơn | SV | P3 | 05, 07 | Cao |
| UC-03 | Nộp minh chứng bổ sung | SV | P3 | 04, 05, 06 | Cao |
| UC-04 | Duyệt đơn đăng ký | NV | P3 | 02,04,05,06,09 | **Cao nhất** |
| UC-05 | Chuyển phòng | NV | P3 | 02, 08 | Trung bình |
| UC-06 | Trả phòng / Kết thúc lưu trú | NV | P3 | 02 | Trung bình |
| UC-07 | Quản lý đợt đăng ký | QTV | P3 | 00 | Cao |
| UC-08 | Quản lý phòng & giường | QTV | P1 | 01, 08, 09 | Cao |
| UC-09 | Cấu hình bảng giá | QTV | P4 | 03, 09 | Cao |
| UC-10 | Gửi yêu cầu sửa chữa | SV | P5 | — | Trung bình |
| UC-11 | Xử lý yêu cầu sửa chữa | NV | P5 | — | Trung bình |
| UC-12 | Xem hóa đơn của tôi | SV | P4 | — | Trung bình |
| UC-13 | Ghi chỉ số điện nước | NV | P4 | — | Trung bình |
| UC-14 | Lập hóa đơn tháng | NV | P4 | — | Trung bình |
| UC-15 | Xử lý hoàn tiền | NV | P4 | 07 | Trung bình |
| UC-16 | Xem nhật ký kiểm toán | QTV | P6 | 09 | Thấp |
| UC-17 | Giải phóng giường hết hạn | Hệ thống | P3 | 02 | **Cao nhất** |
| UC-18 | Tự hủy đơn quá 7 ngày | Hệ thống | P3 | 05, 07 | Cao |
| UC-23 | Quản lý hợp đồng lưu trú | NV / QTV | P3 | — | Cao — xem Phần G |

---

## PHẦN D — ĐẶC TẢ USE CASE CHI TIẾT (4 UC lõi)

### UC-01 — ĐĂNG KÝ LƯU TRÚ ⭐

| Mục | Nội dung |
|---|---|
| **Mã** | UC-01 |
| **Actor chính** | Sinh viên |
| **Actor phụ** | Cổng thanh toán (mock) |
| **Mục tiêu** | Sinh viên nộp thành công đơn đăng ký lưu trú và giữ được một giường cụ thể |
| **Tiền điều kiện** | SV đã đăng nhập với vai trò `SINH_VIEN` |
| **Hậu điều kiện thành công** | Tồn tại `DON_DANGKY` ở trạng thái `CHO_DUYET`; giường liên quan ở trạng thái `TAM_GIU_CHO_DUYET`; có `PHIEU_THUPHONG` trạng thái `THANH_CONG` |
| **Tần suất** | Cao — tập trung vào đầu mỗi học kỳ |

**Luồng chính**

| # | Actor | Hệ thống |
|---|---|---|
| 1 | SV mở màn hình "Đăng ký lưu trú" | Kiểm tra có đợt `DANG_MO` và `now ∈ [NgayMoDon, NgayDongDon]` **(BR-00)** |
| 2 | | Kiểm tra 4 điều kiện BR-00: trạng thái học vụ, công nợ, đơn trùng, kỷ luật. Hiển thị checklist ✅/❌ từng điều kiện |
| 3 | SV bấm "Bắt đầu đăng ký" | Tạo `DON_DANGKY` trạng thái `NHAP` |
| 4 | SV khai diện ưu tiên, tải minh chứng | Validate định dạng/kích thước/số lượng file **(BR-04)**. Tính `DiemUuTien`, đặt `LaDiemTamTinh = TRUE` |
| 5 | SV chọn khu → dãy → tầng → phòng | **Chỉ hiển thị phòng thỏa BR-01:** `SoChoKhaDung > 0` **VÀ** `GioiTinhPhucVu = GioiTinh(SV)`. Phòng không thỏa **bị ẩn**, không hiện lỗi |
| 6 | SV chọn 1 giường `TRONG` trong sơ đồ giường | **Tính lại `SoChoKhaDung` tại thời điểm này (BR-01)**. Nếu còn hợp lệ: giường → `TAM_GIU`, gắn `MaDonGiuCho`, đặt `HanGiuCho = now + 10 phút` **(BR-02)**. Hiển thị đồng hồ đếm ngược |
| 7 | | Tính `TongLePhi` theo **BR-03**, đóng băng `DonGiaPhongThangSnapshot`. Hiển thị bảng tách khoản: đơn giá × số tháng + thế chân − miễn giảm = tổng (làm tròn lên bội số 1.000đ) |
| 8 | SV xác nhận, chọn phương thức, bấm "Thanh toán" | Đơn `NHAP` → `CHO_THANH_TOAN`, ghi `ThoiGianNop` **(BR-05)** |
| 9 | SV hoàn tất trên cổng (mock) | Tạo `PHIEU_THUPHONG` trạng thái `THANH_CONG`. Đơn → `CHO_DUYET`. Giường `TAM_GIU` → `TAM_GIU_CHO_DUYET`, **gỡ đếm ngược (BR-02)**. Gửi `THONGBAO` |
| 10 | | Hiển thị màn hình kết quả + mã đơn |

**Luồng thay thế**

| Mã | Điều kiện | Xử lý |
|---|---|---|
| A1 | Không có đợt nào đang mở | Hiện Empty State "Hiện chưa có đợt đăng ký nào đang mở". Chặn ở bước 1 **(BR-00)** |
| A2 | Vi phạm ≥1 điều kiện BR-00 | Hiện **đúng điều kiện bị vi phạm** (không hiện chung chung), chặn nút "Bắt đầu". VD: "Bạn còn công nợ 1.200.000đ từ HK2 2025-2026" **(BR-00)** |
| A3 | Nhóm ưu tiên yêu cầu minh chứng nhưng SV chưa tải | Chặn sang bước 5, hiện lỗi tại field |
| A4 | File sai định dạng hoặc > 5MB | Từ chối file đó, giữ nguyên các file hợp lệ, toast lỗi **(BR-04)** |
| A5 | Giường vừa bị người khác giữ (race condition) | Toast "Giường này vừa được người khác chọn", refresh sơ đồ giường, quay lại bước 6 **(BR-01)** |
| A6 | SV đã giữ 1 giường khác | Hiện dialog: "Bạn đang giữ giường {mã}. Hủy giữ chỗ đó và chọn giường này?" **(BR-02)** |
| A7 | **Hết 10 phút chưa thanh toán** | Giường `TAM_GIU` → `TRONG`, cộng trả về quỹ khả dụng. Đơn → `DA_HUY`. Toast "Đã hết thời gian giữ chỗ" **(BR-02, BR-05)** |
| A8 | Giao dịch thanh toán lỗi | Giường → `TRONG`, đơn → `DA_HUY`, `PHIEU_THUPHONG` trạng thái `THAT_BAI` **(BR-02)** |
| A9 | SV thoát giữa chừng ở trạng thái `NHAP` | Đơn giữ nguyên `NHAP`, SV có thể tiếp tục sau. Giường **chưa** bị giữ nếu chưa qua bước 6 |

**Yêu cầu phi chức năng**
- Đồng hồ đếm ngược phải chạy đúng ngay cả khi SV chuyển tab hoặc F5 → lưu `HanGiuCho` là **thời điểm tuyệt đối**, không phải bộ đếm phía client.
- Bước 6 (kiểm tra lại `SoChoKhaDung`) phải gọi lại service, **không** dùng dữ liệu trong bảng đang hiển thị (BR-01).

---

### UC-04 — DUYỆT ĐƠN ĐĂNG KÝ ⭐

| Mục | Nội dung |
|---|---|
| **Mã** | UC-04 |
| **Actor chính** | Nhân viên QLKTX (hoặc QTV) |
| **Mục tiêu** | Xử lý đơn ở trạng thái `CHO_DUYET` theo đúng thẩm quyền và thứ tự ưu tiên |
| **Tiền điều kiện** | Đăng nhập với vai trò `NHAN_VIEN_QLKTX` hoặc `QUAN_TRI_VIEN` **(BR-06)** |
| **Hậu điều kiện** | Đơn chuyển sang `DA_DUYET` → `DA_CAP_GIUONG`, hoặc `BI_TU_CHOI`, hoặc `YEU_CAU_BO_SUNG`. **Mọi trường hợp đều ghi `NHATKY_KIEMTOAN` (BR-09)** |

**Luồng chính**

| # | Actor | Hệ thống |
|---|---|---|
| 1 | NV mở "Hàng đợi duyệt đơn" | Liệt kê đơn `CHO_DUYET`, **sắp xếp `DiemUuTien` giảm dần; bằng điểm thì `ThoiGianNop` sớm hơn lên trước (BR-04)** |
| 2 | | **Ẩn** các đơn do chính NV đứng tên **(BR-06)** |
| 3 | NV mở chi tiết 1 đơn | Hiển thị: thông tin SV, giường đã giữ, bảng tách điểm ưu tiên (kèm cờ "Tạm tính" nếu `LaDiemTamTinh`), danh sách minh chứng xem được, lịch sử thanh toán |
| 4a | NV bấm **Duyệt** | Đơn → `DA_DUYET` → `DA_CAP_GIUONG`. Giường `TAM_GIU_CHO_DUYET` → `DA_CAP` **(cố định, BR-02)**. Tạo `XEP_PHONG` trạng thái `DANG_O`. Ghi log **(BR-09)**. Gửi thông báo cho SV |
| 4b | NV bấm **Từ chối** | Mở dialog bắt buộc nhập lý do. **Validate ≥ 20 ký tự (BR-06)**. Đơn → `BI_TU_CHOI`. Giường → `TRONG`, trả về quỹ **(BR-02)**. Tạo `PHIEU_HOANTIEN` hoàn **100%** trong ≤7 ngày làm việc **(BR-07)**. Ghi log |
| 4c | NV bấm **Yêu cầu bổ sung** | Dialog bắt buộc: nội dung cần bổ sung + hạn chót **(BR-06)**. Đơn → `YEU_CAU_BO_SUNG`. ✅ **Giường VẪN GIỮ ở `TAM_GIU_CHO_DUYET`, không trả về quỹ** (đã chốt). Ghi log |

**Luồng thay thế**

| Mã | Điều kiện | Xử lý |
|---|---|---|
| B1 | NV cố xử lý đơn của chính mình | Nút thao tác bị ẩn. Nếu truy cập trực tiếp URL: chặn + ghi log **(BR-06)** |
| B2 | Lý do từ chối < 20 ký tự | Chặn submit, hiện lỗi tại field **(BR-06)** |
| B3 | Hạn bổ sung ≤ thời điểm hiện tại | Chặn submit **(BR-06)** |
| B4 | **Duyệt hàng loạt** | Chỉ cho chọn các đơn **cùng một đợt** và **đã đủ minh chứng**. Đơn không thỏa bị **disable checkbox** kèm tooltip giải thích **(BR-06)** |
| B5 | Đơn đã bị hệ thống tự hủy (quá 7 ngày) trong lúc NV đang xem | Toast "Đơn này đã được hệ thống tự hủy lúc {giờ}", refresh **(BR-05)** |
| B6 | Đơn đã được NV khác xử lý | Toast cảnh báo xung đột, refresh |

---

### UC-17 — GIẢI PHÓNG GIƯỜNG HẾT HẠN (Hệ thống)

| Mục | Nội dung |
|---|---|
| **Actor** | Hệ thống (Timer) |
| **Kích hoạt** | Định kỳ mỗi 10 giây (mock) hoặc khi có giao dịch chạm tới giường |
| **Mục tiêu** | Đảm bảo giường bị giữ quá hạn được trả lại quỹ khả dụng — **BR-02** |

**Luồng chính**
1. Quét mọi `GIUONG` có `TrangThai = TAM_GIU` và `HanGiuCho < now`.
2. Với mỗi giường: `TrangThai → TRONG`, xóa `MaDonGiuCho` và `HanGiuCho`.
3. Đơn liên quan (`CHO_THANH_TOAN` hoặc `NHAP`) → `DA_HUY`.
4. Ghi `NHATKY_KIEMTOAN`, gửi `THONGBAO` cho SV.
5. Cập nhật lại `SoChoKhaDung` của phòng.

> **Ghi chú kỹ thuật:** logic này phải nằm tập trung ở một `holdManager` trong service layer, **không** rải `setTimeout` trong từng component — nếu không, việc SV mở nhiều tab hoặc F5 sẽ làm sai trạng thái.

---

### UC-18 — TỰ HỦY ĐƠN QUÁ 7 NGÀY (Hệ thống)

| Mục | Nội dung |
|---|---|
| **Actor** | Hệ thống (Timer) |
| **Kích hoạt** | Chạy 1 lần/ngày (mock: khi mở dashboard) |
| **Mục tiêu** | Thực thi BR-05: đơn ở `CHO_DUYET` quá 7 ngày chưa xử lý sẽ bị tự hủy |

**Luồng chính**
1. Quét `DON_DANGKY` có `TrangThai = CHO_DUYET` và `now − ThoiDiemVaoTrangThai > HAN_TU_HUY_DON_NGAY`.
2. Đơn → `DA_HUY`.
3. Giải phóng giường theo **BR-02** (`TAM_GIU_CHO_DUYET` → `TRONG`).
4. Tạo `PHIEU_HOANTIEN` hoàn **100%** theo **BR-07**.
5. Ghi `NHATKY_KIEMTOAN` + gửi `THONGBAO` cho SV **và** cho NV phụ trách.

---

## PHẦN E — MA TRẬN TRUY VẾT BR → USE CASE → MÀN HÌNH

| BR | Use Case | Màn hình chính | Cách kiểm chứng khi demo |
|---|---|---|---|
| BR-00 | UC-01, UC-07, UC-19 | `/dang-ky/tao-don` (bước 1) | Đăng nhập SV có công nợ → thấy checklist báo đỏ đúng điều kiện vi phạm |
| BR-01 | UC-01, UC-08 | `/dang-ky/tao-don` (bước 3) | Đăng nhập SV nữ → phòng nam không xuất hiện trong danh sách |
| BR-02 | UC-01, UC-04, UC-17 | Sơ đồ giường + đồng hồ đếm ngược | Chọn giường, đợi 10 phút (hoặc chỉnh cấu hình xuống 30s) → giường tự về `TRONG` |
| BR-03 | UC-01, UC-09 | Bước xác nhận lệ phí + `/tai-chinh/gia-phong` | Đổi bảng giá sau khi tạo đơn → số tiền trên đơn cũ **không đổi** |
| BR-04 | UC-01, UC-03, UC-04 | Bước khai ưu tiên + hàng đợi duyệt | Upload file 6MB → bị từ chối; hàng đợi sắp xếp đúng theo điểm |
| BR-05 | UC-01, UC-02, UC-04, UC-18 | Chi tiết đơn (timeline trạng thái) | Thử chuyển trạng thái không hợp lệ → bị chặn + xuất hiện trong nhật ký |
| BR-06 | UC-04 | `/dang-ky/duyet-don` | Đăng nhập NV, đơn của chính NV đó không xuất hiện; nhập lý do 10 ký tự → bị chặn |
| BR-07 | UC-04, UC-15, UC-18 | `/tai-chinh/hoan-tien` | Từ chối 1 đơn đã thanh toán → phiếu hoàn tiền 100% được tạo tự động |
| BR-08 | UC-08 | `/luu-tru/phong`, `/luu-tru/so-do` | Thử xóa phòng đã có SV → bị chặn, chỉ cho "Ngừng khai thác" |
| BR-09 | UC-04, UC-08, UC-09, UC-16 | `/he-thong/nhat-ky` | Duyệt 1 đơn → xuất hiện bản ghi log; **không tìm thấy nút Sửa/Xóa nào** |

> Bảng này rất hữu ích khi bảo vệ đồ án: giảng viên hỏi "quy tắc BR-0x được cài đặt ở đâu?" → bạn chỉ thẳng vào màn hình và thao tác chứng minh.

---

## PHẦN F — CẦN BẠN XÁC NHẬN

| # | Vấn đề | Trạng thái |
|---|---|---|
| 1 | Giữ giường khi `YEU_CAU_BO_SUNG` | ✅ **Đã chốt — VẪN GIỮ.** Chỉ trả về quỹ khi `BI_TU_CHOI` hoặc `DA_HUY` |
| 2 | Use Case quản lý hợp đồng | ✅ **Đã bổ sung — UC-23** |
| **3** | **3 actor (SV / NV QLKTX / QTV) đã đủ chưa?** | ⏳ Có thêm vai trò Kế toán / Bảo vệ / Ban Giám đốc KTX trong báo cáo của bạn không? |
| **4** | **Ma trận phân quyền phần B có lệch với tài liệu bạn đã nộp không?** | ⏳ Chưa xác nhận — không chặn P0 |
| **5** | **19 use case đã bao phủ đủ chưa?** | ⏳ Chưa xác nhận — không chặn P0 |

---

## PHẦN G — BỔ SUNG: UC-23 QUẢN LÝ HỢP ĐỒNG LƯU TRÚ

| Mục | Nội dung |
|---|---|
| **Mã** | UC-23 |
| **Actor chính** | Nhân viên QLKTX (tạo/sửa), Quản trị viên (thanh lý), Sinh viên (chỉ xem hợp đồng của mình) |
| **Mục tiêu** | Quản lý vòng đời văn bản hợp đồng lưu trú |
| **Tiền điều kiện** | Sinh viên đã có đơn ở trạng thái `DA_CAP_GIUONG` |

**Luồng chính**

| # | Actor | Hệ thống |
|---|---|---|
| 1 | NV mở `/hop-dong`, bấm "Tạo hợp đồng" | Gợi ý danh sách SV đã `DA_CAP_GIUONG` nhưng **chưa có hợp đồng `DANG_HIEU_LUC`** |
| 2 | NV chọn SV | Tự điền `MaPhong`, `MaGiuongBanDau`, `MaDon` từ `XEP_PHONG` đang `DANG_O`; `NgayBatDau`/`NgayKetThuc` mặc định theo học kỳ |
| 3 | NV nhập `NgayKy`, ghi chú, lưu | Validate `NgayKy ≤ NgayBatDau ≤ NgayKetThuc`; kiểm tra SV chưa có hợp đồng `DANG_HIEU_LUC`. Tạo mã `HD-[năm]-[STT]`. Trạng thái `DU_THAO` |
| 4 | NV bấm "Kích hoạt" | `DU_THAO` → `DANG_HIEU_LUC`. Ghi `NHATKY_KIEMTOAN` |
| 5 | | Hệ thống tự tính `SAP_HET_HAN` khi còn ≤ 30 ngày, `DA_HET_HAN` khi quá hạn |

**Luồng thay thế**

| Mã | Điều kiện | Xử lý |
|---|---|---|
| G1 | SV đã có hợp đồng `DANG_HIEU_LUC` | Chặn tạo mới: "Sinh viên {tên} đã có hợp đồng {mã} đang hiệu lực đến {ngày}" |
| G2 | `NgayKy > NgayBatDau` | Chặn submit: "Ngày ký không được sau ngày bắt đầu hiệu lực" |
| G3 | NV cố xóa hợp đồng đã `DANG_HIEU_LUC` | Chặn, chỉ cho **Thanh lý** (nhất quán tinh thần BR-08) |
| G4 | Thanh lý sớm | Dialog nhập lý do → `DA_THANH_LY`, ghi vào `GhiChu` + `NHATKY_KIEMTOAN` |
| G5 | SV chuyển phòng | **Hợp đồng KHÔNG đổi.** `MaPhong` giữ nguyên (phòng lúc ký); cột "Phòng hiện tại" trên UI đọc từ `XEP_PHONG` |

**Màn hình liên quan**

| Màn hình | Route | Vai trò |
|---|---|---|
| Danh sách hợp đồng (filter theo trạng thái/khu/học kỳ, cảnh báo sắp hết hạn) | `/hop-dong` | NV, QTV |
| Chi tiết hợp đồng (thông tin + lịch sử `XEP_PHONG` thuộc hợp đồng) | `/hop-dong/:id` | NV, QTV |
| Tạo / Sửa hợp đồng | `/hop-dong/new`, `/hop-dong/:id/edit` | NV, QTV |
| Hợp đồng của tôi | `/hop-dong/cua-toi` | SV |

**Bổ sung ma trận phân quyền:**

| Chức năng | SV | NV QLKTX | QTV |
|---|:--:|:--:|:--:|
| Xem hợp đồng | 🔵 | ✅ | ✅ |
| Tạo / Sửa hợp đồng | ➖ | ✅ | ✅ |
| Kích hoạt hợp đồng | ➖ | ✅ | ✅ |
| Thanh lý hợp đồng | ➖ | ➖ | ✅ |
| Xóa hợp đồng `DU_THAO` | ➖ | ➖ | ✅ |
